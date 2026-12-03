import { UserRole } from '../types';

export interface WorkflowAction {
  id: string;
  label: string;
  icon?: string;
  targetStatus: string;
  allowedRoles: UserRole[];
  requiredFields?: string[];
  fieldInputs?: {
    name: string;
    label: string;
    type: 'text' | 'textarea' | 'number' | 'date' | 'select';
    options?: string[];
    placeholder?: string;
    required?: boolean;
    defaultValue?: any;
  }[];
  formProduced?: {
    formCode: string;
    formName: string;
  };
  notificationRecipientRoles: UserRole[];
  nextStepInstruction: string;
  buttonVariant?: 'primary' | 'secondary' | 'danger' | 'warning';
}

export interface WorkflowState {
  status: string;
  label: string;
  badgeColor: string; // Tailwind color classes
  description: string;
  isInitial?: boolean;
  isTerminal?: boolean;
  isExit?: boolean;
  isWaitingOnRole?: UserRole[];
  allowedActions: WorkflowAction[];
  formProduced?: {
    formCode: string;
    formName: string;
  };
}

export interface WorkflowDefinition {
  id: string;
  code: string;
  name: string;
  shortDesc: string;
  longDesc: string;
  standardNotice: string; // "Typical process - to be confirmed with CHMSU offices"
  initialStatus: string;
  states: Record<string, WorkflowState>;
}

export const TYPICAL_PROCESS_NOTICE = 'Typical process - to be confirmed with CHMSU offices';

