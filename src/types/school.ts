export type UserRole = 'admin' | 'teacher' | 'student';

export type PortalTab =
  | 'dashboard'
  | 'admissions'
  | 'students'
  | 'attendance'
  | 'grading'
  | 'fees'
  | 'routine'
  | 'idcards'
  | 'library'
  | 'cms'
  | 'automation';

export type NoticeCategory = 'জরুরি' | 'পরীক্ষা' | 'ভর্তি' | 'ছুটি' | 'সাধারণ';

export type AttendanceStatus = 'present' | 'absent' | 'late';

export type PaymentMethod = 'Cash' | 'bKash' | 'Nagad' | 'Bank';

export type RoutineDay = 'রবিবার' | 'সোমবার' | 'মঙ্গলবার' | 'বুধবার' | 'বৃহস্পতিবার';

export type AutomationLogType = 'admission' | 'attendance' | 'fee' | 'result' | 'library' | 'cms';

export interface SchoolStats {
  totalStudents: number;
  totalTeachers: number;
  passRate: string;
  gpa5Count: number;
  yearsOfExcellence: number;
}

export interface SchoolSettings {
  nameBn: string;
  nameEn: string;
  motto: string;
  eiin: string;
  established: string;
  address: string;
  phone: string;
  email: string;
  principalName: string;
  principalTitle: string;
  principalMessage: string;
  academicYear: string;
  shiftInfo: string;
  stats: SchoolStats;
}

export interface Student {
  id: string;
  studentId: string;
  roll: number;
  name: string;
  className: string;
  section: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail?: string;
  bloodGroup: string;
  dob: string;
  address: string;
  status: 'active' | 'inactive' | 'graduated';
  admissionDate: string;
  attendanceRate: number;
}

export interface Teacher {
  id: string;
  name: string;
  designation: string;
  subject: string;
  qualification: string;
  phone: string;
  email: string;
  joinDate: string;
  status: 'active' | 'on-leave';
}

export interface Notice {
  id: string;
  title: string;
  category: NoticeCategory;
  date: string;
  content: string;
  pinned: boolean;
}

export interface EventItem {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: string;
  description: string;
}

export interface AdmissionApplication {
  id: string;
  trackingId: string;
  applicantName: string;
  applyingClass: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail?: string;
  previousSchool: string;
  dob: string;
  address: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  className: string;
  section: string;
  entries: Record<string, AttendanceStatus>;
}

export interface SubjectMark {
  name: string;
  marks: number;
  fullMarks: number;
  grade: string;
  gpa: number;
}

export interface ExamResult {
  id: string;
  studentId: string;
  studentName: string;
  roll: number;
  className: string;
  examName: string;
  year: string;
  subjects: SubjectMark[];
  totalMarks: number;
  gpa: number;
  grade: string;
  status: 'published' | 'draft';
}

export interface FeeInvoice {
  id: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  className: string;
  month: string;
  title: string;
  amount: number;
  paidAmount: number;
  status: 'paid' | 'due' | 'partial';
  paymentMethod?: PaymentMethod;
  paidAt?: string;
  dueDate: string;
}

export interface RoutineSlot {
  id: string;
  day: RoutineDay;
  period: number;
  time: string;
  className: string;
  section: string;
  subject: string;
  teacherName: string;
  room: string;
}

export interface LibraryBook {
  id: string;
  code: string;
  title: string;
  author: string;
  category: string;
  totalCopies: number;
  availableCopies: number;
}

export interface BookIssue {
  id: string;
  bookId: string;
  bookTitle: string;
  studentId: string;
  studentName: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string;
  fine: number;
}

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  lastRun?: string;
  runCount: number;
}

export interface AutomationLog {
  id: string;
  timestamp: string;
  type: AutomationLogType;
  message: string;
  target: string;
}

export interface EmailOutboxEntry {
  id: string;
  timestamp: string;
  to: string;
  studentName: string;
  category: string;
  subject: string;
  status: 'sent' | 'failed' | 'queued_no_smtp';
  error?: string;
}

export const SCHOOL_CLASSES = [
  'নার্সারি',
  'কেজি',
  '১ম শ্রেণি',
  '২য় শ্রেণি',
  '৩য় শ্রেণি',
  '৪র্থ শ্রেণি',
  '৫ম শ্রেণি',
] as const;

export type SchoolClass = (typeof SCHOOL_CLASSES)[number];

export const CLASS_LIST = SCHOOL_CLASSES;
export const SECTION_LIST = ['ক', 'খ'] as const;
export const PRIMARY_SUBJECTS = [
  'বাংলা',
  'ইংরেজি',
  'গণিত',
  'প্রাথমিক বিজ্ঞান',
  'বাংলাদেশ ও বিশ্বপরিচয়',
  'ধর্ম ও নৈতিক শিক্ষা',
  'চিত্রাঙ্কন',
] as const;
export const ROUTINE_DAYS: RoutineDay[] = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
];
export const NOTICE_CATEGORIES: NoticeCategory[] = [
  'জরুরি',
  'পরীক্ষা',
  'ভর্তি',
  'ছুটি',
  'সাধারণ',
];

/**
 * Bangladesh NCTB Secondary Grading System helper
 */
export function calculateNCTBGrade(marks: number, fullMarks = 100): { grade: string; gpa: number } {
  const pct = fullMarks > 0 ? (marks / fullMarks) * 100 : 0;
  if (pct >= 80) return { grade: 'A+', gpa: 5.0 };
  if (pct >= 70) return { grade: 'A', gpa: 4.0 };
  if (pct >= 60) return { grade: 'A-', gpa: 3.5 };
  if (pct >= 50) return { grade: 'B', gpa: 3.0 };
  if (pct >= 40) return { grade: 'C', gpa: 2.0 };
  if (pct >= 33) return { grade: 'D', gpa: 1.0 };
  return { grade: 'F', gpa: 0.0 };
}

export function calculateOverallGradeFromGPA(gpa: number, hasFailedSubject: boolean): { grade: string; gpa: number } {
  if (hasFailedSubject || gpa < 1.0) return { grade: 'F', gpa: 0.0 };
  const rounded = Number(gpa.toFixed(2));
  if (rounded >= 5.0) return { grade: 'A+', gpa: 5.0 };
  if (rounded >= 4.0) return { grade: 'A', gpa: rounded };
  if (rounded >= 3.5) return { grade: 'A-', gpa: rounded };
  if (rounded >= 3.0) return { grade: 'B', gpa: rounded };
  if (rounded >= 2.0) return { grade: 'C', gpa: rounded };
  return { grade: 'D', gpa: rounded };
}
