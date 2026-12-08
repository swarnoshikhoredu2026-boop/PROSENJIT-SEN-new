import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Cpu,
  Zap,
  Play,
  RotateCcw,
  Search,
  CheckCircle2,
  Clock,
  Activity,
  AlertTriangle,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { AutomationLogType, EmailOutboxEntry } from '../../types/school';
import { AutomationActionResult, useSchool } from '../../context/SchoolContext';

interface AutomationCenterProps {
  authToken: string | null;
}

const LOG_TYPE_META: Record<AutomationLogType, { label: string; badge: string }> = {
  admission: { label: 'ভর্তি অটোমেশন', badge: 'bg-blue-100 text-blue-800' },
  attendance: { label: 'হাজিরা ও ইমেইল', badge: 'bg-emerald-100 text-emerald-800' },
  fee: { label: 'ফি ও বিলিং', badge: 'bg-amber-100 text-amber-800' },
  result: { label: 'ফলাফল ও GPA', badge: 'bg-purple-100 text-purple-800' },
  library: { label: 'লাইব্রেরি জরিমানা', badge: 'bg-teal-100 text-teal-800' },
  cms: { label: 'ওয়েবসাইট CMS', badge: 'bg-slate-100 text-slate-700' },
};

const MANUAL_TRIGGERS: {
  type: AutomationLogType;
  title: string;
  desc: string;
  color: string;
}[] = [
  {
    type: 'fee',
    title: 'মাসিক ফি তৈরি ও ইমেইল রিমাইন্ডার',
    desc: 'চলতি মাসের ইনভয়েস তৈরি ও বকেয়া অভিভাবকদের ইমেইল',
    color: 'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-950',
  },
  {
    type: 'attendance',
    title: 'উপস্থিতির হার আপডেট ও অনুপস্থিতি ইমেইল',
    desc: 'সকল শিক্ষার্থীর হার পুনঃহিসাব ও অনুপস্থিত অভিভাবককে ইমেইল',
    color: 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-950',
  },
  {
    type: 'result',
    title: 'ড্রাফট ফলাফল যাচাই ও প্রকাশ',
    desc: 'NCTB গ্রেড পুনঃযাচাই করে ড্রাফট ফলাফল প্রকাশ',
    color: 'border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-950',
  },
  {
    type: 'library',
    title: 'লাইব্রেরি বিলম্ব জরিমানা হিসাব',
    desc: 'মেয়াদোত্তীর্ণ বইয়ে ৳৫/দিন হারে লাইভ জরিমানা আপডেট',
    color: 'border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-950',
  },
  {
    type: 'admission',
    title: 'অনুমোদিত ভর্তি ইনভয়েস সিঙ্ক',
    desc: 'বাকি থাকা অনুমোদিত শিক্ষার্থীদের ভর্তি ফি ইনভয়েস তৈরি',
    color: 'border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-950',
  },
];

