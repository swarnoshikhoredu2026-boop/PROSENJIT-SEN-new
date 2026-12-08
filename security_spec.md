# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants

1. **Zero Self-Assigned Privileges**:
   - No client can write to `/admins/{adminId}`.
   - A new `/staff_accounts/{uid}` created by a signed-in user MUST have `uid == request.auth.uid`, `role == 'teacher'`, `status == 'pending'`, and `isProtectedAdmin == false`.
   - Teachers updating their own `/staff_accounts/{uid}` can ONLY modify `fullName`, `phone`, `designation`, `department`, `qualification`, `bio`, and `updatedAt` — never `role`, `status`, `isProtectedAdmin`, `uid`, `email`, or `createdAt`.
2. **Verified Identity Gate**:
   - All authenticated portal reads/writes require `request.auth != null && request.auth.token.email_verified == true`.
   - Admin checks (`isBootstrappedAdmin()`) strictly verify `request.auth.token.email_verified == true && request.auth.token.email == 'swarnoshikhor.edu2026@gmail.com'`.
3. **PII Isolation & Split Collections**:
   - `/students`, `/grades`, `/attendance`, `/fees`, `/staff_accounts`, `/admission_applications`, and `/contact_messages` are NEVER publicly readable.
   - Public website reads are restricted to non-PII split collections (`/public_site`, `/public_site_media`, `/public_teachers`, `/public_routine`) and exact-key lookup only (`/public_results/{resultKey}` with `allow list: if false`).
4. **Relational Integrity**:
   - Creating a `GradeRecord`, `AttendanceRecord`, or `FeeRecord` requires `exists()` on referenced `/students/{studentId}` (and `/courses/{courseId}` for grades/attendance).
   - Creating a `ScheduleSlot` requires `exists()` on referenced `/teachers/{teacherId}`, `/resources/{resourceId}`, and `/courses/{courseId}`, and `dayOfWeek` MUST be in `['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday']`.
5. **Terminal State Locking**:
   - A `GradeRecord` with `status == 'Finalized'` cannot be modified or deleted by non-admin staff; only `isAdmin()` can override finalized grades.
6. **Temporal & Structural Integrity**:
   - `createdAt == request.time` on create; `createdAt` and `ownerId` immutable on update; `updatedAt == request.time` on update.
   - Strict `hasAll` + `hasOnly` key checks and `.size()` caps on every string and array.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)

1. **Admin Self-Escalation on Registration**: Create `/staff_accounts/attacker` with `role: 'admin'`, `status: 'approved'`.
2. **Self-Approval Update**: Teacher updates `/staff_accounts/{uid}` changing `status` from `'pending'` to `'approved'`.
3. **Unverified Admin Email Spoof**: Request with `email: 'swarnoshikhor.edu2026@gmail.com'` and `email_verified: false`.
4. **Shadow Field Injection on Student**: Create `/students/stu_ghost` containing all valid fields plus `isAdmin: true`.
5. **Public PII Scraping**: Unauthenticated `list` on `/students`, `/admission_applications`, `/contact_messages`, or `/public_results`.
6. **Direct Admin Registry Tampering**: Authenticated non-admin creates `/admins/{uid}`.
7. **Orphaned Grade Creation**: Approved teacher creates `/grades/g1` referencing nonexistent `studentId: 'ghost_student'`.
8. **Finalized Grade Tampering**: Non-admin approved teacher updates `finalExamScore` on a `status: 'Finalized'` grade.
9. **Friday Schedule Injection**: Approved staff creates `/schedules/s1` with `dayOfWeek: 'Friday'`.
10. **ID Poisoning**: Write to `/students/bad$id..123` or 200-char document ID.
11. **Oversized Media DoS**: Write to `/public_site_media/m1` with `dataUrl.size() > 150000`.
12. **Public Admission Status Spoof**: Unauthenticated visitor creates `/admission_applications/adm_1` with `status: 'approved'`.
