import React, { useMemo, useState } from 'react';
import {
  Users,
  ClipboardCheck,
  Wallet,
  UserPlus,
  Cpu,
  Zap,
  ArrowRight,
  Bell,
  CheckCircle2,
  TrendingUp,
  Clock,
  BookOpen,
} from 'lucide-react';
import { AutomationLogType, PortalTab, SCHOOL_CLASSES } from '../../types/school';
import { useSchool } from '../../context/SchoolContext';

interface DashboardOverviewProps {
  onNavigate: (tab: PortalTab) => void;
  authToken: string | null;
}

const LOG_TYPE_LABELS: Record<AutomationLogType, { label: string; badge: string }> = {
  admission: { label: 'ভর্তি', badge: 'bg-blue-100 text-blue-800' },
  attendance: { label: 'হাজিরা', badge: 'bg-emerald-100 text-emerald-800' },
  fee: { label: 'ফি ও বিলিং', badge: 'bg-amber-100 text-amber-800' },
  result: { label: 'ফলাফল', badge: 'bg-purple-100 text-purple-800' },
  library: { label: 'লাইব্রেরি', badge: 'bg-teal-100 text-teal-800' },
  cms: { label: 'ওয়েবসাইট CMS', badge: 'bg-slate-100 text-slate-700' },
};

