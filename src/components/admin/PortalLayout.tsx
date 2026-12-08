import React, { useState } from 'react';
import {
  Home,
  Users,
  UserPlus,
  ClipboardCheck,
  Award,
  Wallet,
  CalendarDays,
  IdCard,
  BookOpen,
  Megaphone,
  Cpu,
  Menu,
  X,
  LogOut,
  ExternalLink,
  Search,
  MessageCircle,
  Bell,
  Settings,
  GraduationCap,
} from 'lucide-react';
import { PortalTab, UserRole } from '../../types/school';
import { useSchool } from '../../context/SchoolContext';

interface PortalLayoutProps {
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  onLogout: () => void;
  onBackToWebsite: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: PortalTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const MENU_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: Home, roles: ['admin', 'teacher'] },
  { id: 'teachers', label: 'শিক্ষকবৃন্দ', icon: GraduationCap, roles: ['admin'] },
  { id: 'students', label: 'শিক্ষার্থী', icon: Users, roles: ['admin', 'teacher'] },
  { id: 'admissions', label: 'ভর্তি আবেদন', icon: UserPlus, roles: ['admin'] },
  { id: 'routine', label: 'ক্লাস রুটিন', icon: CalendarDays, roles: ['admin', 'teacher', 'student'] },
  { id: 'grading', label: 'পরীক্ষা ও রেজাল্ট', icon: Award, roles: ['admin', 'teacher', 'student'] },
  { id: 'attendance', label: 'উপস্থিতি', icon: ClipboardCheck, roles: ['admin', 'teacher'] },
  { id: 'fees', label: 'ফি ও ফিন্যান্স', icon: Wallet, roles: ['admin', 'student'] },
  { id: 'idcards', label: 'আইডি কার্ড', icon: IdCard, roles: ['admin', 'teacher', 'student'] },
  { id: 'library', label: 'লাইব্রেরি', icon: BookOpen, roles: ['admin', 'teacher', 'student'] },
  { id: 'cms', label: 'নোটিশ ও CMS', icon: Megaphone, roles: ['admin'] },
  { id: 'automation', label: 'অটোমেশন', icon: Cpu, roles: ['admin'] },
];

const ROLE_LABELS: Record<UserRole, { label: string; avatarBg: string; initial: string }> = {
  admin: { label: 'অ্যাডমিন', avatarBg: 'bg-amber-700', initial: 'অ্যা' },
  teacher: { label: 'শিক্ষক', avatarBg: 'bg-emerald-700', initial: 'শি' },
  student: { label: 'শিক্ষার্থী ও অভিভাবক', avatarBg: 'bg-sky-700', initial: 'অ' },
};

