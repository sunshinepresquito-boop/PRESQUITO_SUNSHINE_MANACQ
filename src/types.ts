export type CampusName = 'Talisay';

export type AssetCategory =
  | 'Furniture and Fixtures'
  | 'IT Equipment'
  | 'Laboratory Equipment'
  | 'Office Equipment'
  | 'Audio-Visual'
  | 'Sports Equipment'
  | 'Vehicles'
  | 'Others';

export type AssetStatus = 'In use' | 'Under repair' | 'Reserved' | 'Disposed' | 'Retired';

// Core 5 institutional roles
export type UserRole =
  | 'Admin'
  | 'Property/Supply officer'
  | 'Department head'
  | 'Department staff'
  | 'Technician';

export interface Asset {
  id: string;
  assetNo: string; // FA-YYYY-##### or FA-2026-#####
  name: string;
  category: AssetCategory;
  campus: CampusName;
  building: string;
  room: string; // "" if missing
  department: string;
  custodian: string;
  status: AssetStatus;
  cost: number;
  acquisitionDate: string; // YYYY-MM-DD
  inServiceDate: string; // YYYY-MM-DD
  usefulLifeYears: number;
  serialNo: string;
  brand?: string;
  model?: string;
  isIT: boolean;
  formType?: 'PAR' | 'ICS'; // PAR if cost >= 50,000, ICS if < 50,000
  custodianSigned?: boolean;
  hasDuplicateSerial?: boolean;
  problemReported?: boolean;
  isLossReported?: boolean;
  lossReportId?: string;
  qrCodeValue?: string;
  qrGeneratedAt?: string;
  qrTagPrinted?: boolean;
  itSpecs?: {
    processor: string;
    ram: string;
    storage: string;
    os: string;
    macAddress: string;
    network: string;
    installedSoftware: string[];
  };
  repairsCount?: number;
}

export interface RetiredAsset {
  id: string;
  iirupNo?: string; // IIRUP-2026-0001
  assetId?: string;
  assetNo: string;
  name: string;
  category: AssetCategory;
  campus: CampusName;
  retiredDate: string; // YYYY-MM-DD
  method: 'Sale' | 'Transfer to another office' | 'Donation' | 'Destruction' | 'E-waste or waste material' | 'Public Auction (Sale)' | 'E-waste Certified' | 'DepEd Donation' | 'Condemned / Destroyed' | 'Disposal';
  reason: string;
  cost: number;
  salvageValue: number;
  proceeds?: number;
  buyerOrRecipient?: string;
  committeeResolutionNo: string;
  status?:
    | 'Proposed'
    | 'Inspected (unserviceable)'
    | 'For committee appraisal'
    | 'Committee review'
    | 'Disposal approved'
    | 'Approved by authorized official'
    | 'Disposal in progress'
    | 'Method chosen'
    | 'Executed'
    | 'Disposed & dropped from books'
    | 'Retired'
    | 'Returned'
    | 'Returned to service'
    | 'Cancelled';
  inspectionNotes?: string;
}

// W1 Requisition Statuses
export type RequisitionStatus =
  | 'Draft'
  | 'Submitted'
  | 'Returned for changes'
  | 'Approved by department head'
  | 'Supply review'
  | 'Issued from stock'
  | 'Purchase request created'
  | 'Funds certified'
  | 'Approved for purchase'
  | 'Closed'
  | 'Rejected'
  | 'Cancelled'
  // Backward compatibility alias:
  | 'Department approved'
  | 'Approved'
  | 'Returned for note';

export interface RequestItem {
  id: string;
  requestNo: string; // REQ-2026-0001
  prNumber?: string; // PR-2026-0001
  itemName: string;
  category: AssetCategory;
  quantity: number;
  estimatedCost: number;
  campus: CampusName;
  department: string;
  requestedBy: string;
  dateSubmitted: string;
  dateNeeded?: string;
  fundSource?: string;
  status: RequisitionStatus;
  justification: string;
  deliveryRemarks?: string;
  chargeCode?: string;
  returnNote?: string;
  rejectionReason?: string;
  recordedAssetId?: string;
  recordedAssetNo?: string;
  isConsumable?: boolean;
}

// W4 Maintenance Statuses
export type RepairStatus =
  | 'Reported'
  | 'Received'
  | 'Assigned'
  | 'Being repaired'
  | 'Waiting for parts'
  | 'Repair completed'
  | 'Verified by custodian'
  | 'Done'
  | 'Not repairable'
  | 'Reopened'
  // Backward compatibility aliases:
  | 'New';

export interface RepairTicket {
  id: string;
  ticketNo: string; // TKT-2026-0001
  jobOrderNo?: string; // JO-2026-0001
  assetId: string;
  assetNo: string;
  assetName: string;
  campus: CampusName;
  location: string;
  reportedBy: string;
  dateReported: string;
  issue: string;
  urgency: 'Low' | 'Medium' | 'High' | 'Critical';
  column: 'New' | 'Assigned' | 'Being repaired' | 'Waiting for parts' | 'Done';
  status?: RepairStatus;
  assignedTo?: string; // Technician or contractor
  contractorType?: 'Internal Technician' | 'Outside Contractor';
  expectedDate?: string;
  estimatedCost?: number;
  actualCost?: number;
  completionDate?: string;
  workDoneNotes?: string;
  reopenReason?: string;
  notRepairableReason?: string;
  partsRequestedReason?: string;
  notes?: string;
}

