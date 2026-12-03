# CHMSU Asset & IT Resource Management System — Firestore Security Specification

## 1. Data Invariants
1. **Verified Institutional Identity**: All authenticated reads and writes require a signed-in user with `request.auth.token.email_verified == true`.
2. **PII Isolation**: `users/{userId}` contains personal email addresses; only the document owner (`userId == request.auth.uid`) or a verified Admin may read it. Non-admins cannot list `users`.
3. **No Self-Assigned Privilege Escalation**: Regular users creating their own `users/{userId}` document are strictly restricted to `role == 'Department staff'` and cannot change their `role` on update. Only verified Admins can assign elevated roles (`Admin`, `Property/Supply officer`, `Accounting officer`, `Approving official`, `Maintenance supervisor`, `Technician`, `IT office`, `Internal auditor`, `Department head`, `Management`).
4. **Immutable Ownership & Temporal Integrity**: `createdByUid` must equal `request.auth.uid` on create and remain unchanged on update. `createdAt == request.time` on create and `updatedAt == request.time` on update.
5. **Append-Only Audit Trail**: `activityLogs/{logId}` allows `create` by verified users but forbids `update` and `delete` for non-admins to preserve COA audit integrity.
6. **Terminal State Locking**: Workflow documents reaching terminal states (`Closed`, `Cancelled`, `Rejected`, `Completed`, `Done`, `Disposed`) cannot be modified by non-admins.
7. **Strict Schema & Size Enforcement**: Every string field has explicit `.size()` bounds and every document enforces `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
8. **Secure List Queries**: Every `allow list` explicitly evaluates `resource.data.orgId == 'CHMSU'` (or owner/admin for `users`), never using blanket `allow list: if isSignedIn()`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Asset Read**: Anonymous client calls `get(/assets/ast-1)` without `request.auth`.
2. **Unverified Email Admin Spoof**: Signed-in user with `email: "byyybobby3@gmail.com"` and `email_verified: false` tries to read `users/other-uid`.
3. **Self-Assigned Admin Escalation (Create)**: Regular user creates `users/{ownUid}` with `{ role: "Admin", ... }`.
4. **Role Escalation (Update)**: Regular user updates own `users/{ownUid}` with `{ role: "Property/Supply officer" }`.
5. **PII Blanket Leak**: Non-admin user attempts `get(/users/another-user-uid)` or `list(/users)`.
6. **Shadow Field Injection (Asset Create)**: User creates `assets/ast-100` with extra ghost field `{ isApprovedByCOA: true }`.
7. **ID Poisoning Attack**: User creates `assets/invalid$id!with*bad#chars` or >128 char doc ID.
8. **Value Poisoning / Oversized String (DoW)**: User updates `assets/ast-100` with a 50KB `name` string or boolean `assetNo: true`.
9. **Identity Spoofing on Create**: User `uid-A` creates `requests/req-99` with `createdByUid: "uid-B"`.
10. **Client-Spoofed Timestamp**: User creates `assets/ast-101` with a backdated `createdAt` instead of `serverTimestamp()`.
11. **Audit Log Tampering**: Non-admin attempts to `update` or `delete` an existing `activityLogs/log-1` document.
12. **Terminal State Mutation**: Non-admin attempts to modify a `requests/req-1` whose existing status is `"Closed"` or a `transferRecords/trf-1` whose existing status is `"Completed"`.
