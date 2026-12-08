import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  GraduationCap,
  Users,
  X,
  Lock,
  Phone,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  IdCard,
  Loader2,
} from 'lucide-react';
import { UserRole } from '../../types/school';
import { useSchool } from '../../context/SchoolContext';
import { normalizePhone } from '../../utils/phone';

export interface AuthenticatedUser {
  role: UserRole;
  phone: string;
  name: string;
}

interface PortalLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (result: {
    user: AuthenticatedUser;
    token: string | null;
    hasEnvAdminPassword: boolean;
  }) => void;
}

interface AuthStatusResponse {
  adminPhone: string;
  adminConfigured: boolean;
  hasEnvAdminPassword: boolean;
}

export function PortalLoginModal({
  isOpen,
  onClose,
  onAuthenticated,
}: PortalLoginModalProps) {
  const { settings, students } = useSchool();

  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [statusLoading, setStatusLoading] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse>({
    adminPhone: '01823463185',
    adminConfigured: true,
    hasEnvAdminPassword: false,
  });

  // Admin & Teacher credentials state
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Student login state
  const [studentIdInput, setStudentIdInput] = useState('');
  const [guardianPhoneInput, setGuardianPhoneInput] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setErrorMsg(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setStatusLoading(true);

    fetch('/api/auth/status')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('STATUS_ERR'))))
      .then((data: AuthStatusResponse) => {
        if (cancelled) return;
        setAuthStatus(data);
        if (!data.adminConfigured && selectedRole === 'admin') {
          setPhone(data.adminPhone || '01823463185');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMsg('সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
        }
      })
      .finally(() => {
        if (!cancelled) setStatusLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const handleRoleTabChange = (nextRole: UserRole) => {
    setSelectedRole(nextRole);
    setErrorMsg(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    if (nextRole === 'admin' && !authStatus.adminConfigured) {
      setPhone(authStatus.adminPhone || '01823463185');
    } else if (nextRole !== 'admin') {
      setPhone('');
    }
  };

  if (!isOpen) return null;

  const isFirstRunAdminSetup = selectedRole === 'admin' && !authStatus.adminConfigured;

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const normalized = normalizePhone(phone);
    if (normalized.length < 10) {
      setErrorMsg('অনুগ্রহ করে সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।');
      return;
    }

    if (isFirstRunAdminSetup) {
      if (password.length < 6) {
        setErrorMsg('নিরাপত্তার জন্য পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('দুটি পাসওয়ার্ড মেলেনি। অনুগ্রহ করে আবার যাচাই করুন।');
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch('/api/auth/setup-admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: normalized, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'অ্যাডমিন পাসওয়ার্ড সেট করা যায়নি।');
          return;
        }
        onAuthenticated({
          user: data.user,
          token: data.token,
          hasEnvAdminPassword: authStatus.hasEnvAdminPassword,
        });
      } catch {
        setErrorMsg('সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setErrorMsg('অনুগ্রহ করে পাসওয়ার্ড দিন।');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole === 'admin' ? 'admin' : 'teacher',
          phone: normalized,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'ফোন নম্বর অথবা পাসওয়ার্ড সঠিক নয়।');
        return;
      }
      onAuthenticated({
        user: data.user,
        token: data.token,
        hasEnvAdminPassword: authStatus.hasEnvAdminPassword,
      });
    } catch {
      setErrorMsg('লগইন সার্ভারে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const targetId = studentIdInput.trim().toUpperCase();
    const targetPhone = normalizePhone(guardianPhoneInput);

    if (!targetId || targetPhone.length < 10) {
      setErrorMsg('অনুগ্রহ করে সঠিক শিক্ষার্থী আইডি এবং অভিভাবকের ফোন নম্বর দিন।');
      return;
    }

    const matched = students.find(
      (s) =>
        s.studentId.trim().toUpperCase() === targetId &&
        normalizePhone(s.guardianPhone) === targetPhone &&
        s.status === 'active'
    );

    if (!matched) {
      setErrorMsg('শিক্ষার্থী আইডি অথবা অভিভাবকের ফোন নম্বর মেলেনি।');
      return;
    }

    onAuthenticated({
      user: {
        role: 'student',
        phone: targetPhone,
        name: matched.name,
      },
      token: null,
      hasEnvAdminPassword: authStatus.hasEnvAdminPassword,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 border border-amber-300/30 text-amber-300">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold leading-tight">
                  নিরাপদ পোর্টাল লগইন
                </h2>
                <p className="text-xs text-emerald-100">
                  {settings.nameBn} — যাচাইকৃত অ্যাক্সেস
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10 hover:text-white transition"
              aria-label="বন্ধ করুন"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => handleRoleTabChange('admin')}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
              selectedRole === 'admin'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>অ্যাডমিন</span>
          </button>
          <button
            type="button"
            onClick={() => handleRoleTabChange('teacher')}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
              selectedRole === 'teacher'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <GraduationCap className="h-4 w-4 shrink-0" />
            <span>শিক্ষক</span>
          </button>
          <button
            type="button"
            onClick={() => handleRoleTabChange('student')}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
              selectedRole === 'student'
                ? 'bg-teal-700 text-white shadow-sm'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <Users className="h-4 w-4 shrink-0" />
            <span>শিক্ষার্থী</span>
          </button>
        </div>

        <div className="p-6">
          {statusLoading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
              <span>নিরাপত্তা অবস্থা যাচাই করা হচ্ছে...</span>
            </div>
          ) : selectedRole === 'student' ? (
            <form onSubmit={handleStudentSubmit} className="space-y-4">
              <div className="rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-2.5 text-xs text-teal-900">
                শিক্ষার্থী ও অভিভাবক পোর্টালে প্রবেশ করতে শিক্ষার্থীর আইডি ও নিবন্ধিত অভিভাবকের ফোন নম্বর দিন।
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  শিক্ষার্থী আইডি (Student ID) *
                </label>
                <div className="relative">
                  <IdCard className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={studentIdInput}
                    onChange={(e) => setStudentIdInput(e.target.value)}
                    placeholder="যেমন: SB-2026-0501"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm font-latin focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  অভিভাবকের ফোন নম্বর *
                </label>
                <div className="relative">
                  <Phone className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={guardianPhoneInput}
                    onChange={(e) => setGuardianPhoneInput(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm font-latin focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 py-2.5 text-sm font-bold text-white shadow-sm transition"
              >
                শিক্ষার্থী পোর্টালে প্রবেশ করুন
              </button>
            </form>
          ) : (
            <form onSubmit={handleStaffSubmit} className="space-y-4">
              {isFirstRunAdminSetup ? (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-3 text-xs text-amber-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <KeyRound className="h-4 w-4 text-amber-700" />
                    প্রথমবার অ্যাডমিন পাসওয়ার্ড সেট করুন
                  </div>
                  <p className="leading-relaxed text-amber-800">
                    অ্যাডমিন অ্যাকাউন্টের পাসওয়ার্ড এখনো নির্ধারিত হয়নি। নির্ধারিত অ্যাডমিন নম্বর (
                    <span className="font-latin font-bold">{authStatus.adminPhone}</span>) দিয়ে আপনার গোপন পাসওয়ার্ড সেট করুন।
                  </p>
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700">
                  {selectedRole === 'admin'
                    ? 'প্রধান শিক্ষক / অ্যাডমিন পোর্টালে প্রবেশের জন্য নির্ধারিত ফোন নম্বর ও পাসওয়ার্ড দিন।'
                    : 'শ্রেণিশিক্ষক পোর্টালে প্রবেশের জন্য আপনার নিবন্ধিত ফোন নম্বর ও পাসওয়ার্ড দিন।'}
                </div>
              )}

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  ফোন নম্বর *
                </label>
                <div className="relative">
                  <Phone className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={
                      selectedRole === 'admin' ? authStatus.adminPhone : '017XXXXXXXX'
                    }
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm font-latin focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isFirstRunAdminSetup ? 'নতুন পাসওয়ার্ড সেট করুন *' : 'পাসওয়ার্ড *'}
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isFirstRunAdminSetup ? 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড' : 'আপনার পাসওয়ার্ড লিখুন'}
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-10 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label="পাসওয়ার্ড দেখুন"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {isFirstRunAdminSetup && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    পাসওয়ার্ড পুনরায় লিখুন *
                  </label>
                  <div className="relative">
                    <CheckCircle2 className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="একই পাসওয়ার্ড আবার লিখুন"
                      className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {selectedRole === 'teacher' && (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  বিঃদ্রঃ শিক্ষকের লগইন পাসওয়ার্ড সেট করা না থাকলে অ্যাডমিন পোর্টালের{' '}
                  <strong className="text-slate-700">ওয়েবসাইট CMS → শিক্ষকমণ্ডলী</strong> অংশ থেকে পাসওয়ার্ড সেট করতে হবে।
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white shadow-sm transition disabled:opacity-60 ${
                  selectedRole === 'admin'
                    ? 'bg-emerald-800 hover:bg-emerald-900'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {isFirstRunAdminSetup
                    ? 'পাসওয়ার্ড সেট করে পোর্টালে প্রবেশ করুন'
                    : selectedRole === 'admin'
                      ? 'অ্যাডমিন পোর্টালে লগইন করুন'
                      : 'শিক্ষক পোর্টালে লগইন করুন'}
                </span>
              </button>
            </form>
          )}
        </div>

        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>সার্ভার-যাচাইকৃত নিরাপদ সেশন</span>
          <button
            type="button"
            onClick={onClose}
            className="font-medium text-slate-700 hover:text-slate-900"
          >
            বাতিল করুন
          </button>
        </div>
      </div>
    </div>
  );
}
