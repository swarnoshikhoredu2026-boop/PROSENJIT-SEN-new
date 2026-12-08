import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

try {
  if (fs.existsSync(path.resolve(process.cwd(), '.env')) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile();
  }
} catch {
  // ignore missing .env
}

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const DATA_DIR = path.resolve(process.cwd(), '.data');
const AUTH_STORE_PATH = path.resolve(DATA_DIR, 'auth_store.json');
const EMAIL_OUTBOX_PATH = path.resolve(DATA_DIR, 'email_outbox.json');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_JSON_BODY_BYTES = 64 * 1024; // 64 KB
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_AUTH_ATTEMPTS = 25;

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const BENGALI_DIGITS = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function normalizePhone(input) {
  if (typeof input !== 'string') return '';
  const ascii = input.replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d] || d);
  let digits = ascii.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) {
    digits = '0' + digits.slice(3);
  } else if (digits.startsWith('88') && digits.length === 13) {
    digits = digits.slice(2);
  }
  return digits;
}

const ADMIN_PHONE = normalizePhone(process.env.ADMIN_PHONE || '01823463185') || '01823463185';

function getEnvAdminPassword() {
  const val = process.env.ADMIN_PASSWORD;
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : '';
}

function hashPasswordScrypt(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, keyBuf.length);
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

function constantTimeCompareStrings(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function readAuthStore() {
  try {
    if (!fs.existsSync(AUTH_STORE_PATH)) {
      return { adminPasswordHash: null, teachers: {} };
    }
    const raw = fs.readFileSync(AUTH_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      adminPasswordHash: typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
      teachers: parsed.teachers && typeof parsed.teachers === 'object' ? parsed.teachers : {},
    };
  } catch {
    return { adminPasswordHash: null, teachers: {} };
  }
}

function writeAuthStore(store) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${AUTH_STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, AUTH_STORE_PATH);
}

