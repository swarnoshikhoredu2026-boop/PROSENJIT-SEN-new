import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  GraduationCap,
  Users,
  X,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  LogIn,
} from 'lucide-react';
import { PortalTab, UserRole } from './types/school';
import { useSchool } from './context/SchoolContext';

// Public Website Components (owned by public-ui)
import { SchoolHomepage } from './components/public/SchoolHomepage';
import { OnlineAdmissionModal } from './components/public/OnlineAdmissionModal';
import { PublicResultModal } from './components/public/PublicResultModal';

// Admin & Operations Portal Components (owned by portal-admin)
import { PortalLayout } from './components/admin/PortalLayout';
import { DashboardOverview } from './components/admin/DashboardOverview';
import { TeachersView } from './components/admin/TeachersView';
import { AdmissionsManager } from './components/admin/AdmissionsManager';
import { FeesManager } from './components/admin/FeesManager';
import { LibraryManager } from './components/admin/LibraryManager';
import { AdminCmsPanel } from './components/admin/AdminCmsPanel';
import { AutomationCenter } from './components/admin/AutomationCenter';

// Academic Portal Components (owned by portal-academic)
import { StudentsView } from './components/academic/StudentsView';
import { AttendanceView } from './components/academic/AttendanceView';
import { GradingView } from './components/academic/GradingView';
import { RoutineView } from './components/academic/RoutineView';
import { StudentIdCardsView } from './components/academic/StudentIdCardsView';

const ROLE_TABS: {
  role: UserRole;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    role: 'admin',
    label: 'অ্যাডমিন',
    hint: 'প্রধান শিক্ষক ও অফিস অ্যাডমিন',
    icon: ShieldCheck,
  },
  {
    role: 'teacher',
    label: 'শিক্ষক',
    hint: 'শ্রেণিশিক্ষক ও বিষয়ভিত্তিক শিক্ষক',
    icon: GraduationCap,
  },
  {
    role: 'student',
    label: 'শিক্ষার্থী / অভিভাবক',
    hint: 'রুটিন, ফলাফল ও ফি স্ট্যাটাস',
    icon: Users,
  },
];

