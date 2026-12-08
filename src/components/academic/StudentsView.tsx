import React, { useMemo, useState } from 'react';
import {
  Users,
  Search,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  X,
  Phone,
  MapPin,
  Droplets,
  Calendar,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  CreditCard,
  UserCheck,
  Filter,
  KeyRound,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_CLASSES, SECTION_LIST, Student } from '../../types/school';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const STATUS_META: Record<
  Student['status'],
  { label: string; badge: string }
> = {
  active: {
    label: 'সক্রিয়',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  inactive: {
    label: 'নিষ্ক্রিয়',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  graduated: {
    label: 'উত্তীর্ণ',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
  },
};

interface StudentFormState {
  name: string;
  gender: 'boy' | 'girl';
  className: string;
  section: string;
  roll: number;
  studentId: string;
  password: string;
  guardianName: string;
  guardianPhone: string;
  bloodGroup: string;
  dob: string;
  address: string;
  status: Student['status'];
  admissionDate: string;
  attendanceRate: number;
}

function createEmptyForm(defaultRoll = 1): StudentFormState {
  return {
    name: '',
    gender: 'boy',
    className: SCHOOL_CLASSES[0],
    section: SECTION_LIST[0],
    roll: defaultRoll,
    studentId: '',
    password: '',
    guardianName: '',
    guardianPhone: '',
    bloodGroup: 'O+',
    dob: '2019-01-01',
    address: '',
    status: 'active',
    admissionDate: new Date().toISOString().slice(0, 10),
    attendanceRate: 100,
  };
}

export function StudentsView() {
  const {
    students,
    feeInvoices,
    results,
    settings,
    addStudent,
    updateStudent,
    deleteStudent,
    resetUserPassword,
  } = useSchool();

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentFormState>(createEmptyForm());

  // Detail slide-over drawer (track by ID so updates like password reset reflect live)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Newly created student login credentials banner
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    className: string;
    loginId: string;
    password: string;
  } | null>(null);

  // Password visibility & copy feedback
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<Student | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyCredentials = (id: string, name: string, loginId: string, password: string) => {
    const text = `শিক্ষার্থী: ${name}\nলগইন আইডি: ${loginId}\nপাসওয়ার্ড: ${password}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    showToast(`"${name}"-এর লগইন আইডি ও পাসওয়ার্ড কপি করা হয়েছে।`);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2500);
  };

  const openResetPasswordModal = (student: Student) => {
    setResetTarget(student);
    setNewPasswordInput('');
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    const trimmed = newPasswordInput.trim();
    if (trimmed.length < 4) return;
    resetUserPassword('student', resetTarget.id, trimmed);
    showToast(`"${resetTarget.name}"-এর পাসওয়ার্ড সফলভাবে রিসেট করা হয়েছে।`);
    setResetTarget(null);
    setNewPasswordInput('');
  };

  const generateRandomPin = () => {
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    setNewPasswordInput(pin);
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) => {
        if (classFilter !== 'all' && s.className !== classFilter) return false;
        if (sectionFilter !== 'all' && s.section !== sectionFilter) return false;
        if (statusFilter !== 'all' && s.status !== statusFilter) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          (s.loginId ?? '').toLowerCase().includes(q) ||
          String(s.roll).includes(q) ||
          s.guardianName.toLowerCase().includes(q) ||
          s.guardianPhone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const classDiff =
          SCHOOL_CLASSES.indexOf(a.className as (typeof SCHOOL_CLASSES)[number]) -
          SCHOOL_CLASSES.indexOf(b.className as (typeof SCHOOL_CLASSES)[number]);
        if (classDiff !== 0) return classDiff;
        if (a.section !== b.section) return a.section.localeCompare(b.section);
        return a.roll - b.roll;
      });
  }, [students, searchQuery, classFilter, sectionFilter, statusFilter]);

  const summary = useMemo(() => {
    const total = students.length;
    const active = students.filter((s) => s.status === 'active').length;
    const avgAttendance =
      total > 0
        ? Math.round(
            students.reduce((sum, s) => sum + s.attendanceRate, 0) / total
          )
        : 0;
    const classCounts = SCHOOL_CLASSES.filter((cls) =>
      students.some((s) => s.className === cls)
    ).length;
    return { total, active, avgAttendance, classCounts };
  }, [students]);

  const openAddModal = () => {
    const defaultClass = classFilter !== 'all' ? classFilter : SCHOOL_CLASSES[0];
    const defaultSection = sectionFilter !== 'all' ? sectionFilter : SECTION_LIST[0];
    const nextRoll =
      students
        .filter((s) => s.className === defaultClass && s.section === defaultSection)
        .reduce((max, s) => Math.max(max, s.roll), 0) + 1;

    setEditingStudent(null);
    setForm({
      ...createEmptyForm(nextRoll),
      className: defaultClass,
      section: defaultSection,
    });
    setModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setForm({
      name: student.name,
      gender: student.gender ?? 'boy',
      className: student.className,
      section: student.section,
      roll: student.roll,
      studentId: student.studentId,
      password: student.password ?? '',
      guardianName: student.guardianName,
      guardianPhone: student.guardianPhone,
      bloodGroup: student.bloodGroup,
      dob: student.dob,
      address: student.address,
      status: student.status,
      admissionDate: student.admissionDate,
      attendanceRate: student.attendanceRate,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.guardianName.trim()) return;

    if (editingStudent) {
      updateStudent(editingStudent.id, {
        name: form.name.trim(),
        gender: form.gender,
        className: form.className,
        section: form.section,
        roll: Number(form.roll) || 1,
        studentId: form.studentId.trim() || editingStudent.studentId,
        loginId: form.studentId.trim() || editingStudent.loginId || editingStudent.studentId,
        password: form.password.trim() || editingStudent.password || '123456',
        guardianName: form.guardianName.trim(),
        guardianPhone: form.guardianPhone.trim(),
        bloodGroup: form.bloodGroup,
        dob: form.dob,
        address: form.address.trim(),
        status: form.status,
        admissionDate: form.admissionDate,
        attendanceRate: Number(form.attendanceRate) || 0,
      });
      showToast(`"${form.name}"-এর তথ্য সফলভাবে হালনাগাদ করা হয়েছে।`);
    } else {
      const created = addStudent({
        name: form.name.trim(),
        gender: form.gender,
        className: form.className,
        section: form.section,
        roll: Number(form.roll) || 1,
        studentId: form.studentId.trim() || undefined,
        password: form.password.trim() || undefined,
        guardianName: form.guardianName.trim(),
        guardianPhone: form.guardianPhone.trim(),
        bloodGroup: form.bloodGroup,
        dob: form.dob,
        address: form.address.trim(),
        status: form.status,
        admissionDate: form.admissionDate,
        attendanceRate: Number(form.attendanceRate) || 100,
      });
      setCreatedCredentials({
        name: created.name,
        className: created.className,
        loginId: created.loginId || created.studentId,
        password: created.password || '123456',
      });
      showToast(
        `নতুন শিক্ষার্থী "${created.name}" (${created.studentId}) যুক্ত করা হয়েছে।`
      );
    }
    setModalOpen(false);
  };

  const handleDelete = (student: Student) => {
    if (
      !window.confirm(
        `আপনি কি "${student.name}" (${student.studentId})-এর প্রোফাইল মুছে ফেলতে চান?`
      )
    ) {
      return;
    }
    deleteStudent(student.id);
    if (selectedStudentId === student.id) {
      setSelectedStudentId(null);
    }
    showToast(`"${student.name}"-এর প্রোফাইল মুছে ফেলা হয়েছে।`);
  };

  // Drawer computed info
  const drawerInvoices = useMemo(() => {
    if (!selectedStudent) return [];
    return feeInvoices.filter((inv) => inv.studentId === selectedStudent.studentId);
  }, [selectedStudent, feeInvoices]);

  const drawerResults = useMemo(() => {
    if (!selectedStudent) return [];
    return results.filter((res) => res.studentId === selectedStudent.studentId);
  }, [selectedStudent, results]);

  return (
    <div className="space-y-6">
      {/* Header with Prominent Add Student Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Users className="h-5 w-5" />
            </div>
            শিক্ষার্থী ডিরেক্টরি ও লগইন ব্যবস্থাপনা
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            নার্সারি থেকে ৫ম শ্রেণি • {settings.shiftInfo} • প্রতিটি শিক্ষার্থীর নিজস্ব লগইন আইডি ও পাসওয়ার্ড
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 active:scale-[0.99] transition shrink-0"
        >
          <Plus className="h-5 w-5 stroke-[2.5]" />
          নতুন শিক্ষার্থী যুক্ত করুন
        </button>
      </div>

      {/* Newly Created Student Login Credentials Confirmation Card */}
      {createdCredentials && (
        <div className="rounded-2xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-[#F1F0FF] p-5 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  শিক্ষার্থীর লগইন আইডি ও পাসওয়ার্ড তৈরি হয়েছে
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {createdCredentials.name} ({createdCredentials.className})
                </h3>
                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-lg bg-white border border-emerald-200 px-3 py-1.5 text-xs">
                    <span className="text-slate-500">লগইন আইডি:</span>
                    <span className="font-mono font-bold text-emerald-800 text-sm">
                      {createdCredentials.loginId}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-lg bg-white border border-emerald-200 px-3 py-1.5 text-xs">
                    <span className="text-slate-500">পাসওয়ার্ড:</span>
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {createdCredentials.password}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end md:self-center">
              <button
                type="button"
                onClick={() =>
                  copyCredentials(
                    'created-banner',
                    createdCredentials.name,
                    createdCredentials.loginId,
                    createdCredentials.password
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition"
              >
                {copiedId === 'created-banner' ? (
                  <>
                    <Check className="h-4 w-4" />
                    কপি হয়েছে
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    কপি করুন
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setCreatedCredentials(null)}
                className="rounded-xl p-2 text-slate-500 hover:bg-white/80 hover:text-slate-700 transition"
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
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">মোট শিক্ষার্থী</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{summary.total}</div>
          <div className="text-xs text-slate-500 mt-0.5">
            নার্সারি – ৫ম শ্রেণি
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">সক্রিয় শিক্ষার্থী</span>
            <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <UserCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">{summary.active}</div>
          <div className="text-xs text-slate-500 mt-0.5">বর্তমানে অধ্যয়নরত</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">গড় উপস্থিতি</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {summary.avgAttendance}%
          </div>
          <div className="text-xs text-slate-500 mt-0.5">একক শিফট উপস্থিতি</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">সক্রিয় শ্রেণি</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-700">
              <GraduationCap className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {summary.classCounts} / {SCHOOL_CLASSES.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            ফিল্টারে প্রদর্শিত: {filteredStudents.length} জন
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম, লগইন আইডি (SB-2026-...), রোল বা অভিভাবকের ফোন খুঁজুন..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <div className="relative">
              <Filter className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2.5 text-sm text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                <option value="all">সকল শ্রেণি (নার্সারি–৫ম)</option>
                {SCHOOL_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-2">
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              <option value="all">সকল শাখা</option>
              {SECTION_LIST.map((sec) => (
                <option key={sec} value={sec}>
                  শাখা {sec}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              <option value="all">সকল স্ট্যাটাস</option>
              <option value="active">সক্রিয়</option>
              <option value="inactive">নিষ্ক্রিয়</option>
              <option value="graduated">উত্তীর্ণ</option>
            </select>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-4">শিক্ষার্থী</th>
                <th className="py-3.5 px-4">শ্রেণি ও রোল</th>
                <th className="py-3.5 px-4">লগইন আইডি ও পাসওয়ার্ড</th>
                <th className="py-3.5 px-4">অভিভাবক ও যোগাযোগ</th>
                <th className="py-3.5 px-4">উপস্থিতি</th>
                <th className="py-3.5 px-4">স্ট্যাটাস</th>
                <th className="py-3.5 px-4 text-right">কার্যক্রম</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    কোনো শিক্ষার্থী পাওয়া যায়নি। ফিল্টার পরিবর্তন করুন বা নতুন শিক্ষার্থী যুক্ত করুন।
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu) => {
                  const statusMeta = STATUS_META[stu.status];
                  const loginId = stu.loginId || stu.studentId;
                  const password = stu.password || '123456';
                  const isPwVisible = !!visiblePasswords[stu.id];

                  return (
                    <tr
                      key={stu.id}
                      className="hover:bg-emerald-50/30 transition cursor-pointer"
                      onClick={() => setSelectedStudentId(stu.id)}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold text-sm ${
                              stu.gender === 'girl'
                                ? 'bg-[#FAE27C]/60 text-amber-900'
                                : 'bg-[#C3EBFA]/70 text-sky-900'
                            }`}
                          >
                            {stu.name.slice(0, 1)}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">
                              {stu.name}
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-1.5">
                              <span>{stu.gender === 'girl' ? 'ছাত্রী' : 'ছাত্র'}</span>
                              <span>•</span>
                              <span className="text-rose-600 font-medium">
                                {stu.bloodGroup}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800">
                          {stu.className} ({stu.section})
                        </div>
                        <div className="text-xs text-slate-500">রোল: {stu.roll}</div>
                      </td>
                      <td
                        className="py-3.5 px-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="space-y-1">
                          <div className="inline-flex items-center gap-1.5 rounded-md bg-[#EDF9FD] border border-sky-200/70 px-2 py-0.5 text-xs font-mono font-bold text-slate-800">
                            <KeyRound className="h-3 w-3 text-sky-600" />
                            {loginId}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="text-slate-500">পাস:</span>
                            <span className="font-mono font-semibold text-slate-800">
                              {isPwVisible ? password : '••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() => togglePasswordVisibility(stu.id)}
                              title={isPwVisible ? 'লুকান' : 'দেখুন'}
                              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              {isPwVisible ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                copyCredentials(stu.id, stu.name, loginId, password)
                              }
                              title="লগইন তথ্য কপি করুন"
                              className="rounded p-0.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700"
                            >
                              {copiedId === stu.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openResetPasswordModal(stu)}
                              title="পাসওয়ার্ড রিসেট করুন"
                              className="rounded p-0.5 text-slate-400 hover:bg-amber-50 hover:text-amber-700"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-800">{stu.guardianName}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="h-3 w-3 text-emerald-600" />
                          {stu.guardianPhone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-14 h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                stu.attendanceRate >= 90
                                  ? 'bg-emerald-500'
                                  : stu.attendanceRate >= 80
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.min(100, stu.attendanceRate)}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-slate-700">
                            {stu.attendanceRate}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badge}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td
                        className="py-3.5 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setSelectedStudentId(stu.id)}
                            title="বিস্তারিত দেখুন"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(stu)}
                            title="সম্পাদনা করুন"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700 transition"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(stu)}
                            title="মুছে ফেলুন"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-gradient-to-r from-emerald-800 to-teal-800 px-6 py-4 text-white flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {editingStudent ? 'শিক্ষার্থীর তথ্য সম্পাদনা' : 'নতুন শিক্ষার্থী নিবন্ধন'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-emerald-100 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    শিক্ষার্থীর পূর্ণ নাম *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="যেমন: তানভীর আহমেদ চৌধুরী"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    লিঙ্গ (ছাত্র / ছাত্রী) *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, gender: 'boy' })}
                      className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                        form.gender === 'boy'
                          ? 'bg-[#EDF9FD] border-sky-400 text-sky-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      ছাত্র
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, gender: 'girl' })}
                      className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                        form.gender === 'girl'
                          ? 'bg-[#FEFCE8] border-amber-400 text-amber-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      ছাত্রী
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    শ্রেণি *
                  </label>
                  <select
                    value={form.className}
                    onChange={(e) => setForm({ ...form, className: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    {SCHOOL_CLASSES.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      শাখা
                    </label>
                    <select
                      value={form.section}
                      onChange={(e) => setForm({ ...form, section: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                    >
                      {SECTION_LIST.map((sec) => (
                        <option key={sec} value={sec}>
                          শাখা {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      রোল নং *
                    </label>
                    <input
                      required
                      type="number"
                      min={1}
                      value={form.roll}
                      onChange={(e) =>
                        setForm({ ...form, roll: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    অভিভাবকের নাম *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.guardianName}
                    onChange={(e) =>
                      setForm({ ...form, guardianName: e.target.value })
                    }
                    placeholder="যেমন: মো. রফিকুল ইসলাম"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    অভিভাবকের মোবাইল *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.guardianPhone}
                    onChange={(e) =>
                      setForm({ ...form, guardianPhone: e.target.value })
                    }
                    placeholder="017XX-XXXXXX"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    শিক্ষার্থী / লগইন আইডি (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={form.studentId}
                    onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                    placeholder="খালি রাখলে অটো তৈরি হবে (SB-2026-...)"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    লগইন পাসওয়ার্ড (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="যেমন: 123456"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-emerald-500 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    খালি রাখলে স্বয়ংক্রিয় পাসওয়ার্ড তৈরি হবে
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    রক্তের গ্রুপ
                  </label>
                  <select
                    value={form.bloodGroup}
                    onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    জন্ম তারিখ
                  </label>
                  <input
                    type="date"
                    value={form.dob}
                    onChange={(e) => setForm({ ...form, dob: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    স্ট্যাটাস
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as Student['status'],
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="active">সক্রিয়</option>
                    <option value="inactive">নিষ্ক্রিয়</option>
                    <option value="graduated">উত্তীর্ণ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    বর্তমান ঠিকানা
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="বাড়ি নং, রোড, এলাকা, ঢাকা"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                >
                  {editingStudent ? 'হালনাগাদ করুন' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Student Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-amber-400" />
                <h3 className="font-bold text-base">শিক্ষার্থীর পাসওয়ার্ড রিসেট</h3>
              </div>
              <button
                onClick={() => setResetTarget(null)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleResetPasswordSubmit} className="p-5 space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                <div className="font-bold text-slate-900 text-sm">
                  {resetTarget.name}
                </div>
                <div className="text-slate-600">
                  লগইন আইডি:{' '}
                  <span className="font-mono font-bold text-emerald-700">
                    {resetTarget.loginId || resetTarget.studentId}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    নতুন পাসওয়ার্ড (কমপক্ষে ৪ অক্ষর) *
                  </label>
                  <button
                    type="button"
                    onClick={generateRandomPin}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    অটো পিন তৈরি করুন
                  </button>
                </div>
                <input
                  required
                  minLength={4}
                  type="text"
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="নতুন পাসওয়ার্ড লিখুন"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
                >
                  পাসওয়ার্ড আপডেট করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Detail Slide-over Drawer */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col overflow-hidden">
            <div className="bg-gradient-to-br from-emerald-900 to-teal-800 p-6 text-white">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 border border-white/25 text-2xl font-bold">
                    {selectedStudent.name.slice(0, 1)}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold leading-snug">
                      {selectedStudent.name}
                    </h2>
                    <p className="text-xs text-emerald-100 font-mono">
                      {selectedStudent.studentId} • {selectedStudent.className} (শাখা{' '}
                      {selectedStudent.section}) • রোল {selectedStudent.roll}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedStudentId(null)}
                  className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Student Login Credentials Card */}
              <div className="rounded-xl border border-[#CFCEFF] bg-[#F1F0FF]/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <KeyRound className="h-4 w-4 text-violet-600" />
                    পোর্টাল লগইন তথ্য
                  </span>
                  <button
                    type="button"
                    onClick={() => openResetPasswordModal(selectedStudent)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-violet-400 hover:text-violet-700 transition"
                  >
                    <RefreshCw className="h-3 w-3" />
                    পাসওয়ার্ড রিসেট
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg bg-white border border-slate-200/80 px-3 py-2">
                    <div className="text-[10px] text-slate-500">লগইন আইডি</div>
                    <div className="font-mono text-xs font-bold text-slate-900 mt-0.5">
                      {selectedStudent.loginId || selectedStudent.studentId}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200/80 px-3 py-2">
                    <div className="text-[10px] text-slate-500">পাসওয়ার্ড</div>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {visiblePasswords[`drawer-${selectedStudent.id}`]
                          ? selectedStudent.password || '123456'
                          : '••••••'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          togglePasswordVisibility(`drawer-${selectedStudent.id}`)
                        }
                        className="text-slate-400 hover:text-slate-700"
                      >
                        {visiblePasswords[`drawer-${selectedStudent.id}`] ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    copyCredentials(
                      `drawer-copy-${selectedStudent.id}`,
                      selectedStudent.name,
                      selectedStudent.loginId || selectedStudent.studentId,
                      selectedStudent.password || '123456'
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-white border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  {copiedId === `drawer-copy-${selectedStudent.id}` ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      কপি করা হয়েছে
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      লগইন আইডি ও পাসওয়ার্ড কপি করুন
                    </>
                  )}
                </button>
              </div>

              {/* Attendance Highlight */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-emerald-800">
                    সামগ্রিক উপস্থিতির হার
                  </div>
                  <div className="text-2xl font-bold text-emerald-900 mt-0.5">
                    {selectedStudent.attendanceRate}%
                  </div>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    STATUS_META[selectedStudent.status].badge
                  }`}
                >
                  {STATUS_META[selectedStudent.status].label}
                </span>
              </div>

              {/* Personal Info */}
              <div className="space-y-2.5 text-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  ব্যক্তিগত ও অভিভাবকের তথ্য
                </h3>
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <span className="text-slate-500">লিঙ্গ</span>
                    <span className="font-medium text-slate-800">
                      {selectedStudent.gender === 'girl' ? 'ছাত্রী' : 'ছাত্র'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <span className="text-slate-500">অভিভাবক</span>
                    <span className="font-medium text-slate-800">
                      {selectedStudent.guardianName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-emerald-600" /> মোবাইল
                    </span>
                    <span className="font-medium text-slate-800">
                      {selectedStudent.guardianPhone}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Droplets className="h-3.5 w-3.5 text-rose-500" /> রক্তের গ্রুপ
                    </span>
                    <span className="font-semibold text-rose-700">
                      {selectedStudent.bloodGroup}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" /> জন্ম তারিখ
                    </span>
                    <span className="text-slate-800">{selectedStudent.dob}</span>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <div className="text-slate-500 flex items-center gap-1.5 mb-0.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" /> ঠিকানা
                    </div>
                    <div className="text-slate-800 text-xs">
                      {selectedStudent.address || 'উল্লেখ নেই'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Fee Status */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5" /> ফি স্ট্যাটাস ({drawerInvoices.length})
                </h3>
                {drawerInvoices.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                    কোনো ফি ইনভয়েস পাওয়া যায়নি।
                  </div>
                ) : (
                  <div className="space-y-2">
                    {drawerInvoices.map((inv) => (
                      <div
                        key={inv.id}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-800">
                            {inv.title}
                          </div>
                          <div className="text-slate-500 mt-0.5">
                            মোট ৳{inv.amount} • পরিশোধিত ৳{inv.paidAmount}
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-semibold ${
                            inv.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-700'
                              : inv.status === 'partial'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {inv.status === 'paid'
                            ? 'পরিশোধিত'
                            : inv.status === 'partial'
                            ? 'আংশিক'
                            : 'বকেয়া'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Exam Results */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" /> সাম্প্রতিক পরীক্ষার ফলাফল (
                  {drawerResults.length})
                </h3>
                {drawerResults.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 flex flex-col items-center gap-1">
                    <AlertCircle className="h-4 w-4 text-slate-400" />
                    এখনো কোনো পরীক্ষার ফলাফল যুক্ত হয়নি।
                  </div>
                ) : (
                  <div className="space-y-2">
                    {drawerResults.map((res) => (
                      <div
                        key={res.id}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-sm font-semibold text-slate-800">
                            {res.examName} ({res.year})
                          </div>
                          <div className="text-xs text-slate-500">
                            মোট নম্বর: {res.totalMarks} • {res.subjects.length}টি বিষয়
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-emerald-700">
                            GPA {res.gpa.toFixed(2)}
                          </div>
                          <span className="inline-block rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                            {res.grade}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-slate-200 p-4 bg-slate-50 flex items-center justify-between gap-3">
              <button
                onClick={() => openEditModal(selectedStudent)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
              >
                <Edit3 className="h-4 w-4" />
                তথ্য সম্পাদনা
              </button>
              <button
                onClick={() => setSelectedStudentId(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