export function PortalLayout({
  activeTab,
  onSelectTab,
  role,
  onLogout,
  onBackToWebsite,
  children,
}: PortalLayoutProps) {
  const { settings, admissions, notices, authUser } = useSchool();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');

  const visibleItems = MENU_ITEMS.filter((item) => item.roles.includes(role));
  const pendingAdmissionsCount = admissions.filter((a) => a.status === 'pending').length;
  const notificationCount = pendingAdmissionsCount + Math.min(notices.length, 9);

  const roleInfo = ROLE_LABELS[role];
  const displayName = authUser?.displayName || roleInfo.label;

  const filteredMenu = quickSearch.trim()
    ? visibleItems.filter((item) =>
        item.label.toLowerCase().includes(quickSearch.trim().toLowerCase())
      )
    : visibleItems;

  const handleSelect = (tab: PortalTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-white border-r border-slate-100 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 py-4">
        <button
          onClick={() => handleSelect(visibleItems[0]?.id ?? 'dashboard')}
          className="flex items-center gap-2.5 text-left min-w-0"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#CFCEFF] via-[#C3EBFA] to-[#FAE27C] text-slate-900 shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-bold text-slate-900 leading-tight">
              স্বর্ণশিখর
            </div>
            <div className="truncate text-[10px] font-medium text-slate-400">
              {settings.shiftInfo.split('(')[0].trim()}
            </div>
          </div>
        </button>
        {isMobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="মেনু বন্ধ করুন"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Scrollable Menu */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        {/* MENU Group */}
        <div>
          <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-400">
            মেনু
          </div>
          <div className="space-y-0.5">
            {filteredMenu.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] transition ${
                    isActive
                      ? 'bg-[#EDF9FD] text-slate-900 font-semibold'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        isActive ? 'text-sky-600' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'admissions' && pendingAdmissionsCount > 0 && (
                    <span className="rounded-full bg-[#FAE27C] px-2 py-0.5 text-[10px] font-bold text-slate-800">
                      {pendingAdmissionsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* OTHER Group */}
        <div>
          <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-400">
            অন্যান্য
          </div>
          <div className="space-y-0.5">
            <button
              onClick={onBackToWebsite}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition"
            >
              <ExternalLink className="h-[18px] w-[18px] shrink-0 text-slate-400" />
              <span className="truncate">পাবলিক ওয়েবসাইট</span>
            </button>

            {role === 'admin' && (
              <button
                onClick={() => handleSelect('cms')}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition ${
                  activeTab === 'cms'
                    ? 'bg-[#EDF9FD] text-slate-900 font-semibold'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <Settings
                  className={`h-[18px] w-[18px] shrink-0 ${
                    activeTab === 'cms' ? 'text-sky-600' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">পাসওয়ার্ড ও সেটিংস</span>
              </button>
            )}

            <button
              onClick={onLogout}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
            >
              <LogOut className="h-[18px] w-[18px] shrink-0 text-slate-400" />
              <span className="truncate">লগআউট</span>
            </button>
          </div>
        </div>
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex flex-col w-56 xl:w-60 shrink-0 sticky top-0 h-screen z-30">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[85vw] h-full z-10 shadow-xl">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="portal-header no-print sticky top-0 z-20 bg-[#F7F8FA]/95 backdrop-blur px-4 sm:px-6 py-3.5">
          <div className="flex items-center justify-between gap-3">
            {/* Left: Mobile menu + Rounded Search */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-full bg-white border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                aria-label="মেনু খুলুন"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="relative hidden sm:flex items-center">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="অনুসন্ধান করুন..."
                  className="w-56 md:w-64 rounded-full bg-white border border-slate-200/90 pl-9 pr-4 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-sky-300 focus:outline-none shadow-2xs"
                />
              </div>
            </div>

            {/* Right: Message, Notification Bell with Purple Badge, User Name + Role + Avatar */}
            <div className="flex items-center gap-3 sm:gap-4">
              <button
                onClick={() => handleSelect(role === 'admin' ? 'automation' : 'routine')}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500 hover:text-slate-800 border border-slate-100 shadow-2xs transition"
                title="অটোমেশন ও বার্তা"
                aria-label="বার্তা"
              >
                <MessageCircle className="h-4 w-4" />
              </button>

              <button
                onClick={() => handleSelect(role === 'admin' ? 'admissions' : 'grading')}
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500 hover:text-slate-800 border border-slate-100 shadow-2xs transition"
                title="বিজ্ঞপ্তি"
                aria-label="বিজ্ঞপ্তি"
              >
                <Bell className="h-4 w-4" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[10px] font-bold text-white shadow-xs">
                    {notificationCount}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2.5 pl-1">
                <div className="text-right hidden sm:block leading-tight">
                  <div className="text-xs font-bold text-slate-800">{displayName}</div>
                  <div className="text-[11px] text-slate-400">{roleInfo.label}</div>
                </div>
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs ${roleInfo.avatarBg}`}
                  title={`${displayName} (${roleInfo.label})`}
                >
                  {roleInfo.initial}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 pb-8 pt-1 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