export function App() {
  const { settings, authUser, login, logout } = useSchool();
  const [viewMode, setViewMode] = useState<'public' | 'portal'>(() =>
    authUser ? 'portal' : 'public'
  );
  const [activeTab, setActiveTab] = useState<PortalTab>(() =>
    authUser?.role === 'student' ? 'routine' : 'dashboard'
  );

  // Public Modals
  const [admissionOpen, setAdmissionOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  // Real Password Login Form State
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // If session is cleared externally, return to public view
  useEffect(() => {
    if (!authUser && viewMode === 'portal') {
      setViewMode('public');
    }
  }, [authUser, viewMode]);

  const openLoginModal = (prefillRole?: UserRole) => {
    if (authUser && !prefillRole) {
      setActiveTab(authUser.role === 'student' ? 'routine' : 'dashboard');
      setViewMode('portal');
      return;
    }
    setSelectedRole(prefillRole ?? 'admin');
    setUsername('');
    setPassword('');
    setShowPassword(false);
    setLoginError(null);
    setLoginOpen(true);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const result = login(username, password, selectedRole);
    if (!result.ok) {
      setLoginError(result.error || 'লগইন ব্যর্থ হয়েছে।');
      return;
    }
    setActiveTab(selectedRole === 'student' ? 'routine' : 'dashboard');
    setLoginOpen(false);
    setUsername('');
    setPassword('');
    setViewMode('portal');
  };

  const handleLogout = () => {
    logout();
    setViewMode('public');
    setActiveTab('dashboard');
  };

  // Switching role requires real re-authentication (no free bypass)
  const handleChangeRole = (targetRole: UserRole) => {
    if (authUser?.role === targetRole) return;
    logout();
    setViewMode('public');
    openLoginModal(targetRole);
  };

  const renderPortalTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardOverview onNavigate={setActiveTab} />;
      case 'teachers':
        return <TeachersView />;
      case 'admissions':
        return <AdmissionsManager />;
      case 'students':
        return <StudentsView />;
      case 'attendance':
        return <AttendanceView />;
      case 'grading':
        return <GradingView />;
      case 'fees':
        return <FeesManager />;
      case 'routine':
        return <RoutineView />;
      case 'idcards':
        return <StudentIdCardsView />;
      case 'library':
        return <LibraryManager />;
      case 'cms':
        return <AdminCmsPanel />;
      case 'automation':
        return <AutomationCenter />;
      default:
        return <DashboardOverview onNavigate={setActiveTab} />;
    }
  };

  if (viewMode === 'portal' && authUser) {
    return (
      <PortalLayout
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        role={authUser.role}
        onChangeRole={handleChangeRole}
        onLogout={handleLogout}
        onBackToWebsite={() => setViewMode('public')}
      >
        {renderPortalTab()}
      </PortalLayout>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SchoolHomepage
        onOpenAdmission={() => setAdmissionOpen(true)}
        onOpenResult={() => setResultOpen(true)}
        onOpenLogin={() => openLoginModal()}
      />

      <OnlineAdmissionModal
        isOpen={admissionOpen}
        onClose={() => setAdmissionOpen(false)}
      />

      <PublicResultModal
        isOpen={resultOpen}
        onClose={() => setResultOpen(false)}
      />

      {/* Secure Username + Password Portal Login Modal */}
      {loginOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-login-title"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 px-6 py-5 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 border border-amber-300/30 text-amber-300">
                    <Lock className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 id="portal-login-title" className="text-lg font-bold leading-tight">
                      পোর্টাল লগইন
                    </h2>
                    <p className="text-xs text-emerald-100">
                      {settings.nameBn} — সুরক্ষিত প্রবেশাধিকার
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLoginOpen(false)}
                  className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10 hover:text-white transition"
                  aria-label="বন্ধ করুন"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleLoginSubmit} className="p-6 space-y-5">
              {/* Role Selector Tabs */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  আপনার ভূমিকা (Role) নির্বাচন করুন
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {ROLE_TABS.map(({ role, label, icon: Icon }) => {
                    const active = selectedRole === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          setSelectedRole(role);
                          setLoginError(null);
                        }}
                        className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-center transition ${
                          active
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-sm'
                            : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:border-slate-300 hover:bg-slate-100/70'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${
                            active ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        />
                        <span className="text-xs font-semibold leading-tight">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Error Banner */}
              {loginError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{loginError}</span>
                </div>
              )}

              {/* Username Input */}
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  {selectedRole === 'teacher'
                    ? 'শিক্ষক আইডি / ইমেইল'
                    : selectedRole === 'student'
                      ? 'স্টুডেন্ট আইডি'
                      : 'ইউজারনেম'}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (loginError) setLoginError(null);
                    }}
                    placeholder={
                      selectedRole === 'teacher'
                        ? 'শিক্ষক আইডি (যেমন: TCH-01)'
                        : selectedRole === 'student'
                          ? 'স্টুডেন্ট আইডি (যেমন: SB-2026-0501)'
                          : 'ইউজারনেম লিখুন (যেমন: admin)'
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>

              {/* Password Input with Show/Hide Toggle */}
              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  পাসওয়ার্ড
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (loginError) setLoginError(null);
                    }}
                    placeholder="আপনার পাসওয়ার্ড লিখুন"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700 transition"
                    aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition"
              >
                <LogIn className="h-4 w-4" />
                <span>লগইন করুন</span>
              </button>
            </form>

            <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>অনুমোদিত ব্যবহারকারীদের জন্য সংরক্ষিত</span>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="font-medium text-slate-700 hover:text-slate-900"
              >
                বাতিল করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
