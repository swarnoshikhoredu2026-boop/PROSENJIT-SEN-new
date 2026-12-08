import React, { useState } from 'react';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  ClipboardCheck,
  Award,
  Wallet,
  CalendarDays,
  IdCard,
  BookOpen,
  Globe,
  Cpu,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ExternalLink,
  ShieldCheck,
  GraduationCap,
  UserCheck,
  Clock,
  KeyRound,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { PortalTab, UserRole } from '../../types/school';
import { useSchool } from '../../context/SchoolContext';
import { AuthenticatedUser } from '../public/PortalLoginModal';

interface PortalLayoutProps {
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
  role: UserRole;
  authUser: AuthenticatedUser | null;
  authToken: string | null;
  hasEnvAdminPassword: boolean;
  onLogout: () => void;
  onBackToWebsite: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: PortalTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  group: 'মূল' | 'একাডেমিক' | 'পরিচালনা';
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'ড্যাশবোর্ড',
    icon: LayoutDashboard,
    roles: ['admin', 'teacher'],
    group: 'মূল',
  },
  {
    id: 'admissions',
    label: 'ভর্তি ব্যবস্থাপনা',
    icon: UserPlus,
    roles: ['admin'],
    group: 'মূল',
  },
  {
    id: 'students',
    label: 'শিক্ষার্থী তালিকা',
    icon: Users,
    roles: ['admin', 'teacher'],
    group: 'একাডেমিক',
  },
  {
    id: 'attendance',
    label: 'ডিজিটাল হাজিরা',
    icon: ClipboardCheck,
    roles: ['admin', 'teacher'],
    group: 'একাডেমিক',
  },
  {
    id: 'grading',
    label: 'পরীক্ষা ও ফলাফল',
    icon: Award,
    roles: ['admin', 'teacher', 'student'],
    group: 'একাডেমিক',
  },
  {
    id: 'routine',
    label: 'ক্লাস রুটিন',
    icon: CalendarDays,
    roles: ['admin', 'teacher', 'student'],
    group: 'একাডেমিক',
  },
  {
    id: 'idcards',
    label: 'আইডি কার্ড',
    icon: IdCard,
    roles: ['admin', 'teacher', 'student'],
    group: 'একাডেমিক',
  },
  {
    id: 'fees',
    label: 'ফি ও বিলিং',
    icon: Wallet,
    roles: ['admin', 'student'],
    group: 'পরিচালনা',
  },
  {
    id: 'library',
    label: 'লাইব্রেরি',
    icon: BookOpen,
    roles: ['admin', 'teacher', 'student'],
    group: 'পরিচালনা',
  },
  {
    id: 'cms',
    label: 'ওয়েবসাইট CMS',
    icon: Globe,
    roles: ['admin'],
    group: 'পরিচালনা',
  },
  {
    id: 'automation',
    label: 'অটোমেশন সেন্টার',
    icon: Cpu,
    roles: ['admin'],
    group: 'পরিচালনা',
  },
];

const ROLE_META: Record<
  UserRole,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  admin: {
    label: 'অ্যাডমিন',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: ShieldCheck,
  },
  teacher: {
    label: 'শিক্ষক',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: GraduationCap,
  },
  student: {
    label: 'শিক্ষার্থী ও অভিভাবক',
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
    icon: UserCheck,
  },
};

