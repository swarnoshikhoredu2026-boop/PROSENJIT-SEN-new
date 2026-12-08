import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AdmissionApplication,
  AttendanceRecord,
  AttendanceStatus,
  AutomationLog,
  AutomationLogType,
  AutomationRule,
  BookIssue,
  EventItem,
  ExamResult,
  FeeInvoice,
  LibraryBook,
  Notice,
  PaymentMethod,
  RoutineSlot,
  SchoolSettings,
  Student,
  Teacher,
  calculateNCTBGrade,
  calculateOverallGradeFromGPA,
} from '../types/school';
import {
  initialAdmissions,
  initialAttendance,
  initialAutomationLogs,
  initialAutomationRules,
  initialBookIssues,
  initialEvents,
  initialFeeInvoices,
  initialLibraryBooks,
  initialNotices,
  initialResults,
  initialRoutineSlots,
  initialSettings,
  initialStudents,
  initialTeachers,
} from '../data/seedData';

export { calculateNCTBGrade, calculateOverallGradeFromGPA };

const STORAGE_KEY = 'swarnoshikhor_school_erp_v1';

const BENGALI_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

function toBengaliDigits(input: string | number): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

function getCurrentBengaliMonthLabel(): string {
  const now = new Date();
  return `${BENGALI_MONTHS[now.getMonth()]} ${toBengaliDigits(now.getFullYear())}`;
}

