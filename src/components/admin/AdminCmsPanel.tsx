import React, { useEffect, useState } from 'react';
import {
  Globe,
  Megaphone,
  Users,
  Calendar,
  Save,
  Plus,
  Trash2,
  Pin,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import {
  NOTICE_CATEGORIES,
  NoticeCategory,
  PRIMARY_SUBJECTS,
} from '../../types/school';
import { useSchool } from '../../context/SchoolContext';
import { normalizePhone } from '../../utils/phone';

type CmsTab = 'settings' | 'notices' | 'teachers' | 'events';

interface AdminCmsPanelProps {
  authToken: string | null;
}

export function AdminCmsPanel({ authToken }: AdminCmsPanelProps) {
  const {
    settings,
    notices,
    teachers,
    events,
    updateSettings,
    addNotice,
    deleteNotice,
    addTeacher,
    deleteTeacher,
    addEvent,
    deleteEvent,
  } = useSchool();

  const [activeTab, setActiveTab] = useState<CmsTab>('settings');
  const [toast, setToast] = useState<string | null>(null);

  // Settings local state
  const [formSettings, setFormSettings] = useState({
    nameBn: settings.nameBn,
    nameEn: settings.nameEn,
    motto: settings.motto,
    eiin: settings.eiin,
    established: settings.established,
    academicYear: settings.academicYear,
    shiftInfo: settings.shiftInfo,
    phone: settings.phone,
    email: settings.email,
    address: settings.address,
    principalName: settings.principalName,
    principalTitle: settings.principalTitle,
    principalMessage: settings.principalMessage,
  });

  // Notice form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<NoticeCategory>('সাধারণ');
  const [noticeDate, setNoticeDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [noticeContent, setNoticeContent] = useState('');
  const [noticePinned, setNoticePinned] = useState(true);

  // Teacher form
  const [tName, setTName] = useState('');
  const [tDesignation, setTDesignation] = useState('সহকারী শিক্ষক');
  const [tSubject, setTSubject] = useState<string>(PRIMARY_SUBJECTS[0]);
  const [tQual, setTQual] = useState('স্নাতকোত্তর (বি.এড)');
  const [tPhone, setTPhone] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tPassword, setTPassword] = useState('');

  // Teacher login credentials status
  const [configuredPhones, setConfiguredPhones] = useState<string[]>([]);
  const [pwEditTeacherId, setPwEditTeacherId] = useState<string | null>(null);
  const [pwEditValue, setPwEditValue] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    if (!authToken || activeTab !== 'teachers') return;
    fetch('/api/auth/teachers', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.configuredPhones)) {
          setConfiguredPhones(data.configuredPhones);
        }
      })
      .catch(() => {});
  }, [authToken, activeTab]);

  // Event form
  const [eTitle, setETitle] = useState('');
  const [eDate, setEDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [eTime, setETime] = useState('সকাল ১০:০০');
  const [eLocation, setELocation] = useState('বিদ্যালয় প্রাঙ্গণ');
  const [eCategory, setECategory] = useState('সাংস্কৃতিক');
  const [eDesc, setEDesc] = useState('');

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formSettings);
    setToast('বিদ্যালয়ের তথ্য সফলভাবে হালনাগাদ হয়েছে! পাবলিক ওয়েবসাইটে তাৎক্ষণিক প্রতিফলিত হবে।');
  };

  const handleAddNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) return;
    addNotice({
      title: noticeTitle.trim(),
      category: noticeCategory,
      date: noticeDate,
      content: noticeContent.trim(),
      pinned: noticePinned,
    });
    setNoticeTitle('');
    setNoticeContent('');
    setToast('নতুন নোটিশ প্রকাশিত হয়েছে! পাবলিক নিউজ টিকার ও নোটিশ বোর্ডে যুক্ত হয়েছে।');
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim()) return;
    const phoneVal = tPhone.trim() || '01700-000000';
    const created = addTeacher({
      name: tName.trim(),
      designation: tDesignation.trim() || 'সহকারী শিক্ষক',
      subject: tSubject,
      qualification: tQual.trim(),
      phone: phoneVal,
      email: tEmail.trim() || 'teacher@school.edu.bd',
      joinDate: new Date().toISOString().slice(0, 10),
      status: 'active',
    });

    if (authToken && tPassword.trim().length >= 6 && normalizePhone(phoneVal).length >= 10) {
      try {
        const res = await fetch('/api/auth/teachers/password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            id: created.id,
            name: created.name,
            phone: phoneVal,
            password: tPassword.trim(),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setConfiguredPhones((prev) =>
            prev.includes(data.phone) ? prev : [...prev, data.phone]
          );
        }
      } catch {
        // ignore network error; admin can set password from card
      }
    }

    setTName('');
    setTPhone('');
    setTEmail('');
    setTPassword('');
    setToast('নতুন শিক্ষকের প্রোফাইল সফলভাবে যুক্ত হয়েছে।');
  };

  const handleSetTeacherPassword = async (
    teacherId: string,
    teacherName: string,
    teacherPhone: string
  ) => {
    if (!authToken) return;
    if (pwEditValue.trim().length < 6) {
      setToast('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }
    setPwSaving(true);
    try {
      const res = await fetch('/api/auth/teachers/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          id: teacherId,
          name: teacherName,
          phone: teacherPhone,
          password: pwEditValue.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error || 'পাসওয়ার্ড সংরক্ষণ করা যায়নি।');
        return;
      }
      setConfiguredPhones((prev) =>
        prev.includes(data.phone) ? prev : [...prev, data.phone]
      );
      setPwEditTeacherId(null);
      setPwEditValue('');
      setToast(`${teacherName}-এর শিক্ষক পোর্টাল পাসওয়ার্ড সফলভাবে সেট হয়েছে।`);
    } catch {
      setToast('সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।');
    } finally {
      setPwSaving(false);
    }
  };

  const handleDeleteTeacher = async (teacherId: string, teacherPhone: string) => {
    deleteTeacher(teacherId);
    const norm = normalizePhone(teacherPhone);
    if (authToken && norm) {
      try {
        await fetch(`/api/auth/teachers/${encodeURIComponent(norm)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        setConfiguredPhones((prev) => prev.filter((p) => p !== norm));
      } catch {
        // ignore
      }
    }
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eTitle.trim()) return;
    addEvent({
      title: eTitle.trim(),
      date: eDate,
      time: eTime.trim(),
      location: eLocation.trim(),
      category: eCategory.trim(),
      description: eDesc.trim() || eTitle.trim(),
    });
    setETitle('');
    setEDesc('');
    setToast('নতুন ইভেন্ট ক্যালেন্ডারে যুক্ত হয়েছে।');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Globe className="h-5 w-5 text-emerald-700" />
          লাইভ ওয়েবসাইট CMS কন্ট্রোল প্যানেল
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          এখানে যেকোনো পরিবর্তন করলে তাৎক্ষণিকভাবে বিদ্যালয়ের পাবলিক ওয়েবসাইটে আপডেট হয়ে যাবে।
        </p>
      </div>

      {toast && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span className="font-medium">{toast}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline shrink-0"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl bg-white p-2 border border-slate-200 shadow-sm">
        {(
          [
            { id: 'settings', label: 'বিদ্যালয়ের তথ্য', icon: Globe },
            { id: 'notices', label: `নোটিশ বোর্ড (${notices.length})`, icon: Megaphone },
            { id: 'teachers', label: `শিক্ষকমণ্ডলী (${teachers.length})`, icon: Users },
            { id: 'events', label: `ইভেন্ট (${events.length})`, icon: Calendar },
          ] as { id: CmsTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                activeTab === t.id
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. Settings Tab */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                বিদ্যালয়ের নাম (বাংলা)
              </label>
              <input
                type="text"
                required
                value={formSettings.nameBn}
                onChange={(e) => setFormSettings({ ...formSettings, nameBn: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                বিদ্যালয়ের নাম (ইংরেজি)
              </label>
              <input
                type="text"
                required
                value={formSettings.nameEn}
                onChange={(e) => setFormSettings({ ...formSettings, nameEn: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-latin focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">মূলমন্ত্র (Motto)</label>
              <input
                type="text"
                value={formSettings.motto}
                onChange={(e) => setFormSettings({ ...formSettings, motto: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                শিফট তথ্য (একক শিফট)
              </label>
              <input
                type="text"
                value={formSettings.shiftInfo}
                onChange={(e) => setFormSettings({ ...formSettings, shiftInfo: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">শিক্ষাবর্ষ</label>
              <input
                type="text"
                value={formSettings.academicYear}
                onChange={(e) => setFormSettings({ ...formSettings, academicYear: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ফোন নম্বর</label>
              <input
                type="text"
                value={formSettings.phone}
                onChange={(e) => setFormSettings({ ...formSettings, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ইমেইল</label>
              <input
                type="email"
                value={formSettings.email}
                onChange={(e) => setFormSettings({ ...formSettings, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-latin focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">ঠিকানা</label>
              <input
                type="text"
                value={formSettings.address}
                onChange={(e) => setFormSettings({ ...formSettings, address: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">প্রধান শিক্ষকের নাম</label>
              <input
                type="text"
                value={formSettings.principalName}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, principalName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">পদবি</label>
              <input
                type="text"
                value={formSettings.principalTitle}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, principalTitle: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">প্রধান শিক্ষকের বাণী</label>
              <textarea
                rows={4}
                value={formSettings.principalMessage}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, principalMessage: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition"
            >
              <Save className="h-4 w-4" />
              পরিবর্তন সংরক্ষণ করুন
            </button>
          </div>
        </form>
      )}

      {/* 2. Notices Tab */}
      {activeTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleAddNotice}
            className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-3.5 h-fit"
          >
            <h3 className="text-base font-bold text-slate-900">নতুন নোটিশ প্রকাশ করুন</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">শিরোনাম *</label>
              <input
                type="text"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="নোটিশের শিরোনাম লিখুন..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ক্যাটাগরি</label>
                <select
                  value={noticeCategory}
                  onChange={(e) => setNoticeCategory(e.target.value as NoticeCategory)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {NOTICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">তারিখ</label>
                <input
                  type="date"
                  value={noticeDate}
                  onChange={(e) => setNoticeDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">বিস্তারিত বিবরণ *</label>
              <textarea
                rows={4}
                required
                value={noticeContent}
                onChange={(e) => setNoticeContent(e.target.value)}
                placeholder="নোটিশের বিস্তারিত লিখুন..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={noticePinned}
                onChange={(e) => setNoticePinned(e.target.checked)}
                className="rounded text-emerald-700 focus:ring-emerald-600"
              />
              হোমপেজ নিউজ টিকারে পিন করুন
            </label>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white transition"
            >
              <Plus className="h-4 w-4" />
              নোটিশ প্রকাশ করুন
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {notices.map((n) => (
              <div
                key={n.id}
                className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm flex items-start justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold">
                      {n.category}
                    </span>
                    <span className="text-xs text-slate-500 font-latin">{n.date}</span>
                    {n.pinned && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                        <Pin className="h-3 w-3" /> পিন করা
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-slate-900">{n.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{n.content}</p>
                </div>
                <button
                  onClick={() => deleteNotice(n.id)}
                  className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 shrink-0 transition"
                  title="মুছে ফেলুন"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Teachers Tab */}
      {activeTab === 'teachers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleAddTeacher}
            className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-3.5 h-fit"
          >
            <h3 className="text-base font-bold text-slate-900">নতুন শিক্ষক যুক্ত করুন</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">শিক্ষকের নাম *</label>
              <input
                type="text"
                required
                value={tName}
                onChange={(e) => setTName(e.target.value)}
                placeholder="যেমন: মোসাঃ ফারজানা ইয়াসমিন"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">পদবি</label>
              <input
                type="text"
                value={tDesignation}
                onChange={(e) => setTDesignation(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">বিষয় (প্রাথমিক)</label>
              <select
                value={tSubject}
                onChange={(e) => setTSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {PRIMARY_SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">শিক্ষাগত যোগ্যতা</label>
              <input
                type="text"
                value={tQual}
                onChange={(e) => setTQual(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ফোন</label>
                <input
                  type="text"
                  value={tPhone}
                  onChange={(e) => setTPhone(e.target.value)}
                  placeholder="017..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ইমেইল</label>
                <input
                  type="email"
                  value={tEmail}
                  onChange={(e) => setTEmail(e.target.value)}
                  placeholder="name@school.edu"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                পোর্টাল লগইন পাসওয়ার্ড (ঐচ্ছিক, কমপক্ষে ৬ অক্ষর)
              </label>
              <input
                type="password"
                value={tPassword}
                onChange={(e) => setTPassword(e.target.value)}
                placeholder="শিক্ষক লগইনের জন্য পাসওয়ার্ড দিন"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white transition"
            >
              <Plus className="h-4 w-4" />
              শিক্ষক যুক্ত করুন
            </button>
          </form>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            {teachers.map((t) => {
              const normPhone = normalizePhone(t.phone);
              const hasPassword = configuredPhones.includes(normPhone);
              const isEditingPw = pwEditTeacherId === t.id;

              return (
                <div
                  key={t.id}
                  className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="font-bold text-slate-900">{t.name}</div>
                      <div className="text-xs font-semibold text-emerald-700">
                        {t.designation} • {t.subject}
                      </div>
                      <div className="text-xs text-slate-500">{t.qualification}</div>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="text-xs text-slate-600 font-latin">{t.phone}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            hasPassword
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {hasPassword ? 'লগইন সক্রিয়' : 'পাসওয়ার্ড সেট নেই'}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteTeacher(t.id, t.phone)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 shrink-0"
                      title="মুছে ফেলুন"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {isEditingPw ? (
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <input
                        type="password"
                        value={pwEditValue}
                        onChange={(e) => setPwEditValue(e.target.value)}
                        placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={pwSaving}
                          onClick={() => handleSetTeacherPassword(t.id, t.name, t.phone)}
                          className="rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                        >
                          {pwSaving ? 'সংরক্ষণ...' : 'সংরক্ষণ'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPwEditTeacherId(null);
                            setPwEditValue('');
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          বাতিল
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPwEditTeacherId(t.id);
                        setPwEditValue('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      {hasPassword ? 'পাসওয়ার্ড পরিবর্তন' : 'পাসওয়ার্ড সেট করুন'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Events Tab */}
      {activeTab === 'events' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleAddEvent}
            className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-3.5 h-fit"
          >
            <h3 className="text-base font-bold text-slate-900">নতুন ইভেন্ট যুক্ত করুন</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ইভেন্টের নাম *</label>
              <input
                type="text"
                required
                value={eTitle}
                onChange={(e) => setETitle(e.target.value)}
                placeholder="যেমন: বার্ষিক ক্রীড়া ও পুরস্কার বিতরণী"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">তারিখ</label>
                <input
                  type="date"
                  value={eDate}
                  onChange={(e) => setEDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">সময়</label>
                <input
                  type="text"
                  value={eTime}
                  onChange={(e) => setETime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">স্থান</label>
                <input
                  type="text"
                  value={eLocation}
                  onChange={(e) => setELocation(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ক্যাটাগরি</label>
                <input
                  type="text"
                  value={eCategory}
                  onChange={(e) => setECategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">বিবরণ</label>
              <textarea
                rows={3}
                value={eDesc}
                onChange={(e) => setEDesc(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white transition"
            >
              <Plus className="h-4 w-4" />
              ইভেন্ট যুক্ত করুন
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm flex items-start justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 text-xs font-bold">
                      {ev.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      {ev.date} • {ev.time} • {ev.location}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900">{ev.title}</h4>
                  <p className="text-xs text-slate-600">{ev.description}</p>
                </div>
                <button
                  onClick={() => deleteEvent(ev.id)}
                  className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 shrink-0"
                  title="মুছে ফেলুন"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
