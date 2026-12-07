import React, { useMemo, useState } from 'react';
import {
  X,
  Search,
  Printer,
  Award,
  CheckCircle2,
  XCircle,
  GraduationCap,
  FileText,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ExamResult, SCHOOL_CLASSES } from '../../types/school';

interface PublicResultModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function normalizeDigits(input: string): string {
  const bn = '০১২৩৪৫৬৭৮৯';
  return input.replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
}

export function PublicResultModal({ isOpen, onClose }: PublicResultModalProps) {
  const { settings, results } = useSchool();

  const publishedResults = useMemo(
    () => results.filter((r) => r.status === 'published'),
    [results]
  );

  const examNames = useMemo(() => {
    const unique = Array.from(new Set(publishedResults.map((r) => r.examName)));
    return unique.length > 0 ? unique : ['অর্ধ-বার্ষিক পরীক্ষা'];
  }, [publishedResults]);

  const [selectedClass, setSelectedClass] = useState<string>('৫ম শ্রেণি');
  const [rollInput, setRollInput] = useState<string>('1');
  const [selectedExam, setSelectedExam] = useState<string>(examNames[0]);
  const [foundResult, setFoundResult] = useState<ExamResult | null>(null);
  const [searched, setSearched] = useState(false);

  if (!isOpen) return null;

  const handleSearch = (
    overrideClass?: string,
    overrideRoll?: string,
    overrideExam?: string
  ) => {
    const cls = overrideClass ?? selectedClass;
    const rollNum = parseInt(normalizeDigits(overrideRoll ?? rollInput).trim(), 10);
    const exam = overrideExam ?? selectedExam;

    setSearched(true);
    if (isNaN(rollNum)) {
      setFoundResult(null);
      return;
    }

    const match = publishedResults.find(
      (r) => r.className === cls && r.roll === rollNum && r.examName === exam
    );
    setFoundResult(match ?? null);
  };

  const handleQuickDemo = (res: ExamResult) => {
    setSelectedClass(res.className);
    setRollInput(String(res.roll));
    setSelectedExam(res.examName);
    setSearched(true);
    setFoundResult(res);
  };

  const handlePrint = () => {
    window.print();
  };

  const totalFullMarks = foundResult
    ? foundResult.subjects.reduce((sum, s) => sum + s.fullMarks, 0)
    : 0;
  const isPassed = foundResult ? foundResult.grade !== 'F' : false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-modal-title"
    >
      <div className="relative w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8 print-sheet">
        {/* Modal Header (Hidden in Print) */}
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 px-6 py-5 text-white no-print">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 border border-amber-300/30 text-amber-300">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <h2 id="result-modal-title" className="text-xl font-bold leading-tight">
                  অনলাইন পরীক্ষার ফলাফল ও মার্কশিট
                </h2>
                <p className="text-xs text-emerald-100 mt-0.5">
                  {settings.nameBn} • NCTB গ্রেডিং সিস্টেম (GPA 5.00 স্কেল)
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10 hover:text-white transition"
              aria-label="বন্ধ করুন"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Search Controls (Hidden in Print) */}
        <div className="p-6 bg-slate-50 border-b border-slate-200 no-print">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                শ্রেণি নির্বাচন করুন
              </label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none"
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
                রোল নম্বর
              </label>
              <input
                type="text"
                value={rollInput}
                onChange={(e) => setRollInput(e.target.value)}
                placeholder="যেমন: 1 বা ১"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                পরীক্ষার নাম
              </label>
              <select
                value={selectedExam}
                onChange={(e) => setSelectedExam(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              >
                {examNames.map((exam) => (
                  <option key={exam} value={exam}>
                    {exam}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 shadow-sm transition"
            >
              <Search className="h-4 w-4" />
              ফলাফল দেখুন
            </button>
          </form>

          {/* Quick demo shortcuts */}
          {publishedResults.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span>দ্রুত দেখুন:</span>
              {publishedResults.slice(0, 4).map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => handleQuickDemo(res)}
                  className="rounded-lg bg-white hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 px-2.5 py-1 font-medium text-slate-700 border border-slate-200 transition"
                >
                  {res.className} • রোল {res.roll} ({res.studentName.split(' ')[0]})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Result / Marksheet Body */}
        <div className="p-6 max-h-[68vh] overflow-y-auto print:max-h-none print:overflow-visible">
          {!searched ? (
            <div className="py-10 text-center text-slate-500">
              <FileText className="h-12 w-12 mx-auto text-slate-300 mb-3" />
              <div className="font-semibold text-slate-700">
                শ্রেণি, রোল নম্বর ও পরীক্ষা নির্বাচন করে ফলাফল অনুসন্ধান করুন
              </div>
              <p className="text-xs mt-1">
                উপরের যেকোনো নমুনা বাটনে ক্লিক করে তাৎক্ষণিক ডিজিটাল মার্কশিট দেখতে পারেন।
              </p>
            </div>
          ) : !foundResult ? (
            <div className="py-10 text-center">
              <XCircle className="h-12 w-12 mx-auto text-rose-400 mb-3" />
              <div className="font-bold text-slate-900">
                কোনো প্রকাশিত ফলাফল পাওয়া যায়নি
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {selectedClass}, রোল {rollInput}, {selectedExam}-এর জন্য কোনো রেকর্ড মেলেনি। সঠিক শ্রেণি ও রোল নম্বর যাচাই করুন।
              </p>
            </div>
          ) : (
            /* Official Bangladesh-Style Academic Marksheet */
            <div className="rounded-2xl border-2 border-emerald-900/20 bg-white p-5 sm:p-7 print:border-slate-400 print:p-4">
              {/* Official School Letterhead */}
              <div className="text-center border-b-2 border-emerald-800 pb-4">
                <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-emerald-900 text-amber-300 mb-2">
                  <GraduationCap className="h-7 w-7" />
                </div>
                <h3 className="text-2xl font-extrabold text-emerald-950 tracking-tight">
                  {settings.nameBn}
                </h3>
                <p className="font-latin text-xs font-semibold uppercase tracking-widest text-emerald-700">
                  {settings.nameEn}
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {settings.address} • EIIN: <span className="font-latin font-semibold">{settings.eiin}</span> • {settings.shiftInfo}
                </p>
                <div className="mt-3 inline-block rounded-full bg-emerald-900 px-5 py-1 text-xs font-bold text-amber-300 tracking-wide">
                  একাডেমিক ট্রান্সক্রিপ্ট / নম্বরপত্র — {foundResult.examName} ({foundResult.year})
                </div>
              </div>

              {/* Student Information Grid */}
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm">
                <div>
                  <div className="text-xs text-slate-500">শিক্ষার্থীর নাম</div>
                  <div className="font-bold text-slate-900">{foundResult.studentName}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">শিক্ষার্থী আইডি</div>
                  <div className="font-latin font-bold text-slate-900">{foundResult.studentId}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">শ্রেণি ও রোল</div>
                  <div className="font-bold text-slate-900">
                    {foundResult.className} • রোল নং {foundResult.roll}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">মোট প্রাপ্ত নম্বর</div>
                  <div className="font-latin font-bold text-slate-900">
                    {foundResult.totalMarks} / {totalFullMarks}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">অর্জিত GPA ও গ্রেড</div>
                  <div className="font-latin font-extrabold text-emerald-800">
                    {foundResult.gpa.toFixed(2)} ({foundResult.grade})
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">ফলাফলের অবস্থা</div>
                  <div>
                    {isPassed ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" /> উত্তীর্ণ (Passed)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                        <XCircle className="h-4 w-4" /> অনুত্তীর্ণ (Failed)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Subject-wise Marks Table */}
              <div className="mt-5 overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-emerald-900 text-white">
                      <th className="border border-emerald-800 px-3 py-2.5 text-center w-12">ক্রম</th>
                      <th className="border border-emerald-800 px-3 py-2.5 text-left">বিষয়ের নাম</th>
                      <th className="border border-emerald-800 px-3 py-2.5 text-center">পূর্ণমান</th>
                      <th className="border border-emerald-800 px-3 py-2.5 text-center">প্রাপ্ত নম্বর</th>
                      <th className="border border-emerald-800 px-3 py-2.5 text-center">লেটার গ্রেড</th>
                      <th className="border border-emerald-800 px-3 py-2.5 text-center">গ্রেড পয়েন্ট</th>
                    </tr>
                  </thead>
                  <tbody>
                    {foundResult.subjects.map((sub, idx) => (
                      <tr
                        key={sub.name}
                        className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                      >
                        <td className="border border-slate-200 px-3 py-2 text-center font-latin text-slate-600">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 font-semibold text-slate-900">
                          {sub.name}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-center font-latin text-slate-600">
                          {sub.fullMarks}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-center font-latin font-bold text-slate-900">
                          {sub.marks}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-center font-latin">
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${
                              sub.grade === 'A+'
                                ? 'bg-emerald-100 text-emerald-800'
                                : sub.grade === 'F'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {sub.grade}
                          </span>
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-center font-latin font-semibold text-slate-800">
                          {sub.gpa.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-50 font-bold text-emerald-950">
                      <td colSpan={2} className="border border-emerald-200 px-3 py-2.5 text-right">
                        সর্বমোট / চূড়ান্ত ফলাফল:
                      </td>
                      <td className="border border-emerald-200 px-3 py-2.5 text-center font-latin">
                        {totalFullMarks}
                      </td>
                      <td className="border border-emerald-200 px-3 py-2.5 text-center font-latin">
                        {foundResult.totalMarks}
                      </td>
                      <td className="border border-emerald-200 px-3 py-2.5 text-center font-latin">
                        {foundResult.grade}
                      </td>
                      <td className="border border-emerald-200 px-3 py-2.5 text-center font-latin">
                        GPA {foundResult.gpa.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* NCTB Grading Legend & Signatures */}
              <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                <div className="text-[11px] text-slate-500 font-latin">
                  <div className="font-bengali font-semibold text-slate-700 mb-1">
                    NCTB গ্রেডিং স্কেল:
                  </div>
                  80–100: A+ (5.0) • 70–79: A (4.0) • 60–69: A- (3.5) • 50–59: B (3.0) • 40–49: C (2.0) • 33–39: D (1.0) • &lt;33: F (0.0)
                </div>

                <div className="flex items-end gap-8 shrink-0 pt-4 sm:pt-0">
                  <div className="text-center">
                    <div className="w-28 border-t border-slate-400 pt-1 text-xs font-semibold text-slate-700">
                      শ্রেণিশিক্ষক
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="w-32 border-t border-slate-400 pt-1 text-xs font-semibold text-slate-700">
                      {settings.principalName}
                    </div>
                    <div className="text-[10px] text-slate-500">প্রধান শিক্ষক</div>
                  </div>
                </div>
              </div>

              {/* Print Action */}
              <div className="mt-6 flex items-center justify-end gap-3 no-print">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  বন্ধ করুন
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2 text-sm font-bold text-white hover:bg-amber-700 shadow-sm transition"
                >
                  <Printer className="h-4 w-4" />
                  মার্কশিট প্রিন্ট করুন
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
