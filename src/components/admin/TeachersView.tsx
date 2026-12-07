import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  Plus,
  Search,
  Eye,
  EyeOff,
  Copy,
  Check,
  KeyRound,
  Trash2,
  X,
  Phone,
  Mail,
  Sparkles,
} from 'lucide-react';
import { PRIMARY_SUBJECTS, Teacher } from '../../types/school';
import { useSchool } from '../../context/SchoolContext';

export function TeachersView() {
  const { teachers, addTeacher, deleteTeacher, resetUserPassword } = useSchool();

  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  // Add Teacher form state
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('সহকারী শিক্ষক');
  const [subject, setSubject] = useState<string>(PRIMARY_SUBJECTS[0]);
  const [qualification, setQualification] = useState('স্নাতকোত্তর (বি.এড)');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Newly created credentials banner
  const [createdTeacher, setCreatedTeacher] = useState<Teacher | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Per-row password visibility
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<Teacher | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.designation.toLowerCase().includes(q) ||
        (t.loginId || '').toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const toggleShowPassword = (id: string) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyCredentials = (t: Teacher) => {
    const text = `শিক্ষকের নাম: ${t.name}\nলগইন আইডি: ${t.loginId || 'N/A'}\nপাসওয়ার্ড: ${t.password || '123456'}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(t.id);
    setTimeout(() => setCopiedId((prev) => (prev === t.id ? null : prev)), 2000);
  };

  const handleAddTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = addTeacher({
      name: name.trim(),
      designation: designation.trim() || 'সহকারী শিক্ষক',
      subject,
      qualification: qualification.trim() || 'স্নাতক',
      phone: phone.trim() || '01700-000000',
      email: email.trim() || `teacher${teachers.length + 1}@swarnoshikhor.edu.bd`,
      joinDate: new Date().toISOString().slice(0, 10),
      status: 'active',
      password: password.trim() || undefined,
    });
    setCreatedTeacher(created);
    setAddOpen(false);
    setName('');
    setDesignation('সহকারী শিক্ষক');
    setSubject(PRIMARY_SUBJECTS[0]);
    setQualification('স্নাতকোত্তর (বি.এড)');
    setPhone('');
    setEmail('');
    setPassword('');
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetPassValue.trim().length < 4) return;
    resetUserPassword('teacher', resetTarget.id, resetPassValue.trim());
    setToast(
      `${resetTarget.name} (${resetTarget.loginId})-এর নতুন পাসওয়ার্ড সফলভাবে সেট করা হয়েছে।`
    );
    setResetTarget(null);
    setResetPassValue('');
  };

  const activeCount = teachers.filter((t) => t.status === 'active').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-indigo-600" />
            শিক্ষকবৃন্দ ও লগইন আইডি ব্যবস্থাপনা
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            নতুন শিক্ষক যুক্ত করলে স্বয়ংক্রিয়ভাবে ব্যক্তিগত শিক্ষক আইডি (TCH-XX) ও পাসওয়ার্ড তৈরি হয়।
          </p>
        </div>

        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition shrink-0"
        >
          <Plus className="h-4 w-4 text-[#FAE27C]" />
          নতুন শিক্ষক যুক্ত করুন
        </button>
      </div>

      {/* Newly Created Credentials Banner */}
      {createdTeacher && (
        <div className="rounded-2xl border border-indigo-200 bg-[#F1F0FF] p-4 sm:p-5 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-0.5 text-xs font-bold text-emerald-700">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                নতুন শিক্ষক ও লগইন তথ্য তৈরি সম্পন্ন!
              </div>
              <div className="text-sm font-bold text-slate-900">
                {createdTeacher.name} ({createdTeacher.designation} — {createdTeacher.subject})
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                <span className="rounded-lg bg-white border border-indigo-200 px-3 py-1.5">
                  লগইন আইডি:{' '}
                  <strong className="font-latin text-indigo-700 text-sm">
                    {createdTeacher.loginId}
                  </strong>
                </span>
                <span className="rounded-lg bg-white border border-indigo-200 px-3 py-1.5">
                  পাসওয়ার্ড:{' '}
                  <strong className="font-latin text-slate-900 text-sm">
                    {createdTeacher.password}
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => copyCredentials(createdTeacher)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white transition"
              >
                {copiedId === createdTeacher.id ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> কপি হয়েছে
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> লগইন তথ্য কপি করুন
                  </>
                )}
              </button>
              <button
                onClick={() => setCreatedTeacher(null)}
                className="rounded-xl bg-white border border-slate-200 p-2 text-slate-500 hover:text-slate-800"
                aria-label="বন্ধ করুন"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span className="font-medium">{toast}</span>
          <button
            onClick={() => setToast(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      {/* Pastel Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#CFCEFF] p-4 shadow-2xs">
          <div className="text-xs font-semibold text-slate-600">মোট শিক্ষকবৃন্দ</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{teachers.length} জন</div>
        </div>
        <div className="rounded-2xl bg-[#FAE27C] p-4 shadow-2xs">
          <div className="text-xs font-semibold text-slate-600">সক্রিয় শিক্ষক</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{activeCount} জন</div>
        </div>
        <div className="rounded-2xl bg-[#C3EBFA] p-4 shadow-2xs">
          <div className="text-xs font-semibold text-slate-600">পোর্টাল লগইন অ্যাক্সেস</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{teachers.length} টি আইডি</div>
        </div>
      </div>

      {/* Search & Table Card */}
      <div className="rounded-2xl bg-white border border-slate-100 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900">
            সকল শিক্ষকের তালিকা ও লগইন আইডি ({filtered.length})
          </h3>
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="নাম, বিষয় বা শিক্ষক আইডি খুঁজুন..."
              className="w-full sm:w-64 rounded-full border border-slate-200 bg-slate-50 pl-9 pr-4 py-1.5 text-xs focus:border-sky-300 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-bold text-slate-500">
                <th className="py-3.5 px-4">শিক্ষকের নাম ও পদবি</th>
                <th className="py-3.5 px-4">বিষয় ও যোগ্যতা</th>
                <th className="py-3.5 px-4">যোগাযোগ</th>
                <th className="py-3.5 px-4">লগইন আইডি ও পাসওয়ার্ড</th>
                <th className="py-3.5 px-4 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((t) => {
                const isShown = Boolean(visiblePasswords[t.id]);
                const pw = t.password || '123456';
                return (
                  <tr key={t.id} className="hover:bg-[#EDF9FD]/40 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{t.name}</div>
                      <div className="text-xs text-slate-500">{t.designation}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex rounded-full bg-[#EDF9FD] text-sky-800 px-2.5 py-0.5 text-xs font-semibold">
                        {t.subject}
                      </span>
                      <div className="text-xs text-slate-500 mt-1">{t.qualification}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 space-y-0.5">
                      <div className="inline-flex items-center gap-1.5 font-latin">
                        <Phone className="h-3 w-3 text-slate-400" />
                        {t.phone}
                      </div>
                      <div className="flex items-center gap-1.5 font-latin text-slate-500">
                        <Mail className="h-3 w-3 text-slate-400" />
                        {t.email}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex w-fit items-center rounded-md bg-[#F1F0FF] px-2 py-0.5 font-latin text-xs font-bold text-indigo-700">
                          {t.loginId || 'TCH-00'}
                        </span>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <span className="font-latin font-semibold">
                            {isShown ? pw : '••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleShowPassword(t.id)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title={isShown ? 'লুকান' : 'দেখুন'}
                          >
                            {isShown ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyCredentials(t)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                            title="লগইন তথ্য কপি করুন"
                          >
                            {copiedId === t.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(t);
                            setResetPassValue('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#FEFCE8] hover:bg-[#FAE27C]/60 border border-amber-200 px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition"
                          title="পাসওয়ার্ড রিসেট"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-amber-700" />
                          রিসেট
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTeacher(t.id)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 transition"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-400">
                    কোনো শিক্ষক পাওয়া যায়নি।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Teacher Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between bg-[#F1F0FF] px-5 py-4 border-b border-indigo-100">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <GraduationCap className="h-5 w-5 text-indigo-600" />
                নতুন শিক্ষক যুক্ত করুন
              </div>
              <button
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddTeacher} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    শিক্ষকের পূর্ণ নাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="যেমন: মোঃ তানভীর আহমেদ"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">পদবি *</label>
                  <input
                    type="text"
                    required
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">বিষয়</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
                  >
                    {PRIMARY_SUBJECTS.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    শিক্ষাগত যোগ্যতা
                  </label>
                  <input
                    type="text"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ফোন নম্বর</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01711-000000"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-latin focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ইমেইল</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="teacher@school.edu.bd"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-latin focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    লগইন পাসওয়ার্ড (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="খালি রাখলে অটো-জেনারেট হবে"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-latin focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#EDF9FD] px-3.5 py-2.5 text-xs text-slate-700">
                সংরক্ষণ করার সাথে সাথে শিক্ষকের জন্য একটি ইউনিক <strong>শিক্ষক আইডি (TCH-XX)</strong> এবং পাসওয়ার্ড তৈরি হয়ে যাবে।
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-sm font-bold text-white"
                >
                  শিক্ষক যুক্ত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Teacher Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between bg-[#FEFCE8] px-5 py-4 border-b border-amber-100">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <KeyRound className="h-4 w-4 text-amber-700" />
                শিক্ষকের পাসওয়ার্ড রিসেট
              </div>
              <button
                onClick={() => setResetTarget(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-5 space-y-4">
              <div className="text-xs text-slate-600">
                <strong className="text-slate-900">{resetTarget.name}</strong> ({resetTarget.loginId})-এর জন্য নতুন পাসওয়ার্ড সেট করুন:
              </div>
              <input
                type="text"
                required
                minLength={4}
                value={resetPassValue}
                onChange={(e) => setResetPassValue(e.target.value)}
                placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৪ অক্ষর)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-latin focus:border-amber-400 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-white"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
