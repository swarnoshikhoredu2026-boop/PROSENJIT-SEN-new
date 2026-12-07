import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  Phone,
  Mail,
  MapPin,
  Clock,
  Bell,
  Search,
  Pin,
  Calendar,
  BookOpen,
  Users,
  Award,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Menu,
  X,
  LogIn,
  FileText,
  UserPlus,
  Building2,
  Sun,
  Palette,
  HeartHandshake,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import {
  Notice,
  NoticeCategory,
  NOTICE_CATEGORIES,
  PRIMARY_SUBJECTS,
  SCHOOL_CLASSES,
} from '../../types/school';

interface SchoolHomepageProps {
  onOpenAdmission: () => void;
  onOpenResult: () => void;
  onOpenLogin: () => void;
}

const CATEGORY_BADGE_STYLES: Record<NoticeCategory, string> = {
  জরুরি: 'bg-rose-100 text-rose-800 border-rose-200',
  পরীক্ষা: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  ভর্তি: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  ছুটি: 'bg-amber-100 text-amber-800 border-amber-200',
  সাধারণ: 'bg-slate-100 text-slate-700 border-slate-200',
};

const NAV_LINKS = [
  { href: '#home', label: 'হোম' },
  { href: '#about', label: 'পরিচিতি' },
  { href: '#notices', label: 'নোটিশ বোর্ড' },
  { href: '#academics', label: 'একাডেমিক' },
  { href: '#teachers', label: 'শিক্ষকবৃন্দ' },
  { href: '#events', label: 'ইভেন্ট' },
  { href: '#contact', label: 'যোগাযোগ' },
];

