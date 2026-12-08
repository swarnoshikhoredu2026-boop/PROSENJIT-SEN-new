import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Save,
  Calendar,
  MessageSquare,
  Users,
  CheckCheck,
  Sparkles,
  Mail,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import {
  AttendanceStatus,
  SCHOOL_CLASSES,
  SECTION_LIST,
} from '../../types/school';

interface AttendanceViewProps {
  authToken: string | null;
}

export function AttendanceView({ authToken }: AttendanceViewProps) {
  const {
    students,
    attendance,
    automationRules,
    settings,
    saveAttendance,
    appendSystemLog,
  } = useSchool();

  const [selectedClass, setSelectedClass] = useState<string>('৫ম শ্রেণি');
  const [selectedSection, setSelectedSection] = useState<string>('ক');
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [entries, setEntries] = useState<Record<string, AttendanceStatus>>({});
  const [confirmation, setConfirmation] = useState<{
    absentCount: number;
    smsEnabled: boolean;
    savedAt: string;
    emailSummary?: string;
  } | null>(null);
  const [sendingEmails, setSendingEmails] = useState(false);

  const classStudents = useMemo(() => {
    return students
      .filter(
        (s) =>
          s.status === 'active' &&
          s.className === selectedClass &&
          s.section === selectedSection
      )
      .sort((a, b) => a.roll - b.roll);
  }, [students, selectedClass, selectedSection]);

  // Load existing attendance record for selected date/class/section
  useEffect(() => {
    const existing = attendance.find(
      (r) =>
        r.date === selectedDate &&
        r.className === selectedClass &&
        r.section === selectedSection
    );
    const nextEntries: Record<string, AttendanceStatus> = {};
    for (const stu of classStudents) {
      nextEntries[stu.id] = existing?.entries[stu.id] ?? 'present';
    }
    setEntries(nextEntries);
    setConfirmation(null);
  }, [selectedDate, selectedClass, selectedSection, attendance, classStudents]);

  const stats = useMemo(() => {
    const total = classStudents.length;
    let present = 0;
    let absent = 0;
    let late = 0;
    for (const stu of classStudents) {
      const st = entries[stu.id] ?? 'present';
      if (st === 'present') present++;
      else if (st === 'absent') absent++;
      else if (st === 'late') late++;
    }
    const presentPct =
      total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { total, present, absent, late, presentPct };
  }, [classStudents, entries]);

  const smsRuleEnabled = useMemo(() => {
    return automationRules.find((r) => r.id === 'auto-1')?.enabled ?? true;
  }, [automationRules]);

  const handleMarkAllPresent = () => {
    const allPresent: Record<string, AttendanceStatus> = {};
    for (const stu of classStudents) {
      allPresent[stu.id] = 'present';
    }
    setEntries(allPresent);
  };

  const handleSetStatus = (studentId: string, status: AttendanceStatus) => {
    setEntries((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSave = async () => {
    if (classStudents.length === 0) return;
    const result = saveAttendance(
      selectedDate,
      selectedClass,
      selectedSection,
      entries
    );
    const savedAt = new Date().toLocaleTimeString('bn-BD', {
      hour: '2-digit',
      minute: '2-digit',
    });

    let emailSummary = '';
    if (result.absentCount > 0 && result.ruleEnabled) {
      if (result.absentRecipients.length === 0) {
        emailSummary =
          'অনুপস্থিত শিক্ষার্থীদের অভিভাবকের ইমেইল যুক্ত নেই—শিক্ষার্থী প্রোফাইলে ইমেইল যোগ করলে অটো ইমেইল যাবে।';
      } else if (authToken) {
        setSendingEmails(true);
        try {
          const res = await fetch('/api/automation/send-absence-emails', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              schoolName: settings.nameBn,
              date: selectedDate,
              className: selectedClass,
              section: selectedSection,
              recipients: result.absentRecipients,
            }),
          });
          const data = await res.json();
          if (res.ok) {
            if (data.smtpConfigured) {
              emailSummary = `${data.sentCount} জন অভিভাবকের ইমেইলে অনুপস্থিতি বিজ্ঞপ্তি সফলভাবে পাঠানো হয়েছে${data.failedCount > 0 ? ` (${data.failedCount}টি ব্যর্থ)` : ''}।`;
            } else {
              emailSummary = `SMTP কনফিগার না থাকায় ${data.queuedCount}টি অনুপস্থিতি ইমেইল আউটবক্সে সংরক্ষিত হয়েছে (আসল ইমেইলের জন্য Secrets-এ SMTP যোগ করুন)।`;
            }
            appendSystemLog(
              'attendance',
              emailSummary,
              result.absentRecipients.map((r) => r.guardianEmail).join(', ')
            );
          } else {
            emailSummary = data.error || 'ইমেইল পাঠাতে সমস্যা হয়েছে।';
          }
        } catch {
          emailSummary = 'ইমেইল সার্ভারে সংযোগ ব্যর্থ হয়েছে।';
        } finally {
          setSendingEmails(false);
        }
      }
    }

    setConfirmation({
      absentCount: result.absentCount,
      smsEnabled: result.ruleEnabled,
      savedAt,
      emailSummary,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <ClipboardCheck className="h-6 w-6 text-emerald-700" />
            ডিজিটাল হাজিরা শিট
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {settings.shiftInfo} • অনুপস্থিত শিক্ষার্থীদের অভিভাবককে স্বয়ংক্রিয় SMS এলার্ট
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleMarkAllPresent}
            disabled={classStudents.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 transition"
          >
            <CheckCheck className="h-4 w-4" />
            সবাই উপস্থিত
          </button>
          <button
            onClick={handleSave}
            disabled={classStudents.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50 transition"
          >
            <Save className="h-4 w-4" />
            হাজিরা সংরক্ষণ করুন
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              শ্রেণি নির্বাচন করুন
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              {SCHOOL_CLASSES.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              শাখা
            </label>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              {SECTION_LIST.map((sec) => (
                <option key={sec} value={sec}>
                  শাখা {sec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              তারিখ
            </label>
            <div className="relative">
              <Calendar className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Banner */}
      {confirmation && (
        <div className="rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-emerald-600 p-2 text-white shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="font-bold text-emerald-950 text-sm">
                হাজিরা সফলভাবে সংরক্ষিত হয়েছে ({selectedClass} • শাখা {selectedSection} •{' '}
                {selectedDate})
              </div>
              <div className="text-xs text-emerald-800 mt-1 flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                {sendingEmails ? (
                  <span>অনুপস্থিত শিক্ষার্থীদের অভিভাবকদের ইমেইল পাঠানো হচ্ছে...</span>
                ) : confirmation.absentCount > 0 && confirmation.smsEnabled ? (
                  <span>
                    অনুপস্থিত <strong>{confirmation.absentCount} জন</strong> শিক্ষার্থীর উপস্থিতির হার আপডেট হয়েছে।{' '}
                    {confirmation.emailSummary}
                  </span>
                ) : confirmation.absentCount > 0 ? (
                  <span>
                    অনুপস্থিত {confirmation.absentCount} জন শিক্ষার্থী। (অটো-ইমেইল ও এলার্ট নিয়ম বর্তমানে নিষ্ক্রিয় রয়েছে)
                  </span>
                ) : (
                  <span>
                    আজ কোনো অনুপস্থিত শিক্ষার্থী নেই — সবাই উপস্থিত বা বিলম্বে উপস্থিত।
                  </span>
                )}
              </div>
            </div>
          </div>
          <span className="text-xs font-medium text-emerald-700 bg-white/80 px-3 py-1 rounded-full border border-emerald-200 self-start sm:self-center">
            সংরক্ষণ: {confirmation.savedAt}
          </span>
        </div>
      )}

      {/* Summary Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex items-center gap-3.5">
          <div className="rounded-xl bg-slate-100 p-2.5 text-slate-700">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">মোট শিক্ষার্থী</div>
            <div className="text-xl font-bold text-slate-900">{stats.total} জন</div>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm flex items-center gap-3.5">
          <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-emerald-700">উপস্থিতির হার</div>
            <div className="text-xl font-bold text-emerald-900">
              {stats.presentPct}%{' '}
              <span className="text-xs font-normal text-emerald-700">
                ({stats.present} জন)
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-sm flex items-center gap-3.5">
          <div className="rounded-xl bg-rose-100 p-2.5 text-rose-700">
            <XCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-rose-700">অনুপস্থিত</div>
            <div className="text-xl font-bold text-rose-900">{stats.absent} জন</div>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm flex items-center gap-3.5">
          <div className="rounded-xl bg-amber-100 p-2.5 text-amber-700">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-amber-700">বিলম্বে উপস্থিত</div>
            <div className="text-xl font-bold text-amber-900">{stats.late} জন</div>
          </div>
        </div>
      </div>

      {/* Attendance List */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-3.5 flex items-center justify-between">
          <div className="text-sm font-bold text-slate-800">
            {selectedClass} (শাখা {selectedSection}) — হাজিরা তালিকা
          </div>
          <span className="text-xs text-slate-500">
            তারিখ: {selectedDate}
          </span>
        </div>

        {classStudents.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            এই শ্রেণি ও শাখায় কোনো সক্রিয় শিক্ষার্থী নেই। অন্য শ্রেণি বা শাখা নির্বাচন করুন।
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {classStudents.map((stu) => {
              const current = entries[stu.id] ?? 'present';
              return (
                <div
                  key={stu.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 font-bold text-sm">
                      {stu.roll}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">{stu.name}</div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-mono">{stu.studentId}</span> • অভিভাবক:{' '}
                        {stu.guardianName} ({stu.guardianPhone})
                        {stu.guardianEmail && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-latin">
                            <Mail className="h-3 w-3" />
                            {stu.guardianEmail}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Toggle Pills */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSetStatus(stu.id, 'present')}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                        current === 'present'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      উপস্থিত
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSetStatus(stu.id, 'absent')}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                        current === 'absent'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-rose-300 hover:text-rose-700'
                      }`}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      অনুপস্থিত
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSetStatus(stu.id, 'late')}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                        current === 'late'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:text-amber-700'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      বিলম্ব
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
