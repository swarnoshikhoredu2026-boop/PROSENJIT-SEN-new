import React, { useMemo, useState } from 'react';
import {
  Users,
  Search,
  Plus,
  Edit3,
  Trash2,
  Eye,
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
  Mail,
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
  className: string;
  section: string;
  roll: number;
  studentId: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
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
    className: SCHOOL_CLASSES[0],
    section: SECTION_LIST[0],
    roll: defaultRoll,
    studentId: '',
    guardianName: '',
    guardianPhone: '',
    guardianEmail: '',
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
  } = useSchool();

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentFormState>(createEmptyForm());

  // Detail slide-over drawer
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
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
          String(s.roll).includes(q) ||
          s.guardianName.toLowerCase().includes(q) ||
          s.guardianPhone.toLowerCase().includes(q) ||
          (s.guardianEmail || '').toLowerCase().includes(q)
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
      className: student.className,
      section: student.section,
      roll: student.roll,
      studentId: student.studentId,
      guardianName: student.guardianName,
      guardianPhone: student.guardianPhone,
      guardianEmail: student.guardianEmail || '',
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
        ...form,
        guardianEmail: form.guardianEmail.trim() || undefined,
        roll: Number(form.roll) || 1,
        attendanceRate: Number(form.attendanceRate) || 0,
      });
      if (selectedStudent?.id === editingStudent.id) {
        setSelectedStudent({
          ...editingStudent,
          ...form,
          guardianEmail: form.guardianEmail.trim() || undefined,
          roll: Number(form.roll) || 1,
          attendanceRate: Number(form.attendanceRate) || 0,
        });
      }
      showToast(`"${form.name}"-এর তথ্য সফলভাবে হালনাগাদ করা হয়েছে।`);
    } else {
      const created = addStudent({
        name: form.name.trim(),
        className: form.className,
        section: form.section,
        roll: Number(form.roll) || 1,
        studentId: form.studentId.trim() || undefined,
        guardianName: form.guardianName.trim(),
        guardianPhone: form.guardianPhone.trim(),
        guardianEmail: form.guardianEmail.trim() || undefined,
        bloodGroup: form.bloodGroup,
        dob: form.dob,
        address: form.address.trim(),
        status: form.status,
        admissionDate: form.admissionDate,
        attendanceRate: Number(form.attendanceRate) || 100,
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
    if (selectedStudent?.id === student.id) {
      setSelectedStudent(null);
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Users className="h-6 w-6 text-emerald-700" />
            শিক্ষার্থী ডিরেক্টরি
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            নার্সারি থেকে ৫ম শ্রেণি • {settings.shiftInfo}
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
        >
          <Plus className="h-4 w-4" />
          নতুন শিক্ষার্থী যুক্ত করুন
        </button>
      </div>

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
              placeholder="নাম, আইডি (SB-2026-...), রোল বা অভিভাবকের ফোন খুঁজুন..."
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
                <th className="py-3.5 px-4">শিক্ষার্থী ও আইডি</th>
                <th className="py-3.5 px-4">শ্রেণি ও রোল</th>
                <th className="py-3.5 px-4">অভিভাবক ও যোগাযোগ</th>
                <th className="py-3.5 px-4">রক্তের গ্রুপ</th>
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
                  return (
                    <tr
                      key={stu.id}
                      className="hover:bg-emerald-50/30 transition cursor-pointer"
                      onClick={() => setSelectedStudent(stu)}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 font-bold text-sm">
                            {stu.name.slice(0, 1)}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">
                              {stu.name}
                            </div>
                            <div className="text-xs font-mono text-slate-500">
                              {stu.studentId}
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
                      <td className="py-3.5 px-4">
                        <div className="text-slate-800">{stu.guardianName}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="h-3 w-3 text-emerald-600" />
                          {stu.guardianPhone}
                        </div>
                        {stu.guardianEmail && (
                          <div className="text-xs text-emerald-700 flex items-center gap-1 mt-0.5 font-latin">
                            <Mail className="h-3 w-3 text-emerald-600 shrink-0" />
                            <span className="truncate max-w-[180px]">{stu.guardianEmail}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 border border-rose-200">
                          <Droplets className="h-3 w-3" />
                          {stu.bloodGroup}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 rounded-full bg-slate-100 overflow-hidden">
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
                            onClick={() => setSelectedStudent(stu)}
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
                <div className="sm:col-span-2">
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
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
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
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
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

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    অভিভাবকের ইমেইল (অনুপস্থিতি ও ফি অটো-ইমেইলের জন্য)
                  </label>
                  <input
                    type="email"
                    value={form.guardianEmail}
                    onChange={(e) =>
                      setForm({ ...form, guardianEmail: e.target.value })
                    }
                    placeholder="guardian@example.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-latin focus:border-emerald-500 focus:outline-none"
                  />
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
                    শিক্ষার্থী আইডি (ঐচ্ছিক - খালি রাখলে অটো তৈরি হবে)
                  </label>
                  <input
                    type="text"
                    value={form.studentId}
                    onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                    placeholder="SB-2026-0103"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-emerald-500 focus:outline-none"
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

                <div className="sm:col-span-2">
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
                  onClick={() => setSelectedStudent(null)}
                  className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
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
                  <div className="flex items-center justify-between px-3.5 py-2.5 gap-2">
                    <span className="text-slate-500 flex items-center gap-1.5 shrink-0">
                      <Mail className="h-3.5 w-3.5 text-emerald-600" /> ইমেইল
                    </span>
                    <span className="font-medium text-slate-800 font-latin truncate">
                      {selectedStudent.guardianEmail || 'যুক্ত নেই'}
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
                onClick={() => setSelectedStudent(null)}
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
