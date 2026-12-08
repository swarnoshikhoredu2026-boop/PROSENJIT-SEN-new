import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Phone,
  MapPin,
  School,
  Calendar,
  Mail,
} from 'lucide-react';
import { AdmissionApplication, SCHOOL_CLASSES } from '../../types/school';
import { useSchool } from '../../context/SchoolContext';

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

const STATUS_META: Record<
  AdmissionApplication['status'],
  { label: string; className: string }
> = {
  pending: {
    label: 'অপেক্ষমাণ',
    className: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  approved: {
    label: 'অনুমোদিত ও ভর্তি সম্পন্ন',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  rejected: {
    label: 'বাতিলকৃত',
    className: 'bg-rose-100 text-rose-800 border-rose-200',
  },
};

export function AdmissionsManager() {
  const { admissions, approveAdmission, rejectAdmission } = useSchool();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [banner, setBanner] = useState<{
    type: 'success' | 'info';
    message: string;
  } | null>(null);

  const counts = useMemo(
    () => ({
      all: admissions.length,
      pending: admissions.filter((a) => a.status === 'pending').length,
      approved: admissions.filter((a) => a.status === 'approved').length,
      rejected: admissions.filter((a) => a.status === 'rejected').length,
    }),
    [admissions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return admissions.filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (classFilter !== 'all' && app.applyingClass !== classFilter) return false;
      if (!q) return true;
      return (
        app.applicantName.toLowerCase().includes(q) ||
        app.trackingId.toLowerCase().includes(q) ||
        app.guardianName.toLowerCase().includes(q) ||
        app.guardianPhone.toLowerCase().includes(q)
      );
    });
  }, [admissions, statusFilter, classFilter, search]);

  const handleAutoApprove = (app: AdmissionApplication) => {
    const result = approveAdmission(app.id);
    if (result) {
      setBanner({
        type: 'success',
        message: result.invoice
          ? `অটো-ভর্তি সম্পন্ন! ${result.student.name}-এর জন্য শিক্ষার্থী আইডি ${result.student.studentId} (শ্রেণি: ${result.student.className}, রোল: ${result.student.roll}) এবং ৳${result.invoice.amount.toLocaleString('bn-BD')} ভর্তি ফি ইনভয়েস স্বয়ংক্রিয়ভাবে তৈরি হয়েছে।`
          : `ভর্তি অনুমোদিত! ${result.student.name}-এর শিক্ষার্থী আইডি ${result.student.studentId} (রোল: ${result.student.roll}) তৈরি হয়েছে (অটো-ইনভয়েস নিয়ম বন্ধ থাকায় ইনভয়েস তৈরি হয়নি)।`,
      });
    }
  };

  const handleReject = (app: AdmissionApplication) => {
    rejectAdmission(app.id);
    setBanner({
      type: 'info',
      message: `${app.applicantName} (${app.trackingId})-এর ভর্তি আবেদন বাতিল করা হয়েছে।`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-emerald-700" />
            অনলাইন ভর্তি আবেদন ও অটো-এনরোলমেন্ট
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            এক ক্লিকে আবেদন অনুমোদন করলে স্বয়ংক্রিয়ভাবে শিক্ষার্থী প্রোফাইল, রোল নম্বর, আইডি ও ভর্তি ফি ইনভয়েস তৈরি হয়।
          </p>
        </div>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-slate-200 bg-slate-100 text-slate-800'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <Sparkles className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <span className="font-medium">{banner.message}</span>
          </div>
          <button
            onClick={() => setBanner(null)}
            className="text-xs font-semibold underline shrink-0"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">মোট আবেদন</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{counts.all}</div>
        </div>
        <div className="rounded-2xl bg-amber-50/70 p-4 border border-amber-200 shadow-sm">
          <div className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" /> অপেক্ষমাণ
          </div>
          <div className="text-2xl font-bold text-amber-900 mt-1">{counts.pending}</div>
        </div>
        <div className="rounded-2xl bg-emerald-50/70 p-4 border border-emerald-200 shadow-sm">
          <div className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" /> অনুমোদিত
          </div>
          <div className="text-2xl font-bold text-emerald-900 mt-1">{counts.approved}</div>
        </div>
        <div className="rounded-2xl bg-rose-50/70 p-4 border border-rose-200 shadow-sm">
          <div className="text-xs font-semibold text-rose-800 flex items-center gap-1.5">
            <XCircle className="h-3.5 w-3.5" /> বাতিলকৃত
          </div>
          <div className="text-2xl font-bold text-rose-900 mt-1">{counts.rejected}</div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `সকল (${counts.all})` },
              { id: 'pending', label: `অপেক্ষমাণ (${counts.pending})` },
              { id: 'approved', label: `অনুমোদিত (${counts.approved})` },
              { id: 'rejected', label: `বাতিলকৃত (${counts.rejected})` },
            ] as { id: StatusFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">সকল শ্রেণি</option>
            {SCHOOL_CLASSES.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="নাম, ট্র্যাকিং আইডি বা ফোন..."
              className="w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Applications List */}
      <div className="space-y-4">
        {filtered.map((app) => {
          const st = STATUS_META[app.status];
          return (
            <div
              key={app.id}
              className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm hover:border-emerald-300 transition"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-latin text-xs font-bold rounded-lg bg-slate-100 text-slate-700 px-2.5 py-1">
                      {app.trackingId}
                    </span>
                    <span className="rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold">
                      আবেদনকৃত শ্রেণি: {app.applyingClass}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.className}`}
                    >
                      {st.label}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{app.applicantName}</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-5 gap-y-1.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                      অভিভাবক: <strong className="text-slate-800">{app.guardianName}</strong> ({app.guardianPhone})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <School className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                      পূর্ববর্তী বিদ্যালয়: {app.previousSchool || 'প্রযোজ্য নয়'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                      জন্ম তারিখ: {app.dob} • জমা: {app.submittedAt}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                      {app.address}
                    </span>
                    {app.guardianEmail && (
                      <span className="inline-flex items-center gap-1.5 font-latin">
                        <Mail className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                        {app.guardianEmail}
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {app.status === 'pending' ? (
                    <>
                      <button
                        onClick={() => handleAutoApprove(app)}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition"
                      >
                        <Sparkles className="h-4 w-4 text-amber-300" />
                        এক ক্লিকে অটো-ভর্তি
                      </button>
                      <button
                        onClick={() => handleReject(app)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3.5 py-2.5 text-sm font-semibold text-rose-700 transition"
                      >
                        <XCircle className="h-4 w-4" />
                        বাতিল
                      </button>
                    </>
                  ) : app.status === 'approved' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 border border-emerald-200">
                      <CheckCircle2 className="h-4 w-4" />
                      শিক্ষার্থী তালিকায় যুক্ত হয়েছে
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-600">
                      আবেদন বাতিল করা হয়েছে
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl bg-white p-10 text-center border border-slate-200 text-slate-500 text-sm">
            এই ফিল্টারে কোনো ভর্তি আবেদন পাওয়া যায়নি।
          </div>
        )}
      </div>
    </div>
  );
}
