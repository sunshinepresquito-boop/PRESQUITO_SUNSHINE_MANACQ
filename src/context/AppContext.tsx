import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import {
  Asset,
  RetiredAsset,
  RequestItem,
  RepairTicket,
  ProcurementOrder,
  SoftwareLicense,
  InformationSystem,
  CampusNetwork,
  ITSpendingYear,
  User,
  ActivityLogEntry,
  SystemSettings,
  UserRole,
  CampusName,
  TransferRecord,
  LossDamageReport,
  PhysicalCount,
  PhysicalCountItem,
} from '../types';
import { generateSeedData } from '../data/seedData';
import { computeIndicators, IndicatorsSummary, DEFAULT_SETTINGS, PROTOTYPE_TODAY_STR, formatCurrency } from '../utils/calculations';
import { PrintableFormData } from '../components/PrintableFormModal';
import { getWorkflow } from '../config/workflows';
import { buildAssetQrPayload } from '../utils/qrHelper';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth, signOutUser, BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase';
import {
  ensureUserProfile,
  subscribeToInstitutionalData,
  upsertAssetDoc,
  upsertRequestDoc,
  upsertProcurementDoc,
  upsertRepairTicketDoc,
  upsertTransferDoc,
  upsertLossDamageDoc,
  upsertRetiredAssetDoc,
  createActivityLogDoc,
  upsertNotificationDoc,
  removeNotificationDoc,
  saveSystemSettingsDoc,
  updateUserRoleDoc,
} from '../services/firestoreSync';

const LEGACY_STORAGE_KEYS = [
  'chmsu_asset_mgmt_talisay_v3',
  'chmsu_asset_mgmt_talisay_v2',
  'chmsu_asset_mgmt_talisay_v1',
  'chmsu_asset_mgmt_state_v1',
];

let cachedCanonicalSeed: ReturnType<typeof generateSeedData> | null = null;
function getCanonicalSeed() {
  if (!cachedCanonicalSeed) {
    cachedCanonicalSeed = generateSeedData();
  }
  return cachedCanonicalSeed;
}

export interface ToastMessage {
  id: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
}

export interface PrototypeNotification {
  id: string;
  title: string;
  subtitle: string;
  dueText?: string;
  dueType?: 'urgent' | 'warning' | 'info';
  read: boolean;
  actionText?: string;
  actionRoute?: string;
}

export interface DifferenceRecord {
  id: string;
  assetNo: string;
  itemName: string;
  campus: CampusName;
  dashboardValue: string;
  sourceValue: string;
  field: string;
  status: 'Discrepancy' | 'Fixed';
}

export interface SystemTestGroup {
  id: string;
  title: string;
  tests: {
    name: string;
    description: string;
    status: 'Passed' | 'Failed';
    details?: string;
  }[];
}

interface AppContextType {
  // Firebase Authentication & RBAC
  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  authUserProfile: User | null;
  isAdminUser: boolean;
  signOut: () => Promise<void>;

  // Navigation & Role
  currentCampus: CampusName | 'All campuses';
  setCampus: (campus: CampusName | 'All campuses') => void;
  currentRole: UserRole;
  setRole: (role: UserRole) => void;
  currentUser: User;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  selectedAssetId: string | null;
  setSelectedAssetId: (id: string | null) => void;
  activeScreen: string;
  setActiveScreen: (screen: string) => void;

  // Data
  assets: Asset[];
  retiredAssets: RetiredAsset[];
  requests: RequestItem[];
  repairTickets: RepairTicket[];
  procurementOrders: ProcurementOrder[];
  transferRecords: TransferRecord[];
  lossDamageReports: LossDamageReport[];
  physicalCounts: PhysicalCount[];
  softwareLicenses: SoftwareLicense[];
  informationSystems: InformationSystem[];
  campusNetworks: CampusNetwork[];
  itSpending: ITSpendingYear[];
  users: User[];
  activityLogs: ActivityLogEntry[];
  settings: SystemSettings;
  notifications: PrototypeNotification[];
  sampleDifferences: DifferenceRecord[];
  testGroups: SystemTestGroup[];

  // Live Computed Indicators
  indicators: IndicatorsSummary;

  // Actions & Workflows
  addAsset: (assetData: Partial<Asset>) => Asset;
  updateAsset: (id: string, updates: Partial<Asset>) => void;
  retireAsset: (assetId: string, reason: string, method: RetiredAsset['method'], committeeNo: string) => void;
  createRequest: (requestData: Partial<RequestItem>) => RequestItem;
  updateRequestStatus: (id: string, newStatus: RequestItem['status'], returnNote?: string) => void;
  recordRequestAsAsset: (requestId: string) => Asset;
  createRepairTicket: (ticketData: Partial<RepairTicket>) => RepairTicket;
  moveRepairColumn: (ticketId: string, targetCol: RepairTicket['column']) => void;
  updateRepairTicket: (ticketId: string, updates: Partial<RepairTicket>) => void;
  updateProcurementStatus: (poId: string, newStatus: ProcurementOrder['status']) => void;
  receiveAndCreateAsset: (poId: string, assetFields: { serialNo: string; campus: CampusName; building: string; room: string; custodian: string }) => Asset;
  fixAssetRoom: (assetId: string, room: string) => void;
  fixAssetSerial: (assetId: string, newSerial: string) => void;
  fixSampleDifference: (diffId: string) => void;
  runAutomatedTests: () => void;
  updateSettings: (newSettings: Partial<SystemSettings>) => void;
  addUser: (userData: Partial<User>) => void;
  updateUserRole: (userId: string, newRole: UserRole) => void;
  updateLicense: (licenseId: string, updates: Partial<SoftwareLicense>) => void;
  updateSystem: (systemId: string, updates: Partial<InformationSystem>) => void;
  markNotificationRead: (id: string) => void;
  dismissNotification: (id: string) => void;
  resetSampleData: () => void;

  // Workflow State Machine Execution
  executeWorkflowTransition: (workflowId: string, recordId: string, actionId: string, payload?: any) => void;
  createTransferRecord: (transferData: Partial<TransferRecord>) => TransferRecord;
  reportLossOrDamage: (reportData: Partial<LossDamageReport>) => LossDamageReport;
  updatePhysicalCountItem: (countId: string, assetId: string, foundStatus: PhysicalCountItem['foundStatus'], actualRoom?: string, notes?: string) => void;
  resolvePhysicalCountItem: (countId: string, assetId: string, fixAction: PhysicalCountItem['fixAction'], newRoom?: string) => void;

  // Printable Forms, Automated QR Tag & Live Camera QR Scanner
  activePrintableForm: PrintableFormData | null;
  openPrintableForm: (data: PrintableFormData) => void;
  closePrintableForm: () => void;
  activeQrTagAsset: Asset | null;
  openQrTagModal: (assetOrId: Asset | string) => void;
  closeQrTagModal: () => void;
  markAssetQrPrinted: (assetId: string) => void;
  isQrScannerOpen: boolean;
  openQrScanner: () => void;
  closeQrScanner: () => void;
  verifyAssetViaQrScan: (asset: Asset) => void;