function readEmailOutbox() {
  try {
    if (!fs.existsSync(EMAIL_OUTBOX_PATH)) return [];
    const raw = fs.readFileSync(EMAIL_OUTBOX_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendEmailOutbox(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const existing = readEmailOutbox();
  const combined = [...entries, ...existing].slice(0, 100);
  const tmpPath = `${EMAIL_OUTBOX_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(combined, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, EMAIL_OUTBOX_PATH);
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeHeaderText(input, maxLen = 160) {
  if (typeof input !== 'string') return '';
  return input.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

function escapeHtml(input) {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || 587) || 587;
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const from = (process.env.SMTP_FROM || user || 'noreply@swarnoshikhor.edu.bd').trim();
  const configured = Boolean(host && user && pass);
  return { configured, host, port, user, pass, from };
}

async function dispatchSchoolEmails(jobs) {
  const smtp = getSmtpConfig();
  const timestamp = new Date().toISOString();
  const results = [];

  if (!smtp.configured) {
    const queued = jobs.map((job) => ({
      id: `mail-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      timestamp,
      to: job.to,
      studentName: job.studentName,
      category: job.category,
      subject: job.subject,
      status: 'queued_no_smtp',
    }));
    appendEmailOutbox(queued);
    return {
      smtpConfigured: false,
      sentCount: 0,
      failedCount: 0,
      queuedCount: queued.length,
      results: queued,
    };
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: { user: smtp.user, pass: smtp.pass },
  });

  let sentCount = 0;
  let failedCount = 0;

  for (const job of jobs) {
    const id = `mail-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    try {
      await transporter.sendMail({
        from: smtp.from,
        to: job.to,
        subject: job.subject,
        text: job.text,
        html: job.html,
      });
      sentCount += 1;
      results.push({
        id,
        timestamp,
        to: job.to,
        studentName: job.studentName,
        category: job.category,
        subject: job.subject,
        status: 'sent',
      });
    } catch (err) {
      failedCount += 1;
      results.push({
        id,
        timestamp,
        to: job.to,
        studentName: job.studentName,
        category: job.category,
        subject: job.subject,
        status: 'failed',
        error: err instanceof Error ? err.message.slice(0, 120) : 'Send failed',
      });
    }
  }

  appendEmailOutbox(results);
  return {
    smtpConfigured: true,
    sentCount,
    failedCount,
    queuedCount: 0,
    results,
  };
}

const REVOKED_TOKENS = new Map();
const AUTH_ATTEMPTS = new Map();

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(req) {
  const now = Date.now();
  for (const [k, entry] of AUTH_ATTEMPTS.entries()) {
    if (entry.resetAt <= now) AUTH_ATTEMPTS.delete(k);
  }
  const ip = getClientIp(req);
  const existing = AUTH_ATTEMPTS.get(ip);
  if (!existing) {
    AUTH_ATTEMPTS.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true };
  }
  if (existing.count >= MAX_AUTH_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((existing.resetAt - now) / 1000) };
  }
  existing.count += 1;
  return { allowed: true };
}

function signToken(payload) {
  const now = Date.now();
  const fullPayload = {
    ...payload,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (!constantTimeCompareStrings(sig, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || typeof payload.exp !== 'number' || payload.exp <= Date.now()) {
      return null;
    }
    const now = Date.now();
    for (const [jti, exp] of REVOKED_TOKENS.entries()) {
      if (exp <= now) REVOKED_TOKENS.delete(jti);
    }
    if (payload.jti && REVOKED_TOKENS.has(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function extractBearerUser(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return verifyToken(authHeader.slice(7).trim());
}

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BODY_BYTES) {
        reject(new Error('BODY_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(new Error('INVALID_JSON'));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', () => reject(new Error('READ_ERROR')));
  });
}

async function handleApiRequest(req, res, pathname) {
  const method = req.method || 'GET';

  if (pathname === '/api/auth/status' && method === 'GET') {
    const store = readAuthStore();
    const hasEnvAdminPassword = Boolean(getEnvAdminPassword());
    const hasClaimedAdmin = Boolean(store.adminPasswordHash);
    const sessionUser = extractBearerUser(req);
    sendJson(res, 200, {
      adminPhone: ADMIN_PHONE,
      adminConfigured: hasEnvAdminPassword || hasClaimedAdmin,
      hasEnvAdminPassword,
      session: sessionUser
        ? { role: sessionUser.role, phone: sessionUser.phone, name: sessionUser.name }
        : null,
    });
    return true;
  }

  if (pathname === '/api/auth/setup-admin' && method === 'POST') {
    const rl = checkRateLimit(req);
    if (!rl.allowed) {
      sendJson(res, 429, { error: 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' });
      return true;
    }

    const store = readAuthStore();
    if (getEnvAdminPassword() || store.adminPasswordHash) {
      sendJson(res, 403, { error: 'অ্যাডমিন পাসওয়ার্ড ইতিমধ্যেই সেট করা আছে।' });
      return true;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      sendJson(res, 400, { error: 'অবৈধ অনুরোধ।' });
      return true;
    }

    const phone = normalizePhone(body.phone);
    const password = typeof body.password === 'string' ? body.password : '';
    if (phone !== ADMIN_PHONE) {
      sendJson(res, 400, {
        error: `নির্ধারিত অ্যাডমিন ফোন নম্বর (${ADMIN_PHONE}) প্রদান করুন।`,
      });
      return true;
    }
    if (password.length < 6 || password.length > 128) {
      sendJson(res, 400, { error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return true;
    }

    store.adminPasswordHash = hashPasswordScrypt(password);
    writeAuthStore(store);

    const user = { role: 'admin', phone: ADMIN_PHONE, name: 'প্রধান শিক্ষক / অ্যাডমিন' };
    const token = signToken(user);
    sendJson(res, 201, { token, user });
    return true;
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const rl = checkRateLimit(req);
    if (!rl.allowed) {
      sendJson(res, 429, { error: 'অনেকবার ভুল চেষ্টা করা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।' });
      return true;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      sendJson(res, 400, { error: 'অবৈধ অনুরোধ।' });
      return true;
    }

    const role = body.role;
    const phone = normalizePhone(body.phone);
    const password = typeof body.password === 'string' ? body.password : '';

    if ((role !== 'admin' && role !== 'teacher') || !phone || !password) {
      sendJson(res, 400, { error: 'সঠিক ভূমিকা, ফোন নম্বর ও পাসওয়ার্ড প্রদান করুন।' });
      return true;
    }

    const store = readAuthStore();

    if (role === 'admin') {
      const envPassword = getEnvAdminPassword();
      if (!envPassword && !store.adminPasswordHash) {
        sendJson(res, 400, { error: 'অ্যাডমিন পাসওয়ার্ড এখনো সেট করা হয়নি।' });
        return true;
      }

      const phoneOk = phone === ADMIN_PHONE;
      const passwordOk = envPassword
        ? constantTimeCompareStrings(password, envPassword)
        : verifyPasswordScrypt(password, store.adminPasswordHash);

      if (!phoneOk || !passwordOk) {
        sendJson(res, 401, { error: 'অ্যাডমিন ফোন নম্বর অথবা পাসওয়ার্ড সঠিক নয়।' });
        return true;
      }

      const user = { role: 'admin', phone: ADMIN_PHONE, name: 'প্রধান শিক্ষক / অ্যাডমিন' };
      const token = signToken(user);
      sendJson(res, 200, { token, user });
      return true;
    }

    // Teacher login
    const teacherRecord = store.teachers[phone];
    if (!teacherRecord || !verifyPasswordScrypt(password, teacherRecord.passwordHash)) {
      sendJson(res, 401, {
        error: 'শিক্ষক ফোন নম্বর বা পাসওয়ার্ড সঠিক নয়, অথবা পাসওয়ার্ড এখনো সেট করা হয়নি।',
      });
      return true;
    }

    const user = {
      role: 'teacher',
      phone: teacherRecord.phone,
      name: teacherRecord.name || 'শ্রেণিশিক্ষক',
    };
    const token = signToken(user);
    sendJson(res, 200, { token, user });
    return true;
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const user = extractBearerUser(req);
    if (user?.jti && typeof user.exp === 'number') {
      REVOKED_TOKENS.set(user.jti, user.exp);
    }
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === '/api/auth/change-password' && method === 'POST') {
    const user = extractBearerUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'teacher')) {
      sendJson(res, 401, { error: 'অনুমোদিত লগইন প্রয়োজন।' });
      return true;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      sendJson(res, 400, { error: 'অবৈধ অনুরোধ।' });
      return true;
    }

    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!currentPassword || newPassword.length < 6 || newPassword.length > 128) {
      sendJson(res, 400, { error: 'বর্তমান পাসওয়ার্ড এবং কমপক্ষে ৬ অক্ষরের নতুন পাসওয়ার্ড দিন।' });
      return true;
    }

    const store = readAuthStore();

    if (user.role === 'admin') {
      if (getEnvAdminPassword()) {
        sendJson(res, 400, { error: 'সার্ভার এনভায়রনমেন্ট থেকে অ্যাডমিন পাসওয়ার্ড নির্ধারিত আছে।' });
        return true;
      }
      if (!store.adminPasswordHash || !verifyPasswordScrypt(currentPassword, store.adminPasswordHash)) {
        sendJson(res, 401, { error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
        return true;
      }
      store.adminPasswordHash = hashPasswordScrypt(newPassword);
      writeAuthStore(store);
      sendJson(res, 200, { ok: true });
      return true;
    }

    const teacherRec = store.teachers[user.phone];
    if (!teacherRec || !verifyPasswordScrypt(currentPassword, teacherRec.passwordHash)) {
      sendJson(res, 401, { error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
      return true;
    }
    teacherRec.passwordHash = hashPasswordScrypt(newPassword);
    teacherRec.updatedAt = new Date().toISOString();
    writeAuthStore(store);
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === '/api/auth/teachers' && method === 'GET') {
    const user = extractBearerUser(req);
    if (!user || user.role !== 'admin') {
      sendJson(res, 403, { error: 'শুধুমাত্র অ্যাডমিন এই তথ্য দেখতে পারবেন।' });
      return true;
    }
    const store = readAuthStore();
    sendJson(res, 200, { configuredPhones: Object.keys(store.teachers) });
    return true;
  }

  if (pathname === '/api/auth/teachers/password' && method === 'POST') {
    const user = extractBearerUser(req);
    if (!user || user.role !== 'admin') {
      sendJson(res, 403, { error: 'শুধুমাত্র অ্যাডমিন শিক্ষকের পাসওয়ার্ড সেট করতে পারবেন।' });
      return true;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      sendJson(res, 400, { error: 'অবৈধ অনুরোধ।' });
      return true;
    }

    const phone = normalizePhone(body.phone);
    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 120) : 'শ্রেণিশিক্ষক';
    const id = typeof body.id === 'string' ? body.id.slice(0, 80) : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (phone.length < 10 || phone.length > 15) {
      sendJson(res, 400, { error: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর প্রদান করুন।' });
      return true;
    }
    if (password.length < 6 || password.length > 128) {
      sendJson(res, 400, { error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return true;
    }

    const store = readAuthStore();
    store.teachers[phone] = {
      id,
      name,
      phone,
      passwordHash: hashPasswordScrypt(password),
      updatedAt: new Date().toISOString(),
    };
    writeAuthStore(store);
    sendJson(res, 200, { ok: true, phone });
    return true;
  }

  if (pathname.startsWith('/api/auth/teachers/') && method === 'DELETE') {
    const user = extractBearerUser(req);
    if (!user || user.role !== 'admin') {
      sendJson(res, 403, { error: 'অনুমোদিত নয়।' });
      return true;
    }
    const phoneParam = normalizePhone(pathname.slice('/api/auth/teachers/'.length));
    if (phoneParam) {
      const store = readAuthStore();
      if (store.teachers[phoneParam]) {
        delete store.teachers[phoneParam];
        writeAuthStore(store);
      }
    }
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === '/api/automation/email-status' && method === 'GET') {
    const user = extractBearerUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'teacher')) {
      sendJson(res, 401, { error: 'অনুমোদিত লগইন প্রয়োজন।' });
      return true;
    }
    const smtp = getSmtpConfig();
    const outbox = readEmailOutbox();
    sendJson(res, 200, {
      configured: smtp.configured,
      fromAddress: smtp.from,
      outbox: outbox.slice(0, 30),
    });
    return true;
  }

  if (pathname === '/api/automation/send-absence-emails' && method === 'POST') {
    const user = extractBearerUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'teacher')) {
      sendJson(res, 401, { error: 'অনুমোদিত শিক্ষক বা অ্যাডমিন লগইন প্রয়োজন।' });
      return true;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      sendJson(res, 400, { error: 'অবৈধ অনুরোধ।' });
      return true;
    }

    const schoolName = sanitizeHeaderText(body.schoolName || 'স্বর্ণশিখর বিদ্যানিকেতন', 100);
    const dateStr = sanitizeHeaderText(body.date || new Date().toISOString().slice(0, 10), 40);
    const recipientsRaw = Array.isArray(body.recipients) ? body.recipients.slice(0, 100) : [];

    const jobs = [];
    for (const r of recipientsRaw) {
      if (!r || typeof r !== 'object') continue;
      const email = sanitizeHeaderText(r.guardianEmail, 160);
      if (!EMAIL_REGEX.test(email)) continue;
      const studentName = sanitizeHeaderText(r.studentName || 'শিক্ষার্থী', 100);
      const studentId = sanitizeHeaderText(r.studentId || '', 40);
      const className = sanitizeHeaderText(r.className || body.className || '', 40);
      const section = sanitizeHeaderText(r.section || body.section || '', 20);
      const guardianName = sanitizeHeaderText(r.guardianName || 'সম্মানিত অভিভাবক', 100);

      const subject = `[${schoolName}] অনুপস্থিতি বিজ্ঞপ্তি - ${studentName} (${dateStr})`;
      const text =
        `সম্মানিত ${guardianName},\n\n` +
        `আপনার সন্তান ${studentName} (আইডি: ${studentId}, শ্রেণি: ${className}${section ? `, শাখা: ${section}` : ''}) ` +
        `অদ্য ${dateStr} তারিখে বিদ্যালয়ে অনুপস্থিত রয়েছে।\n\n` +
        `অনুগ্রহ করে অনুপস্থিতির কারণ বিদ্যালয় অফিসে বা শ্রেণিশিক্ষককে অবহিত করুন।\n\n` +
        `ধন্যবাদান্তে,\n${schoolName}`;

      const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: #065f46; color: #ffffff; padding: 16px 20px;">
            <h2 style="margin: 0; font-size: 18px;">${escapeHtml(schoolName)}</h2>
            <p style="margin: 4px 0 0; font-size: 12px; color: #fde68a;">স্বয়ংক্রিয় হাজিরা ও অনুপস্থিতি বিজ্ঞপ্তি</p>
          </div>
          <div style="padding: 20px;">
            <p>সম্মানিত <strong>${escapeHtml(guardianName)}</strong>,</p>
            <p>আপনার সন্তান <strong>${escapeHtml(studentName)}</strong> (আইডি: <code>${escapeHtml(studentId)}</code>, শ্রেণি: ${escapeHtml(className)}${section ? `, শাখা: ${escapeHtml(section)}` : ''}) অদ্য <strong>${escapeHtml(dateStr)}</strong> তারিখে বিদ্যালয়ে অনুপস্থিত রয়েছে।</p>
            <p>অনুগ্রহ করে অনুপস্থিতির কারণ বিদ্যালয় অফিস বা শ্রেণিশিক্ষককে অবহিত করুন।</p>
            <p style="margin-top: 20px; font-size: 12px; color: #64748b;">ধন্যবাদান্তে,<br/>${escapeHtml(schoolName)}</p>
          </div>
        </div>
      `;

      jobs.push({ to: email, studentName, category: 'অনুপস্থিতি এলার্ট', subject, text, html });
    }

    if (jobs.length === 0) {
      sendJson(res, 200, {
        smtpConfigured: getSmtpConfig().configured,
        sentCount: 0,
        failedCount: 0,
        queuedCount: 0,
        results: [],
      });
      return true;
    }

    const report = await dispatchSchoolEmails(jobs);
    sendJson(res, 200, report);
    return true;
  }

  if (pathname === '/api/automation/send-fee-reminders' && method === 'POST') {
    const user = extractBearerUser(req);
    if (!user || user.role !== 'admin') {
      sendJson(res, 403, { error: 'শুধুমাত্র অ্যাডমিন ফি রিমাইন্ডার ইমেইল পাঠাতে পারবেন।' });
      return true;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      sendJson(res, 400, { error: 'অবৈধ অনুরোধ।' });
      return true;
    }

    const schoolName = sanitizeHeaderText(body.schoolName || 'স্বর্ণশিখর বিদ্যানিকেতন', 100);
    const recipientsRaw = Array.isArray(body.recipients) ? body.recipients.slice(0, 100) : [];

    const jobs = [];
    for (const r of recipientsRaw) {
      if (!r || typeof r !== 'object') continue;
      const email = sanitizeHeaderText(r.guardianEmail, 160);
      if (!EMAIL_REGEX.test(email)) continue;
      const studentName = sanitizeHeaderText(r.studentName || 'শিক্ষার্থী', 100);
      const guardianName = sanitizeHeaderText(r.guardianName || 'সম্মানিত অভিভাবক', 100);
      const dueAmount = Number(r.dueAmount) || 0;
      const monthLabel = sanitizeHeaderText(r.monthLabel || 'বকেয়া টিউশন ফি', 60);

      const subject = `[${schoolName}] বকেয়া ফি রিমাইন্ডার - ${studentName}`;
      const text =
        `সম্মানিত ${guardianName},\n\n` +
        `আপনার সন্তান ${studentName}-এর ${monthLabel} বাবদ ৳${dueAmount} বকেয়া রয়েছে। অনুগ্রহ করে নির্ধারিত সময়ের মধ্যে ফি পরিশোধ করুন।\n\n` +
        `ধন্যবাদান্তে,\n${schoolName}`;

      const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: #065f46; color: #ffffff; padding: 16px 20px;">
            <h2 style="margin: 0; font-size: 18px;">${escapeHtml(schoolName)}</h2>
            <p style="margin: 4px 0 0; font-size: 12px; color: #fde68a;">বকেয়া ফি রিমাইন্ডার</p>
          </div>
          <div style="padding: 20px;">
            <p>সম্মানিত <strong>${escapeHtml(guardianName)}</strong>,</p>
            <p>আপনার সন্তান <strong>${escapeHtml(studentName)}</strong>-এর <strong>${escapeHtml(monthLabel)}</strong> বাবদ মোট <strong>৳${escapeHtml(dueAmount)}</strong> বকেয়া রয়েছে। অনুগ্রহ করে বিদ্যালয় অফিসে বা ডিজিটাল মাধ্যমে ফি পরিশোধ করুন।</p>
            <p style="margin-top: 20px; font-size: 12px; color: #64748b;">ধন্যবাদান্তে,<br/>${escapeHtml(schoolName)}</p>
          </div>
        </div>
      `;

      jobs.push({ to: email, studentName, category: 'বকেয়া ফি রিমাইন্ডার', subject, text, html });
    }

    if (jobs.length === 0) {
      sendJson(res, 200, {
        smtpConfigured: getSmtpConfig().configured,
        sentCount: 0,
        failedCount: 0,
        queuedCount: 0,
        results: [],
      });
      return true;
    }

    const report = await dispatchSchoolEmails(jobs);
    sendJson(res, 200, report);
    return true;
  }

  sendJson(res, 404, { error: 'API রুট খুঁজে পাওয়া যায়নি।' });
  return true;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function sendStaticFile(res, filePath, method, isAsset) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });

    if (method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end('Internal Server Error');
    });
    stream.pipe(res);
  });
}

async function startServer() {
  const hasBuiltDist = fs.existsSync(path.join(DIST_DIR, 'index.html'));
  const wantDevVite =
    process.env.NODE_ENV === 'development' ||
    (process.env.NODE_ENV !== 'production' && !hasBuiltDist);

  let vite = null;
  if (wantDevVite) {
    try {
      const { createServer: createViteServer } = await import('vite');
      vite = await createViteServer({
        server: { middlewareMode: true, hmr: false },
        appType: 'spa',
      });
    } catch (err) {
      if (!hasBuiltDist) {
        throw err;
      }
    }
  }

  const server = http.createServer(async (req, res) => {
    let pathname = '/';
    try {
      const parsed = new URL(req.url || '/', 'http://localhost');
      pathname = decodeURIComponent(parsed.pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    if (pathname.startsWith('/api/')) {
      try {
        await handleApiRequest(req, res, pathname);
      } catch {
        if (!res.headersSent) {
          sendJson(res, 500, { error: 'সার্ভার ত্রুটি ঘটেছে।' });
        }
      }
      return;
    }

    if (pathname === '/health' || pathname === '/healthz') {
      const body = JSON.stringify({ status: 'ok' });
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
      });
      res.end((req.method || 'GET') === 'HEAD' ? undefined : body);
      return;
    }

    if (vite) {
      vite.middlewares(req, res, () => {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
      });
      return;
    }

    const method = req.method || 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    const relativePath = pathname.replace(/^\/+/, '');
    const candidatePath = path.resolve(DIST_DIR, relativePath || 'index.html');
    const isInsideDist =
      candidatePath === DIST_DIR || candidatePath.startsWith(DIST_DIR + path.sep);

    if (!isInsideDist) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    fs.stat(candidatePath, (err, stats) => {
      if (!err && stats.isFile()) {
        const isAsset = relativePath.startsWith('assets/');
        sendStaticFile(res, candidatePath, method, isAsset);
        return;
      }

      const indexPath = path.join(DIST_DIR, 'index.html');
      fs.stat(indexPath, (indexErr, indexStats) => {
        if (indexErr || !indexStats.isFile()) {
          res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Application bundle not built yet.');
          return;
        }
        sendStaticFile(res, indexPath, method, false);
      });
    });
  });

  server.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

void startServer();