// W2 Acquisition / Procurement Order Statuses
export type ProcurementStatus =
  | 'Purchase request approved'
  | 'Procurement in progress'
  | 'Purchase order issued'
  | 'Waiting for delivery'
  | 'Delivered'
  | 'Under inspection'
  | 'Accepted'
  | 'Rejected, returned to supplier'
  | 'Recorded as asset'
  | 'Issued to custodian'
  // Backward compatibility aliases:
  | 'To buy'
  | 'Received';

export interface ProcurementOrder {
  id: string;
  poNumber: string; // PO-2026-0001
  iarNumber?: string; // IAR-2026-0001
  itemDescription: string;
  category: AssetCategory;
  quantity: number;
  unitCost: number;
  totalCost: number;
  supplier: string;
  procurementMode?: string; // Public Bidding, Small Value Procurement, Shopping, Direct Contracting
  orderDate: string;
  expectedDate: string;
  deliveryDate?: string;
  status: ProcurementStatus;
  campus: CampusName;
  department: string;
  requisitionRef: string;
  rejectionReason?: string;
  inspectorName?: string;
  inspectionDate?: string;
  recordedAssetId?: string;
  recordedAssetNo?: string;
}

// W3 Transfer Record
export interface TransferRecord {
  id: string;
  trfNo: string; // TRF-2026-0001
  assetId: string;
  assetNo: string;
  assetName: string;
  category: AssetCategory;
  cost: number;
  fromCustodian: string;
  toCustodian: string;
  fromCampus: CampusName;
  toCampus: CampusName;
  fromBuilding: string;
  toBuilding: string;
  fromRoom: string;
  toRoom: string;
  reason: string;
  dateRequested: string;
  status: 'Requested' | 'Receiving custodian accepted' | 'Supply officer approved' | 'Completed' | 'Declined' | 'Cancelled';
  declineReason?: string;
}

// W4 Loss / Damage Report
export interface LossDamageReport {
  id: string;
  reportNo: string; // RLSDDP-2026-0001
  assetId: string;
  assetNo: string;
  assetName: string;
  reportedBy: string;
  dateReported: string;
  incidentType: 'Lost' | 'Stolen' | 'Accidentally Damaged';
  circumstances: string;
  policeReportAttached?: boolean;
  status: 'For review' | 'Approved' | 'Rejected';
  reviewNotes?: string;
}

// W6 Physical Count Record
export interface PhysicalCountItem {
  assetId: string;
  assetNo: string;
  name: string;
  category: AssetCategory;
  expectedBuilding: string;
  expectedRoom: string;
  custodian: string;
  foundStatus: 'Found' | 'Not found' | 'Found in another room' | 'Needs repair';
  actualRoom?: string;
  notes?: string;
  fixAction?: 'Updated Room' | 'Transferred' | 'Marked Lost' | 'Corrected Record';
  isResolved?: boolean;
}

export interface PhysicalCount {
  id: string;
  countNo: string; // PC-2026-0001
  campus: CampusName;
  department: string;
  datePlanned: string;
  status: 'Planned' | 'Counting' | 'Discrepancies found' | 'Resolved' | 'Report ready';
  items: PhysicalCountItem[];
}

export interface SoftwareLicense {
  id: string;
  softwareName: string;
  publisher: string;
  licenseType: 'Subscription' | 'Perpetual' | 'Academic Site License' | 'Open Source Enterprise';
  seatsPurchased: number;
  seatsInUse: number;
  annualCost: number;
  expirationDate: string;
  status: 'Active' | 'Expiring soon' | 'Expired';
  allocatedCampuses: CampusName[];
  assignedDevices?: string[];
}

export interface InformationSystem {
  id: string;
  name: string;
  code: string;
  version: string;
  purpose: string;
  leadOffice: string;
  hosting: 'On-premise (Talisay Server Room)' | 'Cloud (GovPH Cloud)' | 'Hybrid';
  status: 'Operational' | 'Under Maintenance' | 'Scheduled Upgrade';
  usersCount: number;
  renewalDate?: string;
  contactPerson?: string;
}

export interface CampusNetwork {
  campus: CampusName;
  provider: string;
  circuitType: string;
  bandwidthMbps: number;
  monthlyCost: number;
  ipSubnet: string;
  status: 'Online' | 'Degraded';
  contractEndDate?: string;
}

export interface ITSpendingYear {
  year: number;
  hardware: number;
  software: number;
  networkConnectivity: number;
  repairsMaintenance: number;
  total: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  campus: CampusName;
  department: string;
  avatarText: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  details: string;
  campus?: CampusName;
}

export interface SystemSettings {
  ppeThreshold: number; // default 50000 ("confirm with CHMSU Supply and Accounting")
  approachingDays: number; // default 180
  recentDays: number; // default 90
  licenseAlertDays: number; // default 60
  residualPercent: number; // default 5 ("placeholder - confirm with CHMSU Accounting")
}
