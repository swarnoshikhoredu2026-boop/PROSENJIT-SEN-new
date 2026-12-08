import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AdmissionApplication,
  AttendanceRecord,
  AttendanceStatus,
  AuthUser,
  AutomationLog,
  AutomationLogType,
  AutomationRule,
  BookIssue,
  EventItem,
  ExamResult,
  FeeInvoice,
  LibraryBook,
  Notice,
  PaymentMethod,
  RoutineSlot,
  SchoolSettings,
  Student,
  Teacher,
  UserRole,
  calculateNCTBGrade,
  calculateOverallGradeFromGPA,
} from '../types/school';
import {
  initialAdmissions,
  initialAttendance,
  initialAutomationLogs,
  initialAutomationRules,
  initialBookIssues,
  initialEvents,
  initialFeeInvoices,
  initialLibraryBooks,
  initialNotices,
  initialResults,
  initialRoutineSlots,
  initialSettings,
  initialStudents,
  initialTeachers,
} from '../data/seedData';

export { calculateNCTBGrade, calculateOverallGradeFromGPA };

const STORAGE_KEY = 'swarnoshikhor_school_erp_v1';
const AUTH_SESSION_KEY = 'swarnoshikhor_auth_session_v1';
const AUTH_CREDS_KEY = 'swarnoshikhor_auth_creds_v1';

interface StoredCredential {
  username: string;
  password: string;
  role: UserRole;
  displayName: string;
}

const DEFAULT_CREDENTIALS: Record<UserRole, StoredCredential> = {
  admin: {
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    displayName: 'প্রধান শিক্ষক (অ্যাডমিন)',
  },
  teacher: {
    username: 'teacher',
    password: 'teacher123',
    role: 'teacher',
    displayName: 'শ্রেণিশিক্ষক',
  },
  student: {
    username: 'student',
    password: 'student123',
    role: 'student',
    displayName: 'শিক্ষার্থী / অভিভাবক',
  },
};

function loadCredentials(): Record<UserRole, StoredCredential> {
  try {
    const raw = localStorage.getItem(AUTH_CREDS_KEY);
    if (!raw) return { ...DEFAULT_CREDENTIALS };
    const parsed = JSON.parse(raw) as Partial<Record<UserRole, StoredCredential>>;
    return {
      admin: parsed.admin ?? DEFAULT_CREDENTIALS.admin,
      teacher: parsed.teacher ?? DEFAULT_CREDENTIALS.teacher,
      student: parsed.student ?? DEFAULT_CREDENTIALS.student,
    };
  } catch {
    return { ...DEFAULT_CREDENTIALS };
  }
}

function loadAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && parsed.username && parsed.role && parsed.displayName) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

interface PersistedState {
  settings: SchoolSettings;
  students: Student[];
  teachers: Teacher[];
  notices: Notice[];
  events: EventItem[];
  admissions: AdmissionApplication[];
  attendance: AttendanceRecord[];
  results: ExamResult[];
  feeInvoices: FeeInvoice[];
  routineSlots: RoutineSlot[];
  libraryBooks: LibraryBook[];
  bookIssues: BookIssue[];
  automationRules: AutomationRule[];
  automationLogs: AutomationLog[];
}

export interface SchoolContextValue extends PersistedState {
  // Authentication
  authUser: AuthUser | null;
  login: (
    username: string,
    password: string,
    expectedRole?: UserRole
  ) => { ok: boolean; error?: string };
  logout: () => void;
  changePassword: (
    role: UserRole,
    currentPassword: string,
    newPassword: string
  ) => { ok: boolean; error?: string };
  resetUserPassword: (
    kind: 'teacher' | 'student',
    id: string,
    newPassword: string
  ) => void;

  // Admissions
  submitAdmission: (
    app: Omit<AdmissionApplication, 'id' | 'trackingId' | 'status' | 'submittedAt'>
  ) => AdmissionApplication;
  approveAdmission: (id: string) => { student: Student; invoice: FeeInvoice } | null;
  rejectAdmission: (id: string) => void;

  // Students
  addStudent: (student: Omit<Student, 'id' | 'studentId'> & { studentId?: string }) => Student;
  updateStudent: (id: string, updates: Partial<Student>) => void;
  deleteStudent: (id: string) => void;

  // Attendance
  saveAttendance: (
    date: string,
    className: string,
    section: string,
    entries: Record<string, AttendanceStatus>
  ) => { absentCount: number };

  // Grading & Results
  saveExamResult: (input: {
    id?: string;
    studentId: string;
    studentName: string;
    roll: number;
    className: string;
    examName: string;
    year: string;
    subjects: { name: string; marks: number; fullMarks?: number }[];
    status: 'published' | 'draft';
  }) => ExamResult;
  deleteExamResult: (id: string) => void;