export function AutomationCenter({ authToken }: AutomationCenterProps) {
  const {
    settings,
    automationRules,
    automationLogs,
    toggleAutomationRule,
    runAutomationAction,
    runAllActiveAutomations,
    appendSystemLog,
    resetDemoData,
  } = useSchool();

  const [typeFilter, setTypeFilter] = useState<'all' | AutomationLogType>('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [runningType, setRunningType] = useState<AutomationLogType | 'all' | null>(null);

  const [smtpConfigured, setSmtpConfigured] = useState<boolean | null>(null);
  const [fromAddress, setFromAddress] = useState<string>('');
  const [emailOutbox, setEmailOutbox] = useState<EmailOutboxEntry[]>([]);
  const [loadingEmailStatus, setLoadingEmailStatus] = useState(false);

  const refreshEmailStatus = useCallback(async () => {
    if (!authToken) return;
    setLoadingEmailStatus(true);
    try {
      const res = await fetch('/api/automation/email-status', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSmtpConfigured(Boolean(data.configured));
        setFromAddress(data.fromAddress || '');
        setEmailOutbox(Array.isArray(data.outbox) ? data.outbox : []);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingEmailStatus(false);
    }
  }, [authToken]);

  useEffect(() => {
    refreshEmailStatus();
  }, [refreshEmailStatus]);

  const enabledCount = useMemo(
    () => automationRules.filter((r) => r.enabled).length,
    [automationRules]
  );

  const totalRuns = useMemo(
    () => automationRules.reduce((sum, r) => sum + r.runCount, 0),
    [automationRules]
  );

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return automationLogs.filter((log) => {
      if (typeFilter !== 'all' && log.type !== typeFilter) return false;
      if (!q) return true;
      return (
        log.message.toLowerCase().includes(q) ||
        log.target.toLowerCase().includes(q) ||
        log.timestamp.toLowerCase().includes(q)
      );
    });
  }, [automationLogs, typeFilter, search]);

  const dispatchEmailsFromResult = async (result: AutomationActionResult): Promise<string[]> => {
    const notes: string[] = [];
    if (!authToken) return notes;

    if (result.absenceRecipients && result.absenceRecipients.length > 0) {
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
            ? `অনুপস্থিতি অটো-ইমেইল: ${data.sentCount} জন অভিভাবককে পাঠানো হয়েছে${data.failedCount > 0 ? ` (${data.failedCount}টি ব্যর্থ)` : ''}।`
            : `SMTP কনফিগার না থাকায় ${data.queuedCount}টি অনুপস্থিতি ইমেইল আউটবক্সে সংরক্ষিত হয়েছে।`;
          notes.push(msg);
          appendSystemLog(
            'attendance',
            msg,
            result.absenceRecipients.map((r) => r.guardianEmail).join(', ')
          );
        } else {
          notes.push(data.error || 'অনুপস্থিতি ইমেইল পাঠাতে ব্যর্থ।');
        }
      } catch {
        notes.push('অনুপস্থিতি ইমেইল সার্ভারে সংযোগ ব্যর্থ।');
      }
    }

    if (result.feeRecipients && result.feeRecipients.length > 0) {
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
            ? `ফি রিমাইন্ডার অটো-ইমেইল: ${data.sentCount} জন অভিভাবককে পাঠানো হয়েছে${data.failedCount > 0 ? ` (${data.failedCount}টি ব্যর্থ)` : ''}।`
            : `SMTP কনফিগার না থাকায় ${data.queuedCount}টি ফি রিমাইন্ডার ইমেইল আউটবক্সে সংরক্ষিত হয়েছে।`;
          notes.push(msg);
          appendSystemLog(
            'fee',
            msg,
            result.feeRecipients.map((r) => r.guardianEmail).join(', ')
          );
        } else {
          notes.push(data.error || 'ফি রিমাইন্ডার ইমেইল পাঠাতে ব্যর্থ।');
        }
      } catch {
        notes.push('ফি রিমাইন্ডার ইমেইল সার্ভারে সংযোগ ব্যর্থ।');
      }
    }

    if (notes.length > 0) {
      await refreshEmailStatus();
    }

    return notes;
  };

  const handleManualRun = async (type: AutomationLogType) => {
    setRunningType(type);
    try {
      const result = runAutomationAction(type);
      const emailNotes = await dispatchEmailsFromResult(result);
      setToast([result.summary, ...emailNotes].join(' '));
    } finally {
      setRunningType(null);
    }
  };

  const handleRunAll = async () => {
    setRunningType('all');
    try {
      const result = runAllActiveAutomations();
      const emailNotes = await dispatchEmailsFromResult(result);
      setToast([result.summary, ...emailNotes].join(' '));
    } finally {
      setRunningType(null);
    }
  };

  const handleConfirmReset = () => {
    resetDemoData();
    setConfirmReset(false);
    setToast('সকল ডেমো ডেটা সফলভাবে প্রাথমিক অবস্থায় রিসেট করা হয়েছে।');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/30 px-3 py-1 text-xs font-bold text-amber-200">
                <Cpu className="h-3.5 w-3.5" />
                ফুল অটোমেশন সেন্টার (School Automation Engine)
              </div>
              {smtpConfigured !== null && (
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
                    smtpConfigured
                      ? 'bg-emerald-400/20 border-emerald-300/30 text-emerald-100'
                      : 'bg-amber-500/20 border-amber-300/30 text-amber-100'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  {smtpConfigured
                    ? `লাইভ SMTP সক্রিয় (${fromAddress})`
                    : 'আউটবক্স মোড — আসল ইমেইলের জন্য Secrets-এ SMTP যোগ করুন'}
                </div>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold">
              স্বয়ংক্রিয় স্কুল অপারেশন, ইমেইল ও অডিট লগ
            </h2>
            <p className="text-sm text-emerald-100/90 mt-1">
              ভর্তি ইনভয়েস, অনুপস্থিতি অটো-ইমেইল, মাসিক ফি বিলিং, ড্রাফট ফলাফল প্রকাশ এবং লাইব্রেরি জরিমানা — সবকিছু আসল ডেটার সাথে যুক্ত।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-center">
              <div className="text-xl font-bold text-amber-300">
                {enabledCount}/{automationRules.length}
              </div>
              <div className="text-[11px] text-emerald-100">সক্রিয় নিয়ম</div>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-center">
              <div className="text-xl font-bold text-white">{totalRuns}</div>
              <div className="text-[11px] text-emerald-100">মোট অটো-রান</div>
            </div>
            <button
              type="button"
              disabled={runningType !== null}
              onClick={handleRunAll}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-950 transition shadow-sm"
            >
              <Play className="h-4 w-4" />
              {runningType === 'all' ? 'চালানো হচ্ছে...' : 'সব সক্রিয় অটোমেশন চালান'}
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Toast */}
      {toast && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span className="font-medium leading-relaxed">{toast}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline shrink-0"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      {/* Workflow Toggles Grid */}
      <div>
        <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Activity className="h-4 w-4 text-emerald-700" />
          স্বয়ংক্রিয় ওয়ার্কফ্লো নিয়মসমূহ (টগল করলে সরাসরি সিস্টেমের কাজে প্রভাব পড়বে)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {automationRules.map((rule) => (
            <div
              key={rule.id}
              className={`rounded-2xl bg-white p-5 border shadow-sm transition flex flex-col justify-between gap-4 ${
                rule.enabled ? 'border-emerald-200' : 'border-slate-200 opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold mb-2 ${
                      rule.enabled
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {rule.enabled ? 'সক্রিয় (Active)' : 'নিষ্ক্রিয় (Paused)'}
                  </span>
                  <h4 className="font-bold text-slate-900 text-sm">{rule.name}</h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {rule.description}
                  </p>
                </div>

                {/* Toggle Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={rule.enabled}
                  aria-label={`${rule.name} চালু বা বন্ধ করুন`}
                  onClick={() => toggleAutomationRule(rule.id)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    rule.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                      rule.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  সর্বশেষ: {rule.lastRun || 'কখনো নয়'}
                </span>
                <span className="font-bold text-slate-700">মোট রান: {rule.runCount} বার</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* One-Click Manual Triggers */}
      <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" />
              এক ক্লিকে ম্যানুয়াল অটোমেশন ট্রিগার
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              প্রতিটি বাটন সংশ্লিষ্ট আসল ডেটা (মাসিক ইনভয়েস, উপস্থিতির হার, ড্রাফট ফলাফল, লাইব্রেরি জরিমানা ও অটো-ইমেইল) আপডেট করে।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 pt-1">
          {MANUAL_TRIGGERS.map((tr) => {
            const isBusy = runningType === tr.type || runningType === 'all';
            return (
              <button
                key={tr.type}
                type="button"
                disabled={runningType !== null}
                onClick={() => handleManualRun(tr.type)}
                className={`rounded-xl border p-4 text-left transition flex flex-col justify-between gap-2 disabled:opacity-60 ${tr.color}`}
              >
                <div>
                  <div className="font-bold text-sm">{tr.title}</div>
                  <div className="text-xs opacity-80 mt-0.5">{tr.desc}</div>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-bold mt-1">
                  <Play className="h-3.5 w-3.5" />
                  {isBusy ? 'চলছে...' : 'এখনই চালান'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Email Outbox / SMTP Status */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Mail className="h-4 w-4 text-emerald-700" />
              অটো-ইমেইল ডেলিভারি ও আউটবক্স ({emailOutbox.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {smtpConfigured
                ? `লাইভ SMTP সার্ভার (${fromAddress}) থেকে পাঠানো ইমেইল রেকর্ড।`
                : 'লাইভ ইমেইল পাঠাতে Settings → Secrets-এ SMTP_HOST, SMTP_PORT, SMTP_USER এবং SMTP_PASS যোগ করুন। বর্তমানে সব অটো-ইমেইল নিরাপদে আউটবক্সে সংরক্ষিত হচ্ছে।'}
            </p>
          </div>
          <button
            type="button"
            onClick={refreshEmailStatus}
            disabled={loadingEmailStatus}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingEmailStatus ? 'animate-spin' : ''}`} />
            রিফ্রেশ করুন
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3 px-4">সময়</th>
                <th className="py-3 px-4">প্রাপক (ইমেইল)</th>
                <th className="py-3 px-4">শিক্ষার্থী</th>
                <th className="py-3 px-4">ধরন ও বিষয়</th>
                <th className="py-3 px-4">অবস্থা</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {emailOutbox.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 text-xs text-slate-500 font-latin whitespace-nowrap">
                    {entry.timestamp.slice(0, 16).replace('T', ' ')}
                  </td>
                  <td className="py-3 px-4 text-xs font-latin font-semibold text-slate-800 whitespace-nowrap">
                    {entry.to}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                    {entry.studentName}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">
                    <span className="font-bold text-slate-900">[{entry.category}]</span>{' '}
                    {entry.subject}
                    {entry.error && (
                      <div className="text-[11px] text-rose-600 mt-0.5">{entry.error}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {entry.status === 'sent' ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-xs font-semibold">
                        পাঠানো হয়েছে
                      </span>
                    ) : entry.status === 'queued_no_smtp' ? (
                      <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-xs font-semibold">
                        আউটবক্সে সংরক্ষিত (SMTP নেই)
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-rose-100 text-rose-800 px-2.5 py-0.5 text-xs font-semibold">
                        ব্যর্থ
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {emailOutbox.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 text-sm">
                    এখনো কোনো অটো-ইমেইল পাঠানো হয়নি। হাজিরা বা ফি অটোমেশন চালালে এখানে রেকর্ড দেখা যাবে।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Searchable Automation Audit Log */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              সম্পূর্ণ অটোমেশন অডিট লগ ({filteredLogs.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              প্রতিটি স্বয়ংক্রিয় কার্যক্রমের সময়, ধরন ও বিস্তারিত বিবরণ।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | AutomationLogType)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="all">সকল ধরন</option>
              {(Object.keys(LOG_TYPE_META) as AutomationLogType[]).map((k) => (
                <option key={k} value={k}>
                  {LOG_TYPE_META[k].label}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="লগ অনুসন্ধান করুন..."
                className="w-full sm:w-60 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3 px-4">সময়</th>
                <th className="py-3 px-4">ধরন</th>
                <th className="py-3 px-4">লক্ষ্য (Target)</th>
                <th className="py-3 px-4">বিবরণ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredLogs.map((log) => {
                const meta = LOG_TYPE_META[log.type];
                return (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-xs text-slate-500 font-latin whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-bold text-slate-800 whitespace-nowrap">
                      {log.target}
                    </td>
                    <td className="py-3 px-4 text-xs sm:text-sm text-slate-700">{log.message}</td>
                  </tr>
                );
              })}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500 text-sm">
                    কোনো অডিট লগ পাওয়া যায়নি।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset Demo Data Section */}
      <div className="rounded-2xl bg-rose-50/60 border border-rose-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-rose-950 text-sm">ডেমো ডেটা রিসেট (Reset Demo Data)</h4>
            <p className="text-xs text-rose-800/80 mt-0.5">
              সকল পরিবর্তন মুছে ফেলে বিদ্যালয়ের প্রাথমিক নমুনা ডেটা (নার্সারি–৫ম শ্রেণি, একক শিফট) পুনরুদ্ধার করুন।
            </p>
          </div>
        </div>

        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-white hover:bg-rose-100 px-4 py-2 text-xs font-bold text-rose-700 transition shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            ডেমো ডেটা রিসেট
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setConfirmReset(false)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              বাতিল
            </button>
            <button
              onClick={handleConfirmReset}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-2 text-xs font-bold text-white"
            >
              হ্যাঁ, রিসেট করুন
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
