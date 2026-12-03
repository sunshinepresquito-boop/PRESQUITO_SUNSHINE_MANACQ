import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { db, handleFirestoreError, OperationType, BOOTSTRAPPED_ADMIN_EMAIL, ORG_ID } from '../firebase';
import {
  Asset,
  RetiredAsset,
  RequestItem,
  RepairTicket,
  ProcurementOrder,
  TransferRecord,
  LossDamageReport,
  ActivityLogEntry,
  SystemSettings,
  User,
  UserRole,
  CampusName,
} from '../types';
import { PrototypeNotification } from '../context/AppContext';

const VALID_CAMPUSES: CampusName[] = ['Talisay'];

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val : fallback;
  return s.slice(0, maxLen);
}

function safeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `${prefix}-${Date.now()}`;
}

function safeCampus(val: unknown): CampusName {
  return VALID_CAMPUSES.includes(val as CampusName) ? (val as CampusName) : 'Talisay';
}

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

function makeAvatarText(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export async function ensureUserProfile(fbUser: FirebaseUser): Promise<User> {
  const userRef = doc(db, 'users', fbUser.uid);
  const path = `users/${fbUser.uid}`;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        id: fbUser.uid,
        name: data.name || fbUser.displayName || 'CHMSU Personnel',
        email: data.email || fbUser.email || '',
        role: (data.role as UserRole) || 'Department staff',
        campus: safeCampus(data.campus),
        department: data.department || 'Talisay Campus',
        avatarText: data.avatarText || makeAvatarText(data.name || fbUser.displayName || 'CH'),
      };
    }

    const isBootstrapAdmin =
      fbUser.emailVerified && fbUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    const displayName = clampStr(fbUser.displayName || fbUser.email?.split('@')[0] || 'CHMSU User', 120);
    const assignedRole: UserRole = isBootstrapAdmin ? 'Admin' : 'Department staff';
    const profilePayload = {
      uid: fbUser.uid,
      orgId: ORG_ID,
      name: displayName,
      email: clampStr(fbUser.email || 'user@chmsu.edu.ph', 160),
      role: assignedRole,
      campus: 'Talisay' as CampusName,
      department: isBootstrapAdmin ? 'Property & IT Administration' : 'College of Engineering',
      avatarText: makeAvatarText(displayName),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, profilePayload);

    return {
      id: fbUser.uid,
      name: profilePayload.name,
      email: profilePayload.email,
      role: profilePayload.role,
      campus: profilePayload.campus,
      department: profilePayload.department,
      avatarText: profilePayload.avatarText,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertAssetDoc(asset: Asset, uid: string): Promise<void> {
  const id = safeId(asset.id, 'ast');
  const ref = doc(db, 'assets', id);
  const path = `assets/${id}`;

  const cleanItSpecs = asset.itSpecs
    ? stripUndefined({
        processor: clampStr(asset.itSpecs.processor, 120),
        ram: clampStr(asset.itSpecs.ram, 80),
        storage: clampStr(asset.itSpecs.storage, 80),
        os: clampStr(asset.itSpecs.os, 80),
        macAddress: clampStr(asset.itSpecs.macAddress, 40),
        network: clampStr(asset.itSpecs.network, 80),
        installedSoftware: Array.isArray(asset.itSpecs.installedSoftware)
          ? asset.itSpecs.installedSoftware.slice(0, 20).map(s => clampStr(s, 80))
          : [],
      })
    : undefined;

  const basePayload = stripUndefined({
    id,
    orgId: ORG_ID,
    assetNo: clampStr(asset.assetNo, 48, 'FA-2026-00001'),
    name: clampStr(asset.name, 200, 'Institutional Asset'),
    category: clampStr(asset.category, 64, 'Office Equipment'),
    campus: safeCampus(asset.campus),
    building: clampStr(asset.building, 120),
    room: clampStr(asset.room, 80),
    department: clampStr(asset.department, 120),
    custodian: clampStr(asset.custodian, 120),
    status: (['In use', 'Under repair', 'Reserved', 'Disposed'].includes(asset.status)
      ? asset.status
      : 'In use') as Asset['status'],
    cost: Number.isFinite(asset.cost) ? Math.max(0, Math.min(500000000, asset.cost)) : 0,
    acquisitionDate: clampStr(asset.acquisitionDate, 32, '2026-03-15'),
    inServiceDate: clampStr(asset.inServiceDate, 32, '2026-03-15'),
    usefulLifeYears: Math.max(1, Math.min(50, Number(asset.usefulLifeYears) || 5)),
    serialNo: clampStr(asset.serialNo, 80),
    isIT: Boolean(asset.isIT),
    formType: asset.formType === 'PAR' || asset.formType === 'ICS' ? asset.formType : undefined,
    qrCodeValue: asset.qrCodeValue ? clampStr(asset.qrCodeValue, 600) : undefined,
    qrGeneratedAt: asset.qrGeneratedAt ? clampStr(asset.qrGeneratedAt, 40) : undefined,
    qrTagPrinted: typeof asset.qrTagPrinted === 'boolean' ? asset.qrTagPrinted : undefined,
    repairsCount: typeof asset.repairsCount === 'number' ? asset.repairsCount : undefined,
    hasDuplicateSerial: typeof asset.hasDuplicateSerial === 'boolean' ? asset.hasDuplicateSerial : undefined,
    reportedLostOrDamaged: typeof asset.isLossReported === 'boolean' ? asset.isLossReported : undefined,
    isRetired: typeof (asset as any).isRetired === 'boolean' ? (asset as any).isRetired : undefined,
    itSpecs: cleanItSpecs,
  });

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...basePayload,
        createdByUid: existingData.createdByUid || uid,
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertRequestDoc(req: RequestItem, uid: string): Promise<void> {
  const id = safeId(req.id, 'req');
  const ref = doc(db, 'requests', id);
  const path = `requests/${id}`;

  const basePayload = stripUndefined({
    id,
    orgId: ORG_ID,
    requestNo: clampStr(req.requestNo, 48),
    itemName: clampStr(req.itemName, 200),
    category: clampStr(req.category, 64),
    quantity: Math.max(1, Math.min(10000, Number(req.quantity) || 1)),
    estimatedCost: Math.max(0, Math.min(500000000, Number(req.estimatedCost) || 0)),
    campus: safeCampus(req.campus),
    department: clampStr(req.department, 120),
    requestedBy: clampStr(req.requestedBy, 120),
    dateSubmitted: clampStr(req.dateSubmitted, 32),
    status: clampStr(req.status, 64),
    justification: clampStr(req.justification, 500),
    returnNote: req.returnNote ? clampStr(req.returnNote, 500) : undefined,
    deliveryRemarks: req.deliveryRemarks ? clampStr(req.deliveryRemarks, 300) : undefined,
    chargeCode: req.chargeCode ? clampStr(req.chargeCode, 64) : undefined,
    recordedAssetId: req.recordedAssetId ? clampStr(req.recordedAssetId, 128) : undefined,
    recordedAssetNo: req.recordedAssetNo ? clampStr(req.recordedAssetNo, 48) : undefined,
  });

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...basePayload,
        createdByUid: existingData.createdByUid || uid,
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertProcurementDoc(po: ProcurementOrder, uid: string): Promise<void> {
  const id = safeId(po.id, 'po');
  const ref = doc(db, 'procurementOrders', id);
  const path = `procurementOrders/${id}`;

  const basePayload = stripUndefined({
    id,
    orgId: ORG_ID,
    poNumber: clampStr(po.poNumber, 48),
    iarNumber: po.iarNumber ? clampStr(po.iarNumber, 48) : undefined,
    itemDescription: clampStr(po.itemDescription, 240),
    category: clampStr(po.category, 64),
    quantity: Math.max(1, Math.min(10000, Number(po.quantity) || 1)),
    unitCost: Math.max(0, Number(po.unitCost) || 0),
    totalCost: Math.max(0, Number(po.totalCost) || 0),
    supplier: clampStr(po.supplier, 160),
    procurementMode: po.procurementMode ? clampStr(po.procurementMode, 120) : undefined,
    orderDate: clampStr(po.orderDate, 32),
    expectedDate: clampStr(po.expectedDate, 32),
    deliveryDate: po.deliveryDate ? clampStr(po.deliveryDate, 32) : undefined,
    status: clampStr(po.status, 64),
    campus: safeCampus(po.campus),
    department: clampStr(po.department, 120),
    requisitionRef: po.requisitionRef ? clampStr(po.requisitionRef, 48) : undefined,
    inspectorName: po.inspectorName ? clampStr(po.inspectorName, 120) : undefined,
    rejectionReason: po.rejectionReason ? clampStr(po.rejectionReason, 500) : undefined,
    recordedAssetId: po.recordedAssetId ? clampStr(po.recordedAssetId, 128) : undefined,
    recordedAssetNo: po.recordedAssetNo ? clampStr(po.recordedAssetNo, 48) : undefined,
  });

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...basePayload,
        createdByUid: existingData.createdByUid || uid,
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertRepairTicketDoc(ticket: RepairTicket, uid: string): Promise<void> {
  const id = safeId(ticket.id, 'rep');
  const ref = doc(db, 'repairTickets', id);
  const path = `repairTickets/${id}`;

  const basePayload = stripUndefined({
    id,
    orgId: ORG_ID,
    ticketNo: clampStr(ticket.ticketNo, 48),
    assetId: clampStr(ticket.assetId, 128),
    assetNo: clampStr(ticket.assetNo, 48),
    assetName: clampStr(ticket.assetName, 200),
    campus: safeCampus(ticket.campus),
    location: clampStr(ticket.location, 160),
    reportedBy: clampStr(ticket.reportedBy, 120),
    dateReported: clampStr(ticket.dateReported, 32),
    issue: clampStr(ticket.issue, 500),
    urgency: (['Low', 'Medium', 'High', 'Critical'].includes(ticket.urgency) ? ticket.urgency : 'Medium') as RepairTicket['urgency'],
    column: clampStr(ticket.column, 48),
    assignedTo: ticket.assignedTo ? clampStr(ticket.assignedTo, 120) : undefined,
    contractorType: ticket.contractorType ? clampStr(ticket.contractorType, 64) : undefined,
    expectedDate: ticket.expectedDate ? clampStr(ticket.expectedDate, 32) : undefined,
    estimatedCost: typeof ticket.estimatedCost === 'number' ? ticket.estimatedCost : undefined,
    actualCost: typeof ticket.actualCost === 'number' ? ticket.actualCost : undefined,
    completionDate: ticket.completionDate ? clampStr(ticket.completionDate, 32) : undefined,
    workDoneNotes: ticket.workDoneNotes ? clampStr(ticket.workDoneNotes, 500) : undefined,
    partsRequestedReason: ticket.partsRequestedReason ? clampStr(ticket.partsRequestedReason, 500) : undefined,
    reopenReason: ticket.reopenReason ? clampStr(ticket.reopenReason, 500) : undefined,
    notRepairableReason: ticket.notRepairableReason ? clampStr(ticket.notRepairableReason, 500) : undefined,
  });

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...basePayload,
        createdByUid: existingData.createdByUid || uid,
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertTransferDoc(trf: TransferRecord, uid: string): Promise<void> {
  const id = safeId(trf.id, 'trf');
  const ref = doc(db, 'transferRecords', id);
  const path = `transferRecords/${id}`;

  const basePayload = stripUndefined({
    id,
    orgId: ORG_ID,
    trfNo: clampStr(trf.trfNo, 48),
    assetId: clampStr(trf.assetId, 128),
    assetNo: clampStr(trf.assetNo, 48),
    assetName: clampStr(trf.assetName, 200),
    category: clampStr(trf.category, 64),
    cost: Math.max(0, Number(trf.cost) || 0),
    fromCustodian: clampStr(trf.fromCustodian, 120),
    toCustodian: clampStr(trf.toCustodian, 120),
    fromCampus: safeCampus(trf.fromCampus),
    toCampus: safeCampus(trf.toCampus),
    fromBuilding: clampStr(trf.fromBuilding, 120),
    toBuilding: clampStr(trf.toBuilding, 120),
    fromRoom: clampStr(trf.fromRoom, 80),
    toRoom: clampStr(trf.toRoom, 80),
    reason: clampStr(trf.reason, 500),
    dateRequested: clampStr(trf.dateRequested, 32),
    status: clampStr(trf.status, 48),
    declineReason: trf.declineReason ? clampStr(trf.declineReason, 500) : undefined,
  });

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...basePayload,
        createdByUid: existingData.createdByUid || uid,
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertLossDamageDoc(rep: LossDamageReport, uid: string): Promise<void> {
  const id = safeId(rep.id, 'ls');
  const ref = doc(db, 'lossDamageReports', id);
  const path = `lossDamageReports/${id}`;

  const basePayload = stripUndefined({
    id,
    orgId: ORG_ID,
    reportNo: clampStr(rep.reportNo, 48),
    assetId: clampStr(rep.assetId, 128),
    assetNo: clampStr(rep.assetNo, 48),
    assetName: clampStr(rep.assetName, 200),
    reportedBy: clampStr(rep.reportedBy, 120),
    dateReported: clampStr(rep.dateReported, 32),
    incidentType: (['Lost', 'Stolen', 'Accidentally Damaged'].includes(rep.incidentType)
      ? rep.incidentType
      : 'Accidentally Damaged') as LossDamageReport['incidentType'],
    circumstances: clampStr(rep.circumstances, 1000),
    policeReportAttached: Boolean(rep.policeReportAttached),
    status: clampStr(rep.status, 48),
    reviewNotes: rep.reviewNotes ? clampStr(rep.reviewNotes, 500) : undefined,
  });

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...basePayload,
        createdByUid: existingData.createdByUid || uid,
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertRetiredAssetDoc(ret: RetiredAsset, uid: string): Promise<void> {
  const id = safeId(ret.id, 'ret');
  const ref = doc(db, 'retiredAssets', id);
  const path = `retiredAssets/${id}`;

  const basePayload = stripUndefined({
    id,
    orgId: ORG_ID,
    assetNo: clampStr(ret.assetNo, 48),
    name: clampStr(ret.name, 200),
    category: clampStr(ret.category, 64),
    campus: safeCampus(ret.campus),
    retiredDate: clampStr(ret.retiredDate, 32),
    method: clampStr(ret.method, 48),
    reason: clampStr(ret.reason, 500),
    cost: Math.max(0, Number(ret.cost) || 0),
    salvageValue: Math.max(0, Number(ret.salvageValue) || 0),
    committeeResolutionNo: clampStr(ret.committeeResolutionNo, 64),
    status: ret.status ? clampStr(ret.status, 48) : undefined,
  });

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...basePayload,
        createdByUid: existingData.createdByUid || uid,
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createActivityLogDoc(log: ActivityLogEntry, uid: string): Promise<void> {
  const id = safeId(log.id, 'log');
  const ref = doc(db, 'activityLogs', id);
  const path = `activityLogs/${id}`;

  try {
    await setDoc(
      ref,
      stripUndefined({
        id,
        orgId: ORG_ID,
        timestamp: clampStr(log.timestamp, 40),
        user: clampStr(log.user, 120),
        action: clampStr(log.action, 120),
        details: clampStr(log.details, 600),
        campus: log.campus ? clampStr(log.campus, 32) : undefined,
        createdByUid: uid,
        createdAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upsertNotificationDoc(notif: PrototypeNotification, uid: string): Promise<void> {
  const id = safeId(notif.id, 'notif');
  const ref = doc(db, 'notifications', id);
  const path = `notifications/${id}`;

  const basePayload = stripUndefined({
    id,
    orgId: ORG_ID,
    title: clampStr(notif.title, 160),
    subtitle: clampStr(notif.subtitle, 400),
    dueText: notif.dueText ? clampStr(notif.dueText, 64) : undefined,
    dueType: notif.dueType && ['urgent', 'warning', 'info'].includes(notif.dueType) ? notif.dueType : undefined,
    read: Boolean(notif.read),
    actionText: notif.actionText ? clampStr(notif.actionText, 64) : undefined,
    actionRoute: notif.actionRoute ? clampStr(notif.actionRoute, 64) : undefined,
  });

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...basePayload,
        createdByUid: existingData.createdByUid || uid,
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeNotificationDoc(notifId: string): Promise<void> {
  const id = safeId(notifId, 'notif');
  const ref = doc(db, 'notifications', id);
  const path = `notifications/${id}`;
  try {
    await deleteDoc(ref);
  } catch (error) {
    // Ignore if it was a local-only seed notification not yet in Firestore
    console.warn('Could not delete notification from Firestore:', path, error);
  }
}

export async function saveSystemSettingsDoc(settings: SystemSettings, uid: string): Promise<void> {
  const ref = doc(db, 'settings', 'system');
  const path = 'settings/system';
  try {
    await setDoc(ref, {
      orgId: ORG_ID,
      ppeThreshold: Math.max(1000, Math.min(10000000, Number(settings.ppeThreshold) || 50000)),
      approachingDays: Math.max(1, Math.min(1000, Number(settings.approachingDays) || 180)),
      recentDays: Math.max(1, Math.min(1000, Number(settings.recentDays) || 90)),
      licenseAlertDays: Math.max(1, Math.min(365, Number(settings.licenseAlertDays) || 60)),
      residualPercent: Math.max(0, Math.min(50, Number(settings.residualPercent) || 5)),
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserRoleDoc(userId: string, newRole: UserRole): Promise<void> {
  const id = safeId(userId, 'usr');
  const ref = doc(db, 'users', id);
  const path = `users/${id}`;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        role: newRole,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface FirestoreSyncCallbacks {
  onAssets: (docs: (Asset & { isRetired?: boolean })[]) => void;
  onRequests: (docs: RequestItem[]) => void;
  onProcurementOrders: (docs: ProcurementOrder[]) => void;
  onRepairTickets: (docs: RepairTicket[]) => void;
  onTransferRecords: (docs: TransferRecord[]) => void;
  onLossDamageReports: (docs: LossDamageReport[]) => void;
  onRetiredAssets: (docs: RetiredAsset[]) => void;
  onActivityLogs: (docs: ActivityLogEntry[]) => void;
  onNotifications: (docs: PrototypeNotification[]) => void;
  onSettings: (settings: SystemSettings) => void;
  onUsers?: (users: User[]) => void;
}

export function subscribeToInstitutionalData(
  fbUser: FirebaseUser,
  isBootstrappedAdmin: boolean,
  callbacks: FirestoreSyncCallbacks
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const watchCol = <T,>(colName: string, handler: (items: T[]) => void) => {
    const q = query(collection(db, colName), where('orgId', '==', ORG_ID));
    const u = onSnapshot(
      q,
      snapshot => {
        const items = snapshot.docs.map(d => ({ ...(d.data() as any), id: d.id })) as T[];
        handler(items);
      },
      error => {
        handleFirestoreError(error, OperationType.LIST, colName);
      }
    );
    unsubs.push(u);
  };

  watchCol<Asset & { isRetired?: boolean; reportedLostOrDamaged?: boolean }>('assets', docs => {
    const mapped = docs.map(d => ({
      ...d,
      isLossReported: typeof d.reportedLostOrDamaged === 'boolean' ? d.reportedLostOrDamaged : d.isLossReported,
    }));
    callbacks.onAssets(mapped);
  });
  watchCol<RequestItem>('requests', callbacks.onRequests);
  watchCol<ProcurementOrder>('procurementOrders', callbacks.onProcurementOrders);
  watchCol<RepairTicket>('repairTickets', callbacks.onRepairTickets);
  watchCol<TransferRecord>('transferRecords', callbacks.onTransferRecords);
  watchCol<LossDamageReport>('lossDamageReports', callbacks.onLossDamageReports);
  watchCol<RetiredAsset>('retiredAssets', callbacks.onRetiredAssets);
  watchCol<ActivityLogEntry>('activityLogs', docs => {
    const sorted = [...docs].sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
    callbacks.onActivityLogs(sorted);
  });
  watchCol<PrototypeNotification>('notifications', callbacks.onNotifications);

  // Settings doc
  const settingsRef = doc(db, 'settings', 'system');
  unsubs.push(
    onSnapshot(
      settingsRef,
      snap => {
        if (snap.exists()) {
          const d = snap.data();
          callbacks.onSettings({
            ppeThreshold: Number(d.ppeThreshold) || 50000,
            approachingDays: Number(d.approachingDays) || 180,
            recentDays: Number(d.recentDays) || 90,
            licenseAlertDays: Number(d.licenseAlertDays) || 60,
            residualPercent: Number(d.residualPercent) || 5,
          });
        }
      },
      error => {
        handleFirestoreError(error, OperationType.GET, 'settings/system');
      }
    )
  );

  // Users directory (only bootstrapped admin can list users per PII isolation rules)
  if (isBootstrappedAdmin && callbacks.onUsers) {
    watchCol<User>('users', docs => {
      callbacks.onUsers?.(
        docs.map((u: any) => ({
          id: u.uid || u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          campus: safeCampus(u.campus),
          department: u.department,
          avatarText: u.avatarText || makeAvatarText(u.name || 'CH'),
        }))
      );
    });
  } else if (callbacks.onUsers) {
    // Non-admin watches only their own user doc for real-time role updates
    const ownRef = doc(db, 'users', fbUser.uid);
    unsubs.push(
      onSnapshot(
        ownRef,
        snap => {
          if (snap.exists()) {
            const u = snap.data();
            callbacks.onUsers?.([
              {
                id: fbUser.uid,
                name: u.name,
                email: u.email,
                role: u.role,
                campus: safeCampus(u.campus),
                department: u.department,
                avatarText: u.avatarText || makeAvatarText(u.name || 'CH'),
              },
            ]);
          }
        },
        error => {
          handleFirestoreError(error, OperationType.GET, `users/${fbUser.uid}`);
        }
      )
    );
  }

  return () => {
    unsubs.forEach(u => u());
  };
}