export function DashboardOverview({ onNavigate, authToken }: DashboardOverviewProps) {
  const {
    settings,
    students,
    attendance,
    feeInvoices,
    admissions,
    automationRules,
    automationLogs,
    bookIssues,
    runAutomationAction,
    appendSystemLog,
  } = useSchool();

  const [actionToast, setActionToast] = useState<string | null>(null);
  const [runningQuickAction, setRunningQuickAction] = useState<AutomationLogType | null>(null);

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'active'),
    [students]
  );

  const attendancePct = useMemo(() => {
    if (attendance.length > 0) {
      const latestDate = attendance[0].date;
      const latestRecords = attendance.filter((r) => r.date === latestDate);
      let total = 0;
      let presentOrLate = 0;
      latestRecords.forEach((rec) => {
        Object.values(rec.entries).forEach((st) => {
          total += 1;
          if (st === 'present' || st === 'late') presentOrLate += 1;
        });
      });
      if (total > 0) return Math.round((presentOrLate / total) * 100);
    }
    if (activeStudents.length === 0) return 0;
    const avg =
      activeStudents.reduce((acc, s) => acc + s.attendanceRate, 0) / activeStudents.length;
    return Math.round(avg);
  }, [attendance, activeStudents]);

  const feeStats = useMemo(() => {
    const totalBilled = feeInvoices.reduce((s, inv) => s + inv.amount, 0);
    const totalCollected = feeInvoices.reduce((s, inv) => s + inv.paidAmount, 0);
    const totalDue = Math.max(0, totalBilled - totalCollected);
    const rate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;
    const paidCount = feeInvoices.filter((i) => i.status === 'paid').length;
    const partialCount = feeInvoices.filter((i) => i.status === 'partial').length;
    const dueCount = feeInvoices.filter((i) => i.status === 'due').length;
    return { totalBilled, totalCollected, totalDue, rate, paidCount, partialCount, dueCount };
  }, [feeInvoices]);

  const pendingAdmissions = useMemo(
    () => admissions.filter((a) => a.status === 'pending').length,
    [admissions]
  );

  const activeRulesCount = useMemo(
    () => automationRules.filter((r) => r.enabled).length,
    [automationRules]
  );

  const classDistribution = useMemo(() => {
    const counts = SCHOOL_CLASSES.map((cls) => ({
      className: cls,
      count: activeStudents.filter((s) => s.className === cls).length,
    }));
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return { counts, maxCount };
  }, [activeStudents]);

  const overdueBooksCount = useMemo(
    () =>
      bookIssues.filter(
        (i) => !i.returnDate && new Date(i.dueDate).getTime() < Date.now()
      ).length,
    [bookIssues]
  );

  const handleQuickAction = async (type: AutomationLogType) => {
    setRunningQuickAction(type);
    try {
      const result = runAutomationAction(type);
      const messages = [result.summary];

      if (authToken && result.absenceRecipients && result.absenceRecipients.length > 0) {
        try {
          const res = await fetch('/api/automation/send-absence-emails', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              schoolName: settings.nameBn,
              date: result.absenceDate,
              recipients: result.absenceRecipients,
            }),
          });
          const data = await res.json();
          if (res.ok) {
            const msg = data.smtpConfigured
              ? `${data.sentCount} জন অভিভাবককে অনুপস্থিতি ইমেইল পাঠানো হয়েছে।`
              : `SMTP কনফিগার না থাকায় ${data.queuedCount}টি ইমেইল আউটবক্সে সংরক্ষিত হয়েছে।`;
            messages.push(msg);
            appendSystemLog(
              'attendance',
              msg,
              result.absenceRecipients.map((r) => r.guardianEmail).join(', ')
            );
          }
        } catch {
          messages.push('অনুপস্থিতি ইমেইল পাঠাতে সংযোগ ব্যর্থ।');
        }
      }

      if (authToken && result.feeRecipients && result.feeRecipients.length > 0) {
        try {
          const res = await fetch('/api/automation/send-fee-reminders', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              schoolName: settings.nameBn,
              recipients: result.feeRecipients,
            }),
          });
          const data = await res.json();
          if (res.ok) {
            const msg = data.smtpConfigured
              ? `${data.sentCount} জন অভিভাবককে বকেয়া ফি ইমেইল পাঠানো হয়েছে।`
              : `SMTP কনফিগার না থাকায় ${data.queuedCount}টি ফি ইমেইল আউটবক্সে সংরক্ষিত হয়েছে।`;
            messages.push(msg);
            appendSystemLog(
              'fee',
              msg,
              result.feeRecipients.map((r) => r.guardianEmail).join(', ')
            );
          }
        } catch {
          messages.push('ফি রিমাইন্ডার ইমেইল পাঠাতে সংযোগ ব্যর্থ।');
        }
      }

      setActionToast(messages.join(' '));
    } finally {
      setRunningQuickAction(null);
    }
  };

  // SVG Donut calculation for fee collection
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - feeStats.rate / 100);

  return (
    <div className="space-y-6">
      {/* Welcome Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-amber-200 mb-2">
              <Clock className="h-3.5 w-3.5" />
              {settings.shiftInfo} • শিক্ষাবর্ষ {settings.academicYear}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold leading-snug">
              স্বাগতম, {settings.nameBn} — ম্যানেজমেন্ট ড্যাশবোর্ড
            </h2>
            <p className="text-sm text-emerald-100/90 mt-1">
              নার্সারি থেকে ৫ম শ্রেণি পর্যন্ত সকল একাডেমিক, ভর্তি, ফি, লাইব্রেরি ও অটোমেশন কার্যক্রম এক নজরে।
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('admissions')}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2.5 text-sm font-bold text-emerald-950 transition shadow-sm"
            >
              <UserPlus className="h-4 w-4" />
              ভর্তি আবেদন ({pendingAdmissions})
            </button>
            <button
              onClick={() => onNavigate('automation')}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition"
            >
              <Cpu className="h-4 w-4 text-amber-300" />
              অটোমেশন সেন্টার
            </button>
          </div>
        </div>
      </div>

      {/* Action Feedback Toast */}
      {actionToast && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span className="font-medium">{actionToast}</span>
          </div>
          <button
            onClick={() => setActionToast(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline shrink-0"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <button
          onClick={() => onNavigate('students')}
          className="text-left rounded-2xl bg-white p-5 border border-slate-200 shadow-sm hover:border-emerald-400 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">মোট শিক্ষার্থী</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{activeStudents.length} জন</div>
          <div className="mt-1 text-xs text-emerald-700 font-medium">
            নার্সারি – ৫ম শ্রেণি (সক্রিয়)
          </div>
        </button>

        <button
          onClick={() => onNavigate('attendance')}
          className="text-left rounded-2xl bg-white p-5 border border-slate-200 shadow-sm hover:border-teal-400 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">আজকের উপস্থিতি</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
              <ClipboardCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{attendancePct}%</div>
          <div className="mt-1 text-xs text-teal-700 font-medium">
            ডিজিটাল হাজিরা সিঙ্কড
          </div>
        </button>

        <button
          onClick={() => onNavigate('fees')}
          className="text-left rounded-2xl bg-white p-5 border border-slate-200 shadow-sm hover:border-amber-400 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">আদায় ও বকেয়া ফি</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ৳{feeStats.totalCollected.toLocaleString('bn-BD')}
          </div>
          <div className="mt-1 text-xs text-rose-600 font-medium">
            বকেয়া: ৳{feeStats.totalDue.toLocaleString('bn-BD')}
          </div>
        </button>

        <button
          onClick={() => onNavigate('admissions')}
          className="text-left rounded-2xl bg-white p-5 border border-slate-200 shadow-sm hover:border-blue-400 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">পেন্ডিং ভর্তি আবেদন</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <UserPlus className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{pendingAdmissions} টি</div>
          <div className="mt-1 text-xs text-blue-700 font-medium">
            এক ক্লিকে অটো-ভর্তি প্রস্তুত
          </div>
        </button>

        <button
          onClick={() => onNavigate('automation')}
          className="text-left rounded-2xl bg-white p-5 border border-slate-200 shadow-sm hover:border-purple-400 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">সক্রিয় অটোমেশন</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
              <Cpu className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {activeRulesCount}/{automationRules.length}
          </div>
          <div className="mt-1 text-xs text-purple-700 font-medium">
            স্বয়ংক্রিয় ওয়ার্কফ্লো চালু
          </div>
        </button>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class-wise Student Distribution */}
        <div className="lg:col-span-2 rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-700" />
                শ্রেণিভিত্তিক শিক্ষার্থী বিন্যাস (নার্সারি – ৫ম শ্রেণি)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                মোট ৭টি শ্রেণিতে সক্রিয় শিক্ষার্থীর সংখ্যা
              </p>
            </div>
            <button
              onClick={() => onNavigate('students')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1"
            >
              সব দেখুন <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3.5">
            {classDistribution.counts.map((item) => {
              const widthPct = Math.max(8, Math.round((item.count / classDistribution.maxCount) * 100));
              return (
                <div key={item.className} className="flex items-center gap-3">
                  <div className="w-24 shrink-0 text-xs sm:text-sm font-semibold text-slate-700">
                    {item.className}
                  </div>
                  <div className="flex-1 h-7 rounded-lg bg-slate-100 overflow-hidden p-1">
                    <div
                      className="h-full rounded-md bg-gradient-to-r from-emerald-600 to-teal-500 transition-all duration-500 flex items-center justify-end pr-2"
                      style={{ width: `${item.count === 0 ? 0 : widthPct}%` }}
                    >
                      {item.count > 0 && (
                        <span className="text-[11px] font-bold text-white">{item.count}</span>
                      )}
                    </div>
                  </div>
                  <div className="w-12 text-right text-xs font-semibold text-slate-600">
                    {item.count} জন
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fee Collection Rate SVG Donut */}
        <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">ফি আদায়ের হার</h3>
            <p className="text-xs text-slate-500 mt-0.5">মোট বিল ও পরিশোধের অনুপাত</p>
          </div>

          <div className="my-4 flex items-center justify-center">
            <div className="relative h-36 w-36">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="12"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900">{feeStats.rate}%</span>
                <span className="text-[11px] text-slate-500">আদায় সম্পন্ন</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center border-t border-slate-100 pt-4">
            <div className="rounded-xl bg-emerald-50 p-2">
              <div className="text-sm font-bold text-emerald-800">{feeStats.paidCount}</div>
              <div className="text-[11px] text-emerald-700">পরিশোধিত</div>
            </div>
            <div className="rounded-xl bg-amber-50 p-2">
              <div className="text-sm font-bold text-amber-800">{feeStats.partialCount}</div>
              <div className="text-[11px] text-amber-700">আংশিক</div>
            </div>
            <div className="rounded-xl bg-rose-50 p-2">
              <div className="text-sm font-bold text-rose-800">{feeStats.dueCount}</div>
              <div className="text-[11px] text-rose-700">বকেয়া</div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Automation Triggers + Recent Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Automation Actions */}
        <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" />
              কুইক অটোমেশন অ্যাকশন
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            এক ক্লিকে স্বয়ংক্রিয় রিমাইন্ডার ও নোটিফিকেশন চালান।
          </p>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={runningQuickAction !== null}
              onClick={() => handleQuickAction('fee')}
              className="w-full flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 disabled:opacity-60 px-4 py-3 text-left transition"
            >
              <div>
                <div className="text-sm font-bold text-amber-950">
                  {runningQuickAction === 'fee'
                    ? 'মাসিক ফি ও ইমেইল প্রসেস হচ্ছে...'
                    : 'মাসিক ফি তৈরি ও বকেয়া রিমাইন্ডার'}
                </div>
                <div className="text-xs text-amber-800/80">
                  {feeStats.dueCount + feeStats.partialCount}টি বকেয়া ইনভয়েসে অটো-ইমেইল ও বিলিং
                </div>
              </div>
              <Bell className="h-4 w-4 text-amber-700 shrink-0" />
            </button>

            <button
              type="button"
              disabled={runningQuickAction !== null}
              onClick={() => handleQuickAction('attendance')}
              className="w-full flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 disabled:opacity-60 px-4 py-3 text-left transition"
            >
              <div>
                <div className="text-sm font-bold text-emerald-950">
                  {runningQuickAction === 'attendance'
                    ? 'উপস্থিতি আপডেট ও ইমেইল পাঠানো হচ্ছে...'
                    : 'উপস্থিতির হার আপডেট ও অনুপস্থিতি ইমেইল'}
                </div>
                <div className="text-xs text-emerald-800/80">
                  হাজিরার হার পুনঃহিসাব ও অভিভাবককে অটো-ইমেইল
                </div>
              </div>
              <ClipboardCheck className="h-4 w-4 text-emerald-700 shrink-0" />
            </button>

            <button
              type="button"
              disabled={runningQuickAction !== null}
              onClick={() => handleQuickAction('library')}
              className="w-full flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 hover:bg-teal-100/80 disabled:opacity-60 px-4 py-3 text-left transition"
            >
              <div>
                <div className="text-sm font-bold text-teal-950">
                  {runningQuickAction === 'library'
                    ? 'জরিমানা হিসাব হচ্ছে...'
                    : 'লাইব্রেরি বিলম্ব জরিমানা হিসাব'}
                </div>
                <div className="text-xs text-teal-800/80">
                  মেয়াদোত্তীর্ণ {overdueBooksCount}টি বইয়ে ৳৫/দিন হারে জরিমানা
                </div>
              </div>
              <BookOpen className="h-4 w-4 text-teal-700 shrink-0" />
            </button>

            <button
              type="button"
              disabled={runningQuickAction !== null}
              onClick={() => handleQuickAction('result')}
              className="w-full flex items-center justify-between rounded-xl border border-purple-200 bg-purple-50/70 hover:bg-purple-100/80 disabled:opacity-60 px-4 py-3 text-left transition"
            >
              <div>
                <div className="text-sm font-bold text-purple-950">
                  {runningQuickAction === 'result'
                    ? 'ড্রাফট ফলাফল প্রকাশ হচ্ছে...'
                    : 'ড্রাফট ফলাফল যাচাই ও প্রকাশ'}
                </div>
                <div className="text-xs text-purple-800/80">
                  NCTB গ্রেড যাচাইসহ ড্রাফট ফলাফল প্রকাশ করুন
                </div>
              </div>
              <Zap className="h-4 w-4 text-purple-700 shrink-0" />
            </button>
          </div>
        </div>

        {/* Recent Automation Activity Feed */}
        <div className="lg:col-span-2 rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                সাম্প্রতিক অটোমেশন লগ (Recent Automation Activity)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                সিস্টেমে স্বয়ংক্রিয়ভাবে সম্পন্ন হওয়া সর্বশেষ কার্যক্রম
              </p>
            </div>
            <button
              onClick={() => onNavigate('automation')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1"
            >
              সব লগ দেখুন <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {automationLogs.slice(0, 6).map((log) => {
              const meta = LOG_TYPE_LABELS[log.type];
              return (
                <div
                  key={log.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-semibold text-slate-700 truncate">
                        {log.target}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-snug">{log.message}</p>
                  </div>
                  <span className="text-[11px] text-slate-400 font-latin shrink-0">
                    {log.timestamp}
                  </span>
                </div>
              );
            })}
            {automationLogs.length === 0 && (
              <div className="py-8 text-center text-sm text-slate-500">
                এখনো কোনো অটোমেশন লগ তৈরি হয়নি।
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