function isValidEmail(email?: string): email is string {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export interface AbsenceEmailRecipient {
  studentId: string;
  studentName: string;
  guardianName: string;
  guardianEmail: string;
  className: string;
  section: string;
}

export interface FeeEmailRecipient {
  studentId: string;
  studentName: string;
  guardianName: string;
  guardianEmail: string;
  dueAmount: number;
  monthLabel: string;
}

export interface AutomationActionResult {
  executed: boolean;
  summary: string;
  absenceRecipients?: AbsenceEmailRecipient[];
  absenceDate?: string;
  feeRecipients?: FeeEmailRecipient[];
}

interface PersistedState {
  settings: SchoolSettings;
  students: Student[];
  teachers: Teacher[];
  notices: Notice[];
  events: EventItem[];
  admissions: AdmissionApplication[];
  attendance: AttendanceRecord[];
  results: ExamResult[];
  feeInvoices: FeeInvoice[];
  routineSlots: RoutineSlot[];
  libraryBooks: LibraryBook[];
  bookIssues: BookIssue[];
  automationRules: AutomationRule[];
  automationLogs: AutomationLog[];
}

export interface SchoolContextValue extends PersistedState {
  // Admissions
  submitAdmission: (
    app: Omit<AdmissionApplication, 'id' | 'trackingId' | 'status' | 'submittedAt'>
  ) => AdmissionApplication;
  approveAdmission: (id: string) => { student: Student; invoice: FeeInvoice | null } | null;
  rejectAdmission: (id: string) => void;

  // Students
  addStudent: (student: Omit<Student, 'id' | 'studentId'> & { studentId?: string }) => Student;
  updateStudent: (id: string, updates: Partial<Student>) => void;
  deleteStudent: (id: string) => void;

  // Attendance
  saveAttendance: (
    date: string,
    className: string,
    section: string,
    entries: Record<string, AttendanceStatus>
  ) => {
    absentCount: number;
    ruleEnabled: boolean;
    absentRecipients: AbsenceEmailRecipient[];
  };

  // Grading & Results
  saveExamResult: (input: {
    id?: string;
    studentId: string;
    studentName: string;
    roll: number;
    className: string;
    examName: string;
    year: string;
    subjects: { name: string; marks: number; fullMarks?: number }[];
    status: 'published' | 'draft';
  }) => ExamResult;
  deleteExamResult: (id: string) => void;

  // Fees & Billing
  generateMonthlyFees: (month: string, amount: number, dueDate?: string) => number;
  recordFeePayment: (invoiceId: string, amount: number, method: PaymentMethod) => FeeInvoice | null;

  // Routine
  saveRoutineSlot: (slot: Omit<RoutineSlot, 'id'> & { id?: string }) => RoutineSlot;
  deleteRoutineSlot: (id: string) => void;

  // Library
  addLibraryBook: (book: Omit<LibraryBook, 'id'>) => LibraryBook;
  issueBook: (bookId: string, studentId: string, dueDate: string) => BookIssue | null;
  returnBook: (issueId: string) => { fine: number } | null;

  // CMS & Staff
  addNotice: (notice: Omit<Notice, 'id'>) => Notice;
  deleteNotice: (id: string) => void;
  updateSettings: (updates: Partial<SchoolSettings>) => void;
  addTeacher: (teacher: Omit<Teacher, 'id'>) => Teacher;
  deleteTeacher: (id: string) => void;
  addEvent: (event: Omit<EventItem, 'id'>) => EventItem;
  deleteEvent: (id: string) => void;

  // Automation
  toggleAutomationRule: (id: string) => void;
  runAutomationAction: (type: AutomationLogType) => AutomationActionResult;
  runAllActiveAutomations: () => AutomationActionResult;
  appendSystemLog: (type: AutomationLogType, message: string, target: string) => void;

  // System
  resetDemoData: () => void;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

function getDefaultState(): PersistedState {
  return {
    settings: initialSettings,
    students: initialStudents,
    teachers: initialTeachers,
    notices: initialNotices,
    events: initialEvents,
    admissions: initialAdmissions,
    attendance: initialAttendance,
    results: initialResults,
    feeInvoices: initialFeeInvoices,
    routineSlots: initialRoutineSlots,
    libraryBooks: initialLibraryBooks,
    bookIssues: initialBookIssues,
    automationRules: initialAutomationRules,
    automationLogs: initialAutomationLogs,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const defaults = getDefaultState();
    return {
      settings: parsed.settings ?? defaults.settings,
      students: parsed.students ?? defaults.students,
      teachers: parsed.teachers ?? defaults.teachers,
      notices: parsed.notices ?? defaults.notices,
      events: parsed.events ?? defaults.events,
      admissions: parsed.admissions ?? defaults.admissions,
      attendance: parsed.attendance ?? defaults.attendance,
      results: parsed.results ?? defaults.results,
      feeInvoices: parsed.feeInvoices ?? defaults.feeInvoices,
      routineSlots: parsed.routineSlots ?? defaults.routineSlots,
      libraryBooks: parsed.libraryBooks ?? defaults.libraryBooks,
      bookIssues: parsed.bookIssues ?? defaults.bookIssues,
      automationRules: parsed.automationRules ?? defaults.automationRules,
      automationLogs: parsed.automationLogs ?? defaults.automationLogs,
    };
  } catch {
    return getDefaultState();
  }
}

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function classCode(className: string): string {
  const map: Record<string, string> = {
    নার্সারি: 'NR',
    কেজি: 'KG',
    '১ম শ্রেণি': '01',
    '২য় শ্রেণি': '02',
    '৩য় শ্রেণি': '03',
    '৪র্থ শ্রেণি': '04',
    '৫ম শ্রেণি': '05',
  };
  return map[className] ?? '00';
}

function recalculateAttendanceRates(
  students: Student[],
  attendanceRecords: AttendanceRecord[]
): { students: Student[]; updatedCount: number } {
  const statsMap = new Map<string, { total: number; presentOrLate: number }>();
  for (const rec of attendanceRecords) {
    for (const [stuId, status] of Object.entries(rec.entries)) {
      const cur = statsMap.get(stuId) || { total: 0, presentOrLate: 0 };
      cur.total += 1;
      if (status === 'present' || status === 'late') {
        cur.presentOrLate += 1;
      }
      statsMap.set(stuId, cur);
    }
  }

  let updatedCount = 0;
  const nextStudents = students.map((stu) => {
    const stat = statsMap.get(stu.id);
    if (!stat || stat.total === 0) return stu;
    const computedRate = Math.round((stat.presentOrLate / stat.total) * 100);
    if (computedRate !== stu.attendanceRate) {
      updatedCount += 1;
      return { ...stu, attendanceRate: computedRate };
    }
    return stu;
  });

  return { students: nextStudents, updatedCount };
}

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const appendLog = (
    logs: AutomationLog[],
    type: AutomationLogType,
    message: string,
    target: string
  ): AutomationLog[] => {
    const entry: AutomationLog = {
      id: uid('log'),
      timestamp: nowTimestamp(),
      type,
      message,
      target,
    };
    return [entry, ...logs].slice(0, 100);
  };

  const bumpRule = (rules: AutomationRule[], ruleId: string): AutomationRule[] =>
    rules.map((r) =>
      r.id === ruleId ? { ...r, lastRun: nowTimestamp(), runCount: r.runCount + 1 } : r
    );

  const isRuleEnabled = (rules: AutomationRule[], ruleId: string): boolean =>
    rules.find((r) => r.id === ruleId)?.enabled ?? true;

  const appendSystemLog: SchoolContextValue['appendSystemLog'] = (type, message, target) => {
    setState((prev) => ({
      ...prev,
      automationLogs: appendLog(prev.automationLogs, type, message, target),
    }));
  };

  // 1. Admissions
  const submitAdmission: SchoolContextValue['submitAdmission'] = (app) => {
    const nextNum = 101 + state.admissions.length;
    const newApp: AdmissionApplication = {
      ...app,
      guardianEmail: app.guardianEmail?.trim() || undefined,
      id: uid('adm'),
      trackingId: `ADM-2026-${nextNum}`,
      status: 'pending',
      submittedAt: todayISO(),
    };
    setState((prev) => ({
      ...prev,
      admissions: [newApp, ...prev.admissions],
      automationLogs: appendLog(
        prev.automationLogs,
        'admission',
        `নতুন অনলাইন ভর্তি আবেদন গৃহীত হয়েছে (${newApp.trackingId})।`,
        `${newApp.applicantName} (${newApp.applyingClass})`
      ),
    }));
    return newApp;
  };

  const approveAdmission: SchoolContextValue['approveAdmission'] = (id) => {
    const targetApp = state.admissions.find((a) => a.id === id);
    if (!targetApp || targetApp.status === 'approved') return null;

    const autoInvoiceEnabled = isRuleEnabled(state.automationRules, 'auto-2');

    const sameClassStudents = state.students.filter(
      (s) => s.className === targetApp.applyingClass && s.section === 'ক'
    );
    const nextRoll =
      sameClassStudents.reduce((max, s) => Math.max(max, s.roll), 0) + 1;
    const code = classCode(targetApp.applyingClass);
    const studentId = `SB-2026-${code}${String(nextRoll).padStart(2, '0')}`;

    const newStudent: Student = {
      id: uid('stu'),
      studentId,
      roll: nextRoll,
      name: targetApp.applicantName,
      className: targetApp.applyingClass,
      section: 'ক',
      guardianName: targetApp.guardianName,
      guardianPhone: targetApp.guardianPhone,
      guardianEmail: targetApp.guardianEmail?.trim() || undefined,
      bloodGroup: 'O+',
      dob: targetApp.dob || '2020-01-01',
      address: targetApp.address,
      status: 'active',
      admissionDate: todayISO(),
      attendanceRate: 100,
    };

    const admissionFeeInvoice: FeeInvoice | null = autoInvoiceEnabled
      ? {
          id: uid('fee'),
          receiptNo: '',
          studentId: newStudent.studentId,
          studentName: newStudent.name,
          className: newStudent.className,
          month: 'ভর্তি ফি ২০২৬',
          title: `নতুন ভর্তি ও সেশন ফি (${newStudent.className})`,
          amount: 3500,
          paidAmount: 0,
          status: 'due',
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        }
      : null;

    setState((prev) => ({
      ...prev,
      admissions: prev.admissions.map((a) =>
        a.id === id ? { ...a, status: 'approved' } : a
      ),
      students: [newStudent, ...prev.students],
      feeInvoices: admissionFeeInvoice
        ? [admissionFeeInvoice, ...prev.feeInvoices]
        : prev.feeInvoices,
      automationRules: autoInvoiceEnabled
        ? bumpRule(prev.automationRules, 'auto-2')
        : prev.automationRules,
      automationLogs: appendLog(
        prev.automationLogs,
        'admission',
        admissionFeeInvoice
          ? `ভর্তি আবেদন ${targetApp.trackingId} অনুমোদিত। অটো-জেনারেটেড শিক্ষার্থী আইডি ${newStudent.studentId} (রোল ${newStudent.roll}) এবং ৳৩,৫০০ ভর্তি ফি ইনভয়েস তৈরি সম্পন্ন।`
          : `ভর্তি আবেদন ${targetApp.trackingId} অনুমোদিত (শিক্ষার্থী আইডি ${newStudent.studentId})। অটো-ইনভয়েস নিয়ম বন্ধ থাকায় ইনভয়েস তৈরি হয়নি।`,
        `${newStudent.name} (${newStudent.className})`
      ),
    }));

    return { student: newStudent, invoice: admissionFeeInvoice };
  };

  const rejectAdmission: SchoolContextValue['rejectAdmission'] = (id) => {
    const targetApp = state.admissions.find((a) => a.id === id);
    if (!targetApp) return;
    setState((prev) => ({
      ...prev,
      admissions: prev.admissions.map((a) =>
        a.id === id ? { ...a, status: 'rejected' } : a
      ),
      automationLogs: appendLog(
        prev.automationLogs,
        'admission',
        `ভর্তি আবেদন ${targetApp.trackingId} বাতিল করা হয়েছে।`,
        targetApp.applicantName
      ),
    }));
  };

  // 2. Students
  const addStudent: SchoolContextValue['addStudent'] = (studentInput) => {
    const code = classCode(studentInput.className);
    const studentId =
      studentInput.studentId?.trim() ||
      `SB-2026-${code}${String(studentInput.roll).padStart(2, '0')}`;
    const newStudent: Student = {
      ...studentInput,
      guardianEmail: studentInput.guardianEmail?.trim() || undefined,
      id: uid('stu'),
      studentId,
    };
    setState((prev) => ({
      ...prev,
      students: [newStudent, ...prev.students],
      automationLogs: appendLog(
        prev.automationLogs,
        'admission',
        `নতুন শিক্ষার্থী প্রোফাইল যুক্ত করা হয়েছে (${newStudent.studentId})।`,
        `${newStudent.name} (${newStudent.className})`
      ),
    }));
    return newStudent;
  };

  const updateStudent: SchoolContextValue['updateStudent'] = (id, updates) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === id
          ? {
              ...s,
              ...updates,
              guardianEmail:
                updates.guardianEmail !== undefined
                  ? updates.guardianEmail.trim() || undefined
                  : s.guardianEmail,
            }
          : s
      ),
    }));
  };

  const deleteStudent: SchoolContextValue['deleteStudent'] = (id) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
    }));
  };

  // 3. Attendance
  const saveAttendance: SchoolContextValue['saveAttendance'] = (
    date,
    className,
    section,
    entries
  ) => {
    const ruleEnabled = isRuleEnabled(state.automationRules, 'auto-1');
    const absentIds = Object.entries(entries)
      .filter(([, st]) => st === 'absent')
      .map(([stuId]) => stuId);

    const absentStudents = state.students.filter((s) => absentIds.includes(s.id));
    const absentNames = absentStudents.map((s) => `${s.name} (${s.guardianPhone})`);
    const absentRecipients: AbsenceEmailRecipient[] = absentStudents
      .filter((s) => isValidEmail(s.guardianEmail))
      .map((s) => ({
        studentId: s.studentId,
        studentName: s.name,
        guardianName: s.guardianName,
        guardianEmail: s.guardianEmail!.trim(),
        className: s.className,
        section: s.section,
      }));

    setState((prev) => {
      const existingIdx = prev.attendance.findIndex(
        (r) => r.date === date && r.className === className && r.section === section
      );
      const record: AttendanceRecord = {
        id: existingIdx >= 0 ? prev.attendance[existingIdx].id : uid('att'),
        date,
        className,
        section,
        entries,
      };
      const nextAttendance =
        existingIdx >= 0
          ? prev.attendance.map((r, i) => (i === existingIdx ? record : r))
          : [record, ...prev.attendance];

      const { students: recalculatedStudents } = recalculateAttendanceRates(
        prev.students,
        nextAttendance
      );

      const autoActive = isRuleEnabled(prev.automationRules, 'auto-1');
      const shouldBump = autoActive && absentIds.length > 0;

      return {
        ...prev,
        students: recalculatedStudents,
        attendance: nextAttendance,
        automationRules: shouldBump
          ? bumpRule(prev.automationRules, 'auto-1')
          : prev.automationRules,
        automationLogs: appendLog(
          prev.automationLogs,
          'attendance',
          shouldBump
            ? `${className} (শাখা ${section}), ${date}-এর হাজিরা সংরক্ষিত ও উপস্থিতির হার হালনাগাদ হয়েছে। অনুপস্থিত ${absentIds.length} জনের মধ্যে ${absentRecipients.length} জনের অভিভাবক ইমেইল ট্রিগার প্রস্তুত।`
            : `${className} (শাখা ${section}), ${date}-এর ডিজিটাল হাজিরা ও উপস্থিতির হার সংরক্ষিত হয়েছে (অনুপস্থিত: ${absentIds.length})।`,
          absentNames.length > 0 ? absentNames.join(', ') : `${className} (${section})`
        ),
      };
    });

    return { absentCount: absentIds.length, ruleEnabled, absentRecipients };
  };

  // 4. Grading & Results
  const saveExamResult: SchoolContextValue['saveExamResult'] = (input) => {
    const autoGradingEnabled = isRuleEnabled(state.automationRules, 'auto-4');
    const computedSubjects = input.subjects.map((sub) => {
      const fullMarks = sub.fullMarks ?? 100;
      const { grade, gpa } = calculateNCTBGrade(sub.marks, fullMarks);
      return {
        name: sub.name,
        marks: sub.marks,
        fullMarks,
        grade,
        gpa,
      };
    });
    const totalMarks = computedSubjects.reduce((sum, s) => sum + s.marks, 0);
    const hasFail = computedSubjects.some((s) => s.grade === 'F');
    const avgGpa =
      computedSubjects.length > 0
        ? computedSubjects.reduce((sum, s) => sum + s.gpa, 0) / computedSubjects.length
        : 0;
    const overall = calculateOverallGradeFromGPA(avgGpa, hasFail);
    const effectiveStatus: 'published' | 'draft' = autoGradingEnabled ? input.status : 'draft';

    const newResult: ExamResult = {
      id: input.id || uid('res'),
      studentId: input.studentId,
      studentName: input.studentName,
      roll: input.roll,
      className: input.className,
      examName: input.examName,
      year: input.year,
      subjects: computedSubjects,
      totalMarks,
      gpa: overall.gpa,
      grade: overall.grade,
      status: effectiveStatus,
    };

    setState((prev) => {
      const exists = prev.results.some((r) => r.id === newResult.id);
      const nextResults = exists
        ? prev.results.map((r) => (r.id === newResult.id ? newResult : r))
        : [newResult, ...prev.results];

      const autoActive = isRuleEnabled(prev.automationRules, 'auto-4');

      return {
        ...prev,
        results: nextResults,
        automationRules: autoActive
          ? bumpRule(prev.automationRules, 'auto-4')
          : prev.automationRules,
        automationLogs: appendLog(
          prev.automationLogs,
          'result',
          autoActive
            ? `${newResult.examName} (${newResult.year})-এর ফলাফল NCTB গ্রেডিংসহ (${effectiveStatus === 'published' ? 'প্রকাশিত' : 'ড্রাফট'}) সংরক্ষিত হয়েছে: GPA ${newResult.gpa.toFixed(2)} (${newResult.grade})।`
            : `অটো গ্রেডিং নিয়ম বন্ধ থাকায় ফলাফলটি ড্রাফট অবস্থায় সংরক্ষিত হয়েছে।`,
          `${newResult.studentName} (${newResult.className}, রোল ${newResult.roll})`
        ),
      };
    });

    return newResult;
  };

  const deleteExamResult: SchoolContextValue['deleteExamResult'] = (id) => {
    setState((prev) => ({
      ...prev,
      results: prev.results.filter((r) => r.id !== id),
    }));
  };

  // 5. Fees & Billing
  const generateMonthlyFees: SchoolContextValue['generateMonthlyFees'] = (
    month,
    amount,
    dueDate
  ) => {
    const activeStudents = state.students.filter((s) => s.status === 'active');
    const existingSet = new Set(
      state.feeInvoices
        .filter((inv) => inv.month === month)
        .map((inv) => inv.studentId)
    );

    const targetDueDate =
      dueDate || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);

    const newInvoices: FeeInvoice[] = activeStudents
      .filter((s) => !existingSet.has(s.studentId))
      .map((s) => ({
        id: uid('fee'),
        receiptNo: '',
        studentId: s.studentId,
        studentName: s.name,
        className: s.className,
        month,
        title: `মাসিক টিউশন ফি - ${month}`,
        amount,
        paidAmount: 0,
        status: 'due',
        dueDate: targetDueDate,
      }));

    if (newInvoices.length > 0) {
      setState((prev) => ({
        ...prev,
        feeInvoices: [...newInvoices, ...prev.feeInvoices],
        automationRules: isRuleEnabled(prev.automationRules, 'auto-3')
          ? bumpRule(prev.automationRules, 'auto-3')
          : prev.automationRules,
        automationLogs: appendLog(
          prev.automationLogs,
          'fee',
          `${month}-এর জন্য ${newInvoices.length} জন শিক্ষার্থীর মাসিক ফি ইনভয়েস (৳${amount}) তৈরি হয়েছে।`,
          `${newInvoices.length} জন সক্রিয় শিক্ষার্থী`
        ),
      }));
    }

    return newInvoices.length;
  };

  const recordFeePayment: SchoolContextValue['recordFeePayment'] = (
    invoiceId,
    amount,
    method
  ) => {
    const invoice = state.feeInvoices.find((inv) => inv.id === invoiceId);
    if (!invoice) return null;

    const newPaid = Math.min(invoice.amount, invoice.paidAmount + amount);
    const status: FeeInvoice['status'] =
      newPaid >= invoice.amount ? 'paid' : newPaid > 0 ? 'partial' : 'due';
    const receiptNo =
      invoice.receiptNo ||
      `RCP-2026-${String(state.feeInvoices.filter((i) => i.receiptNo).length + 1).padStart(4, '0')}`;

    const updated: FeeInvoice = {
      ...invoice,
      paidAmount: newPaid,
      status,
      paymentMethod: method,
      paidAt: todayISO(),
      receiptNo,
    };

    setState((prev) => ({
      ...prev,
      feeInvoices: prev.feeInvoices.map((inv) =>
        inv.id === invoiceId ? updated : inv
      ),
      automationLogs: appendLog(
        prev.automationLogs,
        'fee',
        `৳${amount} পেমেন্ট (${method}) গৃহীত হয়েছে। ডিজিটাল রসিদ নং: ${receiptNo}।`,
        `${updated.studentName} (${updated.month})`
      ),
    }));

    return updated;
  };

  // 6. Routine
  const saveRoutineSlot: SchoolContextValue['saveRoutineSlot'] = (slotInput) => {
    const slot: RoutineSlot = {
      ...slotInput,
      id: slotInput.id || uid('rt'),
    };
    setState((prev) => {
      const exists = prev.routineSlots.some((r) => r.id === slot.id);
      return {
        ...prev,
        routineSlots: exists
          ? prev.routineSlots.map((r) => (r.id === slot.id ? slot : r))
          : [...prev.routineSlots, slot],
      };
    });
    return slot;
  };

  const deleteRoutineSlot: SchoolContextValue['deleteRoutineSlot'] = (id) => {
    setState((prev) => ({
      ...prev,
      routineSlots: prev.routineSlots.filter((r) => r.id !== id),
    }));
  };

  // 7. Library
  const addLibraryBook: SchoolContextValue['addLibraryBook'] = (bookInput) => {
    const newBook: LibraryBook = { ...bookInput, id: uid('bk') };
    setState((prev) => ({
      ...prev,
      libraryBooks: [newBook, ...prev.libraryBooks],
    }));
    return newBook;
  };

  const issueBook: SchoolContextValue['issueBook'] = (bookId, studentId, dueDate) => {
    const book = state.libraryBooks.find((b) => b.id === bookId);
    const student = state.students.find(
      (s) => s.studentId === studentId || s.id === studentId
    );
    if (!book || book.availableCopies <= 0 || !student) return null;

    const issue: BookIssue = {
      id: uid('iss'),
      bookId: book.id,
      bookTitle: book.title,
      studentId: student.studentId,
      studentName: student.name,
      issueDate: todayISO(),
      dueDate,
      fine: 0,
    };

    setState((prev) => ({
      ...prev,
      libraryBooks: prev.libraryBooks.map((b) =>
        b.id === book.id ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b
      ),
      bookIssues: [issue, ...prev.bookIssues],
      automationLogs: appendLog(
        prev.automationLogs,
        'library',
        `"${book.title}" বইটি ইস্যু করা হয়েছে (ফেরতের তারিখ: ${dueDate})।`,
        `${student.name} (${student.studentId})`
      ),
    }));

    return issue;
  };

  const returnBook: SchoolContextValue['returnBook'] = (issueId) => {
    const issue = state.bookIssues.find((i) => i.id === issueId);
    if (!issue || issue.returnDate) return null;

    const fineRuleEnabled = isRuleEnabled(state.automationRules, 'auto-5');
    const today = new Date();
    const due = new Date(issue.dueDate);
    const diffDays = Math.max(
      0,
      Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
    );
    const fine = fineRuleEnabled ? diffDays * 5 : 0;

    setState((prev) => ({
      ...prev,
      libraryBooks: prev.libraryBooks.map((b) =>
        b.id === issue.bookId
          ? { ...b, availableCopies: Math.min(b.totalCopies, b.availableCopies + 1) }
          : b
      ),
      bookIssues: prev.bookIssues.map((i) =>
        i.id === issueId ? { ...i, returnDate: todayISO(), fine } : i
      ),
      automationRules:
        fineRuleEnabled && fine > 0
          ? bumpRule(prev.automationRules, 'auto-5')
          : prev.automationRules,
      automationLogs: appendLog(
        prev.automationLogs,
        'library',
        fine > 0
          ? `"${issue.bookTitle}" বইটি ${diffDays} দিন বিলম্বে ফেরত এসেছে। অটো-ক্যালকুলেটেড জরিমানা: ৳${fine}।`
          : `"${issue.bookTitle}" বইটি ফেরত গৃহীত হয়েছে${!fineRuleEnabled && diffDays > 0 ? ' (জরিমানা অটোমেশন বন্ধ থাকায় ৳০)' : ''}।`,
        `${issue.studentName} (${issue.studentId})`
      ),
    }));

    return { fine };
  };

  // 8. CMS & Staff
  const addNotice: SchoolContextValue['addNotice'] = (noticeInput) => {
    const newNotice: Notice = { ...noticeInput, id: uid('not') };
    setState((prev) => ({
      ...prev,
      notices: [newNotice, ...prev.notices],
      automationLogs: appendLog(
        prev.automationLogs,
        'cms',
        `নতুন নোটিশ প্রকাশ করা হয়েছে: "${newNotice.title}"`,
        `ক্যাটাগরি: ${newNotice.category}`
      ),
    }));
    return newNotice;
  };

  const deleteNotice: SchoolContextValue['deleteNotice'] = (id) => {
    setState((prev) => ({
      ...prev,
      notices: prev.notices.filter((n) => n.id !== id),
    }));
  };

  const updateSettings: SchoolContextValue['updateSettings'] = (updates) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...updates,
        stats: updates.stats ? { ...prev.settings.stats, ...updates.stats } : prev.settings.stats,
      },
      automationLogs: appendLog(
        prev.automationLogs,
        'cms',
        'বিদ্যালয়ের মূল সেটিংস ও ওয়েবসাইট তথ্য হালনাগাদ করা হয়েছে।',
        updates.nameBn || prev.settings.nameBn
      ),
    }));
  };

  const addTeacher: SchoolContextValue['addTeacher'] = (teacherInput) => {
    const newTeacher: Teacher = { ...teacherInput, id: uid('tch') };
    setState((prev) => ({
      ...prev,
      teachers: [newTeacher, ...prev.teachers],
      automationLogs: appendLog(
        prev.automationLogs,
        'cms',
        `নতুন শিক্ষক প্রোফাইল যুক্ত হয়েছে: ${newTeacher.name} (${newTeacher.designation})।`,
        newTeacher.subject
      ),
    }));
    return newTeacher;
  };

  const deleteTeacher: SchoolContextValue['deleteTeacher'] = (id) => {
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== id),
    }));
  };

  const addEvent: SchoolContextValue['addEvent'] = (eventInput) => {
    const newEvent: EventItem = { ...eventInput, id: uid('evt') };
    setState((prev) => ({
      ...prev,
      events: [newEvent, ...prev.events],
      automationLogs: appendLog(
        prev.automationLogs,
        'cms',
        `নতুন ইভেন্ট যুক্ত হয়েছে: "${newEvent.title}"`,
        newEvent.date
      ),
    }));
    return newEvent;
  };

  const deleteEvent: SchoolContextValue['deleteEvent'] = (id) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== id),
    }));
  };

  // 9. Real School Automation Engine
  const toggleAutomationRule: SchoolContextValue['toggleAutomationRule'] = (id) => {
    setState((prev) => {
      const target = prev.automationRules.find((r) => r.id === id);
      const nextEnabled = target ? !target.enabled : true;
      return {
        ...prev,
        automationRules: prev.automationRules.map((r) =>
          r.id === id ? { ...r, enabled: !r.enabled } : r
        ),
        automationLogs: target
          ? appendLog(
              prev.automationLogs,
              'cms',
              `"${target.name}" নিয়মটি ${nextEnabled ? 'সক্রিয় (Active)' : 'বন্ধ (Paused)'} করা হয়েছে।`,
              target.name
            )
          : prev.automationLogs,
      };
    });
  };

  const runAutomationAction: SchoolContextValue['runAutomationAction'] = (type) => {
    if (type === 'fee') {
      if (!isRuleEnabled(state.automationRules, 'auto-3')) {
        return {
          executed: false,
          summary: 'মাসিক বেতন ব্যাচ বিলিং নিয়মটি বর্তমানে নিষ্ক্রিয় (Paused) আছে। চালু করে আবার চেষ্টা করুন।',
        };
      }

      const currentMonth = getCurrentBengaliMonthLabel();
      const activeStudents = state.students.filter((s) => s.status === 'active');
      const existingSet = new Set(
        state.feeInvoices
          .filter((inv) => inv.month === currentMonth)
          .map((inv) => inv.studentId)
      );
      const targetDueDate = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);

      const newInvoices: FeeInvoice[] = activeStudents
        .filter((s) => !existingSet.has(s.studentId))
        .map((s) => ({
          id: uid('fee'),
          receiptNo: '',
          studentId: s.studentId,
          studentName: s.name,
          className: s.className,
          month: currentMonth,
          title: `মাসিক টিউশন ফি - ${currentMonth}`,
          amount: 1200,
          paidAmount: 0,
          status: 'due',
          dueDate: targetDueDate,
        }));

      const allInvoicesAfter = [...newInvoices, ...state.feeInvoices];
      const dueInvoices = allInvoicesAfter.filter((i) => i.status !== 'paid');
      const studentMap = new Map(state.students.map((s) => [s.studentId, s]));

      const dueByStudent = new Map<string, { due: number; months: Set<string> }>();
      for (const inv of dueInvoices) {
        const rem = Math.max(0, inv.amount - inv.paidAmount);
        if (rem <= 0) continue;
        const cur = dueByStudent.get(inv.studentId) || { due: 0, months: new Set<string>() };
        cur.due += rem;
        cur.months.add(inv.month);
        dueByStudent.set(inv.studentId, cur);
      }

      const feeRecipients: FeeEmailRecipient[] = [];
      for (const [stuId, info] of dueByStudent.entries()) {
        const stu = studentMap.get(stuId);
        if (stu && isValidEmail(stu.guardianEmail)) {
          feeRecipients.push({
            studentId: stu.studentId,
            studentName: stu.name,
            guardianName: stu.guardianName,
            guardianEmail: stu.guardianEmail.trim(),
            dueAmount: info.due,
            monthLabel: Array.from(info.months).slice(0, 2).join(', '),
          });
        }
      }

      const summary =
        newInvoices.length > 0
          ? `${currentMonth}-এর ${newInvoices.length}টি নতুন মাসিক ফি ইনভয়েস (৳১,২০০) তৈরি হয়েছে। মোট বকেয়া ইনভয়েস: ${dueInvoices.length}টি (${feeRecipients.length} জন অভিভাবকের ইমেইল প্রস্তুত)।`
          : `${currentMonth}-এর সব ফি আগেই তৈরি আছে। বর্তমানে মোট ${dueInvoices.length}টি বকেয়া ইনভয়েস যাচাই হয়েছে (${feeRecipients.length} জন অভিভাবকের ইমেইল প্রস্তুত)।`;

      setState((prev) => ({
        ...prev,
        feeInvoices: allInvoicesAfter,
        automationRules: bumpRule(prev.automationRules, 'auto-3'),
        automationLogs: appendLog(
          prev.automationLogs,
          'fee',
          summary,
          `${dueInvoices.length}টি বকেয়া ইনভয়েস`
        ),
      }));

      return { executed: true, summary, feeRecipients };
    }

    if (type === 'attendance') {
      if (!isRuleEnabled(state.automationRules, 'auto-1')) {
        return {
          executed: false,
          summary: 'অনুপস্থিতি অটো-ইমেইল ও এলার্ট নিয়মটি বর্তমানে নিষ্ক্রিয় (Paused) আছে। চালু করে আবার চেষ্টা করুন।',
        };
      }

      const { students: updatedStudents, updatedCount } = recalculateAttendanceRates(
        state.students,
        state.attendance
      );

      // Find absent students from the latest recorded attendance date
      const sortedDates = [...new Set(state.attendance.map((a) => a.date))].sort((a, b) =>
        b.localeCompare(a)
      );
      const latestDate = sortedDates[0] || todayISO();
      const latestSheets = state.attendance.filter((a) => a.date === latestDate);
      const absentStudentIds = new Set<string>();
      for (const sheet of latestSheets) {
        for (const [stuInternalId, st] of Object.entries(sheet.entries)) {
          if (st === 'absent') absentStudentIds.add(stuInternalId);
        }
      }

      const targetStudents = updatedStudents.filter(
        (s) => s.status === 'active' && (absentStudentIds.has(s.id) || s.attendanceRate < 90)
      );

      const absenceRecipients: AbsenceEmailRecipient[] = targetStudents
        .filter((s) => isValidEmail(s.guardianEmail))
        .map((s) => ({
          studentId: s.studentId,
          studentName: s.name,
          guardianName: s.guardianName,
          guardianEmail: s.guardianEmail!.trim(),
          className: s.className,
          section: s.section,
        }));

      const summary =
        `সকল শিক্ষার্থীর উপস্থিতির হার পুনরায় হিসাব করা হয়েছে (${updatedCount} জনের হার আপডেট)। ` +
        `সর্বশেষ হাজিরা (${latestDate}) অনুযায়ী ${targetStudents.length} জন অনুপস্থিত/কম-উপস্থিত শিক্ষার্থী চিহ্নিত, ` +
        `যাদের মধ্যে ${absenceRecipients.length} জনের ইমেইল যুক্ত আছে।`;

      setState((prev) => ({
        ...prev,
        students: updatedStudents,
        automationRules: bumpRule(prev.automationRules, 'auto-1'),
        automationLogs: appendLog(
          prev.automationLogs,
          'attendance',
          summary,
          `${targetStudents.length} জন শিক্ষার্থী`
        ),
      }));

      return {
        executed: true,
        summary,
        absenceRecipients,
        absenceDate: latestDate,
      };
    }

    if (type === 'result') {
      if (!isRuleEnabled(state.automationRules, 'auto-4')) {
        return {
          executed: false,
          summary: 'NCTB অটো গ্রেডিং ও প্রকাশ নিয়মটি বর্তমানে নিষ্ক্রিয় (Paused) আছে। চালু করে আবার চেষ্টা করুন।',
        };
      }

      const draftResults = state.results.filter((r) => r.status === 'draft');
      const nextResults: ExamResult[] = state.results.map((r) => {
        const recomputedSubjects = r.subjects.map((sub) => {
          const fullMarks = sub.fullMarks ?? 100;
          const { grade, gpa } = calculateNCTBGrade(sub.marks, fullMarks);
          return { ...sub, fullMarks, grade, gpa };
        });
        const totalMarks = recomputedSubjects.reduce((s, sub) => s + sub.marks, 0);
        const hasFail = recomputedSubjects.some((sub) => sub.grade === 'F');
        const avgGpa =
          recomputedSubjects.length > 0
            ? recomputedSubjects.reduce((s, sub) => s + sub.gpa, 0) / recomputedSubjects.length
            : 0;
        const overall = calculateOverallGradeFromGPA(avgGpa, hasFail);
        return {
          ...r,
          subjects: recomputedSubjects,
          totalMarks,
          gpa: overall.gpa,
          grade: overall.grade,
          status: 'published',
        };
      });

      const summary =
        draftResults.length > 0
          ? `${draftResults.length}টি ড্রাফট ফলাফল NCTB গ্রেড যাচাইসহ স্বয়ংক্রিয়ভাবে প্রকাশিত (Published) হয়েছে! মোট প্রকাশিত ফলাফল: ${nextResults.length}টি।`
          : `সবগুলো (${nextResults.length}টি) ফলাফল NCTB গ্রেড পুনঃযাচাই করা হয়েছে (কোনো অনিষ্পন্ন ড্রাফট নেই)।`;

      setState((prev) => ({
        ...prev,
        results: nextResults,
        automationRules: bumpRule(prev.automationRules, 'auto-4'),
        automationLogs: appendLog(
          prev.automationLogs,
          'result',
          summary,
          `${draftResults.length}টি ড্রাফট প্রকাশিত`
        ),
      }));

      return { executed: true, summary };
    }

    if (type === 'library') {
      if (!isRuleEnabled(state.automationRules, 'auto-5')) {
        return {
          executed: false,
          summary: 'লাইব্রেরি বিলম্ব জরিমানা অটো-ক্যালকুলেশন নিয়মটি বর্তমানে নিষ্ক্রিয় (Paused) আছে।',
        };
      }

      const nowMs = Date.now();
      let overdueCount = 0;
      let totalFine = 0;

      const updatedIssues = state.bookIssues.map((issue) => {
        if (issue.returnDate) return issue;
        const dueMs = new Date(issue.dueDate).getTime();
        if (dueMs < nowMs) {
          const diffDays = Math.max(1, Math.floor((nowMs - dueMs) / (1000 * 60 * 60 * 24)));
          const fine = diffDays * 5;
          overdueCount += 1;
          totalFine += fine;
          return { ...issue, fine };
        }
        return issue;
      });

      const summary =
        overdueCount > 0
          ? `মেয়াদোত্তীর্ণ ${overdueCount}টি বইয়ের জন্য ৳৫/দিন হারে মোট ৳${totalFine} বিলম্ব জরিমানা স্বয়ংক্রিয়ভাবে হিসাব ও আপডেট করা হয়েছে।`
          : 'বর্তমানে কোনো মেয়াদোত্তীর্ণ অ-ফেরতকৃত বই নেই (জরিমানা: ৳০)।';

      setState((prev) => ({
        ...prev,
        bookIssues: updatedIssues,
        automationRules: bumpRule(prev.automationRules, 'auto-5'),
        automationLogs: appendLog(
          prev.automationLogs,
          'library',
          summary,
          `${overdueCount}টি বিলম্বিত বই`
        ),
      }));

      return { executed: true, summary };
    }

    if (type === 'admission') {
      if (!isRuleEnabled(state.automationRules, 'auto-2')) {
        return {
          executed: false,
          summary: 'ভর্তি অনুমোদন ও অটো-ইনভয়েস নিয়মটি বর্তমানে নিষ্ক্রিয় (Paused) আছে।',
        };
      }

      const approvedApps = state.admissions.filter((a) => a.status === 'approved');
      const existingAdmFeeStudents = new Set(
        state.feeInvoices
          .filter((inv) => inv.month.includes('ভর্তি ফি'))
          .map((inv) => inv.studentId)
      );
      const createdInvoices: FeeInvoice[] = [];

      for (const app of approvedApps) {
        const stu = state.students.find(
          (s) => s.name === app.applicantName && s.className === app.applyingClass
        );
        if (stu && !existingAdmFeeStudents.has(stu.studentId)) {
          existingAdmFeeStudents.add(stu.studentId);
          createdInvoices.push({
            id: uid('fee'),
            receiptNo: '',
            studentId: stu.studentId,
            studentName: stu.name,
            className: stu.className,
            month: 'ভর্তি ফি ২০২৬',
            title: `নতুন ভর্তি ও সেশন ফি (${stu.className})`,
            amount: 3500,
            paidAmount: 0,
            status: 'due',
            dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
          });
        }
      }

      const summary =
        createdInvoices.length > 0
          ? `অনুমোদিত শিক্ষার্থীদের জন্য ${createdInvoices.length}টি বকেয়া ভর্তি ফি ইনভয়েস অটো-জেনারেট করা হয়েছে।`
          : 'সকল অনুমোদিত শিক্ষার্থীর ভর্তি ইনভয়েস ইতিমধ্যেই সিঙ্কড আছে।';

      setState((prev) => ({
        ...prev,
        feeInvoices: [...createdInvoices, ...prev.feeInvoices],
        automationRules: bumpRule(prev.automationRules, 'auto-2'),
        automationLogs: appendLog(
          prev.automationLogs,
          'admission',
          summary,
          `${createdInvoices.length}টি ইনভয়েস`
        ),
      }));

      return { executed: true, summary };
    }

    const summary = 'সিস্টেম অটোমেশন টাস্ক সম্পন্ন হয়েছে।';
    return { executed: true, summary };
  };

  const runAllActiveAutomations: SchoolContextValue['runAllActiveAutomations'] = () => {
    const types: AutomationLogType[] = ['attendance', 'fee', 'result', 'library', 'admission'];
    const summaries: string[] = [];
    let absenceRecipients: AbsenceEmailRecipient[] = [];
    let absenceDate: string | undefined;
    let feeRecipients: FeeEmailRecipient[] = [];
    let executedAny = false;

    for (const t of types) {
      const res = runAutomationAction(t);
      if (res.executed) {
        executedAny = true;
        summaries.push(res.summary);
        if (res.absenceRecipients?.length) {
          absenceRecipients = res.absenceRecipients;
          absenceDate = res.absenceDate;
        }
        if (res.feeRecipients?.length) {
          feeRecipients = res.feeRecipients;
        }
      }
    }

    return {
      executed: executedAny,
      summary: executedAny
        ? `সকল সক্রিয় অটোমেশন সম্পন্ন: ${summaries.length}টি মডিউল চালানো হয়েছে।`
        : 'কোনো অটোমেশন নিয়ম সক্রিয় নেই। অনুগ্রহ করে অন্তত একটি নিয়ম চালু করুন।',
      absenceRecipients,
      absenceDate,
      feeRecipients,
    };
  };

  const resetDemoData: SchoolContextValue['resetDemoData'] = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(getDefaultState());
  };

  const value: SchoolContextValue = {
    ...state,
    submitAdmission,
    approveAdmission,
    rejectAdmission,
    addStudent,
    updateStudent,
    deleteStudent,
    saveAttendance,
    saveExamResult,
    deleteExamResult,
    generateMonthlyFees,
    recordFeePayment,
    saveRoutineSlot,
    deleteRoutineSlot,
    addLibraryBook,
    issueBook,
    returnBook,
    addNotice,
    deleteNotice,
    updateSettings,
    addTeacher,
    deleteTeacher,
    addEvent,
    deleteEvent,
    toggleAutomationRule,
    runAutomationAction,
    runAllActiveAutomations,
    appendSystemLog,
    resetDemoData,
  };

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
};

export function useSchool(): SchoolContextValue {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error('useSchool must be used within a SchoolProvider');
  }
  return ctx;
}