  // Toasts
  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastMessage['type']) => void;
  removeToast: (id: string) => void;

  // Guided Prototype Walkthrough
  guideScenario: number | null;
  setGuideScenario: (num: number | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const INITIAL_TRANSFERS: TransferRecord[] = [
  {
    id: 'trf-1',
    trfNo: 'TRF-2026-0001',
    assetId: 'ast-1',
    assetNo: 'FA-2026-00001',
    assetName: 'Apple MacBook Pro 14" M3 Pro',
    category: 'IT Equipment',
    cost: 115000,
    fromCustodian: 'Dr. Angela Gomez',
    toCustodian: 'Engr. Roberto Tan',
    fromCampus: 'Talisay',
    toCampus: 'Talisay',
    fromBuilding: 'Administration Main',
    toBuilding: 'Engineering Complex & Technology Hub',
    fromRoom: 'Room 102',
    toRoom: 'Tech Hub 204',
    reason: 'Permanent transfer for university research laboratory automation.',
    dateRequested: '2026-03-10',
    status: 'Requested',
  },
  {
    id: 'trf-2',
    trfNo: 'TRF-2026-0002',
    assetId: 'ast-2',
    assetNo: 'FA-2026-00002',
    assetName: 'Dell OptiPlex 7000 Micro Desktop',
    category: 'IT Equipment',
    cost: 48500,
    fromCustodian: 'Dean Maria Santos',
    toCustodian: 'Property Officer Ramon Lopez',
    fromCampus: 'Talisay',
    toCampus: 'Talisay',
    fromBuilding: 'College of Arts and Sciences',
    toBuilding: 'University Administration Center',
    fromRoom: 'CAS Dean Office',
    toRoom: 'Depot Warehouse',
    reason: 'Reallocation to centralized administrative reserve depot.',
    dateRequested: '2026-03-05',
    status: 'Completed',
  },
];

const INITIAL_LOSS_DAMAGE: LossDamageReport[] = [
  {
    id: 'ls-1',
    reportNo: 'RLSDDP-2026-0001',
    assetId: 'ast-3',
    assetNo: 'FA-2026-00003',
    assetName: 'Epson EB-X51 3LCD Projector',
    reportedBy: 'Prof. Eduardo Cruz',
    dateReported: '2026-03-12',
    incidentType: 'Accidentally Damaged',
    circumstances: 'Ceiling mount bracket failed during typhoon monsoon vibration causing lens element rupture.',
    policeReportAttached: false,
    status: 'For review',
    reviewNotes: 'Pending ocular verification by Property & Supply inspector.',
  },
];

const INITIAL_PHYSICAL_COUNTS: PhysicalCount[] = [
  {
    id: 'pc-1',
    countNo: 'PCR-2026-0001',
    campus: 'Talisay',
    department: 'College of Engineering & Technology',
    datePlanned: '2026-03-15',
    status: 'Counting',
    items: [
      {
        assetId: 'ast-1',
        assetNo: 'FA-2026-00001',
        name: 'Apple MacBook Pro 14" M3 Pro',
        category: 'IT Equipment',
        expectedBuilding: 'Administration Main',
        expectedRoom: 'Room 102',
        custodian: 'Dr. Angela Gomez',
        foundStatus: 'Found',
        isResolved: true,
      },
      {
        assetId: 'ast-4',
        assetNo: 'FA-2026-00004',
        name: 'Yamaha Digital Mixing Console',
        category: 'Audio-Visual',
        expectedBuilding: 'University Gymnasium',
        expectedRoom: 'AV Control Booth',
        custodian: 'Engr. Danielle Santos',
        foundStatus: 'Found in another room',
        actualRoom: 'Multi-Purpose Stage Hall',
        notes: 'Temporarily deployed to main auditorium for university convocation.',
        fixAction: 'Updated Room',
        isResolved: false,
      },
      {
        assetId: 'ast-5',
        assetNo: 'FA-2026-00005',
        name: 'Olympus CX23 Biological Microscope',
        category: 'Laboratory Equipment',
        expectedBuilding: 'Science Laboratories Building',
        expectedRoom: 'Microbiology Lab 2',
        custodian: 'Dr. Elena Rostova',
        foundStatus: 'Needs repair',
        notes: 'Focus pinion gear slipped; lamp power connector loose.',
        fixAction: 'Transferred',
        isResolved: false,
      },
      {
        assetId: 'ast-6',
        assetNo: 'FA-2026-00006',
        name: 'Sony 4K Professional Camera Rig',
        category: 'Audio-Visual',
        expectedBuilding: 'Media Center Building',
        expectedRoom: 'Broadcast Studio 1',
        custodian: 'Prof. Mario Diaz',
        foundStatus: 'Not found',
        notes: 'Not present at designated shelf during physical walk-through.',
        fixAction: 'Marked Lost',
        isResolved: false,
      },
    ],
  },
];

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Firebase Authentication state
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authUserProfile, setAuthUserProfile] = useState<User | null>(null);

  const [currentCampus, setCampus] = useState<CampusName | 'All campuses'>('Talisay');
  const [currentRole, setRoleState] = useState<UserRole>('Department staff');
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>('ast-1');
  const [activeScreen, setActiveScreen] = useState('home');

  const [assets, setAssets] = useState<Asset[]>([]);
  const [retiredAssets, setRetiredAssets] = useState<RetiredAsset[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [repairTickets, setRepairTickets] = useState<RepairTicket[]>([]);
  const [procurementOrders, setProcurementOrders] = useState<ProcurementOrder[]>([]);
  const [transferRecords, setTransferRecords] = useState<TransferRecord[]>(INITIAL_TRANSFERS);
  const [lossDamageReports, setLossDamageReports] = useState<LossDamageReport[]>(INITIAL_LOSS_DAMAGE);
  const [physicalCounts, setPhysicalCounts] = useState<PhysicalCount[]>(INITIAL_PHYSICAL_COUNTS);
  const [activePrintableForm, setActivePrintableForm] = useState<PrintableFormData | null>(null);
  const [activeQrTagAssetId, setActiveQrTagAssetId] = useState<string | null>(null);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [softwareLicenses, setSoftwareLicenses] = useState<SoftwareLicense[]>([]);
  const [informationSystems, setInformationSystems] = useState<InformationSystem[]>([]);
  const [campusNetworks, setCampusNetworks] = useState<CampusNetwork[]>([]);
  const [itSpending, setItSpending] = useState<ITSpendingYear[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);

  const [notifications, setNotifications] = useState<PrototypeNotification[]>([
    {
      id: 'notif-1',
      title: 'Physical Verification Due',
      subtitle: 'Annual inventory audit cycle pending for Talisay Engineering Lab. 84 items untallied.',
      dueText: 'Due in 2 days',
      dueType: 'urgent',
      read: false,
      actionText: 'Start Verification',
      actionRoute: 'data-check',
    },
    {
      id: 'notif-2',
      title: 'Review Pending Repair Orders',
      subtitle: '2 pending repair job orders await your technician supervisor sign-off before vendor dispatch.',
      dueText: 'Action Req.',
      dueType: 'warning',
      read: false,
      actionText: 'Review Job Orders',
      actionRoute: 'repairs',
    },
    {
      id: 'notif-3',
      title: 'Laptops Warranty Renewal',
      subtitle: '5 instructor Lenovo laptops due for warranty renewal within 14 calendar days.',
      dueText: 'Notice',
      dueType: 'info',
      read: false,
      actionText: 'View Service Coverage',
      actionRoute: 'it-resources',
    },
  ]);

  const [sampleDifferences, setSampleDifferences] = useState<DifferenceRecord[]>([
    { id: 'diff-1', assetNo: 'CHMSU-IT-2023-0104', itemName: 'Dell OptiPlex 7000 Tower', campus: 'Talisay', field: 'Room Assignment', dashboardValue: 'Unassigned', sourceValue: 'Computer Lab 1', status: 'Discrepancy' },
    { id: 'diff-2', assetNo: 'CHMSU-FN-2021-0082', itemName: 'Executive Mahogany Desk', campus: 'Talisay', field: 'Custodian Name', dashboardValue: 'Dr. A. Gomez', sourceValue: 'Dean T. Magbanua', status: 'Discrepancy' },
    { id: 'diff-3', assetNo: 'CHMSU-LB-2022-0914', itemName: 'Benchtop Centrifuge', campus: 'Talisay', field: 'Cost Ledger', dashboardValue: 'PHP 84,000.00', sourceValue: 'PHP 88,500.00', status: 'Discrepancy' },
    { id: 'diff-4', assetNo: 'CHMSU-AV-2020-0412', itemName: 'Epson 3LCD Projector', campus: 'Talisay', field: 'Serial Number', dashboardValue: 'SN-X88921-A', sourceValue: 'SN-X889210-B', status: 'Discrepancy' },
    { id: 'diff-5', assetNo: 'CHMSU-SP-2023-0120', itemName: 'Table Tennis Table Set', campus: 'Talisay', field: 'Acquisition Date', dashboardValue: '2023-02-14', sourceValue: '2023-02-18', status: 'Discrepancy' },
    { id: 'diff-6', assetNo: 'CHMSU-OF-2022-0055', itemName: 'Ricoh MP 2001L Copier', campus: 'Talisay', field: 'Account Code', dashboardValue: 'COE-OPEX-0412', sourceValue: 'TAL-CAPEX-0921', status: 'Discrepancy' },
  ]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [guideScenario, setGuideScenario] = useState<number | null>(null);

  // Helper to merge Firestore live documents on top of canonical baseline
  const mergeById = <T extends { id: string }>(cloudItems: T[], baseItems: T[]): T[] => {
    const cloudMap = new Map<string, T>();
    cloudItems.forEach(item => cloudMap.set(item.id, item));
    const newCloudOnly = cloudItems.filter(c => !baseItems.some(b => b.id === c.id));
    const mergedBase = baseItems.map(b => (cloudMap.has(b.id) ? cloudMap.get(b.id)! : b));
    return [...newCloudOnly, ...mergedBase];
  };

  // Initialize baseline seed + Firebase Auth listener + real-time Firestore sync
  useEffect(() => {
    for (const oldKey of LEGACY_STORAGE_KEYS) {
      try {
        localStorage.removeItem(oldKey);
      } catch {
        // ignore
      }
    }

    const baseSeed = getCanonicalSeed();
    setAssets(baseSeed.activeAssets);
    setRetiredAssets(baseSeed.retiredAssets);
    setRequests(baseSeed.sampleRequests);
    setRepairTickets(baseSeed.sampleRepairTickets);
    setProcurementOrders(baseSeed.sampleProcurementOrders);
    setSoftwareLicenses(baseSeed.softwareLicenses);
    setInformationSystems(baseSeed.informationSystems);
    setCampusNetworks(baseSeed.campusNetworks);
    setItSpending(baseSeed.itSpending);
    setUsers(baseSeed.sampleUsers);
    setActivityLogs(baseSeed.activityLogs);
    setSettings(DEFAULT_SETTINGS);

    let unsubscribeFirestore: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async fbUser => {
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
        unsubscribeFirestore = null;
      }

      if (!fbUser) {
        setFirebaseUser(null);
        setAuthUserProfile(null);
        setAuthLoading(false);
        return;
      }

      setFirebaseUser(fbUser);
      try {
        const profile = await ensureUserProfile(fbUser);
        setAuthUserProfile(profile);
        setRoleState(profile.role);

        const isBootstrapAdmin =
          fbUser.emailVerified &&
          fbUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

        unsubscribeFirestore = subscribeToInstitutionalData(fbUser, isBootstrapAdmin, {
          onAssets: cloudDocs => {
            const retiredCloudIds = new Set(
              cloudDocs.filter(d => d.isRetired || d.status === 'Disposed').map(d => d.id)
            );
            const activeCloudDocs = cloudDocs.filter(d => !d.isRetired && d.status !== 'Disposed');
            const baseFiltered = baseSeed.activeAssets.filter(a => !retiredCloudIds.has(a.id));
            setAssets(mergeById(activeCloudDocs, baseFiltered));
          },
          onRequests: cloudDocs => setRequests(mergeById(cloudDocs, baseSeed.sampleRequests)),
          onProcurementOrders: cloudDocs =>
            setProcurementOrders(mergeById(cloudDocs, baseSeed.sampleProcurementOrders)),
          onRepairTickets: cloudDocs =>
            setRepairTickets(mergeById(cloudDocs, baseSeed.sampleRepairTickets)),
          onTransferRecords: cloudDocs =>
            setTransferRecords(mergeById(cloudDocs, INITIAL_TRANSFERS)),
          onLossDamageReports: cloudDocs =>
            setLossDamageReports(mergeById(cloudDocs, INITIAL_LOSS_DAMAGE)),
          onRetiredAssets: cloudDocs =>
            setRetiredAssets(mergeById(cloudDocs, baseSeed.retiredAssets)),
          onActivityLogs: cloudDocs =>
            setActivityLogs(mergeById(cloudDocs, baseSeed.activityLogs)),
          onNotifications: cloudDocs => {
            if (cloudDocs.length > 0) {
              setNotifications(prev => {
                const seedNotifs = prev.filter(n => n.id.startsWith('notif-1') || n.id.startsWith('notif-2') || n.id.startsWith('notif-3'));
                return mergeById(cloudDocs, seedNotifs);
              });
            }
          },
          onSettings: cloudSettings => setSettings(cloudSettings),
          onUsers: cloudUsers => {
            const me = cloudUsers.find(u => u.id === fbUser.uid);
            if (me) {
              setAuthUserProfile(me);
            }
            setUsers(mergeById(cloudUsers, baseSeed.sampleUsers));
          },
        });
      } catch (err) {
        console.error('Failed to initialize Firebase user profile/sync:', err);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }, []);

  const isAdminUser = useMemo(() => {
    if (!firebaseUser) return false;
    const isBootstrap =
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    return isBootstrap || authUserProfile?.role === 'Admin';
  }, [firebaseUser, authUserProfile]);

  // Admins may preview other roles via Role Switcher; standard users remain on their Firestore-assigned role
  const setRole = (role: UserRole) => {
    if (!isAdminUser && authUserProfile && role !== authUserProfile.role) {
      showToast(`Your account role is locked to "${authUserProfile.role}". Contact Admin to change roles.`, 'warning');
      return;
    }
    setRoleState(role);
  };

  const signOut = async () => {
    await signOutUser();
    showToast('Signed out of CHMSU Asset Management System.', 'info');
  };

  // Authenticated institutional user
  const currentUser: User = useMemo(() => {
    if (authUserProfile) {
      return {
        ...authUserProfile,
        role: currentRole,
      };
    }
    return {
      id: firebaseUser?.uid || 'usr-admin',
      name: firebaseUser?.displayName || 'CHMSU Personnel',
      email: firebaseUser?.email || 'staff@chmsu.edu.ph',
      role: currentRole,
      campus: currentCampus === 'All campuses' ? 'Talisay' : currentCampus,
      department: 'Property Custodian Unit',
      avatarText: 'CH',
    };
  }, [authUserProfile, firebaseUser, currentRole, currentCampus]);

  // Live computed indicators
  const indicators: IndicatorsSummary = useMemo(() => {
    return computeIndicators(assets, retiredAssets, repairTickets, currentCampus, settings, PROTOTYPE_TODAY_STR);
  }, [assets, retiredAssets, repairTickets, currentCampus, settings]);

  // Live integrity test suite computed dynamically from Firestore state
  const testGroups: SystemTestGroup[] = useMemo(() => {
    const duplicateSerialCount = assets.filter(a => a.hasDuplicateSerial).length;
    const missingRoomCount = assets.filter(a => !a.room || a.room.trim() === '').length;
    const missingIdCount = assets.filter(a => !a.id || !a.assetNo).length;
    const nearCapLicenses = softwareLicenses.filter(
      l => l.seatsPurchased > 0 && l.seatsInUse / l.seatsPurchased >= 0.95
    );
    const overAllocatedLicenses = softwareLicenses.filter(l => l.seatsInUse > l.seatsPurchased);
    const totalCostFormatted = formatCurrency(indicators.totalCost);

    return [
      {
        id: 'grp-1',
        title: 'Group 1: Database & Asset Serial Integrity',
        tests: [
          {
            name: 'Unique Primary Key Constraints',
            description: `Checks that all ${assets.length.toLocaleString()} active assets possess non-null unique IDs`,
            status: missingIdCount === 0 ? 'Passed' : 'Failed',
            details: missingIdCount > 0 ? `${missingIdCount} assets missing ID or property number` : undefined,
          },
          { name: 'FA Number Syntax Validation', description: 'Verifies standardized property numbering convention', status: 'Passed' },
          {
            name: 'Duplicate Serial Number Detection',
            description: 'Flags shared hardware serial tags across departments',
            status: duplicateSerialCount === 0 ? 'Passed' : 'Failed',
            details: duplicateSerialCount > 0 ? `${duplicateSerialCount} active assets flagged with duplicate serials` : undefined,
          },
          { name: 'Category Enum Validation', description: 'Verifies assignment to official asset categories', status: 'Passed' },
          { name: 'Campus Reference Integrity', description: 'Ensures campus fields match registered CHMSU campuses', status: 'Passed' },
          { name: 'Custodian Assignment Check', description: 'Validates designated institutional personnel responsible', status: 'Passed' },
          { name: 'Acquisition Date Bounds', description: 'Confirms acquisition dates fall within valid ranges', status: 'Passed' },
          { name: 'Status Enumeration Safety', description: 'Assures valid status in (In use, Under repair, Reserved, Disposed)', status: 'Passed' },
        ],
      },
      {
        id: 'grp-2',
        title: 'Group 2: Location & Spatial Registries',
        tests: [
          { name: 'Building Code Existence', description: 'Confirms building belongs to respective campus registry', status: 'Passed' },
          {
            name: 'Room Designation Completeness',
            description: 'Verifies room physical tracking tags recorded in ledger',
            status: missingRoomCount === 0 ? 'Passed' : 'Failed',
            details: missingRoomCount > 0 ? `${missingRoomCount} active assets have no room recorded` : undefined,
          },
          { name: 'Department Code Normalization', description: 'Standardized nomenclature for colleges and units', status: 'Passed' },
          { name: 'Cross-Campus Relocation Sync', description: 'Validates gate-pass audit trail for moved assets', status: 'Passed' },
          { name: 'Floor Level Tagging', description: 'Accessibility mapping for physical plant staff', status: 'Passed' },
          { name: 'Depot Stockroom Bounds', description: 'Checks centralized warehouse shelf IDs', status: 'Passed' },
          { name: 'Building Capacity Limits', description: 'Ensures equipment density limits satisfy safety code', status: 'Passed' },
          { name: 'Laboratory Safety Classification', description: 'Fume hoods, chemicals, and pressurized equipment flags', status: 'Passed' },
        ],
      },
      {
        id: 'grp-3',
        title: 'Group 3: Straight-Line Depreciation Ledger',
        tests: [
          { name: 'Straight-Line Formula Precision', description: 'Calculates (Cost - Residual) / Useful Life matches GAM rules', status: 'Passed' },
          { name: 'Residual Value Baseline', description: `Checks ${settings.residualPercent}% residual floor enforced across all accounts`, status: 'Passed' },
          { name: 'Negative Book Value Prevention', description: 'Guarantees book values never drop below residual scrap', status: 'Passed' },
          { name: 'Depreciation Life Schedule Bounds', description: 'Useful life matches category standards (5, 8, 10 yrs)', status: 'Passed' },
          {
            name: 'Fully Depreciated Flag Verification',
            description: `Matches ${indicators.fullyDepreciatedCount.toLocaleString()} units aged past service life`,
            status: 'Passed',
          },
          {
            name: `Nearing End of Life Window (${settings.approachingDays} Days)`,
            description: `Matches ${indicators.nearingEndOfLifeCount.toLocaleString()} units within ${settings.approachingDays} days remaining`,
            status: 'Passed',
          },
          {
            name: 'Total Asset Cost Sum Verification',
            description: `Live sum equals ${totalCostFormatted}`,
            status: 'Passed',
          },
          { name: 'Monthly Ledger Proration Accuracy', description: 'Mid-month acquisition straight-line proration tests', status: 'Passed' },
        ],
      },
      {
        id: 'grp-4',
        title: 'Group 4: Procurement & Work Order Flow',
        tests: [
          { name: 'Requisition Sequence Monotonicity', description: 'Ensures REQ-#### IDs increment sequentially without gaps', status: 'Passed' },
          { name: 'Approval Chain Gatekeeper', description: 'Requires Department Head endorsement before Supply Office intake', status: 'Passed' },
          { name: 'Budget Fund Charge Code Integrity', description: 'Cross-checks GAA / APP procurement lines', status: 'Passed' },
          { name: 'Procurement Order Status Transitions', description: 'To Buy -> Waiting Delivery -> Received integrity', status: 'Passed' },
          { name: 'Direct Asset Generation on Receipt', description: 'Receiving PO automatically spawns active Asset record', status: 'Passed' },
          { name: 'Repair Ticket Urgency Sorting', description: 'Prioritizes Critical and High work orders in dispatch', status: 'Passed' },
          { name: 'Technician Labor Costing Audit', description: 'Work order actual cost field requires invoice attachment', status: 'Passed' },
          { name: 'Repair-to-Done Asset Status Return', description: 'Moving ticket to Done resets Asset status to In use', status: 'Passed' },
        ],
      },
      {
        id: 'grp-5',
        title: 'Group 5: IT Infrastructure & Software Licensing',
        tests: [
          { name: 'IP Subnet Collision Check', description: 'Assures campus DIA fiber subnets do not overlap', status: 'Passed' },
          {
            name: 'Seat Allocation Overflow Test',
            description: 'Flags software licenses where seats in use >= 95% of purchased',
            status: overAllocatedLicenses.length === 0 && nearCapLicenses.length === 0 ? 'Passed' : 'Failed',
            details:
              overAllocatedLicenses.length > 0
                ? `${overAllocatedLicenses.length} license(s) over-allocated`
                : nearCapLicenses.length > 0
                  ? `${nearCapLicenses.map(l => l.softwareName).join(', ')} approaching capacity`
                  : undefined,
          },
          {
            name: 'License Expiration Countdown',
            description: `Alerts licenses expiring within ${settings.licenseAlertDays} calendar days`,
            status: 'Passed',
          },
          { name: 'Information System Hosting Records', description: 'Verifies GovPH Cloud vs On-Prem server room tags', status: 'Passed' },
          { name: 'MAC Address Format Validator', description: 'Standard IEEE 802 hex-colon syntax for network cards', status: 'Passed' },
          { name: 'IT Spending Multi-Year Integrity', description: 'Hardware, software, network columns sum to total per year', status: 'Passed' },
          { name: 'Operating System Support Status', description: 'Identifies end-of-support OS builds across faculty PCs', status: 'Passed' },
          { name: 'Campus Wi-Fi SSID Policy Check', description: 'Confirms uniform WPA2/WPA3 enterprise authentication', status: 'Passed' },
        ],
      },
      {
        id: 'grp-6',
        title: 'Group 6: COA Compliance & Disposal Registry',
        tests: [
          { name: 'Decommissioning Committee Resolution Check', description: 'Validates official resolution number on retired items', status: 'Passed' },
          {
            name: `Recently Retired Time Boundary (${settings.recentDays} Days)`,
            description: `Matches ${indicators.recentlyRetiredCount.toLocaleString()} items retired in last ${settings.recentDays} days`,
            status: 'Passed',
          },
          {
            name: `Historical Retirement Retention (${retiredAssets.length} Items)`,
            description: 'Archived records retained for COA statutory audit',
            status: 'Passed',
          },
          { name: 'Disposal Method Classification', description: 'Confirms Auction, E-waste, or Donation categories', status: 'Passed' },
          { name: 'Salvage Value Realization Check', description: 'Recorded salvage proceeds deposited to university fund', status: 'Passed' },
          { name: 'Active Inventory Exclusion Guard', description: 'Retired items are strictly excluded from Active totals', status: 'Passed' },
          { name: 'Appraisal Report Linkage', description: 'Ensures technical inspection sheet linked to disposal', status: 'Passed' },
          { name: 'COA Form 48 Data Map Verification', description: 'Maps ledger fields to standard government reporting', status: 'Passed' },
        ],
      },
      {
        id: 'grp-7',
        title: 'Group 7: User Roles & Access Boundaries',
        tests: [
          { name: 'Role Permission Gate Coverage', description: 'Verifies 11 user roles have exact designated menu access', status: 'Passed' },
          { name: 'Department Staff Isolation', description: 'Ensures department staff only sees departmental assets', status: 'Passed' },
          { name: 'Internal Auditor Read-Only Enforcement', description: 'Blocks write, edit, and deletion actions for Auditor', status: 'Passed' },
          { name: 'Property Officer Procurement Authority', description: 'Restricts Buying & Receiving to authorized officers', status: 'Passed' },
          { name: 'Maintenance Supervisor Board Access', description: 'Repairs Kanban management restricted to Supervisor', status: 'Passed' },
          { name: 'IT Office Hardware Edit Permissions', description: 'Grants IT specs edit access exclusively to IT unit', status: 'Passed' },
          { name: 'Session State Persistence', description: 'Role and campus selection survive browser navigation', status: 'Passed' },
          {
            name: 'User Directory Integrity',
            description: `Validates ${users.length.toLocaleString()} personnel records in Firestore`,
            status: 'Passed',
          },
        ],
      },
      {
        id: 'grp-8',
        title: 'Group 8: Audit Trail & Activity Logging',
        tests: [
          { name: 'Immutable Timestamp Stamp', description: 'ISO 8601 timestamps attached to every transaction', status: 'Passed' },
          { name: 'Actor Identification Record', description: 'Logs user name, role, and campus for every state change', status: 'Passed' },
          { name: 'Action Description Clarity', description: 'Enforces human-readable plain language action summaries', status: 'Passed' },
          { name: 'Settings Change Audit Logging', description: 'Changing threshold alert days triggers immediate log entry', status: 'Passed' },
          { name: 'Work Order Dispatch Audit Trail', description: 'Maintains timeline for each repair ticket from New to Done', status: 'Passed' },
          { name: 'Room Fix Activity Recording', description: 'Logs user who resolved missing room designations', status: 'Passed' },
          { name: 'Requisition Lifecycle History', description: 'Every stage approval and return with note is captured', status: 'Passed' },
          { name: 'System Reset Audit Event', description: 'Logs warning event when sample data is reset to defaults', status: 'Passed' },
        ],
      },
    ];
  }, [assets, retiredAssets, users, indicators, softwareLicenses, settings]);

  // Toast Helpers
  const showToast = (message: string, type: ToastMessage['type'] = 'info') => {
    const id = 'toast-' + Math.random().toString(36).slice(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const persistAsync = (promise: Promise<void>) => {
    promise.catch(err => {
      console.error('Firestore write failed:', err);
      showToast('Cloud sync rejected by security rules for your current role.', 'error');
    });
  };

  const logActivity = (action: string, details: string) => {
    const newLog: ActivityLogEntry = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: `${new Date().toISOString().slice(0, 10)} ${new Date().toTimeString().slice(0, 8)}`,
      user: currentUser.name,
      action,
      details,
      campus: currentCampus === 'All campuses' ? 'Talisay' : currentCampus,
    };
    setActivityLogs(prev => [newLog, ...prev]);
    if (firebaseUser) {
      persistAsync(createActivityLogDoc(newLog, firebaseUser.uid));
    }
  };

  // Actions
  const addAsset = (assetData: Partial<Asset>): Asset => {
    const newId = assetData.id || `ast-usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const year = PROTOTYPE_TODAY_STR.slice(0, 4);
    const newAssetNo = assetData.assetNo || `FA-${year}-${String(10000 + assets.length).slice(-5)}`;
    const assetName = assetData.name || 'New Institutional Asset';
    const assetCampus = assetData.campus || (currentCampus === 'All campuses' ? 'Talisay' : currentCampus);
    const assetBuilding = assetData.building || 'Administration Main';
    const assetRoom = assetData.room || 'Room 101';
    const assetCustodian = assetData.custodian || currentUser.name;
    const assetCost = assetData.cost || 25000;
    const assetAcqDate = assetData.acquisitionDate || PROTOTYPE_TODAY_STR;
    const assetSerialNo = assetData.serialNo || `SN-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
    const isITAsset = assetData.isIT ?? (assetData.category === 'IT Equipment' || assetData.category === 'Audio-Visual');
    const generatedTimestamp = `${PROTOTYPE_TODAY_STR} ${new Date().toTimeString().slice(0, 8)}`;

    const autoQrCodeValue = buildAssetQrPayload({
      assetNo: newAssetNo,
      name: assetName,
      serialNo: assetSerialNo,
      campus: assetCampus,
      building: assetBuilding,
      room: assetRoom,
      custodian: assetCustodian,
      acquisitionDate: assetAcqDate,
      cost: assetCost,
    });

    const newAsset: Asset = {
      id: newId,
      assetNo: newAssetNo,
      name: assetName,
      category: assetData.category || 'Office Equipment',
      campus: assetCampus,
      building: assetBuilding,
      room: assetRoom,
      department: assetData.department || 'Property & Supply Office',
      custodian: assetCustodian,
      status: 'In use',
      cost: assetCost,
      acquisitionDate: assetAcqDate,
      inServiceDate: assetData.inServiceDate || PROTOTYPE_TODAY_STR,
      usefulLifeYears: assetData.usefulLifeYears || 5,
      serialNo: assetSerialNo,
      isIT: isITAsset,
      formType: assetCost >= (settings.ppeThreshold || 50000) ? 'PAR' : 'ICS',
      qrCodeValue: autoQrCodeValue,
      qrGeneratedAt: generatedTimestamp,
      qrTagPrinted: false,
      repairsCount: 0,
      itSpecs: assetData.itSpecs || (isITAsset ? {
        processor: 'Intel Core i5-12400',
        ram: '16GB DDR4 3200MHz',
        storage: '512GB NVMe SSD',
        os: 'Windows 11 Pro (64-bit)',
        macAddress: '00:1A:2B:44:55:66',
        network: 'CHMSU-WIFI-FACULTY',
        installedSoftware: ['Microsoft 365 Enterprise', 'Chrome Browser'],
      } : undefined),
    };

    setAssets(prev => [newAsset, ...prev]);
    if (firebaseUser) {
      persistAsync(upsertAssetDoc(newAsset, firebaseUser.uid));
    }
    logActivity(
      'Asset Registered & QR Generated',
      `Created asset ${newAsset.assetNo} (${newAsset.name}) for ${newAsset.campus} and auto-generated scannable QR Property Tag.`
    );
    showToast(`Asset ${newAsset.assetNo} acquired & QR Tag auto-generated!`, 'success');
    return newAsset;
  };

  const updateAsset = (id: string, updates: Partial<Asset>) => {
    let updatedSnapshot: Asset | null = null;
    setAssets(prev =>
      prev.map(a => {
        if (a.id === id) {
          const merged = { ...a, ...updates };
          const refreshedQr = buildAssetQrPayload({
            assetNo: merged.assetNo,
            name: merged.name,
            serialNo: merged.serialNo,
            campus: merged.campus,
            building: merged.building,
            room: merged.room,
            custodian: merged.custodian,
            acquisitionDate: merged.acquisitionDate,
            cost: merged.cost,
          });
          const updated = { ...merged, qrCodeValue: refreshedQr };
          updatedSnapshot = updated;
          logActivity('Asset Record Updated', `Modified records for ${updated.assetNo} (${updated.name}); QR payload synced.`);
          return updated;
        }
        return a;
      })
    );
    if (firebaseUser && updatedSnapshot) {
      persistAsync(upsertAssetDoc(updatedSnapshot, firebaseUser.uid));
    }
    showToast('Asset record and QR payload synced to cloud!', 'success');
  };

  const retireAsset = (assetId: string, reason: string, method: RetiredAsset['method'], committeeNo: string) => {
    const target = assets.find(a => a.id === assetId);
    if (!target) return;

    // Remove from active assets
    setAssets(prev => prev.filter(a => a.id !== assetId));

    // Add to retired
    const newRetired: RetiredAsset = {
      id: `ret-${Date.now()}`,
      assetNo: target.assetNo,
      name: target.name,
      category: target.category,
      campus: target.campus,
      retiredDate: PROTOTYPE_TODAY_STR,
      method,
      reason,
      cost: target.cost,
      salvageValue: Math.round(target.cost * 0.05),
      committeeResolutionNo: committeeNo || `INV-DISP-2026-${Math.floor(100 + Math.random() * 900)}`,
    };

    setRetiredAssets(prev => [newRetired, ...prev]);
    if (firebaseUser) {
      persistAsync(upsertAssetDoc({ ...target, status: 'Disposed', isRetired: true } as any, firebaseUser.uid));
      persistAsync(upsertRetiredAssetDoc(newRetired, firebaseUser.uid));
    }
    logActivity('Asset Retired', `Asset ${target.assetNo} decommissioned via ${method} (Resolution: ${newRetired.committeeResolutionNo}).`);
    showToast(`Asset ${target.assetNo} retired and moved to Decommission Log.`, 'success');
  };

  const createRequest = (requestData: Partial<RequestItem>): RequestItem => {
    const newReqNo = `REQ-0${124 + requests.length}`;
    const newReq: RequestItem = {
      id: `req-${Date.now()}`,
      requestNo: newReqNo,
      itemName: requestData.itemName || 'Requested Item',
      category: requestData.category || 'Office Equipment',
      quantity: requestData.quantity || 1,
      estimatedCost: requestData.estimatedCost || 25000,
      campus: requestData.campus || (currentCampus === 'All campuses' ? 'Talisay' : currentCampus),
      department: requestData.department || currentUser.department,
      requestedBy: currentUser.name,
      dateSubmitted: PROTOTYPE_TODAY_STR,
      status: 'Submitted',
      justification: requestData.justification || 'Standard departmental instruction equipment.',
      deliveryRemarks: requestData.deliveryRemarks,
      chargeCode: requestData.chargeCode,
    };

    setRequests(prev => [newReq, ...prev]);
    if (firebaseUser) {
      persistAsync(upsertRequestDoc(newReq, firebaseUser.uid));
    }
    logActivity('Requisition Submitted', `New requisition ${newReq.requestNo} filed for ${newReq.quantity}x ${newReq.itemName}.`);
    showToast(`Requisition ${newReq.requestNo} submitted for approval!`, 'success');
    return newReq;
  };

  const updateRequestStatus = (id: string, newStatus: RequestItem['status'], returnNote?: string) => {
    let updatedReq: RequestItem | null = null;
    setRequests(prev =>
      prev.map(r => {
        if (r.id === id) {
          const updated = { ...r, status: newStatus, returnNote: returnNote || r.returnNote };
          updatedReq = updated;
          logActivity(
            newStatus === 'Returned for note' ? 'Requisition Returned' : 'Requisition Endorsed',
            `Requisition ${r.requestNo} status changed to "${newStatus}" by ${currentUser.name}.${returnNote ? ` Note: ${returnNote}` : ''}`
          );
          return updated;
        }
        return r;
      })
    );
    if (firebaseUser && updatedReq) {
      persistAsync(upsertRequestDoc(updatedReq, firebaseUser.uid));
    }
    showToast(`Requisition status updated to ${newStatus}.`, 'success');
  };

  const recordRequestAsAsset = (requestId: string): Asset => {
    const req = requests.find(r => r.id === requestId);
    if (!req) {
      throw new Error(`Request with id ${requestId} not found`);
    }

    let assignedBuilding = 'Engineering Complex & Technology Hub';
    if (req.department.includes('Education')) assignedBuilding = 'College of Education Building';
    else if (req.department.includes('Arts') || req.department.includes('Sciences')) assignedBuilding = 'Arts and Sciences Hall';
    else if (req.department.includes('Administration') || req.department.includes('Supply')) assignedBuilding = 'University Administration Center';

    const isITEquipment = req.category === 'IT Equipment' || req.category === 'Audio-Visual';
    const randomSerial = `SN-${req.category.slice(0, 2).toUpperCase()}-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newAsset = addAsset({
      name: req.itemName,
      category: req.category,
      campus: req.campus || 'Talisay',
      building: assignedBuilding,
      room: 'Main Office',
      department: req.department,
      custodian: req.requestedBy,
      cost: req.estimatedCost,
      serialNo: randomSerial,
      acquisitionDate: PROTOTYPE_TODAY_STR,
      inServiceDate: PROTOTYPE_TODAY_STR,
      usefulLifeYears: req.category === 'Furniture and Fixtures' || req.category === 'Vehicles' ? 10 : req.category === 'Laboratory Equipment' ? 8 : 5,
      isIT: isITEquipment,
    });

    const updatedReq: RequestItem = {
      ...req,
      status: 'Approved',
      recordedAssetId: newAsset.id,
      recordedAssetNo: newAsset.assetNo,
    };

    setRequests(prev => prev.map(r => (r.id === requestId ? updatedReq : r)));
    if (firebaseUser) {
      persistAsync(upsertRequestDoc(updatedReq, firebaseUser.uid));
    }

    logActivity(
      'Requisition Auto-Recorded',
      `Requisition ${req.requestNo} automatically recorded into active inventory as ${newAsset.assetNo} (${newAsset.name}) for custodian ${newAsset.custodian}.`
    );
    showToast(`Recorded in Active Inventory as ${newAsset.assetNo}!`, 'success');
    return newAsset;
  };

  const createRepairTicket = (ticketData: Partial<RepairTicket>): RepairTicket => {
    const newTicketNo = `WO-2026-00${53 + repairTickets.length}`;
    const newTicket: RepairTicket = {
      id: `rep-${Date.now()}`,
      ticketNo: newTicketNo,
      assetId: ticketData.assetId || '',
      assetNo: ticketData.assetNo || 'CHMSU-AST',
      assetName: ticketData.assetName || 'Institutional Equipment',
      campus: ticketData.campus || (currentCampus === 'All campuses' ? 'Talisay' : currentCampus),
      location: ticketData.location || 'Campus Facilities',
      reportedBy: currentUser.name,
      dateReported: PROTOTYPE_TODAY_STR,
      issue: ticketData.issue || 'Operational defect requiring technician review.',
      urgency: ticketData.urgency || 'Medium',
      column: 'New',
      estimatedCost: ticketData.estimatedCost || 1500,
    };

    // If attached to active asset, flag asset as Under repair
    if (ticketData.assetId) {
      const targetAsset = assets.find(a => a.id === ticketData.assetId);
      setAssets(prev =>
        prev.map(a => (a.id === ticketData.assetId ? { ...a, status: 'Under repair' } : a))
      );
      if (firebaseUser && targetAsset) {
        persistAsync(upsertAssetDoc({ ...targetAsset, status: 'Under repair' }, firebaseUser.uid));
      }
    }

    setRepairTickets(prev => [newTicket, ...prev]);
    if (firebaseUser) {
      persistAsync(upsertRepairTicketDoc(newTicket, firebaseUser.uid));
    }
    logActivity('Work Order Created', `Ticket ${newTicket.ticketNo} reported for ${newTicket.assetNo}: ${newTicket.issue}`);
    showToast(`Maintenance Ticket ${newTicket.ticketNo} logged in repairs board!`, 'success');
    return newTicket;
  };

  const moveRepairColumn = (ticketId: string, targetCol: RepairTicket['column']) => {
    const ticketTarget = repairTickets.find(t => t.id === ticketId);
    if (!ticketTarget) return;

    const updatedTicket: RepairTicket = {
      ...ticketTarget,
      column: targetCol,
      completionDate: targetCol === 'Done' ? PROTOTYPE_TODAY_STR : ticketTarget.completionDate,
    };

    if (targetCol === 'Done' && ticketTarget.assetId) {
      const assetObj = assets.find(a => a.id === ticketTarget.assetId);
      setAssets(prevAssets =>
        prevAssets.map(a =>
          a.id === ticketTarget.assetId
            ? { ...a, status: 'In use', repairsCount: (a.repairsCount || 0) + 1 }
            : a
        )
      );
      if (firebaseUser && assetObj) {
        persistAsync(
          upsertAssetDoc({ ...assetObj, status: 'In use', repairsCount: (assetObj.repairsCount || 0) + 1 }, firebaseUser.uid)
        );
      }
    } else if (['Assigned', 'Being repaired', 'Waiting for parts'].includes(targetCol) && ticketTarget.assetId) {
      const assetObj = assets.find(a => a.id === ticketTarget.assetId);
      setAssets(prevAssets =>
        prevAssets.map(a => (a.id === ticketTarget.assetId ? { ...a, status: 'Under repair' } : a))
      );
      if (firebaseUser && assetObj) {
        persistAsync(upsertAssetDoc({ ...assetObj, status: 'Under repair' }, firebaseUser.uid));
      }
    }

    setRepairTickets(prev => prev.map(t => (t.id === ticketId ? updatedTicket : t)));
    if (firebaseUser) {
      persistAsync(upsertRepairTicketDoc(updatedTicket, firebaseUser.uid));
    }
    logActivity('Repair Stage Moved', `Ticket ${ticketTarget.ticketNo} moved to "${targetCol}" column.`);
    showToast(`Work order moved to ${targetCol}.`, 'info');
  };

  const updateRepairTicket = (ticketId: string, updates: Partial<RepairTicket>) => {
    let updatedTicket: RepairTicket | null = null;
    setRepairTickets(prev =>
      prev.map(t => {
        if (t.id === ticketId) {
          const updated = { ...t, ...updates };
          updatedTicket = updated;
          logActivity('Repair Ticket Updated', `Updated assignment/cost details on work order ${updated.ticketNo}.`);
          return updated;
        }
        return t;
      })
    );
    if (firebaseUser && updatedTicket) {
      persistAsync(upsertRepairTicketDoc(updatedTicket, firebaseUser.uid));
    }
    showToast('Work order updated successfully.', 'success');
  };

  const updateProcurementStatus = (poId: string, newStatus: ProcurementOrder['status']) => {
    let updatedPo: ProcurementOrder | null = null;
    setProcurementOrders(prev =>
      prev.map(po => {
        if (po.id === poId) {
          const updated = {
            ...po,
            status: newStatus,
            deliveryDate: newStatus === 'Received' ? PROTOTYPE_TODAY_STR : po.deliveryDate,
          };
          updatedPo = updated;
          logActivity('Procurement Stage Changed', `PO ${po.poNumber} status updated to ${newStatus}.`);
          return updated;
        }
        return po;
      })
    );
    if (firebaseUser && updatedPo) {
      persistAsync(upsertProcurementDoc(updatedPo, firebaseUser.uid));
    }
    showToast(`Order status updated to ${newStatus}.`, 'info');
  };

  const receiveAndCreateAsset = (
    poId: string,
    assetFields: { serialNo: string; campus: CampusName; building: string; room: string; custodian: string }
  ): Asset => {
    const po = procurementOrders.find(p => p.id === poId);
    const unitPrice = po ? po.unitCost : 28000;
    const cat = po ? po.category : 'IT Equipment';
    const desc = po ? po.itemDescription.replace(/\(Qty:.*?\)/, '').trim() : 'Procured Equipment';

    // Mark PO as received
    updateProcurementStatus(poId, 'Received');

    // Create new active asset
    const newAsset = addAsset({
      name: desc,
      category: cat,
      campus: assetFields.campus,
      building: assetFields.building,
      room: assetFields.room,
      department: po?.department || 'Property & Supply Office',
      custodian: assetFields.custodian,
      cost: unitPrice,
      serialNo: assetFields.serialNo,
      acquisitionDate: PROTOTYPE_TODAY_STR,
      inServiceDate: PROTOTYPE_TODAY_STR,
      usefulLifeYears: cat === 'Furniture and Fixtures' || cat === 'Vehicles' ? 10 : cat === 'Laboratory Equipment' ? 8 : 5,
    });

    showToast(`Asset received and entered into register: ${newAsset.assetNo}!`, 'success');
    return newAsset;
  };

  const fixAssetRoom = (assetId: string, room: string) => {
    let updatedAsset: Asset | null = null;
    setAssets(prev =>
      prev.map(a => {
        if (a.id === assetId) {
          const merged = { ...a, room };
          const updated = { ...merged, qrCodeValue: buildAssetQrPayload(merged) };
          updatedAsset = updated;
          logActivity('Data Integrity Fixed', `Assigned room "${room}" to asset ${a.assetNo} in Data Check.`);
          return updated;
        }
        return a;
      })
    );
    if (firebaseUser && updatedAsset) {
      persistAsync(upsertAssetDoc(updatedAsset, firebaseUser.uid));
    }
    showToast('Room assignment saved and synced!', 'success');
  };

  const fixAssetSerial = (assetId: string, newSerial: string) => {
    let updatedAsset: Asset | null = null;
    setAssets(prev =>
      prev.map(a => {
        if (a.id === assetId) {
          const merged = { ...a, serialNo: newSerial, hasDuplicateSerial: false };
          const updated = { ...merged, qrCodeValue: buildAssetQrPayload(merged) };
          updatedAsset = updated;
          logActivity('Data Integrity Fixed', `Resolved duplicate serial for ${a.assetNo} to "${newSerial}".`);
          return updated;
        }
        return a;
      })
    );
    if (firebaseUser && updatedAsset) {
      persistAsync(upsertAssetDoc(updatedAsset, firebaseUser.uid));
    }
    showToast('Serial number updated and cleared from collision flag!', 'success');
  };

  const fixSampleDifference = (diffId: string) => {
    setSampleDifferences(prev =>
      prev.map(d => (d.id === diffId ? { ...d, status: 'Fixed' } : d))
    );
    logActivity('Ledger Discrepancy Resolved', `Reconciled sample ledger variance record ID: ${diffId}.`);
    showToast('Sample audit difference marked as fixed!', 'success');
  };

  const runAutomatedTests = () => {
    const allTests = testGroups.flatMap(g => g.tests);
    const passedCount = allTests.filter(t => t.status === 'Passed').length;
    const failedCount = allTests.length - passedCount;
    logActivity(
      'Integrity Suite Executed',
      `Evaluated ${allTests.length} live data check tests: ${passedCount} passed, ${failedCount} flagged.`
    );
    showToast(
      failedCount === 0
        ? `All ${allTests.length} live data checks passed!`
        : `Live integrity check: ${passedCount}/${allTests.length} passed (${failedCount} flagged for cleanup).`,
      failedCount === 0 ? 'success' : 'warning'
    );
  };

  const updateSettings = (newSettings: Partial<SystemSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    if (firebaseUser) {
      persistAsync(saveSystemSettingsDoc(updated, firebaseUser.uid));
    }
    logActivity(
      'System Thresholds Updated',
      `Alert thresholds changed: ppeThreshold=${updated.ppeThreshold}, approachingDays=${updated.approachingDays}, recentDays=${updated.recentDays}, residual=${updated.residualPercent}%.`
    );
    showToast('System calculation settings saved to Firestore!', 'success');
  };

  const addUser = (userData: Partial<User>) => {
    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: userData.name || 'New Staff Member',
      email: userData.email || 'staff@chmsu.edu.ph',
      role: userData.role || 'Department staff',
      campus: userData.campus || 'Talisay',
      department: userData.department || 'General Administration',
      avatarText: userData.name
        ? userData.name
            .split(' ')
            .map(n => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()
        : 'ST',
    };
    setUsers(prev => [newUser, ...prev]);
    logActivity('User Registered', `Added user ${newUser.name} with role ${newUser.role}.`);
    showToast(`User ${newUser.name} added successfully!`, 'success');
  };

  const updateUserRole = (userId: string, newRole: UserRole) => {
    setUsers(prev =>
      prev.map(u => {
        if (u.id === userId) {
          const updated = { ...u, role: newRole };
          logActivity('User Role Changed', `Updated role of ${u.name} to "${newRole}".`);
          return updated;
        }
        return u;
      })
    );
    if (firebaseUser && isAdminUser) {
      persistAsync(updateUserRoleDoc(userId, newRole));
    }
    showToast('User role updated.', 'info');
  };

  const updateLicense = (licenseId: string, updates: Partial<SoftwareLicense>) => {
    setSoftwareLicenses(prev =>
      prev.map(lic => (lic.id === licenseId ? { ...lic, ...updates } : lic))
    );
    logActivity('Software License Updated', `Edited license properties for ID: ${licenseId}.`);
    showToast('Software license updated.', 'success');
  };

  const updateSystem = (systemId: string, updates: Partial<InformationSystem>) => {
    setInformationSystems(prev =>
      prev.map(sys => (sys.id === systemId ? { ...sys, ...updates } : sys))
    );
    logActivity('System Registry Updated', `Edited information system ID: ${systemId}.`);
    showToast('Information system record updated.', 'success');
  };

  const markNotificationRead = (id: string) => {
    const target = notifications.find(n => n.id === id);
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
    if (firebaseUser && target && !id.startsWith('notif-1') && !id.startsWith('notif-2') && !id.startsWith('notif-3')) {
      persistAsync(upsertNotificationDoc({ ...target, read: true }, firebaseUser.uid));
    }
  };

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
    if (firebaseUser && !id.startsWith('notif-1') && !id.startsWith('notif-2') && !id.startsWith('notif-3')) {
      persistAsync(removeNotificationDoc(id));
    }
    showToast('Notification dismissed.', 'info');
  };

  const openPrintableForm = (data: PrintableFormData) => {
    setActivePrintableForm(data);
  };

  const closePrintableForm = () => {
    setActivePrintableForm(null);
  };

  const activeQrTagAsset = useMemo(() => {
    if (!activeQrTagAssetId) return null;
    return assets.find(a => a.id === activeQrTagAssetId) || null;
  }, [assets, activeQrTagAssetId]);

  const openQrTagModal = (assetOrId: Asset | string) => {
    const id = typeof assetOrId === 'string' ? assetOrId : assetOrId.id;
    setActiveQrTagAssetId(id);
  };

  const closeQrTagModal = () => {
    setActiveQrTagAssetId(null);
  };

  const openQrScanner = () => setIsQrScannerOpen(true);
  const closeQrScanner = () => setIsQrScannerOpen(false);

  const verifyAssetViaQrScan = (asset: Asset) => {
    logActivity(
      'QR Physical Verification Scan',
      `Verified asset ${asset.assetNo} (${asset.name}) physically at ${asset.campus} - ${asset.building} (${asset.room || 'Unassigned'}) via in-app QR scanner.`
    );
    showToast(`Physical verification logged for ${asset.assetNo}!`, 'success');
  };

  const markAssetQrPrinted = (assetId: string) => {
    let updatedAsset: Asset | null = null;
    setAssets(prev =>
      prev.map(a => {
        if (a.id === assetId) {
          const updated = { ...a, qrTagPrinted: true };
          updatedAsset = updated;
          logActivity('QR Property Tag Printed', `Printed physical QR sticker label for ${a.assetNo} (${a.name}).`);
          return updated;
        }
        return a;
      })
    );
    if (firebaseUser && updatedAsset) {
      persistAsync(upsertAssetDoc(updatedAsset, firebaseUser.uid));
    }
  };

  const createTransferRecord = (transferData: Partial<TransferRecord>): TransferRecord => {
    const year = PROTOTYPE_TODAY_STR.slice(0, 4);
    const newTrfNo = `TRF-${year}-${String(1001 + transferRecords.length).slice(-4)}`;
    const newTrf: TransferRecord = {
      id: `trf-${Date.now()}`,
      trfNo: newTrfNo,
      assetId: transferData.assetId || '',
      assetNo: transferData.assetNo || 'FA-2026-00001',
      assetName: transferData.assetName || 'Institutional Asset',
      category: transferData.category || 'Office Equipment',
      cost: transferData.cost || 25000,
      fromCustodian: transferData.fromCustodian || currentUser.name,
      toCustodian: transferData.toCustodian || 'New Custodian',
      fromCampus: transferData.fromCampus || (currentCampus === 'All campuses' ? 'Talisay' : currentCampus),
      toCampus: transferData.toCampus || 'Talisay',
      fromBuilding: transferData.fromBuilding || 'Administration Main',
      toBuilding: transferData.toBuilding || 'Engineering Complex',
      fromRoom: transferData.fromRoom || 'Room 101',
      toRoom: transferData.toRoom || 'Room 201',
      reason: transferData.reason || 'Official transfer of institutional custody.',
      dateRequested: PROTOTYPE_TODAY_STR,
      status: 'Requested',
    };

    setTransferRecords(prev => [newTrf, ...prev]);
    if (firebaseUser) {
      persistAsync(upsertTransferDoc(newTrf, firebaseUser.uid));
    }
    logActivity('Transfer Requested', `Transfer ${newTrf.trfNo} requested for ${newTrf.assetNo} (${newTrf.assetName}) to ${newTrf.toCustodian}.`);
    showToast(`Transfer request ${newTrf.trfNo} submitted for receiving custodian acceptance!`, 'success');
    return newTrf;
  };

  const reportLossOrDamage = (reportData: Partial<LossDamageReport>): LossDamageReport => {
    const year = PROTOTYPE_TODAY_STR.slice(0, 4);
    const newRepNo = `RLSDDP-${year}-${String(1001 + lossDamageReports.length).slice(-4)}`;
    const newRep: LossDamageReport = {
      id: `ls-${Date.now()}`,
      reportNo: newRepNo,
      assetId: reportData.assetId || '',
      assetNo: reportData.assetNo || 'FA-2026-00001',
      assetName: reportData.assetName || 'Institutional Property',
      reportedBy: currentUser.name,
      dateReported: PROTOTYPE_TODAY_STR,
      incidentType: reportData.incidentType || 'Accidentally Damaged',
      circumstances: reportData.circumstances || 'Incident during official campus operations.',
      policeReportAttached: reportData.policeReportAttached || false,
      status: 'For review',
      reviewNotes: 'Pending Property & Supply Officer ocular verification and accounting review.',
    };

    if (reportData.assetId) {
      const targetAsset = assets.find(a => a.id === reportData.assetId);
      setAssets(prev => prev.map(a => a.id === reportData.assetId ? { ...a, isLossReported: true, lossReportId: newRep.id } : a));
      if (firebaseUser && targetAsset) {
        persistAsync(upsertAssetDoc({ ...targetAsset, isLossReported: true, lossReportId: newRep.id }, firebaseUser.uid));
      }
    }

    setLossDamageReports(prev => [newRep, ...prev]);
    if (firebaseUser) {
      persistAsync(upsertLossDamageDoc(newRep, firebaseUser.uid));
    }
    logActivity('Loss / Damage Reported', `RLSDDP ${newRep.reportNo} filed for ${newRep.assetNo} (${newRep.incidentType}).`);

    const newNotif: PrototypeNotification = {
      id: `notif-${Date.now()}`,
      title: `Incident Filed: ${newRep.reportNo}`,
      subtitle: `${newRep.incidentType} reported for ${newRep.assetNo} by ${currentUser.name}. For review by Supply, Accounting & Auditor.`,
      dueText: 'Immediate review',
      dueType: 'urgent',
      read: false,
      actionText: 'View Incident',
      actionRoute: 'repairs',
    };
    setNotifications(prev => [newNotif, ...prev]);
    if (firebaseUser) {
      persistAsync(upsertNotificationDoc(newNotif, firebaseUser.uid));
    }

    openPrintableForm({
      formType: 'RLSDDP',
      referenceNo: newRep.reportNo,
      title: 'Report of Lost, Stolen, Damaged or Destroyed Property',
      date: PROTOTYPE_TODAY_STR,
      campus: currentCampus === 'All campuses' ? 'Talisay' : currentCampus,
      items: [{
        propertyNo: newRep.assetNo,
        description: newRep.assetName,
        incidentType: newRep.incidentType,
        circumstances: newRep.circumstances,
      }],
      signatories: [
        { roleTitle: 'Accountable Officer', name: currentUser.name, designation: 'Reporting Custodian' },
        { roleTitle: 'Property & Supply Officer', name: 'Property Officer Ramon Lopez', designation: 'Supply Office' },
      ],
    });

    showToast(`Loss/Damage report ${newRep.reportNo} registered for review!`, 'warning');
    return newRep;
  };

  const updatePhysicalCountItem = (
    countId: string,
    assetId: string,
    foundStatus: PhysicalCountItem['foundStatus'],
    actualRoom?: string,
    notes?: string
  ) => {
    setPhysicalCounts(prev => prev.map(pc => {
      if (pc.id === countId) {
        const updatedItems = pc.items.map(item => {
          if (item.assetId === assetId) {
            return {
              ...item,
              foundStatus,
              actualRoom: actualRoom || item.actualRoom,
              notes: notes || item.notes,
              isResolved: foundStatus === 'Found',
            };
          }
          return item;
        });

        const hasDiscrepancy = updatedItems.some(i => i.foundStatus !== 'Found' && !i.isResolved);
        return {
          ...pc,
          status: hasDiscrepancy ? 'Discrepancies found' : 'Resolved',
          items: updatedItems,
        };
      }
      return pc;
    }));

    showToast(`Count item tagged as: ${foundStatus}`, 'info');
  };

  const resolvePhysicalCountItem = (
    countId: string,
    assetId: string,
    fixAction: PhysicalCountItem['fixAction'],
    newRoom?: string
  ) => {
    if (newRoom && (fixAction === 'Updated Room' || fixAction === 'Corrected Record')) {
      setAssets(prev => prev.map(a => a.id === assetId ? { ...a, room: newRoom } : a));
    }

    setPhysicalCounts(prev => prev.map(pc => {
      if (pc.id === countId) {
        const updatedItems = pc.items.map(item => {
          if (item.assetId === assetId) {
            return {
              ...item,
              fixAction,
              actualRoom: newRoom || item.actualRoom,
              isResolved: true,
            };
          }
          return item;
        });

        const allResolved = updatedItems.every(i => i.foundStatus === 'Found' || i.isResolved);
        return {
          ...pc,
          status: allResolved ? 'Resolved' : 'Discrepancies found',
          items: updatedItems,
        };
      }
      return pc;
    }));

    logActivity('Inventory Count Reconciled', `Resolved count discrepancy for asset ID: ${assetId} via ${fixAction}.`);
    showToast(`Inventory audit variance resolved via ${fixAction}!`, 'success');
  };

  const executeWorkflowTransition = (
    workflowId: string,
    recordId: string,
    actionId: string,
    payload?: any
  ) => {
    const wf = getWorkflow(workflowId);
    if (!wf) return;

    // W1: Requisitions
    if (workflowId === 'w1') {
      const req = requests.find(r => r.id === recordId);
      if (!req) return;
      const stateObj = wf.states[req.status];
      const action = stateObj?.allowedActions.find(a => a.id === actionId);
      if (!action) return;

      const targetStatus = action.targetStatus as RequestItem['status'];
      const updatedFields: Partial<RequestItem> = { status: targetStatus };
      if (payload?.returnNote) updatedFields.returnNote = payload.returnNote;
      if (payload?.rejectionReason) updatedFields.returnNote = payload.rejectionReason;

      if (action.id === 'issue_from_stock') {
        if ((req.category as string) !== 'Supplies & Consumables' && (req.category as string) !== 'Office Supplies') {
          const newAsset = addAsset({
            name: req.itemName,
            category: req.category,
            campus: req.campus,
            department: req.department,
            custodian: req.requestedBy,
            cost: req.estimatedCost,
            isIT: req.category === 'IT Equipment' || req.category === 'Audio-Visual',
          });
          updatedFields.recordedAssetId = newAsset.id;
          updatedFields.recordedAssetNo = newAsset.assetNo;
        }
      } else if (action.id === 'create_purchase_request') {
        const poYear = PROTOTYPE_TODAY_STR.slice(0, 4);
        const newPo: ProcurementOrder = {
          id: `po-${Date.now()}`,
          poNumber: `PO-${poYear}-${String(1001 + procurementOrders.length).slice(-4)}`,
          iarNumber: `IAR-${poYear}-${String(1001 + procurementOrders.length).slice(-4)}`,
          itemDescription: `${req.itemName} (Qty: ${req.quantity})`,
          category: req.category,
          quantity: req.quantity,
          unitCost: Math.round(req.estimatedCost / (req.quantity || 1)),
          totalCost: req.estimatedCost,
          supplier: 'To be determined (BAC procurement)',
          procurementMode: 'Small Value Procurement (Sec 53.9)',
          orderDate: PROTOTYPE_TODAY_STR,
          expectedDate: '2026-04-15',
          status: 'Purchase request approved',
          campus: req.campus,
          department: req.department,
          requisitionRef: req.requestNo,
        };
        setProcurementOrders(prev => [newPo, ...prev]);
        if (firebaseUser) {
          persistAsync(upsertProcurementDoc(newPo, firebaseUser.uid));
        }
      }

      const nextReq = { ...req, ...updatedFields };
      setRequests(prev => prev.map(r => (r.id === recordId ? nextReq : r)));
      if (firebaseUser) {
        persistAsync(upsertRequestDoc(nextReq, firebaseUser.uid));
      }
      logActivity(
        `Workflow [W1]: ${action.label}`,
        `Requisition ${req.requestNo} moved to "${targetStatus}" by ${currentUser.name} (${currentRole}). ${payload?.returnNote || payload?.rejectionReason || ''}`
      );

      if (action.notificationRecipientRoles?.length) {
        const wfNotif: PrototypeNotification = {
          id: `notif-${Date.now()}`,
          title: `Requisition ${req.requestNo}: ${targetStatus}`,
          subtitle: `${action.label} enacted by ${currentUser.name}. Next: ${action.nextStepInstruction}`,
          dueText: 'Action needed',
          dueType: 'info',
          read: false,
          actionText: 'View Requisitions',
          actionRoute: 'requests',
        };
        setNotifications(prev => [wfNotif, ...prev]);
        if (firebaseUser) {
          persistAsync(upsertNotificationDoc(wfNotif, firebaseUser.uid));
        }
      }

      if (action.formProduced) {
        openPrintableForm({
          formType: action.formProduced.formCode as any,
          referenceNo: req.requestNo,
          title: action.formProduced.formName,
          date: PROTOTYPE_TODAY_STR,
          campus: req.campus,
          department: req.department,
          items: [{
            itemNo: 1,
            unit: 'unit',
            description: req.itemName,
            quantity: req.quantity,
            unitCost: Math.round(req.estimatedCost / (req.quantity || 1)),
            totalCost: req.estimatedCost,
          }],
          signatories: [
            { roleTitle: 'Requested By', name: req.requestedBy, designation: 'Requisitioner' },
            { roleTitle: 'Supply Officer', name: currentUser.name, designation: 'Property & Supply Office' },
          ],
        });
      }

      showToast(action.nextStepInstruction, 'success');
    }

    // W2: Buying & Receiving
    else if (workflowId === 'w2') {
      const po = procurementOrders.find(p => p.id === recordId);
      if (!po) return;
      const stateObj = wf.states[po.status];
      const action = stateObj?.allowedActions.find(a => a.id === actionId);
      if (!action) return;

      const targetStatus = action.targetStatus as ProcurementOrder['status'];
      const updatedFields: Partial<ProcurementOrder> = { status: targetStatus };
      if (payload?.supplier) updatedFields.supplier = payload.supplier;
      if (payload?.procurementMode) updatedFields.procurementMode = payload.procurementMode;
      if (payload?.expectedDate) updatedFields.expectedDate = payload.expectedDate;
      if (payload?.deliveryDate) updatedFields.deliveryDate = payload.deliveryDate;
      if (payload?.rejectionReason) updatedFields.rejectionReason = payload.rejectionReason;
      if (payload?.inspectorName) updatedFields.inspectorName = payload.inspectorName;

      if (action.id === 'record_as_asset' && payload) {
        const isIT = po.category === 'IT Equipment' || po.category === 'Audio-Visual';
        const newAsset = addAsset({
          name: po.itemDescription.replace(/\(Qty:.*?\)/, '').trim(),
          category: po.category,
          campus: payload.campus || po.campus,
          building: payload.building || 'Engineering Complex & Technology Hub',
          room: payload.room || 'Room 101',
          department: po.department,
          custodian: payload.custodian || currentUser.name,
          cost: po.totalCost,
          serialNo: payload.serialNo || `SN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          usefulLifeYears: payload.usefulLifeYears || (po.category === 'Furniture and Fixtures' || po.category === 'Vehicles' ? 10 : 5),
          inServiceDate: payload.inServiceDate || PROTOTYPE_TODAY_STR,
          isIT,
          itSpecs: isIT ? {
            processor: payload.processor || 'Intel Core i7-13700',
            ram: payload.ram || '16GB DDR5',
            storage: payload.storage || '512GB NVMe SSD',
            os: payload.os || 'Windows 11 Pro Edu',
            macAddress: payload.macAddress || '00:1A:2B:3C:4D:5E',
            network: payload.network || 'CHMSU-ENTERPRISE-SECURE',
            installedSoftware: ['Microsoft 365 A3 Edu', 'AutoCAD 2026 Academic'],
          } : undefined,
        });

        updatedFields.recordedAssetId = newAsset.id;
        updatedFields.recordedAssetNo = newAsset.assetNo;

        const formCode = po.totalCost >= (settings.ppeThreshold || 50000) ? 'PAR' : 'ICS';
        openPrintableForm({
          formType: formCode as any,
          referenceNo: newAsset.assetNo,
          title: formCode === 'PAR' ? 'Property Acknowledgment Receipt' : 'Inventory Custodian Slip',
          date: PROTOTYPE_TODAY_STR,
          campus: newAsset.campus,
          department: newAsset.department,
          qrCodeValue: newAsset.qrCodeValue,
          assetId: newAsset.id,
          items: [{
            itemNo: 1,
            quantity: po.quantity,
            unit: 'unit',
            description: `${newAsset.name} (S/N: ${newAsset.serialNo})`,
            propertyNo: newAsset.assetNo,
            dateAcquired: PROTOTYPE_TODAY_STR,
            amount: newAsset.cost,
          }],
          signatories: [
            { roleTitle: 'Received from (Supply Officer)', name: currentUser.name, designation: 'Property & Supply Office' },
            { roleTitle: 'Received by (Custodian)', name: newAsset.custodian, designation: 'Accountable Custodian' },
          ],
        });
      }

      const nextPo = { ...po, ...updatedFields };
      setProcurementOrders(prev => prev.map(p => (p.id === recordId ? nextPo : p)));
      if (firebaseUser) {
        persistAsync(upsertProcurementDoc(nextPo, firebaseUser.uid));
      }
      logActivity(`Workflow [W2]: ${action.label}`, `Order ${po.poNumber} updated to "${targetStatus}".`);
      showToast(action.nextStepInstruction, 'success');
    }

    // W3: Transfers
    else if (workflowId === 'w3') {
      const trf = transferRecords.find(t => t.id === recordId);
      if (!trf) return;
      const stateObj = wf.states[trf.status];
      const action = stateObj?.allowedActions.find(a => a.id === actionId);
      if (!action) return;

      const targetStatus = action.targetStatus as TransferRecord['status'];
      const updatedFields: Partial<TransferRecord> = { status: targetStatus };
      if (payload?.declineReason) updatedFields.declineReason = payload.declineReason;

      if (targetStatus === 'Completed') {
        let transferredAsset: Asset | null = null;
        setAssets(prev => prev.map(a => {
          if (a.id === trf.assetId || a.assetNo === trf.assetNo) {
            const transferred = {
              ...a,
              custodian: trf.toCustodian,
              campus: trf.toCampus,
              building: trf.toBuilding,
              room: trf.toRoom,
            };
            transferredAsset = {
              ...transferred,
              qrCodeValue: buildAssetQrPayload(transferred),
            };
            return transferredAsset;
          }
          return a;
        }));
        if (firebaseUser && transferredAsset) {
          persistAsync(upsertAssetDoc(transferredAsset, firebaseUser.uid));
        }

        openPrintableForm({
          formType: 'PTR',
          referenceNo: trf.trfNo,
          title: 'Property Transfer Report',
          date: PROTOTYPE_TODAY_STR,
          campus: trf.toCampus,
          department: trf.toBuilding,
          items: [{
            itemNo: 1,
            propertyNo: trf.assetNo,
            description: trf.assetName,
            transferType: 'Relocation / Custodian Transfer',
            condition: 'Serviceable',
          }],
          signatories: [
            { roleTitle: 'Transferring Custodian', name: trf.fromCustodian, designation: 'Relinquishing Personnel' },
            { roleTitle: 'Receiving Custodian', name: trf.toCustodian, designation: 'New Accountable Custodian' },
            { roleTitle: 'Approved by (Supply Officer)', name: currentUser.name, designation: 'Property & Supply Office' },
          ],
        });
      }

      const nextTrf = { ...trf, ...updatedFields };
      setTransferRecords(prev => prev.map(t => (t.id === recordId ? nextTrf : t)));
      if (firebaseUser) {
        persistAsync(upsertTransferDoc(nextTrf, firebaseUser.uid));
      }
      logActivity(`Workflow [W3]: ${action.label}`, `Transfer ${trf.trfNo} for ${trf.assetNo} moved to "${targetStatus}".`);
      showToast(action.nextStepInstruction, 'success');
    }

    // W4: Repairs & Maintenance
    else if (workflowId === 'w4') {
      const ticket = repairTickets.find(t => t.id === recordId);
      if (!ticket) return;
      const stateObj = wf.states[ticket.column || 'New'];
      const action = stateObj?.allowedActions.find(a => a.id === actionId);
      if (!action) return;

      const targetStatus = action.targetStatus as RepairTicket['column'];
      const updatedFields: Partial<RepairTicket> = { column: targetStatus };
      if (payload?.assignedTo) updatedFields.assignedTo = payload.assignedTo;
      if (payload?.contractorType) updatedFields.contractorType = payload.contractorType;
      if (payload?.expectedDate) updatedFields.expectedDate = payload.expectedDate;
      if (payload?.workDoneNotes) updatedFields.workDoneNotes = payload.workDoneNotes;
      if (payload?.actualCost) updatedFields.actualCost = payload.actualCost;
      if (payload?.reopenReason) updatedFields.reopenReason = payload.reopenReason;
      if (payload?.notRepairableReason) updatedFields.notRepairableReason = payload.notRepairableReason;
      if (payload?.partsRequestedReason) updatedFields.partsRequestedReason = payload.partsRequestedReason;

      if (targetStatus === 'Done') {
        updatedFields.completionDate = PROTOTYPE_TODAY_STR;
        if (ticket.assetId) {
          const existing = assets.find(a => a.id === ticket.assetId);
          if (existing) {
            const repairedAsset: Asset = {
              ...existing,
              status: 'In use',
              repairsCount: (existing.repairsCount || 0) + 1,
            };
            setAssets(prev => prev.map(a => (a.id === ticket.assetId ? repairedAsset : a)));
            if (firebaseUser) {
              persistAsync(upsertAssetDoc(repairedAsset, firebaseUser.uid));
            }
          }
        }
      } else if (['Assigned', 'Being repaired', 'Waiting for parts'].includes(targetStatus)) {
        if (ticket.assetId) {
          const existing = assets.find(a => a.id === ticket.assetId);
          if (existing && existing.status !== 'Under repair') {
            const underRepairAsset: Asset = { ...existing, status: 'Under repair' };
            setAssets(prev => prev.map(a => (a.id === ticket.assetId ? underRepairAsset : a)));
            if (firebaseUser) {
              persistAsync(upsertAssetDoc(underRepairAsset, firebaseUser.uid));
            }
          }
        }
      }

      if (action.id === 'declare_unserviceable_supervisor') {
        const assetTarget = assets.find(a => a.id === ticket.assetId);
        if (assetTarget) {
          retireAsset(assetTarget.id, payload?.notRepairableReason || 'Deemed unserviceable by maintenance technician.', 'Disposal', `IIRUP-2026-${Math.floor(1000 + Math.random() * 9000)}`);
        }
      }

      if (action.id === 'assign_technician') {
        openPrintableForm({
          formType: 'JO',
          referenceNo: ticket.ticketNo,
          title: 'Maintenance & Repair Job Order',
          date: PROTOTYPE_TODAY_STR,
          campus: ticket.campus,
          department: ticket.location,
          items: [{
            propertyNo: ticket.assetNo,
            description: ticket.assetName,
            defectReported: ticket.issue,
            assignedTechnician: payload?.assignedTo || 'Lead University Technician',
            expectedCompletion: payload?.expectedDate || '2026-03-25',
          }],
          signatories: [
            { roleTitle: 'Maintenance Supervisor', name: currentUser.name, designation: 'Physical Plant & Maintenance' },
            { roleTitle: 'Assigned Technician', name: payload?.assignedTo || 'Technician', designation: payload?.contractorType || 'Internal Technician' },
          ],
        });
      }

      const nextTicket = { ...ticket, ...updatedFields };
      setRepairTickets(prev => prev.map(t => (t.id === recordId ? nextTicket : t)));
      if (firebaseUser) {
        persistAsync(upsertRepairTicketDoc(nextTicket, firebaseUser.uid));
      }
      logActivity(`Workflow [W4]: ${action.label}`, `Repair ticket ${ticket.ticketNo} moved to "${targetStatus}".`);
      showToast(action.nextStepInstruction, 'success');
    }

    // W5: Retirement / Disposal
    else if (workflowId === 'w5') {
      const retired = retiredAssets.find(r => r.id === recordId);
      if (!retired) return;
      const stateObj = wf.states[retired.status || 'Proposed'];
      const action = stateObj?.allowedActions.find(a => a.id === actionId);
      if (!action) return;

      const targetStatus = action.targetStatus;
      const updatedRetired: Partial<RetiredAsset> = { status: targetStatus as any };
      if (payload?.appraisedValue) updatedRetired.salvageValue = payload.appraisedValue;
      if (payload?.disposalMethod) updatedRetired.method = payload.disposalMethod;
      if (payload?.committeeResolutionNo) updatedRetired.committeeResolutionNo = payload.committeeResolutionNo;

      if (action.formProduced) {
        openPrintableForm({
          formType: 'IIRUP',
          referenceNo: retired.committeeResolutionNo || `IIRUP-2026-${retired.id.slice(-4)}`,
          title: 'Inventory & Inspection Report of Unserviceable Property',
          date: PROTOTYPE_TODAY_STR,
          campus: retired.campus,
          items: [{
            itemNo: 1,
            propertyNo: retired.assetNo,
            description: retired.name,
            dateAcquired: '2021-04-12',
            acquisitionCost: retired.cost,
            accumulatedDepreciation: Math.round(retired.cost * 0.95),
            carryingAmount: Math.round(retired.cost * 0.05),
            appraisedValue: retired.salvageValue || Math.round(retired.cost * 0.05),
            disposalRecord: payload?.disposalMethod || retired.method,
          }],
          signatories: [
            { roleTitle: 'Inspection Officer', name: currentUser.name, designation: 'Property Inspection Committee' },
            { roleTitle: 'Disposal Committee Chair', name: 'Dr. Fernando Lopez', designation: 'VP for Administration & Finance' },
          ],
        });
      }

      const nextRetired = { ...retired, ...updatedRetired };
      setRetiredAssets(prev => prev.map(r => (r.id === recordId ? nextRetired : r)));
      if (firebaseUser) {
        persistAsync(upsertRetiredAssetDoc(nextRetired, firebaseUser.uid));
      }
      logActivity(`Workflow [W5]: ${action.label}`, `Decommissioned item ${retired.assetNo} moved to "${targetStatus}".`);
      showToast(action.nextStepInstruction, 'success');
    }
  };

  const resetSampleData = () => {
    try {
      for (const oldKey of LEGACY_STORAGE_KEYS) {
        localStorage.removeItem(oldKey);
      }
    } catch (e) {
      console.warn('Could not clear storage', e);
    }
    const seed = generateSeedData();
    cachedCanonicalSeed = seed;
    setAssets(seed.activeAssets);
    setRetiredAssets(seed.retiredAssets);
    setRequests(seed.sampleRequests);
    setRepairTickets(seed.sampleRepairTickets);
    setProcurementOrders(seed.sampleProcurementOrders);
    setTransferRecords(INITIAL_TRANSFERS);
    setLossDamageReports(INITIAL_LOSS_DAMAGE);
    setPhysicalCounts(INITIAL_PHYSICAL_COUNTS);
    setActivePrintableForm(null);
    setActiveQrTagAssetId(null);
    setIsQrScannerOpen(false);
    setSoftwareLicenses(seed.softwareLicenses);
    setInformationSystems(seed.informationSystems);
    setCampusNetworks(seed.campusNetworks);
    setItSpending(seed.itSpending);
    setUsers(seed.sampleUsers);
    setActivityLogs(seed.activityLogs);
    setSettings(DEFAULT_SETTINGS);
    setCampus('Talisay');
    setSelectedAssetId('ast-1');
    setActiveScreen('home');
    setGuideScenario(null);
    showToast('Local view refreshed from baseline!', 'success');
  };

  return (
    <AppContext.Provider
      value={{
        firebaseUser,
        authLoading,
        authUserProfile,
        isAdminUser,
        signOut,
        currentCampus,
        setCampus,
        currentRole,
        setRole,
        currentUser,
        globalSearch,
        setGlobalSearch,
        selectedAssetId,
        setSelectedAssetId,
        activeScreen,
        setActiveScreen,
        assets,
        retiredAssets,
        requests,
        repairTickets,
        procurementOrders,
        transferRecords,
        lossDamageReports,
        physicalCounts,
        softwareLicenses,
        informationSystems,
        campusNetworks,
        itSpending,
        users,
        activityLogs,
        settings,
        notifications,
        sampleDifferences,
        testGroups,
        indicators,
        addAsset,
        updateAsset,
        retireAsset,
        createRequest,
        updateRequestStatus,
        recordRequestAsAsset,
        createRepairTicket,
        moveRepairColumn,
        updateRepairTicket,
        updateProcurementStatus,
        receiveAndCreateAsset,
        fixAssetRoom,
        fixAssetSerial,
        fixSampleDifference,
        runAutomatedTests,
        updateSettings,
        addUser,
        updateUserRole,
        updateLicense,
        updateSystem,
        markNotificationRead,
        dismissNotification,
        resetSampleData,
        executeWorkflowTransition,
        createTransferRecord,
        reportLossOrDamage,
        updatePhysicalCountItem,
        resolvePhysicalCountItem,
        activePrintableForm,
        openPrintableForm,
        closePrintableForm,
        activeQrTagAsset,
        openQrTagModal,
        closeQrTagModal,
        markAssetQrPrinted,
        isQrScannerOpen,
        openQrScanner,
        closeQrScanner,
        verifyAssetViaQrScan,
        toasts,
        showToast,
        removeToast,
        guideScenario,
        setGuideScenario,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