export function PortalLayout({
  activeTab,
  onSelectTab,
  role,
  authUser,
  authToken,
  hasEnvAdminPassword,
  onLogout,
  onBackToWebsite,
  children,
}: PortalLayoutProps) {
  const { settings, admissions, automationRules } = useSchool();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));
  const pendingAdmissionsCount = admissions.filter((a) => a.status === 'pending').length;
  const activeAutomationCount = automationRules.filter((r) => r.enabled).length;

  const activeNav = NAV_ITEMS.find((item) => item.id === activeTab);
  const roleMeta = ROLE_META[role];
  const RoleIcon = roleMeta.icon;

  const canChangePassword =
    Boolean(authToken) &&
    ((role === 'admin' && !hasEnvAdminPassword) || role === 'teacher');

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (newPassword.length < 6) {
      setPwError('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwError('নতুন পাসওয়ার্ড দুটি মেলেনি।');
      return;
    }
    if (!authToken) return;

    setPwSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwError(data.error || 'পাসওয়ার্ড পরিবর্তন করা যায়নি।');
        return;
      }
      setPwSuccess('পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch {
      setPwError('সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।');
    } finally {
      setPwSaving(false);
    }
  };

  const renderSidebarContent = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;
    const groups: Array<'মূল' | 'একাডেমিক' | 'পরিচালনা'> = ['মূল', 'একাডেমিক', 'পরিচালনা'];

    return (
      <div className="flex h-full flex-col bg-emerald-950 text-emerald-50">
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 border-b border-emerald-900/80 px-4 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-emerald-950 font-bold shadow-md">
              <GraduationCap className="h-6 w-6" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white leading-snug">
                  {settings.nameBn}
                </div>
                <div className="truncate text-[11px] text-emerald-300/90">
                  স্মার্ট স্কুল ERP পোর্টাল
                </div>
              </div>
            )}
          </div>
          {isMobile ? (
            <button
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-emerald-200 hover:bg-emerald-900 hover:text-white"
              aria-label="মেনু বন্ধ করুন"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="hidden lg:flex rounded-lg p-1.5 text-emerald-300 hover:bg-emerald-900 hover:text-white transition"
              title={collapsed ? 'সাইডবার বড় করুন' : 'সাইডবার ছোট করুন'}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((group) => {
            const groupItems = visibleItems.filter((item) => item.group === group);
            if (groupItems.length === 0) return null;
            return (
              <div key={group}>
                {!isCompact && (
                  <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-emerald-400/80 uppercase">
                    {group}
                  </div>
                )}
                <div className="space-y-1">
                  {groupItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    const badge =
                      item.id === 'admissions' && pendingAdmissionsCount > 0
                        ? pendingAdmissionsCount
                        : item.id === 'automation'
                          ? activeAutomationCount
                          : null;

                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          onSelectTab(item.id);
                          if (isMobile) setMobileOpen(false);
                        }}
                        title={isCompact ? item.label : undefined}
                        className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                          isActive
                            ? 'bg-emerald-800/95 text-white shadow-sm ring-1 ring-amber-400/40'
                            : 'text-emerald-100/80 hover:bg-emerald-900/70 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-amber-300' : 'text-emerald-300/80'
                            }`}
                          />
                          {!isCompact && <span className="truncate">{item.label}</span>}
                        </span>
                        {!isCompact && badge !== null && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              item.id === 'admissions'
                                ? 'bg-amber-400 text-emerald-950'
                                : 'bg-emerald-700 text-emerald-100'
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer Info & Actions */}
        <div className="border-t border-emerald-900/80 p-3 space-y-2">
          {!isCompact && (
            <div className="rounded-xl bg-emerald-900/60 px-3 py-2 text-[11px] text-emerald-200 flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-amber-300 shrink-0" />
              <span className="truncate">{settings.shiftInfo}</span>
            </div>
          )}
          <button
            onClick={onBackToWebsite}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-800/70 hover:bg-emerald-800 px-3 py-2 text-xs font-semibold text-emerald-50 transition"
            title="পাবলিক ওয়েবসাইট দেখুন"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            {!isCompact && <span>পাবলিক ওয়েবসাইট দেখুন</span>}
          </button>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 px-3 py-2 text-xs font-semibold text-rose-200 transition"
            title="লগআউট"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!isCompact && <span>লগআউট</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 sticky top-0 h-screen transition-all duration-200 z-30 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="portal-header no-print sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                aria-label="মেনু খুলুন"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {activeNav?.label ?? 'ড্যাশবোর্ড'}
                </h1>
                <p className="text-xs text-slate-500 truncate hidden sm:block">
                  {settings.nameBn} • শিক্ষাবর্ষ {settings.academicYear} • {settings.shiftInfo}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {/* Authenticated User & Role Badge */}
              {authUser && (
                <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-full px-3 py-1">
                  <span>{authUser.name}</span>
                  <span className="text-slate-400">•</span>
                  <span className="font-latin text-slate-600">{authUser.phone}</span>
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${roleMeta.badgeClass}`}
              >
                <RoleIcon className="h-3.5 w-3.5" />
                {roleMeta.label}
              </span>

              {canChangePassword && (
                <button
                  onClick={() => {
                    setPwError(null);
                    setPwSuccess(null);
                    setPwModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200 transition"
                  title="পাসওয়ার্ড পরিবর্তন"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">পাসওয়ার্ড পরিবর্তন</span>
                </button>
              )}

              <button
                onClick={onBackToWebsite}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                পাবলিক ওয়েবসাইট দেখুন
              </button>

              <button
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition"
                title="লগআউট"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden md:inline">লগআউট</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Change Password Modal */}
      {pwModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-emerald-900 px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-amber-300" />
                <h3 className="font-bold text-sm">পাসওয়ার্ড পরিবর্তন করুন</h3>
              </div>
              <button
                onClick={() => setPwModalOpen(false)}
                className="rounded-lg p-1 text-emerald-200 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleChangePasswordSubmit} className="p-5 space-y-3.5">
              {pwError && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{pwError}</span>
                </div>
              )}
              {pwSuccess && (
                <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{pwSuccess}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  বর্তমান পাসওয়ার্ড *
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  নতুন পাসওয়ার্ড নিশ্চিত করুন *
                </label>
                <input
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  বন্ধ করুন
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="rounded-xl bg-emerald-800 hover:bg-emerald-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  {pwSaving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
