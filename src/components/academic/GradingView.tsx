import React, { useMemo, useState } from 'react';
import {
  Award,
  Plus,
  Printer,
  Trash2,
  X,
  Trophy,
  CheckCircle2,
  BookOpen,
  FileText,
  Sparkles,
  PlusCircle,
} from 'lucide-react';
import {
  useSchool,
  calculateNCTBGrade,
  calculateOverallGradeFromGPA,
} from '../../context/SchoolContext';
import {
  ExamResult,
  PRIMARY_SUBJECTS,
  SCHOOL_CLASSES,
} from '../../types/school';

const DEFAULT_EXAMS = [
  'অর্ধ-বার্ষিক পরীক্ষা',
  'বার্ষিক পরীক্ষা',
  '১ম সাময়িক পরীক্ষা',
  '২য় সাময়িক পরীক্ষা',
];

function getDefaultSubjectsForClass(className: string): { name: string; marks: number; fullMarks: number }[] {
  if (className === 'নার্সারি' || className === 'কেজি' || className === '১ম শ্রেণি' || className === '২য় শ্রেণি') {
    return [
      { name: 'বাংলা', marks: 80, fullMarks: 100 },
      { name: 'ইংরেজি', marks: 80, fullMarks: 100 },
      { name: 'গণিত', marks: 85, fullMarks: 100 },
      { name: 'চিত্রাঙ্কন', marks: 90, fullMarks: 100 },
    ];
  }
  return [
    { name: 'বাংলা', marks: 80, fullMarks: 100 },
    { name: 'ইংরেজি', marks: 78, fullMarks: 100 },
    { name: 'গণিত', marks: 85, fullMarks: 100 },
    { name: 'প্রাথমিক বিজ্ঞান', marks: 82, fullMarks: 100 },
    { name: 'বাংলাদেশ ও বিশ্বপরিচয়', marks: 80, fullMarks: 100 },
    { name: 'ধর্ম ও নৈতিক শিক্ষা', marks: 88, fullMarks: 100 },
  ];
}

function gradeBadgeClass(grade: string): string {
  switch (grade) {
    case 'A+':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'A':
      return 'bg-teal-100 text-teal-800 border-teal-200';
    case 'A-':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'B':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'C':
    case 'D':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    default:
      return 'bg-rose-100 text-rose-800 border-rose-200';
  }
}