  // Fees & Billing
  generateMonthlyFees: (month: string, amount: number, dueDate?: string) => number;
  recordFeePayment: (invoiceId: string, amount: number, method: PaymentMethod) => FeeInvoice | null;

  // Routine
  saveRoutineSlot: (slot: Omit<RoutineSlot, 'id'> & { id?: string }) => RoutineSlot;
  deleteRoutineSlot: (id: string) => void;

  // Library
  addLibraryBook: (book: Omit<LibraryBook, 'id'>) => LibraryBook;
  issueBook: (bookId: string, studentId: string, dueDate: string) => BookIssue | null;
  returnBook: (issueId: string) => { fine: number } | null;

  // CMS & Staff
  addNotice: (notice: Omit<Notice, 'id'>) => Notice;
  deleteNotice: (id: string) => void;
  updateSettings: (updates: Partial<SchoolSettings>) => void;
  addTeacher: (teacher: Omit<Teacher, 'id'>) => Teacher;
  deleteTeacher: (id: string) => void;
  addEvent: (event: Omit<EventItem, 'id'>) => EventItem;
  deleteEvent: (id: string) => void;

  // Automation
  toggleAutomationRule: (id: string) => void;
  runAutomationAction: (type: AutomationLogType) => string;

  // System
  resetDemoData: () => void;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

function getDefaultState(): PersistedState {
  return {
    settings: initialSettings,
    students: initialStudents,
    teachers: initialTeachers,
    notices: initialNotices,
    events: initialEvents,
    admissions: initialAdmissions,
    attendance: initialAttendance,
    results: initialResults,
    feeInvoices: initialFeeInvoices,
    routineSlots: initialRoutineSlots,
    libraryBooks: initialLibraryBooks,
    bookIssues: initialBookIssues,
    automationRules: initialAutomationRules,
    automationLogs: initialAutomationLogs,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const defaults = getDefaultState();
    const seedGenderMap = new Map(initialStudents.map((s) => [s.id, s.gender ?? 'boy']));
    const students = (parsed.students ?? defaults.students).map((s) => ({
      ...s,
      gender: s.gender ?? seedGenderMap.get(s.id) ?? 'boy',
      loginId: s.loginId || s.studentId,
      password: s.password || '123456',
    }));
    const teachers = (parsed.teachers ?? defaults.teachers).map((t, idx) => ({
      ...t,
      loginId: t.loginId || `TCH-${String(idx + 1).padStart(2, '0')}`,
      password: t.password || '123456',
    }));
    return {
      settings: parsed.settings ?? defaults.settings,
      students,
      teachers,
      notices: parsed.notices ?? defaults.notices,
      events: parsed.events ?? defaults.events,
      admissions: parsed.admissions ?? defaults.admissions,
      attendance: parsed.attendance ?? defaults.attendance,
      results: parsed.results ?? defaults.results,
      feeInvoices: parsed.feeInvoices ?? defaults.feeInvoices,
      routineSlots: parsed.routineSlots ?? defaults.routineSlots,
      libraryBooks: parsed.libraryBooks ?? defaults.libraryBooks,
      bookIssues: parsed.bookIssues ?? defaults.bookIssues,
      automationRules: parsed.automationRules ?? defaults.automationRules,
      automationLogs: parsed.automationLogs ?? defaults.automationLogs,
    };
  } catch {
    return getDefaultState();
  }
}

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function classCode(className: string): string {
  const map: Record<string, string> = {
    নার্সারি: 'NR',
    কেজি: 'KG',
    '১ম শ্রেণি': '01',
    '২য় শ্রেণি': '02',
    '৩য় শ্রেণি': '03',
    '৪র্থ শ্রেণি': '04',
    '৫ম শ্রেণি': '05',
  };
  return map[className] ?? '00';
}

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadState);
  const [credentials, setCredentials] = useState<Record<UserRole, StoredCredential>>(loadCredentials);
  const [authUser, setAuthUser] = useState<AuthUser | null>(loadAuthUser);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTH_CREDS_KEY, JSON.stringify(credentials));
    } catch {
      // ignore quota errors
    }
  }, [credentials]);

  useEffect(() => {
    try {
      if (authUser) {
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(authUser));
      } else {
        localStorage.removeItem(AUTH_SESSION_KEY);
      }
    } catch {
      // ignore quota errors
    }
  }, [authUser]);

  const login: SchoolContextValue['login'] = (username, password, expectedRole) => {
    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password) {
      return { ok: false, error: 'অনুগ্রহ করে ইউজারনেম এবং পাসওয়ার্ড উভয়ই লিখুন।' };
    }

    // 1. Admin check
    if (!expectedRole || expectedRole === 'admin') {
      const adminCred = credentials.admin;
      if (
        adminCred.username.toLowerCase() === cleanUser &&
        adminCred.password === password
      ) {
        setAuthUser({
          username: adminCred.username,
          role: 'admin',
          displayName: adminCred.displayName,
        });
        return { ok: true };
      }
      if (expectedRole === 'admin') {
        return {
          ok: false,
          error: 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।',
        };
      }
    }

    // 2. Teacher check (individual teachers first, then fallback demo credential)
    if (!expectedRole || expectedRole === 'teacher') {
      const matchedTeacher = state.teachers.find(
        (t) =>
          ((t.loginId && t.loginId.toLowerCase() === cleanUser) ||
            t.email.toLowerCase() === cleanUser) &&
          (t.password || '123456') === password
      );
      if (matchedTeacher) {
        setAuthUser({
          username: matchedTeacher.loginId || matchedTeacher.email,
          role: 'teacher',
          displayName: matchedTeacher.name,
        });
        return { ok: true };
      }
      const teacherCred = credentials.teacher;
      if (
        teacherCred.username.toLowerCase() === cleanUser &&
        teacherCred.password === password
      ) {
        setAuthUser({
          username: teacherCred.username,
          role: 'teacher',
          displayName: teacherCred.displayName,
        });
        return { ok: true };
      }
      if (expectedRole === 'teacher') {
        return {
          ok: false,
          error: 'শিক্ষক আইডি বা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।',
        };
      }
    }

    // 3. Student check (individual students first, then fallback demo credential)
    if (!expectedRole || expectedRole === 'student') {
      const matchedStudent = state.students.find(
        (s) =>
          ((s.loginId && s.loginId.toLowerCase() === cleanUser) ||
            s.studentId.toLowerCase() === cleanUser) &&
          (s.password || '123456') === password
      );
      if (matchedStudent) {
        setAuthUser({
          username: matchedStudent.loginId || matchedStudent.studentId,
          role: 'student',
          displayName: `${matchedStudent.name} (${matchedStudent.className})`,
        });
        return { ok: true };
      }
      const studentCred = credentials.student;
      if (
        studentCred.username.toLowerCase() === cleanUser &&
        studentCred.password === password
      ) {
        setAuthUser({
          username: studentCred.username,
          role: 'student',
          displayName: studentCred.displayName,
        });
        return { ok: true };
      }
    }

    return {
      ok: false,
      error: 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।',
    };
  };

  const logout: SchoolContextValue['logout'] = () => {
    setAuthUser(null);
  };

  const changePassword: SchoolContextValue['changePassword'] = (
    role,
    currentPassword,
    newPassword
  ) => {
    const cred = credentials[role];
    if (!cred || cred.password !== currentPassword) {
      return { ok: false, error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' };
    }
    if (newPassword.trim().length < 4) {
      return { ok: false, error: 'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।' };
    }
    setCredentials((prev) => ({
      ...prev,
      [role]: { ...prev[role], password: newPassword },
    }));
    setState((prev) => ({
      ...prev,
      automationLogs: appendLog(
        prev.automationLogs,
        'cms',
        `${cred.displayName}-এর লগইন পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।`,
        cred.username
      ),
    }));
    return { ok: true };
  };

  const resetUserPassword: SchoolContextValue['resetUserPassword'] = (
    kind,
    id,
    newPassword
  ) => {
    const cleanPass = newPassword.trim();
    if (!cleanPass) return;
    if (kind === 'teacher') {
      const target = state.teachers.find((t) => t.id === id);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        teachers: prev.teachers.map((t) =>
          t.id === id ? { ...t, password: cleanPass } : t
        ),
        automationLogs: appendLog(
          prev.automationLogs,
          'cms',
          `শিক্ষক ${target.name} (${target.loginId || target.email})-এর পাসওয়ার্ড রিসেট করা হয়েছে।`,
          target.loginId || target.name
        ),
      }));
    } else {
      const target = state.students.find((s) => s.id === id);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === id ? { ...s, password: cleanPass } : s
        ),
        automationLogs: appendLog(
          prev.automationLogs,
          'cms',
          `শিক্ষার্থী ${target.name} (${target.loginId || target.studentId})-এর পাসওয়ার্ড রিসেট করা হয়েছে।`,
          target.loginId || target.studentId
        ),
      }));
    }
  };

  const appendLog = (
    logs: AutomationLog[],
    type: AutomationLogType,
    message: string,
    target: string
  ): AutomationLog[] => {
    const entry: AutomationLog = {
      id: uid('log'),
      timestamp: nowTimestamp(),
      type,
      message,
      target,
    };
    return [entry, ...logs].slice(0, 100);
  };

  const bumpRule = (rules: AutomationRule[], ruleId: string): AutomationRule[] =>
    rules.map((r) =>
      r.id === ruleId ? { ...r, lastRun: nowTimestamp(), runCount: r.runCount + 1 } : r
    );

  // 1. Admissions
  const submitAdmission: SchoolContextValue['submitAdmission'] = (app) => {
    const nextNum = 101 + state.admissions.length;
    const newApp: AdmissionApplication = {
      ...app,
      id: uid('adm'),
      trackingId: `ADM-2026-${nextNum}`,
      status: 'pending',
      submittedAt: todayISO(),
    };
    setState((prev) => ({
      ...prev,
      admissions: [newApp, ...prev.admissions],
      automationLogs: appendLog(
        prev.automationLogs,
        'admission',
        `নতুন অনলাইন ভর্তি আবেদন গৃহীত হয়েছে (${newApp.trackingId}) এবং অভিভাবককে নিশ্চিতকরণ বার্তা পাঠানো হয়েছে।`,
        `${newApp.applicantName} (${newApp.applyingClass} শ্রেণি)`
      ),
    }));
    return newApp;
  };

  const approveAdmission: SchoolContextValue['approveAdmission'] = (id) => {
    const targetApp = state.admissions.find((a) => a.id === id);
    if (!targetApp || targetApp.status === 'approved') return null;

    const sameClassStudents = state.students.filter(
      (s) => s.className === targetApp.applyingClass && s.section === 'ক'
    );
    const nextRoll =
      sameClassStudents.reduce((max, s) => Math.max(max, s.roll), 0) + 1;
    const code = classCode(targetApp.applyingClass);
    const studentId = `SB-2026-${code}${String(nextRoll).padStart(2, '0')}`;

    const phoneDigits = targetApp.guardianPhone.replace(/\D/g, '');
    const defaultPin = phoneDigits.length >= 6 ? phoneDigits.slice(-6) : '123456';

    const newStudent: Student = {
      id: uid('stu'),
      studentId,
      loginId: studentId,
      password: defaultPin,
      roll: nextRoll,
      name: targetApp.applicantName,
      gender: 'boy',
      className: targetApp.applyingClass,
      section: 'ক',
      guardianName: targetApp.guardianName,
      guardianPhone: targetApp.guardianPhone,
      bloodGroup: 'O+',
      dob: targetApp.dob || '2020-01-01',
      address: targetApp.address,
      status: 'active',
      admissionDate: todayISO(),
      attendanceRate: 100,
    };

    const admissionFeeInvoice: FeeInvoice = {
      id: uid('fee'),
      receiptNo: '',
      studentId: newStudent.studentId,
      studentName: newStudent.name,
      className: newStudent.className,
      month: 'ভর্তি ফি ২০২৬',
      title: `নতুন ভর্তি ও সেশন ফি (${newStudent.className})`,
      amount: 3500,
      paidAmount: 0,
      status: 'due',
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      admissions: prev.admissions.map((a) =>
        a.id === id ? { ...a, status: 'approved' } : a
      ),
      students: [newStudent, ...prev.students],
      feeInvoices: [admissionFeeInvoice, ...prev.feeInvoices],
      automationRules: bumpRule(prev.automationRules, 'auto-2'),
      automationLogs: appendLog(
        prev.automationLogs,
        'admission',
        `ভর্তি আবেদন ${targetApp.trackingId} অনুমোদিত। অটো-জেনারেটেড শিক্ষার্থী আইডি ${newStudent.studentId} (রোল ${newStudent.roll}) এবং ৳৩,৫০০ ভর্তি ফি ইনভয়েস তৈরি সম্পন্ন।`,
        `${newStudent.name} (${newStudent.className})`
      ),
    }));

    return { student: newStudent, invoice: admissionFeeInvoice };
  };

  const rejectAdmission: SchoolContextValue['rejectAdmission'] = (id) => {
    const targetApp = state.admissions.find((a) => a.id === id);
    if (!targetApp) return;
    setState((prev) => ({
      ...prev,
      admissions: prev.admissions.map((a) =>
        a.id === id ? { ...a, status: 'rejected' } : a
      ),
      automationLogs: appendLog(
        prev.automationLogs,
        'admission',
        `ভর্তি আবেদন ${targetApp.trackingId} বাতিল করা হয়েছে।`,
        targetApp.applicantName
      ),
    }));
  };

  // 2. Students
  const addStudent: SchoolContextValue['addStudent'] = (studentInput) => {
    const code = classCode(studentInput.className);
    const studentId =
      studentInput.studentId?.trim() ||
      `SB-2026-${code}${String(studentInput.roll).padStart(2, '0')}`;
    const phoneDigits = (studentInput.guardianPhone || '').replace(/\D/g, '');
    const autoPassword =
      studentInput.password?.trim() ||
      (phoneDigits.length >= 6 ? phoneDigits.slice(-6) : '123456');
    const newStudent: Student = {
      ...studentInput,
      gender: studentInput.gender ?? 'boy',
      id: uid('stu'),
      studentId,
      loginId: studentInput.loginId?.trim() || studentId,
      password: autoPassword,
    };
    setState((prev) => ({
      ...prev,
      students: [newStudent, ...prev.students],
      automationLogs: appendLog(
        prev.automationLogs,
        'admission',
        `নতুন শিক্ষার্থী প্রোফাইল ও লগইন আইডি তৈরি হয়েছে (${newStudent.loginId})।`,
        `${newStudent.name} (${newStudent.className})`
      ),
    }));
    return newStudent;
  };

  const updateStudent: SchoolContextValue['updateStudent'] = (id, updates) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
  };

  const deleteStudent: SchoolContextValue['deleteStudent'] = (id) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
    }));
  };

  // 3. Attendance
  const saveAttendance: SchoolContextValue['saveAttendance'] = (
    date,
    className,
    section,
    entries
  ) => {
    const absentIds = Object.entries(entries)
      .filter(([, st]) => st === 'absent')
      .map(([stuId]) => stuId);
    const absentNames = state.students
      .filter((s) => absentIds.includes(s.id))
      .map((s) => `${s.name} (${s.guardianPhone})`);

    setState((prev) => {
      const existingIdx = prev.attendance.findIndex(
        (r) => r.date === date && r.className === className && r.section === section
      );
      const record: AttendanceRecord = {
        id: existingIdx >= 0 ? prev.attendance[existingIdx].id : uid('att'),
        date,
        className,
        section,
        entries,
      };
      const nextAttendance =
        existingIdx >= 0
          ? prev.attendance.map((r, i) => (i === existingIdx ? record : r))
          : [record, ...prev.attendance];

      const smsRule = prev.automationRules.find((r) => r.id === 'auto-1');
      const shouldSendSms = smsRule?.enabled && absentIds.length > 0;

      return {
        ...prev,
        attendance: nextAttendance,
        automationRules: shouldSendSms ? bumpRule(prev.automationRules, 'auto-1') : prev.automationRules,
        automationLogs: appendLog(
          prev.automationLogs,
          'attendance',
          shouldSendSms
            ? `${className} শ্রেণি (শাখা ${section}), তারিখ ${date}-এর হাজিরা সংরক্ষিত। অনুপস্থিত ${absentIds.length} জন শিক্ষার্থীর অভিভাবককে অটো-এসএমএস এলার্ট পাঠানো হয়েছে।`
            : `${className} শ্রেণি (শাখা ${section}), তারিখ ${date}-এর ডিজিটাল হাজিরা সংরক্ষিত হয়েছে (অনুপস্থিত: ${absentIds.length})।`,
          absentNames.length > 0 ? absentNames.join(', ') : `${className} শ্রেণি (${section})`
        ),
      };
    });

    return { absentCount: absentIds.length };
  };

  // 4. Grading & Results
  const saveExamResult: SchoolContextValue['saveExamResult'] = (input) => {
    const computedSubjects = input.subjects.map((sub) => {
      const fullMarks = sub.fullMarks ?? 100;
      const { grade, gpa } = calculateNCTBGrade(sub.marks, fullMarks);
      return {
        name: sub.name,
        marks: sub.marks,
        fullMarks,
        grade,
        gpa,
      };
    });
    const totalMarks = computedSubjects.reduce((sum, s) => sum + s.marks, 0);
    const hasFail = computedSubjects.some((s) => s.grade === 'F');
    const avgGpa =
      computedSubjects.length > 0
        ? computedSubjects.reduce((sum, s) => sum + s.gpa, 0) / computedSubjects.length
        : 0;
    const overall = calculateOverallGradeFromGPA(avgGpa, hasFail);

    const newResult: ExamResult = {
      id: input.id || uid('res'),
      studentId: input.studentId,
      studentName: input.studentName,
      roll: input.roll,
      className: input.className,
      examName: input.examName,
      year: input.year,
      subjects: computedSubjects,
      totalMarks,
      gpa: overall.gpa,
      grade: overall.grade,
      status: input.status,
    };

    setState((prev) => {
      const exists = prev.results.some((r) => r.id === newResult.id);
      const nextResults = exists
        ? prev.results.map((r) => (r.id === newResult.id ? newResult : r))
        : [newResult, ...prev.results];

      return {
        ...prev,
        results: nextResults,
        automationRules: bumpRule(prev.automationRules, 'auto-4'),
        automationLogs: appendLog(
          prev.automationLogs,
          'result',
          `${newResult.examName} (${newResult.year})-এর ফলাফল স্বয়ংক্রিয়ভাবে NCTB গ্রেডিং করা হয়েছে: GPA ${newResult.gpa.toFixed(2)} (${newResult.grade})।`,
          `${newResult.studentName} (${newResult.className}, রোল ${newResult.roll})`
        ),
      };
    });

    return newResult;
  };

  const deleteExamResult: SchoolContextValue['deleteExamResult'] = (id) => {
    setState((prev) => ({
      ...prev,
      results: prev.results.filter((r) => r.id !== id),
    }));
  };

  // 5. Fees & Billing
  const generateMonthlyFees: SchoolContextValue['generateMonthlyFees'] = (
    month,
    amount,
    dueDate
  ) => {
    const activeStudents = state.students.filter((s) => s.status === 'active');
    const existingSet = new Set(
      state.feeInvoices
        .filter((inv) => inv.month === month)
        .map((inv) => inv.studentId)
    );

    const targetDueDate =
      dueDate || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);

    const newInvoices: FeeInvoice[] = activeStudents
      .filter((s) => !existingSet.has(s.studentId))
      .map((s) => ({
        id: uid('fee'),
        receiptNo: '',
        studentId: s.studentId,
        studentName: s.name,
        className: s.className,
        month,
        title: `মাসিক টিউশন ফি - ${month}`,
        amount,
        paidAmount: 0,
        status: 'due',
        dueDate: targetDueDate,
      }));

    if (newInvoices.length > 0) {
      setState((prev) => ({
        ...prev,
        feeInvoices: [...newInvoices, ...prev.feeInvoices],
        automationRules: bumpRule(prev.automationRules, 'auto-3'),
        automationLogs: appendLog(
          prev.automationLogs,
          'fee',
          `${month}-এর জন্য ${newInvoices.length} জন শিক্ষার্থীর মাসিক ফি ইনভয়েস (৳${amount}) ব্যাচ-অটোমেশনে তৈরি হয়েছে।`,
          `${newInvoices.length} জন সক্রিয় শিক্ষার্থী`
        ),
      }));
    }

    return newInvoices.length;
  };

  const recordFeePayment: SchoolContextValue['recordFeePayment'] = (
    invoiceId,
    amount,
    method
  ) => {
    const invoice = state.feeInvoices.find((inv) => inv.id === invoiceId);
    if (!invoice) return null;

    const newPaid = Math.min(invoice.amount, invoice.paidAmount + amount);
    const status: FeeInvoice['status'] =
      newPaid >= invoice.amount ? 'paid' : newPaid > 0 ? 'partial' : 'due';
    const receiptNo =
      invoice.receiptNo ||
      `RCP-2026-${String(state.feeInvoices.filter((i) => i.receiptNo).length + 1).padStart(4, '0')}`;

    const updated: FeeInvoice = {
      ...invoice,
      paidAmount: newPaid,
      status,
      paymentMethod: method,
      paidAt: todayISO(),
      receiptNo,
    };

    setState((prev) => ({
      ...prev,
      feeInvoices: prev.feeInvoices.map((inv) =>
        inv.id === invoiceId ? updated : inv
      ),
      automationLogs: appendLog(
        prev.automationLogs,
        'fee',
        `৳${amount} পেমেন্ট (${method}) গৃহীত হয়েছে। ডিজিটাল রসিদ নং: ${receiptNo}।`,
        `${updated.studentName} (${updated.month})`
      ),
    }));

    return updated;
  };

  // 6. Routine
  const saveRoutineSlot: SchoolContextValue['saveRoutineSlot'] = (slotInput) => {
    const slot: RoutineSlot = {
      ...slotInput,
      id: slotInput.id || uid('rt'),
    };
    setState((prev) => {
      const exists = prev.routineSlots.some((r) => r.id === slot.id);
      return {
        ...prev,
        routineSlots: exists
          ? prev.routineSlots.map((r) => (r.id === slot.id ? slot : r))
          : [...prev.routineSlots, slot],
      };
    });
    return slot;
  };

  const deleteRoutineSlot: SchoolContextValue['deleteRoutineSlot'] = (id) => {
    setState((prev) => ({
      ...prev,
      routineSlots: prev.routineSlots.filter((r) => r.id !== id),
    }));
  };

  // 7. Library
  const addLibraryBook: SchoolContextValue['addLibraryBook'] = (bookInput) => {
    const newBook: LibraryBook = { ...bookInput, id: uid('bk') };
    setState((prev) => ({
      ...prev,
      libraryBooks: [newBook, ...prev.libraryBooks],
    }));
    return newBook;
  };

  const issueBook: SchoolContextValue['issueBook'] = (bookId, studentId, dueDate) => {
    const book = state.libraryBooks.find((b) => b.id === bookId);
    const student = state.students.find(
      (s) => s.studentId === studentId || s.id === studentId
    );
    if (!book || book.availableCopies <= 0 || !student) return null;

    const issue: BookIssue = {
      id: uid('iss'),
      bookId: book.id,
      bookTitle: book.title,
      studentId: student.studentId,
      studentName: student.name,
      issueDate: todayISO(),
      dueDate,
      fine: 0,
    };

    setState((prev) => ({
      ...prev,
      libraryBooks: prev.libraryBooks.map((b) =>
        b.id === book.id ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b
      ),
      bookIssues: [issue, ...prev.bookIssues],
      automationLogs: appendLog(
        prev.automationLogs,
        'library',
        `"${book.title}" বইটি ইস্যু করা হয়েছে (ফেরতের তারিখ: ${dueDate})।`,
        `${student.name} (${student.studentId})`
      ),
    }));

    return issue;
  };

  const returnBook: SchoolContextValue['returnBook'] = (issueId) => {
    const issue = state.bookIssues.find((i) => i.id === issueId);
    if (!issue || issue.returnDate) return null;

    const today = new Date();
    const due = new Date(issue.dueDate);
    const diffDays = Math.max(
      0,
      Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
    );
    const fine = diffDays * 5; // ৳5 per overdue day

    setState((prev) => ({
      ...prev,
      libraryBooks: prev.libraryBooks.map((b) =>
        b.id === issue.bookId
          ? { ...b, availableCopies: Math.min(b.totalCopies, b.availableCopies + 1) }
          : b
      ),
      bookIssues: prev.bookIssues.map((i) =>
        i.id === issueId ? { ...i, returnDate: todayISO(), fine } : i
      ),
      automationRules: fine > 0 ? bumpRule(prev.automationRules, 'auto-5') : prev.automationRules,
      automationLogs: appendLog(
        prev.automationLogs,
        'library',
        fine > 0
          ? `"${issue.bookTitle}" বইটি ${diffDays} দিন বিলম্বে ফেরত এসেছে। অটো-ক্যালকুলেটেড জরিমানা: ৳${fine}।`
          : `"${issue.bookTitle}" বইটি সময়মতো ফেরত গৃহীত হয়েছে।`,
        `${issue.studentName} (${issue.studentId})`
      ),
    }));

    return { fine };
  };

  // 8. CMS & Staff
  const addNotice: SchoolContextValue['addNotice'] = (noticeInput) => {
    const newNotice: Notice = { ...noticeInput, id: uid('not') };
    setState((prev) => ({
      ...prev,
      notices: [newNotice, ...prev.notices],
      automationLogs: appendLog(
        prev.automationLogs,
        'cms',
        `নতুন নোটিশ প্রকাশ করা হয়েছে: "${newNotice.title}"`,
        `ক্যাটাগরি: ${newNotice.category}`
      ),
    }));
    return newNotice;
  };

  const deleteNotice: SchoolContextValue['deleteNotice'] = (id) => {
    setState((prev) => ({
      ...prev,
      notices: prev.notices.filter((n) => n.id !== id),
    }));
  };

  const updateSettings: SchoolContextValue['updateSettings'] = (updates) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...updates,
        stats: updates.stats ? { ...prev.settings.stats, ...updates.stats } : prev.settings.stats,
      },
      automationLogs: appendLog(
        prev.automationLogs,
        'cms',
        'বিদ্যালয়ের মূল সেটিংস ও ওয়েবসাইট তথ্য হালনাগাদ করা হয়েছে।',
        updates.nameBn || prev.settings.nameBn
      ),
    }));
  };

  const addTeacher: SchoolContextValue['addTeacher'] = (teacherInput) => {
    const maxNum = state.teachers.reduce((max, t) => {
      const m = t.loginId?.match(/TCH-(\d+)/i);
      const n = m ? parseInt(m[1], 10) : 0;
      return Math.max(max, n);
    }, state.teachers.length);
    const autoLoginId =
      teacherInput.loginId?.trim() ||
      `TCH-${String(maxNum + 1).padStart(2, '0')}`;
    const autoPassword = teacherInput.password?.trim() || '123456';

    const newTeacher: Teacher = {
      ...teacherInput,
      id: uid('tch'),
      loginId: autoLoginId,
      password: autoPassword,
    };
    setState((prev) => ({
      ...prev,
      teachers: [newTeacher, ...prev.teachers],
      automationLogs: appendLog(
        prev.automationLogs,
        'cms',
        `নতুন শিক্ষক প্রোফাইল ও লগইন আইডি (${newTeacher.loginId}) যুক্ত হয়েছে: ${newTeacher.name} (${newTeacher.designation})।`,
        newTeacher.subject
      ),
    }));
    return newTeacher;
  };

  const deleteTeacher: SchoolContextValue['deleteTeacher'] = (id) => {
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== id),
    }));
  };

  const addEvent: SchoolContextValue['addEvent'] = (eventInput) => {
    const newEvent: EventItem = { ...eventInput, id: uid('evt') };
    setState((prev) => ({
      ...prev,
      events: [newEvent, ...prev.events],
      automationLogs: appendLog(
        prev.automationLogs,
        'cms',
        `নতুন ইভেন্ট যুক্ত হয়েছে: "${newEvent.title}"`,
        newEvent.date
      ),
    }));
    return newEvent;
  };

  const deleteEvent: SchoolContextValue['deleteEvent'] = (id) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== id),
    }));
  };

  // 9. Automation
  const toggleAutomationRule: SchoolContextValue['toggleAutomationRule'] = (id) => {
    setState((prev) => ({
      ...prev,
      automationRules: prev.automationRules.map((r) =>
        r.id === id ? { ...r, enabled: !r.enabled } : r
      ),
    }));
  };

  const runAutomationAction: SchoolContextValue['runAutomationAction'] = (type) => {
    let summary = '';
    let target = 'সিস্টেম অটোমেশন';
    let ruleId = 'auto-1';

    if (type === 'fee') {
      const dueInvoices = state.feeInvoices.filter((i) => i.status !== 'paid');
      summary = `বকেয়া ফি রিমাইন্ডার: ${dueInvoices.length} জন অভিভাবককে স্বয়ংক্রিয় SMS ও ইমেইল রিমাইন্ডার পাঠানো হয়েছে।`;
      target = `${dueInvoices.length}টি বকেয়া ইনভয়েস`;
      ruleId = 'auto-3';
    } else if (type === 'attendance') {
      const lowAtt = state.students.filter((s) => s.attendanceRate < 90);
      summary = `কম উপস্থিতি সতর্কতা: ৯০%-এর নিচে উপস্থিতি থাকা ${lowAtt.length} জন শিক্ষার্থীর অভিভাবককে রিপোর্ট পাঠানো হয়েছে।`;
      target = `${lowAtt.length} জন শিক্ষার্থী`;
      ruleId = 'auto-1';
    } else if (type === 'library') {
      const overdue = state.bookIssues.filter(
        (i) => !i.returnDate && new Date(i.dueDate).getTime() < Date.now()
      );
      summary = `লাইব্রেরি বিলম্ব রিমাইন্ডার: মেয়াদোত্তীর্ণ ${overdue.length}টি বইয়ের জন্য অটো-রিমাইন্ডার পাঠানো হয়েছে।`;
      target = `${overdue.length}টি ইস্যু`;
      ruleId = 'auto-5';
    } else if (type === 'result') {
      const pubCount = state.results.filter((r) => r.status === 'published').length;
      summary = `ফলাফল প্রকাশ নোটিফিকেশন: প্রকাশিত ${pubCount}টি মার্কশিটের লিংক শিক্ষার্থী ও অভিভাবকদের পাঠানো হয়েছে।`;
      target = `${pubCount}টি ফলাফল`;
      ruleId = 'auto-4';
    } else {
      summary = 'সিস্টেম অটোমেশন টাস্ক সফলভাবে সম্পন্ন হয়েছে এবং ডেটা সিঙ্ক করা হয়েছে।';
      ruleId = 'auto-2';
    }

    setState((prev) => ({
      ...prev,
      automationRules: bumpRule(prev.automationRules, ruleId),
      automationLogs: appendLog(prev.automationLogs, type, summary, target),
    }));

    return summary;
  };

  const resetDemoData: SchoolContextValue['resetDemoData'] = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(AUTH_CREDS_KEY);
    setCredentials({ ...DEFAULT_CREDENTIALS });
    setState(getDefaultState());
  };

  const value: SchoolContextValue = {
    ...state,
    authUser,
    login,
    logout,
    changePassword,
    resetUserPassword,
    submitAdmission,
    approveAdmission,
    rejectAdmission,
    addStudent,
    updateStudent,
    deleteStudent,
    saveAttendance,
    saveExamResult,
    deleteExamResult,
    generateMonthlyFees,
    recordFeePayment,
    saveRoutineSlot,
    deleteRoutineSlot,
    addLibraryBook,
    issueBook,
    returnBook,
    addNotice,
    deleteNotice,
    updateSettings,
    addTeacher,
    deleteTeacher,
    addEvent,
    deleteEvent,
    toggleAutomationRule,
    runAutomationAction,
    resetDemoData,
  };

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
};

export function useSchool(): SchoolContextValue {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error('useSchool must be used within a SchoolProvider');
  }
  return ctx;
}