export const WORKFLOWS: Record<string, WorkflowDefinition> = {
  // ==========================================
  // W1: REQUEST AN ITEM (Requisition)
  // ==========================================
  w1: {
    id: 'w1',
    code: 'W1',
    name: 'Request an Item (Requisition)',
    shortDesc: 'Department requisition, academic endorsements, supply review, and purchase authorization.',
    longDesc: 'From initial faculty/staff requisition to fund certification by Accounting and executive approval for purchase or stock dispatch.',
    standardNotice: TYPICAL_PROCESS_NOTICE,
    initialStatus: 'Draft',
    states: {
      Draft: {
        status: 'Draft',
        label: 'Draft',
        badgeColor: 'bg-slate-100 text-slate-700 border-slate-300',
        description: 'Requisition is currently being drafted by the requesting department staff.',
        isInitial: true,
        isWaitingOnRole: ['Department staff', 'Admin'],
        allowedActions: [
          {
            id: 'submit',
            label: 'Submit for Endorsement',
            icon: 'send',
            targetStatus: 'Submitted',
            allowedRoles: ['Department staff', 'Admin'],
            requiredFields: ['itemName', 'category', 'quantity', 'estimatedCost', 'justification', 'campus', 'department'],
            notificationRecipientRoles: ['Department head'],
            nextStepInstruction: 'Awaiting Department Head signature and technical validity endorsement.',
            buttonVariant: 'primary',
          },
        ],
      },
      Submitted: {
        status: 'Submitted',
        label: 'Submitted (Awaiting Head)',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
        description: 'Submitted and queued for Department Head endorsement.',
        isWaitingOnRole: ['Department head', 'Admin'],
        allowedActions: [
          {
            id: 'dept_head_approve',
            label: 'Endorse & Approve',
            icon: 'verified',
            targetStatus: 'Approved by department head',
            allowedRoles: ['Department head', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer', 'Department staff'],
            nextStepInstruction: 'Endorsed. Transmitted to Property/Supply Office for warehouse inventory checking.',
            buttonVariant: 'primary',
          },
          {
            id: 'dept_head_return',
            label: 'Return for Changes',
            icon: 'replay',
            targetStatus: 'Returned for changes',
            allowedRoles: ['Department head', 'Admin'],
            requiredFields: ['returnNote'],
            fieldInputs: [
              { name: 'returnNote', label: 'Return Note / Instructions', type: 'textarea', placeholder: 'Provide specific reasons or missing specifications...', required: true },
            ],
            notificationRecipientRoles: ['Department staff'],
            nextStepInstruction: 'Returned to requester for corrections. Requester notified.',
            buttonVariant: 'warning',
          },
          {
            id: 'staff_cancel',
            label: 'Cancel Request',
            icon: 'cancel',
            targetStatus: 'Cancelled',
            allowedRoles: ['Department staff', 'Admin'],
            notificationRecipientRoles: ['Department head'],
            nextStepInstruction: 'Requisition cancelled by requester.',
            buttonVariant: 'danger',
          },
        ],
      },
      'Returned for changes': {
        status: 'Returned for changes',
        label: 'Returned for Changes',
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
        description: 'Returned to requester with specific revision comments.',
        isWaitingOnRole: ['Department staff', 'Admin'],
        allowedActions: [
          {
            id: 'resubmit',
            label: 'Resubmit Requisition',
            icon: 'send',
            targetStatus: 'Submitted',
            allowedRoles: ['Department staff', 'Admin'],
            requiredFields: ['itemName', 'category', 'quantity', 'estimatedCost', 'justification'],
            notificationRecipientRoles: ['Department head'],
            nextStepInstruction: 'Resubmitted to Department Head for review.',
            buttonVariant: 'primary',
          },
          {
            id: 'cancel_after_return',
            label: 'Withdraw Requisition',
            icon: 'close',
            targetStatus: 'Cancelled',
            allowedRoles: ['Department staff', 'Admin'],
            notificationRecipientRoles: ['Department head'],
            nextStepInstruction: 'Requisition permanently withdrawn.',
            buttonVariant: 'secondary',
          },
        ],
      },
      'Approved by department head': {
        status: 'Approved by department head',
        label: 'Approved by Department Head',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
        description: 'Endorsed by academic dean or unit head. Queued for stock verification.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'supply_start_review',
            label: 'Take Up for Supply Review',
            icon: 'fact_check',
            targetStatus: 'Supply review',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer'],
            nextStepInstruction: 'Supply officer verifying central warehouse stocks and previous unit allocation.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Supply review': {
        status: 'Supply review',
        label: 'Supply Review (Stock Check)',
        badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
        description: 'Property/Supply officer evaluates physical inventory balances vs new procurement.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'issue_from_stock',
            label: 'Issue from Available Stock',
            icon: 'inventory_2',
            targetStatus: 'Issued from stock',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Department staff', 'Department head'],
            nextStepInstruction: 'Item released from storage. If capital equipment, proceeded to W2 asset recording.',
            buttonVariant: 'primary',
          },
          {
            id: 'create_purchase_request',
            label: 'Create Purchase Request (PR)',
            icon: 'description',
            targetStatus: 'Purchase request created',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            formProduced: {
              formCode: 'PR',
              formName: 'Purchase Request',
            },
            notificationRecipientRoles: ['Property/Supply officer', 'Department staff'],
            nextStepInstruction: 'PR number generated. Transmitted to Accounting for budget and funds certification.',
            buttonVariant: 'primary',
          },
          {
            id: 'supply_return',
            label: 'Return to Department',
            icon: 'replay',
            targetStatus: 'Returned for changes',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            requiredFields: ['returnNote'],
            fieldInputs: [
              { name: 'returnNote', label: 'Supply Office Findings / Reason', type: 'textarea', placeholder: 'Explain why new purchase cannot proceed...', required: true },
            ],
            notificationRecipientRoles: ['Department staff', 'Department head'],
            nextStepInstruction: 'Returned to department with Supply notes.',
            buttonVariant: 'warning',
          },
        ],
      },
      'Issued from stock': {
        status: 'Issued from stock',
        label: 'Issued from Stock',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        description: 'Physical equipment or supplies successfully issued from campus depot.',
        allowedActions: [
          {
            id: 'close_issued_request',
            label: 'Close Requisition',
            icon: 'task_alt',
            targetStatus: 'Closed',
            allowedRoles: ['Property/Supply officer', 'Department staff', 'Admin'],
            notificationRecipientRoles: ['Department staff'],
            nextStepInstruction: 'Transaction complete. Archived in institutional property log.',
            buttonVariant: 'secondary',
          },
        ],
      },
      'Purchase request created': {
        status: 'Purchase request created',
        label: 'Purchase Request Created',
        badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
        description: 'Formal PR generated. Awaiting fund and budget appropriation check.',
        formProduced: {
          formCode: 'PR',
          formName: 'Purchase Request',
        },
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'certify_funds',
            label: 'Certify Funds Available',
            icon: 'price_check',
            targetStatus: 'Funds certified',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            fieldInputs: [
              { name: 'chargeCode', label: 'Allotment / Fund Source Code', type: 'text', placeholder: 'e.g. GAA-2026-CAPEX-COE', defaultValue: 'GAA-2026-CAPEX-TAL' },
            ],
            notificationRecipientRoles: ['Admin', 'Property/Supply officer'],
            nextStepInstruction: 'Funds certified by Accounting. Forwarded to Approving Official for final purchase award approval.',
            buttonVariant: 'primary',
          },
          {
            id: 'accounting_return',
            label: 'Return to Supply',
            icon: 'replay',
            targetStatus: 'Returned for changes',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            requiredFields: ['returnNote'],
            fieldInputs: [
              { name: 'returnNote', label: 'Accounting / Budget Findings', type: 'textarea', placeholder: 'Insufficient GAA allocation or invalid object code...', required: true },
            ],
            notificationRecipientRoles: ['Property/Supply officer', 'Department staff'],
            nextStepInstruction: 'Returned due to fund/budget restriction.',
            buttonVariant: 'warning',
          },
        ],
      },
      'Funds certified': {
        status: 'Funds certified',
        label: 'Funds Certified by Accounting',
        badgeColor: 'bg-teal-100 text-teal-800 border-teal-300',
        description: 'Budget cleared under Republic Act appropriations. Awaiting executive sign-off.',
        isWaitingOnRole: ['Admin', 'Admin'],
        allowedActions: [
          {
            id: 'executive_approve',
            label: 'Approve for Purchase',
            icon: 'check_circle',
            targetStatus: 'Approved for purchase',
            allowedRoles: ['Admin', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer', 'Department staff'],
            nextStepInstruction: 'Approved for Purchase! Procurement order generated in W2 Buying and Receiving.',
            buttonVariant: 'primary',
          },
          {
            id: 'executive_reject',
            label: 'Disapprove / Reject',
            icon: 'cancel',
            targetStatus: 'Rejected',
            allowedRoles: ['Admin', 'Admin'],
            requiredFields: ['rejectionReason'],
            fieldInputs: [
              { name: 'rejectionReason', label: 'Executive Disapproval Justification', type: 'textarea', placeholder: 'Deferred to next fiscal quarter or administrative review...', required: true },
            ],
            notificationRecipientRoles: ['Department staff', 'Department head', 'Property/Supply officer'],
            nextStepInstruction: 'Requisition disapproved by university administration.',
            buttonVariant: 'danger',
          },
        ],
      },
      'Approved for purchase': {
        status: 'Approved for purchase',
        label: 'Approved for Purchase',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        description: 'Fully authorized. Ready for procurement intake in W2 Buying & Receiving.',
        allowedActions: [
          {
            id: 'close_w1',
            label: 'Mark Intake Complete & Close',
            icon: 'done_all',
            targetStatus: 'Closed',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Department staff'],
            nextStepInstruction: 'Requisition lifecycle completed and filed in University archives.',
            buttonVariant: 'secondary',
          },
        ],
      },
      Closed: {
        status: 'Closed',
        label: 'Closed',
        badgeColor: 'bg-gray-100 text-gray-700 border-gray-300',
        description: 'Requisition completed and archived.',
        isTerminal: true,
        allowedActions: [],
      },
      Rejected: {
        status: 'Rejected',
        label: 'Rejected',
        badgeColor: 'bg-red-100 text-red-800 border-red-300',
        description: 'Requisition denied by authorized official.',
        isTerminal: true,
        isExit: true,
        allowedActions: [],
      },
      Cancelled: {
        status: 'Cancelled',
        label: 'Cancelled',
        badgeColor: 'bg-zinc-100 text-zinc-700 border-zinc-300',
        description: 'Requisition cancelled by requester or administrative unit.',
        isTerminal: true,
        isExit: true,
        allowedActions: [],
      },
    },
  },

  // ==========================================
  // W2: BUYING AND RECEIVING (Acquisition)
  // ==========================================
  w2: {
    id: 'w2',
    code: 'W2',
    name: 'Buying & Receiving (Acquisition)',
    shortDesc: 'Procurement execution, physical supplier delivery, inspection (IAR), asset tagging (PAR/ICS), and custodian issuance.',
    longDesc: 'Governs Purchase Orders, physical inspection gate, duplicate serial number enforcement, capitalization thresholds, and IT specification capture.',
    standardNotice: TYPICAL_PROCESS_NOTICE,
    initialStatus: 'Purchase request approved',
    states: {
      'Purchase request approved': {
        status: 'Purchase request approved',
        label: 'PR Approved',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
        description: 'Approved PR ready for BAC bidding / procurement assignment.',
        isInitial: true,
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'start_procurement',
            label: 'Start Procurement',
            icon: 'storefront',
            targetStatus: 'Procurement in progress',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            fieldInputs: [
              { name: 'procurementMode', label: 'Procurement Mode', type: 'select', options: ['Public Bidding', 'Small Value Procurement (Sec 53.9)', 'Direct Contracting', 'Agency-to-Agency', 'Shopping (Sec 52.1)'], required: true },
              { name: 'supplier', label: 'Awarded Supplier / Vendor', type: 'text', placeholder: 'e.g. Columbia Computer Bacolod' },
            ],
            notificationRecipientRoles: ['Property/Supply officer'],
            nextStepInstruction: 'Bids & Awards Committee procurement mode recorded.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Procurement in progress': {
        status: 'Procurement in progress',
        label: 'Procurement in Progress',
        badgeColor: 'bg-sky-100 text-sky-800 border-sky-300',
        description: 'Supplier canvass, quotation evaluation, or BAC resolution pending.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'issue_purchase_order',
            label: 'Issue Purchase Order (PO)',
            icon: 'receipt_long',
            targetStatus: 'Purchase order issued',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            requiredFields: ['supplier', 'poNumber', 'expectedDate'],
            fieldInputs: [
              { name: 'supplier', label: 'Supplier / Contractor Name', type: 'text', placeholder: 'Supplier Company', required: true },
              { name: 'expectedDate', label: 'Expected Delivery Date', type: 'date', required: true },
            ],
            notificationRecipientRoles: ['Property/Supply officer', 'Property/Supply officer'],
            nextStepInstruction: 'PO registered. Awaiting physical shipment delivery at university inspection bay.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Purchase order issued': {
        status: 'Purchase order issued',
        label: 'Purchase Order Issued',
        badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
        description: 'Official university Purchase Order transmitted to supplier.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'await_delivery',
            label: 'Confirm Supplier Transmission',
            icon: 'local_shipping',
            targetStatus: 'Waiting for delivery',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer'],
            nextStepInstruction: 'Awaiting physical delivery from logistics carrier.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Waiting for delivery': {
        status: 'Waiting for delivery',
        label: 'Waiting for Delivery',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
        description: 'Supplier preparing goods; delivery transit scheduled.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'mark_delivered',
            label: 'Mark as Delivered (Unload)',
            icon: 'inventory',
            targetStatus: 'Delivered',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer', 'Admin'],
            nextStepInstruction: 'Package delivered at Talisay campus dock. Transferred to inspection team.',
            buttonVariant: 'primary',
          },
        ],
      },
      Delivered: {
        status: 'Delivered',
        label: 'Delivered at Dock',
        badgeColor: 'bg-teal-100 text-teal-800 border-teal-300',
        description: 'Physical packages received at Talisay warehouse. Queued for technical inspection.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'start_inspection',
            label: 'Initiate Technical Inspection',
            icon: 'fact_check',
            targetStatus: 'Under inspection',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer'],
            nextStepInstruction: 'Inspector verifying delivered items against Purchase Order specifications.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Under inspection': {
        status: 'Under inspection',
        label: 'Under Inspection (IAR)',
        badgeColor: 'bg-violet-100 text-violet-800 border-violet-300',
        description: 'Inspection & Acceptance Committee checking brand, specs, quantity, and operational test.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'iar_accept',
            label: 'Accept & Generate IAR',
            icon: 'verified',
            targetStatus: 'Accepted',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            formProduced: {
              formCode: 'IAR',
              formName: 'Inspection and Acceptance Report',
            },
            notificationRecipientRoles: ['Property/Supply officer', 'Property/Supply officer'],
            nextStepInstruction: 'Inspection passed! IAR certified. Item ready for Property Tagging & Ledger Entry.',
            buttonVariant: 'primary',
          },
          {
            id: 'iar_reject',
            label: 'Reject & Return to Supplier',
            icon: 'thumb_down',
            targetStatus: 'Rejected, returned to supplier',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            requiredFields: ['rejectionReason'],
            fieldInputs: [
              { name: 'rejectionReason', label: 'Defect / Discrepancy Findings', type: 'textarea', placeholder: 'Defective screen, wrong model number, or shipping damage...', required: true },
            ],
            notificationRecipientRoles: ['Property/Supply officer', 'Property/Supply officer'],
            nextStepInstruction: 'Delivery rejected. Supplier notified for replacement under warranty.',
            buttonVariant: 'danger',
          },
        ],
      },
      Accepted: {
        status: 'Accepted',
        label: 'Accepted (Ready for Tagging)',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        description: 'Accepted under IAR. Ready to be capitalized into active property register.',
        formProduced: {
          formCode: 'IAR',
          formName: 'Inspection and Acceptance Report',
        },
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'record_as_asset',
            label: 'Record into Active Assets',
            icon: 'assignment_turned_in',
            targetStatus: 'Recorded as asset',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            requiredFields: ['serialNo', 'building', 'room', 'custodian'],
            notificationRecipientRoles: ['Department staff', 'Technician'],
            nextStepInstruction: 'FA property number assigned. PAR/ICS accountability form produced.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Rejected, returned to supplier': {
        status: 'Rejected, returned to supplier',
        label: 'Rejected & Returned',
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
        description: 'Defective shipment returned to contractor for rectification or replacement.',
        isExit: true,
        allowedActions: [
          {
            id: 're_deliver',
            label: 'Receive Corrected Delivery',
            icon: 'refresh',
            targetStatus: 'Delivered',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer'],
            nextStepInstruction: 'Replacement goods unloaded for re-inspection.',
            buttonVariant: 'secondary',
          },
        ],
      },
      'Recorded as asset': {
        status: 'Recorded as asset',
        label: 'Recorded in Asset Register',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
        description: 'Capital asset logged in institutional ledger with barcode / QR tag.',
        isWaitingOnRole: ['Property/Supply officer', 'Department staff', 'Admin'],
        allowedActions: [
          {
            id: 'issue_to_custodian',
            label: 'Complete Custodian Issuance',
            icon: 'badge',
            targetStatus: 'Issued to custodian',
            allowedRoles: ['Property/Supply officer', 'Department staff', 'Admin'],
            notificationRecipientRoles: ['Department staff', 'Property/Supply officer', 'Technician'],
            nextStepInstruction: 'Custodian simulated signature confirmed. Item active in daily campus operations.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Issued to custodian': {
        status: 'Issued to custodian',
        label: 'Issued to Custodian (Active)',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        description: 'Physical equipment in active service under formal custodianship.',
        isTerminal: true,
        allowedActions: [],
      },
    },
  },

  // ==========================================
  // W3: TRANSFER OR CHANGE OF CUSTODIAN / LOCATION
  // ==========================================
  w3: {
    id: 'w3',
    code: 'W3',
    name: 'Transfer & Relocation (Custodianship)',
    shortDesc: 'Reassignment of equipment between university employees, offices, or campus locations.',
    longDesc: 'Generates formal Property Transfer Report (PTR) and updates custodianship history per COA Circular No. 2020-006.',
    standardNotice: TYPICAL_PROCESS_NOTICE,
    initialStatus: 'Requested',
    states: {
      Requested: {
        status: 'Requested',
        label: 'Transfer Requested',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
        description: 'Custodian filed transfer request to hand over equipment to another faculty/staff member.',
        isInitial: true,
        isWaitingOnRole: ['Department staff', 'Department head', 'Admin'],
        allowedActions: [
          {
            id: 'accept_transfer',
            label: 'Accept Custodianship',
            icon: 'thumb_up',
            targetStatus: 'Receiving custodian accepted',
            allowedRoles: ['Department staff', 'Department head', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer'],
            nextStepInstruction: 'Receiving custodian acknowledged condition. Transmitted to Supply Office for clearance.',
            buttonVariant: 'primary',
          },
          {
            id: 'decline_transfer',
            label: 'Decline Transfer',
            icon: 'thumb_down',
            targetStatus: 'Declined',
            allowedRoles: ['Department staff', 'Department head', 'Admin'],
            requiredFields: ['declineReason'],
            fieldInputs: [
              { name: 'declineReason', label: 'Reason for Declining', type: 'textarea', placeholder: 'Equipment no longer needed or missing parts...', required: true },
            ],
            notificationRecipientRoles: ['Department staff'],
            nextStepInstruction: 'Transfer declined. Item remains with originating custodian.',
            buttonVariant: 'danger',
          },
          {
            id: 'cancel_transfer',
            label: 'Cancel Request',
            icon: 'cancel',
            targetStatus: 'Cancelled',
            allowedRoles: ['Department staff', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer'],
            nextStepInstruction: 'Transfer request cancelled.',
            buttonVariant: 'secondary',
          },
        ],
      },
      'Receiving custodian accepted': {
        status: 'Receiving custodian accepted',
        label: 'Accepted by Receiving Custodian',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
        description: 'Receiving personnel agreed to take legal property accountability.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'supply_approve_transfer',
            label: 'Approve & Release (PTR)',
            icon: 'fact_check',
            targetStatus: 'Supply officer approved',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            formProduced: {
              formCode: 'PTR',
              formName: 'Property Transfer Report',
            },
            notificationRecipientRoles: ['Department staff', 'Property/Supply officer'],
            nextStepInstruction: 'Transfer verified by Property Office. PTR generated. Updating institutional ledger.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Supply officer approved': {
        status: 'Supply officer approved',
        label: 'Approved by Supply Officer',
        badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
        description: 'Property Office authorized the custody hand-off.',
        formProduced: {
          formCode: 'PTR',
          formName: 'Property Transfer Report',
        },
        allowedActions: [
          {
            id: 'complete_transfer',
            label: 'Commit Transfer to Ledger',
            icon: 'check_circle',
            targetStatus: 'Completed',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Department staff', 'Property/Supply officer'],
            nextStepInstruction: 'New location and custodian recorded in active inventory ledger.',
            buttonVariant: 'primary',
          },
        ],
      },
      Completed: {
        status: 'Completed',
        label: 'Transfer Completed',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        description: 'New custodian and physical room recorded.',
        isTerminal: true,
        allowedActions: [],
      },
      Declined: {
        status: 'Declined',
        label: 'Declined',
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
        description: 'Receiving personnel declined property handover.',
        isTerminal: true,
        isExit: true,
        allowedActions: [],
      },
      Cancelled: {
        status: 'Cancelled',
        label: 'Cancelled',
        badgeColor: 'bg-zinc-100 text-zinc-700 border-zinc-300',
        description: 'Transfer request withdrawn.',
        isTerminal: true,
        isExit: true,
        allowedActions: [],
      },
    },
  },

  // ==========================================
  // W4: REPORT A PROBLEM AND REPAIR (Maintenance)
  // ==========================================
  w4: {
    id: 'w4',
    code: 'W4',
    name: 'Problem Reporting & Maintenance (Repairs)',
    shortDesc: 'Work order dispatch, technician parts replacement, Job Order documentation, and custodian verification.',
    longDesc: 'Tracks corrective work orders, downtime metrics, technician labor, contractor invoices, and unserviceability declarations.',
    standardNotice: TYPICAL_PROCESS_NOTICE,
    initialStatus: 'Reported',
    states: {
      Reported: {
        status: 'Reported',
        label: 'Problem Reported',
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
        description: 'Equipment failure or defect submitted by custodian.',
        isInitial: true,
        isWaitingOnRole: ['Technician', 'Admin'],
        allowedActions: [
          {
            id: 'supervisor_receive',
            label: 'Receive Ticket & Triage',
            icon: 'move_to_inbox',
            targetStatus: 'Received',
            allowedRoles: ['Technician', 'Admin'],
            fieldInputs: [
              { name: 'urgency', label: 'Triage Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'], defaultValue: 'Medium' },
            ],
            notificationRecipientRoles: ['Technician', 'Department staff'],
            nextStepInstruction: 'Work order triaged. Ready for technician job assignment.',
            buttonVariant: 'primary',
          },
        ],
      },
      Received: {
        status: 'Received',
        label: 'Received by Maintenance',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
        description: 'Physical Plant office reviewed ticket and scheduled technician dispatch.',
        isWaitingOnRole: ['Technician', 'Admin'],
        allowedActions: [
          {
            id: 'assign_technician',
            label: 'Dispatch Job Order',
            icon: 'assignment_ind',
            targetStatus: 'Assigned',
            allowedRoles: ['Technician', 'Admin'],
            formProduced: {
              formCode: 'JO',
              formName: 'Job Order',
            },
            fieldInputs: [
              { name: 'assignedTo', label: 'Assigned Technician / Outside Contractor', type: 'text', placeholder: 'Technician Name or Vendor', required: true },
              { name: 'contractorType', label: 'Service Category', type: 'select', options: ['Internal Technician', 'Outside Contractor'], defaultValue: 'Internal Technician' },
              { name: 'expectedDate', label: 'Expected Completion Date', type: 'date', required: true },
            ],
            notificationRecipientRoles: ['Technician', 'Department staff', 'Technician'],
            nextStepInstruction: 'Job Order issued to technician. Item flagged Under Repair.',
            buttonVariant: 'primary',
          },
          {
            id: 'declare_unserviceable_supervisor',
            label: 'Declare Not Repairable (Retire)',
            icon: 'delete_sweep',
            targetStatus: 'Not repairable',
            allowedRoles: ['Technician', 'Admin'],
            requiredFields: ['notRepairableReason'],
            fieldInputs: [
              { name: 'notRepairableReason', label: 'Technical Assessment Findings', type: 'textarea', placeholder: 'Explain why repairs exceed 50% of market value or parts are obsolete...', required: true },
            ],
            notificationRecipientRoles: ['Property/Supply officer', 'Department staff'],
            nextStepInstruction: 'Declared unserviceable. Recommends retirement in W5 Disposal.',
            buttonVariant: 'danger',
          },
        ],
      },
      Assigned: {
        status: 'Assigned',
        label: 'Assigned (Job Order Dispatched)',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
        description: 'Technician assigned. Job Order active.',
        formProduced: {
          formCode: 'JO',
          formName: 'Job Order',
        },
        isWaitingOnRole: ['Technician', 'Technician', 'Admin'],
        allowedActions: [
          {
            id: 'start_repair',
            label: 'Start Diagnostics / Repair',
            icon: 'handyman',
            targetStatus: 'Being repaired',
            allowedRoles: ['Technician', 'Technician', 'Admin'],
            notificationRecipientRoles: ['Department staff'],
            nextStepInstruction: 'Technician commenced physical troubleshooting and repair.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Being repaired': {
        status: 'Being repaired',
        label: 'Being Repaired (Bench Work)',
        badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
        description: 'Active maintenance and parts servicing underway.',
        isWaitingOnRole: ['Technician', 'Admin'],
        allowedActions: [
          {
            id: 'request_parts',
            label: 'Pause for Spare Parts',
            icon: 'pause_circle',
            targetStatus: 'Waiting for parts',
            allowedRoles: ['Technician', 'Admin'],
            fieldInputs: [
              { name: 'partsRequestedReason', label: 'Required Spare Parts / Supplies', type: 'textarea', placeholder: 'Specify power board, hydraulic seal, RAM stick...', required: true },
            ],
            notificationRecipientRoles: ['Property/Supply officer', 'Technician'],
            nextStepInstruction: 'Paused awaiting spare parts delivery from supply.',
            buttonVariant: 'warning',
          },
          {
            id: 'finish_repair',
            label: 'Complete Repair',
            icon: 'task_alt',
            targetStatus: 'Repair completed',
            allowedRoles: ['Technician', 'Technician', 'Admin'],
            requiredFields: ['workDoneNotes', 'actualCost'],
            fieldInputs: [
              { name: 'workDoneNotes', label: 'Service Log / Corrective Actions Done', type: 'textarea', placeholder: 'Detailed technician work summary...', required: true },
              { name: 'actualCost', label: 'Total Repair Expense (PHP)', type: 'number', placeholder: '0.00', required: true },
            ],
            notificationRecipientRoles: ['Department staff', 'Technician'],
            nextStepInstruction: 'Repairs completed! Custodian notified for operational verification.',
            buttonVariant: 'primary',
          },
          {
            id: 'tech_not_repairable',
            label: 'Declare Beyond Economical Repair',
            icon: 'block',
            targetStatus: 'Not repairable',
            allowedRoles: ['Technician', 'Technician', 'Admin'],
            requiredFields: ['notRepairableReason'],
            fieldInputs: [
              { name: 'notRepairableReason', label: 'Defect Diagnosis', type: 'textarea', placeholder: 'Fatal component burnout; replacement parts unavailable...', required: true },
            ],
            notificationRecipientRoles: ['Technician', 'Property/Supply officer'],
            nextStepInstruction: 'Referred to W5 Disposal for condemnation.',
            buttonVariant: 'danger',
          },
        ],
      },
      'Waiting for parts': {
        status: 'Waiting for parts',
        label: 'Waiting for Parts / Procurement',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
        description: 'Bench work paused while requisitioning replacement components.',
        isWaitingOnRole: ['Technician', 'Technician', 'Admin'],
        allowedActions: [
          {
            id: 'resume_repair',
            label: 'Parts Received (Resume Repair)',
            icon: 'play_arrow',
            targetStatus: 'Being repaired',
            allowedRoles: ['Technician', 'Technician', 'Admin'],
            notificationRecipientRoles: ['Department staff'],
            nextStepInstruction: 'Parts on hand. Work resumed.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Repair completed': {
        status: 'Repair completed',
        label: 'Repair Completed (Pending Verification)',
        badgeColor: 'bg-teal-100 text-teal-800 border-teal-300',
        description: 'Technician logged completion; awaiting custodian test in actual work setting.',
        isWaitingOnRole: ['Department staff', 'Admin'],
        allowedActions: [
          {
            id: 'custodian_verify',
            label: 'Verify Operational & Close',
            icon: 'verified',
            targetStatus: 'Done',
            allowedRoles: ['Department staff', 'Admin'],
            notificationRecipientRoles: ['Technician', 'Technician'],
            nextStepInstruction: 'Custodian confirmed operational status. Asset returned to In Use!',
            buttonVariant: 'primary',
          },
          {
            id: 'custodian_reopen',
            label: 'Reopen (Defect Still Present)',
            icon: 'replay',
            targetStatus: 'Reopened',
            allowedRoles: ['Department staff', 'Admin'],
            requiredFields: ['reopenReason'],
            fieldInputs: [
              { name: 'reopenReason', label: 'Unresolved Problem Description', type: 'textarea', placeholder: 'Describe recurring glitch or test failure...', required: true },
            ],
            notificationRecipientRoles: ['Technician', 'Technician'],
            nextStepInstruction: 'Reopened ticket returned to technician queue.',
            buttonVariant: 'warning',
          },
        ],
      },
      Reopened: {
        status: 'Reopened',
        label: 'Reopened by Custodian',
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
        description: 'Custodian verified that defect is not completely resolved.',
        isWaitingOnRole: ['Technician', 'Technician', 'Admin'],
        allowedActions: [
          {
            id: 'reassigned_ticket',
            label: 'Re-assign for Immediate Service',
            icon: 'restart_alt',
            targetStatus: 'Being repaired',
            allowedRoles: ['Technician', 'Technician', 'Admin'],
            notificationRecipientRoles: ['Department staff'],
            nextStepInstruction: 'Re-opened work order actively worked on.',
            buttonVariant: 'primary',
          },
        ],
      },
      Done: {
        status: 'Done',
        label: 'Done (Closed)',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        description: 'Work order successfully verified and resolved.',
        isTerminal: true,
        allowedActions: [],
      },
      'Not repairable': {
        status: 'Not repairable',
        label: 'Not Repairable (Recommended for Retirement)',
        badgeColor: 'bg-red-100 text-red-800 border-red-300',
        description: 'Deemed unserviceable; routed to W5 Disposal Committee.',
        isTerminal: true,
        allowedActions: [],
      },
    },
  },

  // ==========================================
  // W5: RETIRE AN ITEM (Disposal)
  // ==========================================
  w5: {
    id: 'w5',
    code: 'W5',
    name: 'Decommissioning & Disposal (Retirement)',
    shortDesc: 'Inspection of unserviceable equipment (IIRUP), Disposal Committee review, and disposal execution.',
    longDesc: 'Mandated by GAM Section 38 and COA Circular 2020-006. Manages Public Auction, DepEd Donation, E-waste certification, and Condemnation destruction.',
    standardNotice: TYPICAL_PROCESS_NOTICE,
    initialStatus: 'Proposed',
    states: {
      Proposed: {
        status: 'Proposed',
        label: 'Proposed for Decommission',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
        description: 'Flagged for decommissioning due to obsolescence, unrepairability, or loss/damage.',
        isInitial: true,
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'inspect_unserviceable',
            label: 'Technical Inspection & Prepare IIRUP',
            icon: 'fact_check',
            targetStatus: 'Inspected (unserviceable)',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            formProduced: {
              formCode: 'IIRUP',
              formName: 'Inventory and Inspection Report of Unserviceable Property',
            },
            fieldInputs: [
              { name: 'inspectionNotes', label: 'Technical Appraisal Notes', type: 'textarea', placeholder: 'Describe wear, lack of economic utility, physical state...', required: true },
              { name: 'salvageValue', label: 'Estimated Scrap / Salvage Value (PHP)', type: 'number', placeholder: '0.00', required: true },
            ],
            notificationRecipientRoles: ['Property/Supply officer'],
            nextStepInstruction: 'IIRUP drafted. Transmitted to University Disposal Committee.',
            buttonVariant: 'primary',
          },
          {
            id: 'cancel_disposal',
            label: 'Keep in Service (Cancel Proposal)',
            icon: 'cancel',
            targetStatus: 'Returned',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Department staff'],
            nextStepInstruction: 'Decommission proposal withdrawn.',
            buttonVariant: 'secondary',
          },
        ],
      },
      'Inspected (unserviceable)': {
        status: 'Inspected (unserviceable)',
        label: 'Inspected (IIRUP Formed)',
        badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
        description: 'Property inspector confirmed unserviceable condition.',
        formProduced: {
          formCode: 'IIRUP',
          formName: 'Inventory and Inspection Report of Unserviceable Property',
        },
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'submit_to_committee',
            label: 'Submit to Disposal Committee',
            icon: 'groups',
            targetStatus: 'Committee review',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Admin', 'Property/Supply officer', 'Admin'],
            nextStepInstruction: 'Submitted to Disposal & Appraisal Committee for formal evaluation.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Committee review': {
        status: 'Committee review',
        label: 'Disposal Committee Review',
        badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
        description: 'Committee reviewing property condition, minimum appraisal floor, and statutory guidelines.',
        isWaitingOnRole: ['Admin', 'Property/Supply officer', 'Admin', 'Admin'],
        allowedActions: [
          {
            id: 'committee_approve',
            label: 'Committee Endorsement (Clear for Disposal)',
            icon: 'verified',
            targetStatus: 'Approved by authorized official',
            allowedRoles: ['Admin', 'Property/Supply officer', 'Admin', 'Admin'],
            fieldInputs: [
              { name: 'committeeResolutionNo', label: 'Disposal Resolution No.', type: 'text', placeholder: 'e.g. RES-IAC-2026-081', required: true },
            ],
            notificationRecipientRoles: ['Admin', 'Property/Supply officer'],
            nextStepInstruction: 'Committee resolution signed. Awaiting executive sign-off.',
            buttonVariant: 'primary',
          },
          {
            id: 'committee_return',
            label: 'Return to Service (Decline Disposal)',
            icon: 'undo',
            targetStatus: 'Returned',
            allowedRoles: ['Admin', 'Property/Supply officer', 'Admin', 'Admin'],
            requiredFields: ['returnNote'],
            fieldInputs: [
              { name: 'returnNote', label: 'Committee Findings / Alternative Use', type: 'textarea', placeholder: 'Item can be repurposed for student bench training...', required: true },
            ],
            notificationRecipientRoles: ['Property/Supply officer', 'Department staff'],
            nextStepInstruction: 'Disposal rejected. Asset returned to active service.',
            buttonVariant: 'warning',
          },
        ],
      },
      'Approved by authorized official': {
        status: 'Approved by authorized official',
        label: 'Approved by Authorized Official',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
        description: 'University President / Vice President confirmed property condemnation.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'choose_disposal_method',
            label: 'Choose Disposal Method',
            icon: 'sell',
            targetStatus: 'Method chosen',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            fieldInputs: [
              { name: 'method', label: 'Statutory Disposal Method', type: 'select', options: ['Sale', 'Transfer to another office', 'Donation', 'Destruction', 'E-waste or waste material'], required: true },
              { name: 'buyerOrRecipient', label: 'Buyer / Recipient / Accredited Recycler', type: 'text', placeholder: 'e.g. DepEd Negros / GreenCycle E-waste PH' },
              { name: 'proceeds', label: 'Sale Proceeds (PHP, if applicable)', type: 'number', placeholder: '0.00', defaultValue: 0 },
            ],
            notificationRecipientRoles: ['Property/Supply officer', 'Property/Supply officer'],
            nextStepInstruction: 'Disposal method configured. Ready for physical execution.',
            buttonVariant: 'primary',
          },
        ],
      },
      'Method chosen': {
        status: 'Method chosen',
        label: 'Method Chosen',
        badgeColor: 'bg-teal-100 text-teal-800 border-teal-300',
        description: 'Disposal method selected; ready for physical transfer or destruction.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'execute_disposal',
            label: 'Execute Disposal & Drop from Books',
            icon: 'delete_forever',
            targetStatus: 'Executed',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer', 'Admin', 'Department staff'],
            nextStepInstruction: 'Disposal executed! Asset dropped from active ledger and transferred to Retired register.',
            buttonVariant: 'danger',
          },
        ],
      },
      Executed: {
        status: 'Executed',
        label: 'Executed (Retired)',
        badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
        description: 'Decommissioning concluded and audited. Preserved in historical archives.',
        isTerminal: true,
        allowedActions: [],
      },
      Returned: {
        status: 'Returned',
        label: 'Returned to Active Service',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        description: 'Disposal rejected; item retained for classroom or departmental utility.',
        isTerminal: true,
        isExit: true,
        allowedActions: [],
      },
      Cancelled: {
        status: 'Cancelled',
        label: 'Cancelled',
        badgeColor: 'bg-zinc-100 text-zinc-700 border-zinc-300',
        description: 'Disposal action cancelled.',
        isTerminal: true,
        isExit: true,
        allowedActions: [],
      },
    },
  },

  // ==========================================
  // W6: PHYSICAL COUNT AND DATA CHECK
  // ==========================================
  w6: {
    id: 'w6',
    code: 'W6',
    name: 'Physical Count & Inventory Audit',
    shortDesc: 'Annual physical property inventory, count sheet recording, discrepancy triage, and audit reconciliation.',
    longDesc: 'Satisfies COA Circular No. 2020-006 Form 48 inventory count verification. Highlights untallied, relocated, and unassigned property items.',
    standardNotice: TYPICAL_PROCESS_NOTICE,
    initialStatus: 'Planned',
    states: {
      Planned: {
        status: 'Planned',
        label: 'Count Planned',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
        description: 'Annual physical inventory count schedule initialized.',
        isInitial: true,
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'start_counting',
            label: 'Start Physical Field Count',
            icon: 'qr_code_scanner',
            targetStatus: 'Counting',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Admin', 'Department head'],
            nextStepInstruction: 'Field teams scanning property tags across campus buildings and classrooms.',
            buttonVariant: 'primary',
          },
        ],
      },
      Counting: {
        status: 'Counting',
        label: 'Field Counting in Progress',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
        description: 'Audit counters physically tagging and verifying items room by room.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin', 'Admin'],
        allowedActions: [
          {
            id: 'analyze_discrepancies',
            label: 'Compile Discrepancy Findings',
            icon: 'rule',
            targetStatus: 'Discrepancies found',
            allowedRoles: ['Property/Supply officer', 'Admin', 'Admin'],
            notificationRecipientRoles: ['Property/Supply officer', 'Department head'],
            nextStepInstruction: 'Discrepancy registry compiled. Reviewing missing items and unrecorded relocations.',
            buttonVariant: 'warning',
          },
        ],
      },
      'Discrepancies found': {
        status: 'Discrepancies found',
        label: 'Discrepancies Found',
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
        description: 'Audit identified missing property, duplicate serials, or unassigned room codes.',
        isWaitingOnRole: ['Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'resolve_discrepancies',
            label: 'Resolve All Findings',
            icon: 'task_alt',
            targetStatus: 'Resolved',
            allowedRoles: ['Property/Supply officer', 'Admin'],
            notificationRecipientRoles: ['Admin', 'Property/Supply officer'],
            nextStepInstruction: 'All discrepancy notes rectified in property ledger.',
            buttonVariant: 'primary',
          },
        ],
      },
      Resolved: {
        status: 'Resolved',
        label: 'Discrepancies Resolved',
        badgeColor: 'bg-teal-100 text-teal-800 border-teal-300',
        description: 'All field audit differences reconciled against university master records.',
        isWaitingOnRole: ['Admin', 'Property/Supply officer', 'Admin'],
        allowedActions: [
          {
            id: 'generate_final_report',
            label: 'Generate Official COA Audit Report',
            icon: 'print',
            targetStatus: 'Report ready',
            allowedRoles: ['Admin', 'Property/Supply officer', 'Admin'],
            formProduced: {
              formCode: 'PCR',
              formName: 'Physical Count Report',
            },
            notificationRecipientRoles: ['Admin', 'Property/Supply officer'],
            nextStepInstruction: 'Physical Count Report ready for submission to Commission on Audit (COA).',
            buttonVariant: 'primary',
          },
        ],
      },
      'Report ready': {
        status: 'Report ready',
        label: 'Report Ready (COA Form 48)',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        description: 'Complete physical count documentation finalized for external state auditors.',
        isTerminal: true,
        formProduced: {
          formCode: 'PCR',
          formName: 'Physical Count Report',
        },
        allowedActions: [],
      },
    },
  },

  // ==========================================
  // W7: IT RESOURCES
  // ==========================================
  w7: {
    id: 'w7',
    code: 'W7',
    name: 'IT Resources & Software Governance',
    shortDesc: 'Computing infrastructure specs, software license expiry tracking, and annual IT expenditure analytics.',
    longDesc: 'Guarantees all IT equipment possesses full hardware specifications before issuance, tracks expiring software licenses, and tallies campus spending.',
    standardNotice: TYPICAL_PROCESS_NOTICE,
    initialStatus: 'Active',
    states: {
      Active: {
        status: 'Active',
        label: 'IT Fleet Active',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        description: 'Hardware fleet, software subscriptions, and campus internet links actively monitored.',
        isInitial: true,
        allowedActions: [],
      },
    },
  },

  // ==========================================
  // W8: PLANNING HELP
  // ==========================================
  w8: {
    id: 'w8',
    code: 'W8',
    name: 'Planning Help & Replacement Forecast',
    shortDesc: 'Predictive replacement recommendations, Annual Procurement Plan (APP) budgeting, and Build vs Buy scoring.',
    longDesc: 'Identifies aging and repeatedly broken assets, converts replacement lists into W1 requisitions, and scores software architecture investments.',
    standardNotice: TYPICAL_PROCESS_NOTICE,
    initialStatus: 'Active',
    states: {
      Active: {
        status: 'Active',
        label: 'Planning Model Active',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        description: 'Replacement forecasting engine and procurement planner operating.',
        isInitial: true,
        allowedActions: [],
      },
    },
  },
};

// Helper methods for screens
export function getWorkflow(workflowId: string): WorkflowDefinition | undefined {
  return WORKFLOWS[workflowId.toLowerCase()];
}

export function getAllowedActions(
  workflowId: string,
  currentStatus: string,
  userRole: UserRole
): WorkflowAction[] {
  const wf = getWorkflow(workflowId);
  if (!wf) return [];

  const state = wf.states[currentStatus];
  if (!state) return [];

  // Super-admin has access to test any action
  return state.allowedActions.filter(action => {
    if (userRole === 'Admin') return true;
    return action.allowedRoles.includes(userRole);
  });
}

export function canRolePerform(
  workflowId: string,
  currentStatus: string,
  actionId: string,
  userRole: UserRole
): boolean {
  const allowed = getAllowedActions(workflowId, currentStatus, userRole);
  return allowed.some(a => a.id === actionId);
}

export function getWorkflowStepMeta(workflowId: string, status: string): WorkflowState | undefined {
  const wf = getWorkflow(workflowId);
  return wf?.states[status];
}