export function SchoolHomepage({
  onOpenAdmission,
  onOpenResult,
  onOpenLogin,
}: SchoolHomepageProps) {
  const { settings, notices, teachers, events, students, automationRules } = useSchool();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'সব' | NoticeCategory>('সব');
  const [noticeSearch, setNoticeSearch] = useState('');
  const [activeNotice, setActiveNotice] = useState<Notice | null>(null);

  const activeStudentsCount = students.filter((s) => s.status === 'active').length;
  const activeAutomationCount = automationRules.filter((r) => r.enabled).length;

  const filteredNotices = useMemo(() => {
    const q = noticeSearch.trim().toLowerCase();
    return notices
      .filter((n) => (selectedCategory === 'সব' ? true : n.category === selectedCategory))
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date));
  }, [notices, selectedCategory, noticeSearch]);

  const tickerNotices = useMemo(() => {
    const sorted = [...notices].sort((a, b) => Number(b.pinned) - Number(a.pinned));
    return sorted.slice(0, 6);
  }, [notices]);

  return (
    <div id="home" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Inline marquee animation for breaking notice ticker */}
      <style>{`
        @keyframes schoolTicker {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-school-ticker {
          display: flex;
          width: max-content;
          animation: schoolTicker 36s linear infinite;
        }
        .animate-school-ticker:hover {
          animation-play-state: paused;
        }
      `}</style>

      {/* Top Info Utility Bar */}
      <div className="bg-emerald-950 text-emerald-100 text-xs border-b border-emerald-900 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-amber-400" />
              EIIN: <strong className="font-latin text-white">{settings.eiin}</strong>
            </span>
            <span className="hidden sm:inline text-emerald-700">|</span>
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
              <Sun className="h-3.5 w-3.5" />
              {settings.shiftInfo}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a
              href={`tel:${settings.phone}`}
              className="inline-flex items-center gap-1 hover:text-amber-300 transition"
            >
              <Phone className="h-3.5 w-3.5 text-amber-400" />
              <span>{settings.phone}</span>
            </a>
            <a
              href={`mailto:${settings.email}`}
              className="hidden md:inline-flex items-center gap-1 hover:text-amber-300 transition font-latin"
            >
              <Mail className="h-3.5 w-3.5 text-amber-400" />
              <span>{settings.email}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Sticky Modern Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-18 py-3 gap-4">
            {/* Brand Emblem & Name */}
            <a href="#home" className="flex items-center gap-3 shrink-0 group">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-amber-400 shadow-md shadow-emerald-900/20 ring-2 ring-amber-400/30 group-hover:scale-105 transition">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <div className="text-lg sm:text-xl font-extrabold text-emerald-950 leading-none tracking-tight">
                  {settings.nameBn}
                </div>
                <div className="font-latin text-[11px] font-semibold text-emerald-700 tracking-wide mt-0.5">
                  {settings.nameEn} • স্থাপিত {settings.established}
                </div>
              </div>
            </a>

            {/* Desktop Navigation */}
            <nav className="hidden xl:flex items-center gap-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 transition"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Action Buttons */}
            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenResult}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-100 transition"
              >
                <Award className="h-4 w-4" />
                রেজাল্ট
              </button>
              <button
                type="button"
                onClick={onOpenAdmission}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-2 text-sm font-bold text-white shadow-sm shadow-amber-600/25 hover:from-amber-600 hover:to-amber-700 transition"
              >
                <UserPlus className="h-4 w-4" />
                অনলাইন ভর্তি
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-950 shadow-sm transition"
              >
                <LogIn className="h-4 w-4" />
                পোর্টাল লগইন
              </button>
            </div>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="xl:hidden rounded-xl p-2 text-slate-700 hover:bg-slate-100 transition"
              aria-label="মেনু"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="xl:hidden pb-4 pt-2 border-t border-slate-100 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 md:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAdmission();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2.5 text-sm font-bold text-white"
                >
                  <UserPlus className="h-4 w-4" />
                  অনলাইন ভর্তি
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenResult();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-sm font-bold text-emerald-800"
                >
                  <Award className="h-4 w-4" />
                  রেজাল্ট
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenLogin();
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-900 px-3 py-2.5 text-sm font-bold text-white"
                >
                  <LogIn className="h-4 w-4" />
                  পোর্টাল লগইন
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Live Breaking Notice Ticker */}
      {tickerNotices.length > 0 && (
        <div className="bg-amber-50 border-b border-amber-200/80 overflow-hidden no-print">
          <div className="max-w-7xl mx-auto flex items-center">
            <div className="shrink-0 z-10 bg-amber-600 text-white px-4 py-2 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm">
              <Bell className="h-4 w-4 animate-pulse" />
              সর্বশেষ নোটিশ
            </div>
            <div className="overflow-hidden flex-1 py-2">
              <div className="animate-school-ticker items-center gap-8 px-4">
                {[...tickerNotices, ...tickerNotices].map((notice, idx) => (
                  <button
                    key={`${notice.id}-${idx}`}
                    type="button"
                    onClick={() => setActiveNotice(notice)}
                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 hover:text-emerald-800 transition whitespace-nowrap"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <span className="font-bold text-emerald-900">[{notice.category}]</span>
                    <span>{notice.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Premium Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#065f46] text-white">
        {/* Subtle geometric lattice pattern */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 2px 2px, rgba(251, 191, 36, 0.8) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-300/10 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-white/10 backdrop-blur-sm border border-amber-300/30 px-4 py-1.5 text-xs sm:text-sm font-semibold text-amber-200">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>নার্সারি, কেজি ও ১ম–৫ম শ্রেণি • {settings.shiftInfo}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold leading-[1.18] tracking-tight">
                {settings.nameBn}
                <span className="block text-amber-300 text-2xl sm:text-3xl lg:text-4xl font-bold mt-2">
                  {settings.motto}
                </span>
              </h1>

              <p className="text-emerald-100 text-base sm:text-lg leading-relaxed max-w-2xl">
                একক শিফটে পরিচালিত শিশুবান্ধব ও পূর্ণাঙ্গ অটোমেটেড প্রাথমিক শিক্ষা প্রতিষ্ঠান। ডিজিটাল হাজিরা, তাৎক্ষণিক অভিভাবক SMS, NCTB স্বয়ংক্রিয় মার্কশিট এবং আধুনিক অনলাইন ভর্তি ব্যবস্থাপনার মাধ্যমে নিশ্চিত করছি নিরাপদ ও মানসম্মত শিক্ষা।
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenAdmission}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-6 py-3.5 text-base font-extrabold text-emerald-950 shadow-lg shadow-amber-950/25 hover:from-amber-300 hover:to-amber-400 transition"
                >
                  <UserPlus className="h-5 w-5" />
                  অনলাইন ভর্তি আবেদন ({settings.academicYear})
                </button>
                <button
                  type="button"
                  onClick={onOpenResult}
                  className="inline-flex items-center gap-2 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 px-5 py-3.5 text-base font-bold text-white hover:bg-white/25 transition"
                >
                  <Award className="h-5 w-5 text-amber-300" />
                  পরীক্ষার রেজাল্ট দেখুন
                </button>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-950/60 border border-emerald-400/30 px-5 py-3.5 text-base font-bold text-emerald-100 hover:bg-emerald-950 transition"
                >
                  ডিজিটাল পোর্টাল
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Live KPI Stats Cards */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 hover:bg-white/15 transition">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 mb-3">
                  <Users className="h-5 w-5" />
                </div>
                <div className="text-3xl font-extrabold font-latin">
                  {settings.stats.totalStudents}+
                </div>
                <div className="text-sm font-semibold text-emerald-100 mt-0.5">
                  মোট শিক্ষার্থী
                </div>
                <div className="text-[11px] text-emerald-200/80 mt-1">
                  ডিজিটাল রেজিস্টারে সক্রিয়: {activeStudentsCount} জন (ডেমো)
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 hover:bg-white/15 transition">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-300/20 text-emerald-200 mb-3">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div className="text-3xl font-extrabold font-latin">
                  {teachers.length} / {settings.stats.totalTeachers}
                </div>
                <div className="text-sm font-semibold text-emerald-100 mt-0.5">
                  অভিজ্ঞ শিক্ষকবৃন্দ
                </div>
                <div className="text-[11px] text-emerald-200/80 mt-1">
                  প্রশিক্ষিত ও যত্নশীল শিক্ষকমণ্ডলী
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 hover:bg-white/15 transition">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 mb-3">
                  <Award className="h-5 w-5" />
                </div>
                <div className="text-3xl font-extrabold">
                  {settings.stats.passRate}
                </div>
                <div className="text-sm font-semibold text-emerald-100 mt-0.5">
                  বার্ষিক পাসের হার
                </div>
                <div className="text-[11px] text-emerald-200/80 mt-1">
                  GPA-5 অর্জনকারী: {settings.stats.gpa5Count} জন
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-amber-300/30 p-5 hover:bg-white/15 transition">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/25 text-amber-300 mb-3">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="text-3xl font-extrabold font-latin">
                  {activeAutomationCount}টি
                </div>
                <div className="text-sm font-semibold text-emerald-100 mt-0.5">
                  সক্রিয় অটোমেশন
                </div>
                <div className="text-[11px] text-amber-200 mt-1">
                  ১ শিফট • ১০০% ডিজিটাল পোর্টাল
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Principal's Message & About School Section */}
      <section id="about" className="py-16 sm:py-20 bg-white border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* About & Key Strengths */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-bold text-emerald-800">
                  আমাদের পরিচিতি
                </span>
                <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-slate-900">
                  শিশুর মেধা, নৈতিকতা ও আধুনিক শিক্ষার নির্ভরযোগ্য বিদ্যাপীঠ
                </h2>
                <p className="mt-3 text-slate-600 leading-relaxed">
                  {settings.established} সালে প্রতিষ্ঠিত <strong>{settings.nameBn}</strong> (EIIN:{' '}
                  <span className="font-latin font-semibold">{settings.eiin}</span>) নার্সারি ও কেজি থেকে ৫ম শ্রেণি পর্যন্ত <strong>{settings.shiftInfo}</strong>-এ পরিচালিত। প্রতিটি শিশুর প্রতি ব্যক্তিগত যত্ন, আনন্দময় পাঠদান এবং অভিভাবকদের সাথে স্বচ্ছ ডিজিটাল যোগাযোগ আমাদের মূল শক্তি।
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                    <Sun className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">একক শিফট পরিচালনা</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {settings.shiftInfo} — সকালের সতেজ পরিবেশে মনোযোগী পাঠদান ও সহশিক্ষা কার্যক্রম।
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">সম্পূর্ণ অটোমেটেড ERP</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      অনলাইন ভর্তি, ডিজিটাল হাজিরা, অনুপস্থিতি SMS, অটো ফি বিলিং ও NCTB মার্কশিট।
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-800">
                    <Palette className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">সৃজনশীল ও আনন্দময় শেখা</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      চিত্রাঙ্কন, আবৃত্তি, খুদে বিজ্ঞান মেলা ও শিশুবান্ধব লাইব্রেরির মাধ্যমে প্রতিভা বিকাশ।
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-800">
                    <HeartHandshake className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">নিরাপদ ও সবুজ ক্যাম্পাস</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      সিসিটিভি নিরাপত্তা, স্মার্ট স্টুডেন্ট আইডি কার্ড এবং নিয়মিত অভিভাবক মতবিনিময়।
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Principal's Message Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-gradient-to-br from-emerald-900 to-emerald-950 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
                <div className="absolute top-4 right-6 text-7xl font-serif text-amber-400/15 select-none">
                  “
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-300/30 px-3 py-1 text-xs font-bold text-amber-300">
                  প্রধান শিক্ষকের বাণী
                </div>
                <p className="mt-4 text-emerald-50 text-sm sm:text-base leading-relaxed relative z-10">
                  “{settings.principalMessage}”
                </p>
                <div className="mt-6 pt-5 border-t border-emerald-800 flex items-center gap-4">
                  <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-emerald-950 font-extrabold text-lg shadow-md">
                    {settings.principalName.slice(0, 2)}
                  </div>
                  <div>
                    <div className="font-bold text-white text-base">
                      {settings.principalName}
                    </div>
                    <div className="text-xs text-amber-300 mt-0.5">
                      {settings.principalTitle}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Notice Board Section */}
      <section id="notices" className="py-16 sm:py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-200 px-3.5 py-1 text-xs font-bold text-amber-900">
                <Bell className="h-3.5 w-3.5" />
                ডিজিটাল নোটিশ বোর্ড
              </span>
              <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-slate-900">
                সাম্প্রতিক ঘোষণা ও বিজ্ঞপ্তি
              </h2>
            </div>

            {/* Search Notice */}
            <div className="relative w-full md:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={noticeSearch}
                onChange={(e) => setNoticeSearch(e.target.value)}
                placeholder="নোটিশ খুঁজুন..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap gap-2 mb-6">
            {(['সব', ...NOTICE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                  selectedCategory === cat
                    ? 'bg-emerald-800 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-300 hover:text-emerald-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Notice Cards Grid */}
          {filteredNotices.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
              <FileText className="h-10 w-10 mx-auto text-slate-300 mb-2" />
              এই ক্যাটাগরিতে কোনো নোটিশ পাওয়া যায়নি।
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredNotices.map((notice) => (
                <article
                  key={notice.id}
                  onClick={() => setActiveNotice(notice)}
                  className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-emerald-300 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-bold ${
                          CATEGORY_BADGE_STYLES[notice.category]
                        }`}
                      >
                        {notice.category}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-latin">
                        {notice.pinned && (
                          <span
                            title="পিন করা নোটিশ"
                            className="inline-flex items-center gap-0.5 text-amber-600 font-bengali font-semibold"
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </span>
                        )}
                        <Calendar className="h-3.5 w-3.5" />
                        {notice.date}
                      </div>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-800 transition line-clamp-2">
                      {notice.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                      {notice.content}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700">
                    <span>বিস্তারিত পড়ুন</span>
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition" />
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Academic Programs Section (Nursery–Class 5, Single Shift) */}
      <section id="academics" className="py-16 sm:py-20 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-bold text-emerald-800">
              <BookOpen className="h-3.5 w-3.5" />
              একাডেমিক কার্যক্রম
            </span>
            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-slate-900">
              নার্সারি, কেজি ও প্রাথমিক স্তরের সুপরিকল্পিত পাঠ্যক্রম
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              {settings.shiftInfo} — আধুনিক প্রাথমিক শিক্ষা ও নৈতিক বিকাশের সমন্বয়ে সাজানো আমাদের শ্রেণি ও বিষয়সমূহ।
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Pre-Primary Card */}
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/80 to-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="rounded-xl bg-amber-500 text-white px-3 py-1 text-xs font-bold">
                  প্রাক-প্রাথমিক স্তর
                </span>
                <span className="text-xs font-semibold text-amber-800">নার্সারি ও কেজি</span>
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                আনন্দময় প্রারম্ভিক শিক্ষা (Nursery & KG)
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                খেলার ছলে বর্ণমালা, সংখ্যা জ্ঞান, ছড়া-গান, চিত্রাঙ্কন ও সুন্দর হাতের লেখার মাধ্যমে শিশুদের বিদ্যালয়ভীতি দূর করে শেখার প্রতি ভালোবাসা তৈরি করা হয়।
              </p>
              <ul className="mt-4 space-y-2 text-sm text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" />
                  শিশুবান্ধব শ্রেণিকক্ষ ও সহায়ক শিক্ষা উপকরণ
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" />
                  নিয়মিত চিত্রাঙ্কন, গল্প বলা ও সৃজনশীল চর্চা
                </li>
              </ul>
            </div>

            {/* Primary Card */}
            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="rounded-xl bg-emerald-700 text-white px-3 py-1 text-xs font-bold">
                  প্রাথমিক স্তর
                </span>
                <span className="text-xs font-semibold text-emerald-800">১ম থেকে ৫ম শ্রেণি</span>
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                NCTB ভিত্তিক মজবুত প্রাথমিক শিক্ষা (Class 1–5)
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB) অনুসরণে বাংলা, ইংরেজি, গণিত ও প্রাথমিক বিজ্ঞানের শক্ত ভিত গড়ে তোলা হয়।
              </p>
              <ul className="mt-4 space-y-2 text-sm text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  সাপ্তাহিক মূল্যায়ন ও স্বয়ংক্রিয় ডিজিটাল মার্কশিট
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  খুদে গণিত ও বিজ্ঞান অলিম্পিয়াড প্রস্তুতি
                </li>
              </ul>
            </div>
          </div>

          {/* Classes & Subjects Strip */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  আমাদের শ্রেণিসমূহ (মোট {SCHOOL_CLASSES.length}টি শ্রেণি — ১ শিফট):
                </h4>
                <div className="flex flex-wrap gap-2">
                  {SCHOOL_CLASSES.map((cls) => (
                    <span
                      key={cls}
                      className="rounded-xl bg-white border border-emerald-200 px-3.5 py-1.5 text-sm font-bold text-emerald-900 shadow-xs"
                    >
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  পঠিত প্রধান বিষয়সমূহ:
                </h4>
                <div className="flex flex-wrap gap-2">
                  {PRIMARY_SUBJECTS.map((sub) => (
                    <span
                      key={sub}
                      className="rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Teachers Directory Section */}
      <section id="teachers" className="py-16 sm:py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-200 px-3.5 py-1 text-xs font-bold text-emerald-900">
              <Users className="h-3.5 w-3.5" />
              শিক্ষকমণ্ডলী
            </span>
            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-slate-900">
              আমাদের অভিজ্ঞ ও নিবেদিতপ্রাণ শিক্ষকবৃন্দ
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              শিশুদের মেধা ও মনন বিকাশে সর্বদা সচেষ্ট আমাদের দক্ষ শিক্ষকমণ্ডলী।
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {teachers.map((teacher) => (
              <div
                key={teacher.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-emerald-300 transition"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-900 text-amber-300 font-extrabold text-lg shadow-sm">
                    {teacher.name.slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-base truncate">
                      {teacher.name}
                    </h3>
                    <div className="text-xs font-bold text-emerald-700 mt-0.5">
                      {teacher.designation}
                    </div>
                    <span className="inline-block mt-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      বিষয়: {teacher.subject}
                    </span>
                  </div>
                </div>
                <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <GraduationCap className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{teacher.qualification}</span>
                  </div>
                  <div className="flex items-center gap-2 font-latin">
                    <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{teacher.email}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Upcoming Events & Campus Highlights */}
      <section id="events" className="py-16 sm:py-20 bg-white border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-200 px-3.5 py-1 text-xs font-bold text-amber-900">
                <Calendar className="h-3.5 w-3.5" />
                আসন্ন ইভেন্ট ও কার্যক্রম
              </span>
              <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-slate-900">
                ক্যাম্পাস উৎসব ও সহশিক্ষা কর্মসূচি
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenAdmission}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-900"
            >
              ভর্তি সম্পর্কে জানুন
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {events.map((evt) => (
              <div
                key={evt.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 sm:p-6 flex flex-col sm:flex-row gap-5 hover:border-emerald-300 hover:bg-white hover:shadow-md transition"
              >
                <div className="sm:w-28 shrink-0 rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-white p-3.5 flex flex-col items-center justify-center text-center">
                  <Calendar className="h-5 w-5 text-amber-300 mb-1" />
                  <div className="font-latin text-xs font-bold text-amber-200">
                    {evt.date}
                  </div>
                  <span className="mt-1.5 rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                    {evt.category}
                  </span>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-slate-900">{evt.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {evt.description}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-emerald-600" />
                      {evt.time}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-amber-600" />
                      {evt.location}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact & Footer */}
      <footer
        id="contact"
        className="mt-auto bg-emerald-950 text-emerald-100 pt-14 pb-8 border-t-4 border-amber-500 site-footer"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-emerald-900">
            {/* School Brand */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-emerald-950">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-lg font-extrabold text-white leading-tight">
                    {settings.nameBn}
                  </div>
                  <div className="font-latin text-[11px] text-amber-300">
                    {settings.nameEn}
                  </div>
                </div>
              </div>
              <p className="text-xs text-emerald-200/90 leading-relaxed">
                {settings.motto}। নার্সারি ও কেজি থেকে ৫ম শ্রেণি পর্যন্ত একক শিফটে পরিচালিত একটি আধুনিক ও অটোমেটেড শিক্ষা প্রতিষ্ঠান।
              </p>
              <div className="text-xs text-amber-300 font-semibold">
                EIIN: <span className="font-latin">{settings.eiin}</span> • স্থাপিত: {settings.established}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-sm font-bold text-white mb-3">দ্রুত লিংক</h4>
              <ul className="space-y-2 text-sm text-emerald-200">
                <li>
                  <button
                    type="button"
                    onClick={onOpenAdmission}
                    className="hover:text-amber-300 transition"
                  >
                    অনলাইন ভর্তি আবেদন
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenResult}
                    className="hover:text-amber-300 transition"
                  >
                    পরীক্ষার রেজাল্ট ও মার্কশিট
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="hover:text-amber-300 transition"
                  >
                    শিক্ষক ও অ্যাডমিন পোর্টাল
                  </button>
                </li>
                <li>
                  <a href="#notices" className="hover:text-amber-300 transition">
                    নোটিশ বোর্ড
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h4 className="text-sm font-bold text-white mb-3">যোগাযোগের ঠিকানা</h4>
              <ul className="space-y-2.5 text-xs sm:text-sm text-emerald-200">
                <li className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{settings.address}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>{settings.phone}</span>
                </li>
                <li className="flex items-center gap-2 font-latin">
                  <Mail className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>{settings.email}</span>
                </li>
              </ul>
            </div>

            {/* Office & Shift Hours */}
            <div>
              <h4 className="text-sm font-bold text-white mb-3">ক্লাস ও অফিস সময়সূচি</h4>
              <div className="rounded-xl bg-emerald-900/60 border border-emerald-800 p-4 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-amber-300 font-bold">
                  <Sun className="h-4 w-4" />
                  {settings.shiftInfo}
                </div>
                <div className="text-emerald-100">
                  <strong>কর্মদিবস:</strong> রবিবার থেকে বৃহস্পতিবার
                </div>
                <div className="text-emerald-200">
                  <strong>অফিস সময়:</strong> সকাল ৮:৩০ – দুপুর ২:০০
                </div>
                <div className="text-emerald-300/90">
                  <strong>সাপ্তাহিক ছুটি:</strong> শুক্রবার ও শনিবার
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-emerald-300/80">
            <div>
              © {settings.academicYear} {settings.nameBn}। সর্বস্বত্ব সংরক্ষিত।
            </div>
            <div>
              পূর্ণাঙ্গ অটোমেটেড স্কুল ম্যানেজমেন্ট ও ডিজিটাল পোর্টাল
            </div>
          </div>
        </div>
      </footer>

      {/* Expandable Notice Detail Modal */}
      {activeNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-emerald-900 px-6 py-4 text-white flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-amber-300" />
                <span className="font-bold text-base">নোটিশ বিস্তারিত</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveNotice(null)}
                className="rounded-lg p-1 text-emerald-100 hover:bg-white/10 hover:text-white transition"
                aria-label="বন্ধ করুন"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center rounded-lg border px-3 py-1 text-xs font-bold ${
                    CATEGORY_BADGE_STYLES[activeNotice.category]
                  }`}
                >
                  {activeNotice.category}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-latin">
                  <Calendar className="h-3.5 w-3.5" />
                  প্রকাশের তারিখ: {activeNotice.date}
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 leading-snug">
                {activeNotice.title}
              </h3>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {activeNotice.content}
              </p>
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  আদেশক্রমে, {settings.principalName}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveNotice(null)}
                  className="rounded-xl bg-emerald-800 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-900 transition"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
