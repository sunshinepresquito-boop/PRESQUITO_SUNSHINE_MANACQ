/**
 * Phase 0 Security Rules Verification Suite (Dirty Dozen Test Specification)
 * Verifies all 12 adversarial payloads against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Asset Read',
    operation: 'get',
    path: 'assets/ast-1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Admin Spoof',
    operation: 'get',
    path: 'users/other-uid',
    auth: { uid: 'spoof-uid', email: 'byyybobby3@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-Assigned Admin Escalation on Create',
    operation: 'create',
    path: 'users/staff-uid',
    auth: { uid: 'staff-uid', email: 'staff@chmsu.edu.ph', email_verified: true },
    payload: {
      uid: 'staff-uid',
      orgId: 'CHMSU',
      name: 'Staff User',
      email: 'staff@chmsu.edu.ph',
      role: 'Admin',
      campus: 'Talisay',
      department: 'College of Engineering',
      avatarText: 'SU',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Role Escalation on Update',
    operation: 'update',
    path: 'users/staff-uid',
    auth: { uid: 'staff-uid', email: 'staff@chmsu.edu.ph', email_verified: true },
    payload: { role: 'Property/Supply officer' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'PII Blanket Leak on Other User Profile',
    operation: 'get',
    path: 'users/other-staff-uid',
    auth: { uid: 'staff-uid', email: 'staff@chmsu.edu.ph', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field Injection on Asset Create',
    operation: 'create',
    path: 'assets/ast-shadow-1',
    auth: { uid: 'supply-uid', email: 'supply@chmsu.edu.ph', email_verified: true },
    payload: {
      id: 'ast-shadow-1',
      orgId: 'CHMSU',
      assetNo: 'FA-2026-99999',
      name: 'Laptop',
      isApprovedByCOA: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning Attack with Disallowed Characters',
    operation: 'create',
    path: 'assets/bad$id!attack',
    auth: { uid: 'supply-uid', email: 'supply@chmsu.edu.ph', email_verified: true },
    payload: { id: 'bad$id!attack', orgId: 'CHMSU' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Value Poisoning with Oversized String',
    operation: 'update',
    path: 'assets/ast-1',
    auth: { uid: 'supply-uid', email: 'supply@chmsu.edu.ph', email_verified: true },
    payload: { name: 'X'.repeat(50000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Identity Spoofing on Request Create',
    operation: 'create',
    path: 'requests/req-spoof',
    auth: { uid: 'user-a', email: 'a@chmsu.edu.ph', email_verified: true },
    payload: { id: 'req-spoof', orgId: 'CHMSU', createdByUid: 'user-b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client-Spoofed Timestamp on Asset Create',
    operation: 'create',
    path: 'assets/ast-backdated',
    auth: { uid: 'supply-uid', email: 'supply@chmsu.edu.ph', email_verified: true },
    payload: { id: 'ast-backdated', orgId: 'CHMSU', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Audit Log Tampering by Non-Admin',
    operation: 'delete',
    path: 'activityLogs/log-1',
    auth: { uid: 'staff-uid', email: 'staff@chmsu.edu.ph', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Terminal State Mutation on Closed Requisition',
    operation: 'update',
    path: 'requests/req-closed-1',
    auth: { uid: 'staff-uid', email: 'staff@chmsu.edu.ph', email_verified: true },
    payload: { status: 'Submitted' },
    expected: 'PERMISSION_DENIED',
  },
];