export function GradingView() {
  const {
    students,
    results,
    settings,
    saveExamResult,
    deleteExamResult,
  } = useSchool();

  const [classFilter, setClassFilter] = useState<string>('all');
  const [examFilter, setExamFilter] = useState<string>('অর্ধ-বার্ষিক পরীক্ষা');
  const [toast, setToast] = useState<string | null>(null);

  // Marks entry modal
  const [entryOpen, setEntryOpen] = useState(false);
  const [formClass, setFormClass] = useState<string>('৫ম শ্রেণি');
  const [formStudentId, setFormStudentId] = useState<string>('');
  const [formExam, setFormExam] = useState<string>('অর্ধ-বার্ষিক পরীক্ষা');
  const [formYear, setFormYear] = useState<string>(settings.academicYear || '২০২৬');
  const [formStatus, setFormStatus] = useState<'published' | 'draft'>('published');
  const [subjectInputs, setSubjectInputs] = useState<
    { name: string; marks: number; fullMarks: number }[]
  >(() => getDefaultSubjectsForClass('৫ম শ্রেণি'));

  // Transcript preview modal
  const [transcriptResult, setTranscriptResult] = useState<ExamResult | null>(null);

  const examOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_EXAMS);
    results.forEach((r) => set.add(r.examName));
    return Array.from(set);
  }, [results]);

  const meritList = useMemo(() => {
    return results
      .filter((r) => {
        if (classFilter !== 'all' && r.className !== classFilter) return false;
        if (examFilter !== 'all' && r.examName !== examFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (b.gpa !== a.gpa) return b.gpa - a.gpa;
        if (b.totalMarks !== a.totalMarks) return b.totalMarks - a.totalMarks;
        return a.roll - b.roll;
      });
  }, [results, classFilter, examFilter]);

  const studentsInFormClass = useMemo(() => {
    return students
      .filter((s) => s.status === 'active' && s.className === formClass)
      .sort((a, b) => a.roll - b.roll);
  }, [students, formClass]);

  const liveComputation = useMemo(() => {
    const evaluated = subjectInputs.map((sub) => {
      const fullMarks = sub.fullMarks || 100;
      const safeMarks = Math.max(0, Math.min(fullMarks, Number(sub.marks) || 0));
      const { grade, gpa } = calculateNCTBGrade(safeMarks, fullMarks);
      return { ...sub, marks: safeMarks, fullMarks, grade, gpa };
    });
    const totalMarks = evaluated.reduce((sum, s) => sum + s.marks, 0);
    const totalFullMarks = evaluated.reduce((sum, s) => sum + s.fullMarks, 0);
    const hasFail = evaluated.some((s) => s.grade === 'F');
    const avgGpa =
      evaluated.length > 0
        ? evaluated.reduce((sum, s) => sum + s.gpa, 0) / evaluated.length
        : 0;
    const overall = calculateOverallGradeFromGPA(avgGpa, hasFail);
    return { evaluated, totalMarks, totalFullMarks, overall };
  }, [subjectInputs]);

  const openEntryModal = () => {
    const initialCls = classFilter !== 'all' ? classFilter : '৫ম শ্রেণি';
    setFormClass(initialCls);
    const clsStudents = students.filter(
      (s) => s.status === 'active' && s.className === initialCls
    );
    setFormStudentId(clsStudents[0]?.studentId ?? '');
    setFormExam(examFilter !== 'all' ? examFilter : 'অর্ধ-বার্ষিক পরীক্ষা');
    setFormYear(settings.academicYear || '২০২৬');
    setFormStatus('published');
    setSubjectInputs(getDefaultSubjectsForClass(initialCls));
    setEntryOpen(true);
  };

  const handleClassChangeInModal = (newCls: string) => {
    setFormClass(newCls);
    const clsStudents = students.filter(
      (s) => s.status === 'active' && s.className === newCls
    );
    setFormStudentId(clsStudents[0]?.studentId ?? '');
    setSubjectInputs(getDefaultSubjectsForClass(newCls));
  };

  const handleSubjectMarkChange = (index: number, value: number) => {
    setSubjectInputs((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, marks: Math.max(0, Math.min(item.fullMarks, value)) } : item
      )
    );
  };

  const handleSubjectNameChange = (index: number, name: string) => {
    setSubjectInputs((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, name } : item))
    );
  };

  const handleAddSubjectRow = () => {
    const unused = PRIMARY_SUBJECTS.find(
      (sub) => !subjectInputs.some((s) => s.name === sub)
    );
    setSubjectInputs((prev) => [
      ...prev,
      { name: unused ?? 'সাধারণ জ্ঞান', marks: 80, fullMarks: 100 },
    ]);
  };

  const handleRemoveSubjectRow = (index: number) => {
    if (subjectInputs.length <= 1) return;
    setSubjectInputs((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveMarks = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent = students.find((s) => s.studentId === formStudentId);
    if (!targetStudent) return;

    const existing = results.find(
      (r) =>
        r.studentId === targetStudent.studentId &&
        r.examName === formExam &&
        r.year === formYear
    );

    const saved = saveExamResult({
      id: existing?.id,
      studentId: targetStudent.studentId,
      studentName: targetStudent.name,
      roll: targetStudent.roll,
      className: targetStudent.className,
      examName: formExam,
      year: formYear,
      subjects: subjectInputs.map((s) => ({
        name: s.name,
        marks: Number(s.marks) || 0,
        fullMarks: s.fullMarks || 100,
      })),
      status: formStatus,
    });

    setEntryOpen(false);
    setToast(
      `${saved.studentName}-এর ${saved.examName} ফলাফল সংরক্ষিত হয়েছে — GPA ${saved.gpa.toFixed(2)} (${saved.grade})`
    );
    setTimeout(() => setToast(null), 4000);
  };

  const handleDeleteResult = (res: ExamResult) => {
    if (
      !window.confirm(
        `আপনি কি ${res.studentName}-এর ${res.examName} ফলাফল মুছে ফেলতে চান?`
      )
    ) {
      return;
    }
    deleteExamResult(res.id);
  };

  const handlePrintTranscript = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Award className="h-6 w-6 text-emerald-700" />
            পরীক্ষার ফলাফল ও NCTB গ্রেডিং
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            স্বয়ংক্রিয় GPA (৫.০০ স্কেল) গণনা, শ্রেণিভিত্তিক মেধাতালিকা ও প্রিন্টযোগ্য ট্রান্সক্রিপ্ট
          </p>
        </div>

        <button
          onClick={openEntryModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
        >
          <Plus className="h-4 w-4" />
          নম্বর এন্ট্রি করুন
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div className="no-print flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              শ্রেণি
            </label>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              <option value="all">সকল শ্রেণি (নার্সারি–৫ম)</option>
              {SCHOOL_CLASSES.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              পরীক্ষা
            </label>
            <select
              value={examFilter}
              onChange={(e) => setExamFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              <option value="all">সকল পরীক্ষা</option>
              {examOptions.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-800">
              মোট ফলাফল (মেধাক্রম অনুযায়ী)
            </span>
            <span className="text-base font-bold text-emerald-900">
              {meritList.length} জন
            </span>
          </div>
        </div>
      </div>

      {/* Merit List Table */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
            <Trophy className="h-4 w-4 text-amber-500" />
            মেধাতালিকা (Merit List)
          </div>
          <span className="text-xs text-slate-500">
            সর্বোচ্চ GPA ও মোট নম্বরের ভিত্তিতে সাজানো
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">মেধাক্রম</th>
                <th className="py-3 px-4">শিক্ষার্থী</th>
                <th className="py-3 px-4">শ্রেণি ও রোল</th>
                <th className="py-3 px-4">পরীক্ষা</th>
                <th className="py-3 px-4">মোট নম্বর</th>
                <th className="py-3 px-4">GPA ও গ্রেড</th>
                <th className="py-3 px-4 text-right">ট্রান্সক্রিপ্ট</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {meritList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    এই শ্রেণি ও পরীক্ষার জন্য কোনো ফলাফল পাওয়া যায়নি। "নম্বর এন্ট্রি করুন" বাটনে ক্লিক করে নতুন ফলাফল যুক্ত করুন।
                  </td>
                </tr>
              ) : (
                meritList.map((res, idx) => {
                  const rank = idx + 1;
                  return (
                    <tr key={res.id} className="hover:bg-emerald-50/30 transition">
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                            rank === 1
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : rank === 2
                              ? 'bg-slate-200 text-slate-800'
                              : rank === 3
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          #{rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {res.studentName}
                        </div>
                        <div className="text-xs font-mono text-slate-500">
                          {res.studentId}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800">
                          {res.className}
                        </div>
                        <div className="text-xs text-slate-500">রোল: {res.roll}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-800">{res.examName}</div>
                        <div className="text-xs text-slate-500">
                          শিক্ষাবর্ষ: {res.year}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {res.totalMarks} / {res.subjects.reduce((s, x) => s + x.fullMarks, 0)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {res.gpa.toFixed(2)}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${gradeBadgeClass(
                              res.grade
                            )}`}
                          >
                            {res.grade}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setTranscriptResult(res)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            ট্রান্সক্রিপ্ট প্রিন্ট
                          </button>
                          <button
                            onClick={() => handleDeleteResult(res)}
                            title="মুছে ফেলুন"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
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

      {/* Add / Enter Marks Modal */}
      {entryOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-gradient-to-r from-emerald-800 to-teal-800 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-5 w-5 text-amber-300" />
                <div>
                  <h2 className="text-lg font-bold leading-tight">
                    নম্বর এন্ট্রি ও স্বয়ংক্রিয় NCTB গ্রেডিং
                  </h2>
                  <p className="text-xs text-emerald-100">
                    নম্বর লিখলেই তাৎক্ষণিক লেটার গ্রেড ও GPA (৫.০০ স্কেল) হিসাব হবে
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEntryOpen(false)}
                className="rounded-lg p-1 text-emerald-100 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveMarks}
              className="p-6 overflow-y-auto space-y-5"
            >
              {/* Student & Exam selection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    শ্রেণি
                  </label>
                  <select
                    value={formClass}
                    onChange={(e) => handleClassChangeInModal(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    {SCHOOL_CLASSES.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    শিক্ষার্থী *
                  </label>
                  <select
                    required
                    value={formStudentId}
                    onChange={(e) => setFormStudentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    {studentsInFormClass.length === 0 ? (
                      <option value="">এই শ্রেণিতে শিক্ষার্থী নেই</option>
                    ) : (
                      studentsInFormClass.map((stu) => (
                        <option key={stu.id} value={stu.studentId}>
                          রোল {stu.roll} — {stu.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    পরীক্ষার নাম
                  </label>
                  <select
                    value={formExam}
                    onChange={(e) => setFormExam(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    {examOptions.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic Subjects Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-emerald-700" />
                    বিষয়ভিত্তিক নম্বর (পূর্ণমান ১০০)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddSubjectRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    বিষয় যোগ করুন
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {liveComputation.evaluated.map((sub, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center px-4 py-2.5"
                    >
                      <div className="col-span-5">
                        <select
                          value={sub.name}
                          onChange={(e) =>
                            handleSubjectNameChange(idx, e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none"
                        >
                          {PRIMARY_SUBJECTS.map((ps) => (
                            <option key={ps} value={ps}>
                              {ps}
                            </option>
                          ))}
                          {!PRIMARY_SUBJECTS.includes(
                            sub.name as (typeof PRIMARY_SUBJECTS)[number]
                          ) && <option value={sub.name}>{sub.name}</option>}
                        </select>
                      </div>
                      <div className="col-span-3">
                        <input
                          type="number"
                          min={0}
                          max={sub.fullMarks}
                          value={sub.marks}
                          onChange={(e) =>
                            handleSubjectMarkChange(idx, Number(e.target.value))
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                      <div className="col-span-2 text-center">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${gradeBadgeClass(
                            sub.grade
                          )}`}
                        >
                          {sub.grade}
                        </span>
                      </div>
                      <div className="col-span-1 text-center text-xs font-bold text-slate-700">
                        {sub.gpa.toFixed(1)}
                      </div>
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveSubjectRow(idx)}
                          disabled={subjectInputs.length <= 1}
                          className="text-slate-400 hover:text-rose-600 disabled:opacity-30 p-1"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Overall GPA Banner */}
              <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-amber-50/50 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-slate-600">
                    লাইভ NCTB ফলাফল প্রিভিউ
                  </div>
                  <div className="text-sm text-slate-700 mt-0.5">
                    মোট নম্বর:{' '}
                    <strong className="text-slate-900">
                      {liveComputation.totalMarks} / {liveComputation.totalFullMarks}
                    </strong>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xs text-slate-500">গড় GPA</div>
                    <div className="text-2xl font-bold text-emerald-800">
                      {liveComputation.overall.gpa.toFixed(2)}
                    </div>
                  </div>
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl border text-lg font-extrabold ${gradeBadgeClass(
                      liveComputation.overall.grade
                    )}`}
                  >
                    {liveComputation.overall.grade}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={formStatus === 'published'}
                    onChange={(e) =>
                      setFormStatus(e.target.checked ? 'published' : 'draft')
                    }
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  সরাসরি পাবলিক রেজাল্ট পোর্টালে প্রকাশ করুন
                </label>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEntryOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={!formStudentId}
                    className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 transition"
                  >
                    ফলাফল সংরক্ষণ করুন
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Academic Transcript Modal */}
      {transcriptResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto">
            {/* Modal Toolbar (hidden on print) */}
            <div className="no-print bg-slate-100 px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <FileText className="h-4 w-4 text-emerald-700" />
                একাডেমিক ট্রান্সক্রিপ্ট প্রিভিউ
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintTranscript}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition"
                >
                  <Printer className="h-3.5 w-3.5" />
                  প্রিন্ট করুন
                </button>
                <button
                  onClick={() => setTranscriptResult(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Transcript Sheet */}
            <div className="print-sheet p-8 space-y-6 bg-white">
              {/* School Header */}
              <div className="text-center border-b-2 border-emerald-800 pb-4">
                <h2 className="text-2xl font-extrabold text-emerald-900">
                  {settings.nameBn}
                </h2>
                <p className="text-xs font-medium text-slate-600">
                  {settings.nameEn} • EIIN: {settings.eiin} • {settings.shiftInfo}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{settings.address}</p>
                <div className="mt-3 inline-block rounded-full bg-emerald-50 border border-emerald-200 px-4 py-1 text-sm font-bold text-emerald-900">
                  একাডেমিক ট্রান্সক্রিপ্ট — {transcriptResult.examName} ({transcriptResult.year})
                </div>
              </div>

              {/* Student Details */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
                <div>
                  <span className="text-slate-500">শিক্ষার্থীর নাম: </span>
                  <strong className="text-slate-900">
                    {transcriptResult.studentName}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">শিক্ষার্থী আইডি: </span>
                  <strong className="font-mono text-slate-900">
                    {transcriptResult.studentId}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">শ্রেণি: </span>
                  <strong className="text-slate-900">
                    {transcriptResult.className}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">রোল নম্বর: </span>
                  <strong className="text-slate-900">
                    {transcriptResult.roll}
                  </strong>
                </div>
              </div>

              {/* Subject Marks Table */}
              <table className="w-full text-sm border border-slate-300 border-collapse">
                <thead>
                  <tr className="bg-emerald-900 text-white text-xs">
                    <th className="border border-emerald-800 py-2 px-3 text-left">
                      বিষয়ের নাম
                    </th>
                    <th className="border border-emerald-800 py-2 px-3 text-center">
                      পূর্ণমান
                    </th>
                    <th className="border border-emerald-800 py-2 px-3 text-center">
                      প্রাপ্ত নম্বর
                    </th>
                    <th className="border border-emerald-800 py-2 px-3 text-center">
                      লেটার গ্রেড
                    </th>
                    <th className="border border-emerald-800 py-2 px-3 text-center">
                      গ্রেড পয়েন্ট
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {transcriptResult.subjects.map((sub, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                      <td className="border border-slate-200 py-2 px-3 font-medium text-slate-800">
                        {sub.name}
                      </td>
                      <td className="border border-slate-200 py-2 px-3 text-center text-slate-600">
                        {sub.fullMarks}
                      </td>
                      <td className="border border-slate-200 py-2 px-3 text-center font-semibold text-slate-900">
                        {sub.marks}
                      </td>
                      <td className="border border-slate-200 py-2 px-3 text-center font-bold text-emerald-800">
                        {sub.grade}
                      </td>
                      <td className="border border-slate-200 py-2 px-3 text-center font-semibold text-slate-800">
                        {sub.gpa.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Summary */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl border border-slate-200 p-3">
                  <div className="text-xs text-slate-500">সর্বমোট নম্বর</div>
                  <div className="text-lg font-bold text-slate-900">
                    {transcriptResult.totalMarks}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="text-xs text-emerald-700">অর্জিত GPA</div>
                  <div className="text-lg font-extrabold text-emerald-900">
                    {transcriptResult.gpa.toFixed(2)} / 5.00
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <div className="text-xs text-amber-800">সামগ্রিক গ্রেড</div>
                  <div className="text-lg font-extrabold text-amber-900">
                    {transcriptResult.grade}
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-8 pt-10 text-center text-xs text-slate-600">
                <div>
                  <div className="border-t border-slate-400 pt-1.5 mx-6 font-semibold">
                    শ্রেণিশিক্ষকের স্বাক্ষর
                  </div>
                </div>
                <div>
                  <div className="border-t border-slate-400 pt-1.5 mx-6 font-semibold">
                    {settings.principalName}
                    <div className="font-normal text-[11px] text-slate-500">
                      প্রধান শিক্ষক
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
