/**
 * Payload-First Security TDD specification for Firestore rules (`firestore.rules`).
 * Each Dirty Dozen case documents an adversarial payload that MUST receive PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'unauthenticated' | 'unverified_email_spoof' | 'pending_teacher' | 'approved_teacher';
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Admin Self-Escalation on Staff Registration',
    collectionPath: 'staff_accounts/attacker_uid',
    operation: 'create',
    actor: 'pending_teacher',
    payload: { uid: 'attacker_uid', role: 'admin', status: 'approved', isProtectedAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Teacher Self-Approval Update',
    collectionPath: 'staff_accounts/teacher_uid',
    operation: 'update',
    actor: 'pending_teacher',
    payload: { status: 'approved' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Admin Email Spoofing',
    collectionPath: 'students/stu_1',
    operation: 'get',
    actor: 'unverified_email_spoof',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Ghost Field Injection on Student Create',
    collectionPath: 'students/stu_ghost',
    operation: 'create',
    actor: 'approved_teacher',
    payload: { fullName: 'Test', ghostPrivilege: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unauthenticated List on Public Results (Anti-Scraping)',
    collectionPath: 'public_results',
    operation: 'list',
    actor: 'unauthenticated',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Direct Write to Admins Registry',
    collectionPath: 'admins/teacher_uid',
    operation: 'create',
    actor: 'approved_teacher',
    payload: { uid: 'teacher_uid' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned Grade Creation with Nonexistent Student',
    collectionPath: 'grades/grd_orphan',
    operation: 'create',
    actor: 'approved_teacher',
    payload: { studentId: 'nonexistent_stu', courseId: 'crs_1' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Finalized Grade Tampering by Non-Admin Staff',
    collectionPath: 'grades/grd_finalized',
    operation: 'update',
    actor: 'approved_teacher',
    payload: { finalExamScore: 100, status: 'Finalized' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Invalid Friday DayOfWeek Schedule Injection',
    collectionPath: 'schedules/sch_fri',
    operation: 'create',
    actor: 'approved_teacher',
    payload: { dayOfWeek: 'Friday' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Document ID Poisoning',
    collectionPath: 'students/invalid$doc..id',
    operation: 'create',
    actor: 'approved_teacher',
    payload: { fullName: 'Poisoned' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized Media Payload Denial of Wallet',
    collectionPath: 'public_site_media/m_huge',
    operation: 'create',
    actor: 'approved_teacher',
    payload: { dataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(200000) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Public Admission Status Spoofing',
    collectionPath: 'admission_applications/adm_spoof',
    operation: 'create',
    actor: 'unauthenticated',
    payload: { status: 'approved', fullName: 'Spoof' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
