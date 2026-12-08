import React, { useState } from 'react';
import {
  X,
  UserPlus,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Copy,
  Check,
  Sparkles,
  Calendar,
  Phone,
  MapPin,
  School,
  ArrowRight,
  FileCheck2,
  Mail,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { AdmissionApplication, SCHOOL_CLASSES } from '../../types/school';

interface OnlineAdmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function OnlineAdmissionModal({ isOpen, onClose }: OnlineAdmissionModalProps) {
  const { settings, admissions, students, submitAdmission } = useSchool();
  const [activeTab, setActiveTab] = useState<'apply' | 'status'>('apply');

  // Form state
  const [applicantName, setApplicantName] = useState('');
  const [applyingClass, setApplyingClass] = useState<string>(SCHOOL_CLASSES[0]);
  const [dob, setDob] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [previousSchool, setPreviousSchool] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');

  // Submitted receipt state
  const [submittedApp, setSubmittedApp] = useState<AdmissionApplication | null>(null);
  const [copied, setCopied] = useState(false);

  // Status checker state
  const [searchQuery, setSearchQuery] = useState('');
  const [searched, setSearched] = useState(false);
  const [foundApp, setFoundApp] = useState<AdmissionApplication | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!applicantName.trim() || !guardianName.trim() || !guardianPhone.trim() || !dob || !address.trim()) {
      setFormError('অনুগ্রহ করে সকল আবশ্যক (*) তথ্য সঠিকভাবে পূরণ করুন।');
      return;
    }

    const created = submitAdmission({
      applicantName: applicantName.trim(),
      applyingClass,
      guardianName: guardianName.trim(),
      guardianPhone: guardianPhone.trim(),
      guardianEmail: guardianEmail.trim() || undefined,
      previousSchool: previousSchool.trim() || 'প্রযোজ্য নয় (প্রথম ভর্তি)',
      dob,
      address: address.trim(),
    });

    setSubmittedApp(created);
    setApplicantName('');
    setDob('');
    setGuardianName('');
    setGuardianPhone('');
    setGuardianEmail('');
    setPreviousSchool('');
    setAddress('');
  };

  const handleCopyTracking = (id: string) => {
    navigator.clipboard?.writeText(id).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCheckStatus = (queryOverride?: string) => {
    const q = (queryOverride ?? searchQuery).trim().toLowerCase();
    if (!q) return;
    setSearched(true);
    const match = admissions.find(
      (a) =>
        a.trackingId.toLowerCase() === q ||
        a.guardianPhone.replace(/[^0-9]/g, '') === q.replace(/[^0-9]/g, '')
    );
    setFoundApp(match ?? null);
  };

  const jumpToStatusCheck = (trackingId: string) => {
    setSearchQuery(trackingId);
    setActiveTab('status');
    setSearched(true);
    const match = admissions.find((a) => a.trackingId === trackingId) ?? submittedApp;
    setFoundApp(match ?? null);
  };

  const resetAndClose = () => {
    setSubmittedApp(null);
    setFormError('');
    setSearched(false);
    setFoundApp(null);
    onClose();
  };

  // Find enrolled student record if application is approved
  const enrolledStudent =
    foundApp && foundApp.status === 'approved'
      ? students.find(
          (s) =>
            s.name === foundApp.applicantName && s.className === foundApp.applyingClass
        )
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-4 overflow-y-auto no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admission-modal-title"
    >
      <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 border border-amber-300/30 text-amber-300">
                <UserPlus className="h-6 w-6" />
              </div>
              <div>
                <h2 id="admission-modal-title" className="text-xl font-bold leading-tight">
                  অনলাইন ভর্তি আবেদন — শিক্ষাবর্ষ {settings.academicYear}
                </h2>
                <p className="text-xs text-emerald-100 mt-0.5">
                  {settings.nameBn} • নার্সারি, কেজি ও ১ম–৫ম শ্রেণি • {settings.shiftInfo}
                </p>
              </div>
            </div>
            <button
              onClick={resetAndClose}
              className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10 hover:text-white transition"
              aria-label="বন্ধ করুন"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="mt-4 flex gap-2 bg-emerald-950/40 p-1 rounded-xl border border-emerald-700/40">
            <button
              type="button"
              onClick={() => {
                setActiveTab('apply');
                setSubmittedApp(null);
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition ${
                activeTab === 'apply'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-emerald-100 hover:text-white hover:bg-white/10'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              নতুন ভর্তি আবেদন
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('status')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition ${
                activeTab === 'status'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-emerald-100 hover:text-white hover:bg-white/10'
              }`}
            >
              <Search className="h-4 w-4" />
              আবেদনের অবস্থা যাচাই
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {activeTab === 'apply' ? (
            submittedApp ? (
              /* Success Confirmation Card */
              <div className="text-center py-4">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 ring-8 ring-emerald-50">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">
                  ভর্তি আবেদন সফলভাবে জমা হয়েছে!
                </h3>
                <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                  ধন্যবাদ! আপনার সন্তানের আবেদন আমাদের অটোমেটেড ভর্তি সিস্টেমে সংরক্ষিত হয়েছে। নিচের ট্র্যাকিং আইডিটি সংরক্ষণ করুন।
                </p>

                <div className="mt-5 mx-auto max-w-md rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/70 p-5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    অটো-জেনারেটেড ট্র্যাকিং আইডি
                  </div>
                  <div className="mt-1.5 flex items-center justify-center gap-3">
                    <span className="font-latin text-2xl font-extrabold tracking-wide text-emerald-950">
                      {submittedApp.trackingId}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyTracking(submittedApp.trackingId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          কপি হয়েছে
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          কপি
                        </>
                      )}
                    </button>
                  </div>
                  <div className="mt-3 pt-3 border-t border-emerald-200/70 grid grid-cols-2 gap-2 text-xs text-left text-slate-700">
                    <div>
                      <span className="text-slate-500">শিক্ষার্থী:</span>{' '}
                      <span className="font-semibold">{submittedApp.applicantName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">শ্রেণি:</span>{' '}
                      <span className="font-semibold">{submittedApp.applyingClass}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">অভিভাবক:</span>{' '}
                      <span className="font-semibold">{submittedApp.guardianName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">অবস্থা:</span>{' '}
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <Clock className="h-3 w-3" /> পর্যালোচনাধীন
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => jumpToStatusCheck(submittedApp.trackingId)}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                  >
                    অবস্থা যাচাই করুন
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmittedApp(null)}
                    className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    আরেকটি আবেদন করুন
                  </button>
                </div>
              </div>
            ) : (
              /* Online Admission Form */
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
                  <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    আবেদন জমা দেওয়ার সাথে সাথেই স্বয়ংক্রিয় <strong>Tracking ID</strong> তৈরি হবে এবং অ্যাডমিন অনুমোদনের পর রোল ও আইডি অটো-জেনারেট হবে।
                  </span>
                </div>

                {formError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700 font-medium">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      শিক্ষার্থীর পূর্ণ নাম <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      placeholder="যেমন: আয়ান আহমেদ"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      ভর্তির শ্রেণি <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={applyingClass}
                      onChange={(e) => setApplyingClass(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                    >
                      {SCHOOL_CLASSES.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      জন্ম তারিখ <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        required
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      পূর্ববর্তী বিদ্যালয় (যদি থাকে)
                    </label>
                    <input
                      type="text"
                      value={previousSchool}
                      onChange={(e) => setPreviousSchool(e.target.value)}
                      placeholder="প্রযোজ্য নয় / প্রি-স্কুলের নাম"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      অভিভাবকের নাম <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="পিতা/মাতার পূর্ণ নাম"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      অভিভাবকের মোবাইল নম্বর <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="017XX-XXXXXX"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 font-latin focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      অভিভাবকের ইমেইল (ঐচ্ছিক — হাজিরা ও ফলাফল নোটিফিকেশনের জন্য)
                    </label>
                    <input
                      type="email"
                      value={guardianEmail}
                      onChange={(e) => setGuardianEmail(e.target.value)}
                      placeholder="guardian@example.com"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 font-latin focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    বর্তমান ঠিকানা <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="বাড়ি নং, রোড নং, এলাকা, ঢাকা"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition resize-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-800 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-900/15 hover:from-emerald-800 hover:to-emerald-900 transition"
                  >
                    <FileCheck2 className="h-4 w-4" />
                    আবেদন জমা দিন
                  </button>
                </div>
              </form>
            )
          ) : (
            /* Status Checker Tab */
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  ট্র্যাকিং আইডি বা অভিভাবকের মোবাইল নম্বর লিখুন
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCheckStatus();
                      }
                    }}
                    placeholder="যেমন: ADM-2026-101 অথবা 01719-223344"
                    className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-latin text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => handleCheckStatus()}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                  >
                    <Search className="h-4 w-4" />
                    যাচাই করুন
                  </button>
                </div>

                {/* Demo quick-fill pills */}
                {admissions.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    <span>নমুনা ট্র্যাকিং আইডি:</span>
                    {admissions.slice(0, 3).map((adm) => (
                      <button
                        key={adm.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery(adm.trackingId);
                          handleCheckStatus(adm.trackingId);
                        }}
                        className="rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 px-2 py-0.5 font-latin font-medium text-slate-700 border border-slate-200 transition"
                      >
                        {adm.trackingId}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {searched && (
                foundApp ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                      <div>
                        <span className="font-latin text-xs font-bold uppercase tracking-wider text-slate-500">
                          {foundApp.trackingId}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900">
                          {foundApp.applicantName}
                        </h3>
                      </div>

                      {foundApp.status === 'approved' && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="h-4 w-4" />
                          অনুমোদিত ও ভর্তি সম্পন্ন
                        </span>
                      )}
                      {foundApp.status === 'pending' && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-bold text-amber-800 border border-amber-200">
                          <Clock className="h-4 w-4" />
                          পর্যালোচনাধীন (Pending)
                        </span>
                      )}
                      {foundApp.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3.5 py-1 text-xs font-bold text-rose-800 border border-rose-200">
                          <XCircle className="h-4 w-4" />
                          বাতিলকৃত
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2 text-slate-700">
                        <School className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>
                          <span className="text-slate-500">আবেদিত শ্রেণি:</span>{' '}
                          <strong>{foundApp.applyingClass}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700">
                        <Calendar className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>
                          <span className="text-slate-500">আবেদনের তারিখ:</span>{' '}
                          <strong className="font-latin">{foundApp.submittedAt}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700">
                        <Phone className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>
                          <span className="text-slate-500">অভিভাবক:</span>{' '}
                          <strong>{foundApp.guardianName}</strong> ({foundApp.guardianPhone})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700">
                        <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="truncate">
                          <span className="text-slate-500">ঠিকানা:</span> {foundApp.address}
                        </span>
                      </div>
                      {foundApp.guardianEmail && (
                        <div className="flex items-center gap-2 text-slate-700 sm:col-span-2">
                          <Mail className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span className="font-latin">
                            <span className="text-slate-500 font-bengali">ইমেইল:</span>{' '}
                            {foundApp.guardianEmail}
                          </span>
                        </div>
                      )}
                    </div>

                    {foundApp.status === 'approved' && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-900">
                        <div className="font-bold flex items-center gap-1.5">
                          <Sparkles className="h-4 w-4 text-emerald-700" />
                          অভিনন্দন! আপনার সন্তানের ভর্তি অনুমোদিত হয়েছে।
                        </div>
                        {enrolledStudent && (
                          <p className="text-xs mt-1 text-emerald-800">
                            অটো-জেনারেটেড শিক্ষার্থী আইডি:{' '}
                            <strong className="font-latin">{enrolledStudent.studentId}</strong> • রোল নং:{' '}
                            <strong>{enrolledStudent.roll}</strong> • শাখা:{' '}
                            <strong>{enrolledStudent.section}</strong>। বিদ্যালয় অফিসে যোগাযোগ করে ভর্তি ফি সম্পন্ন করুন।
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-6 text-center">
                    <XCircle className="h-9 w-9 text-rose-500 mx-auto mb-2" />
                    <div className="font-bold text-slate-900">কোনো আবেদন পাওয়া যায়নি</div>
                    <p className="text-xs text-slate-600 mt-1">
                      অনুগ্রহ করে সঠিক ট্র্যাকিং আইডি (যেমন: ADM-2026-101) বা মোবাইল নম্বর দিয়ে আবার চেষ্টা করুন।
                    </p>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
