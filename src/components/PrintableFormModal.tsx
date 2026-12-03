import React from 'react';
import { ChmsuSeal } from './ChmsuSeal';
import { AssetQrCode } from './AssetQrCode';
import { formatCurrency } from '../utils/calculations';

export interface PrintableFormData {
  formType: 'PR' | 'IAR' | 'PAR' | 'ICS' | 'JO' | 'PTR' | 'IIRUP' | 'RLSDDP' | 'PCR';
  referenceNo: string;
  title?: string;
  date?: string;
  entityName?: string;
  campus?: string;
  department?: string;
  fundCluster?: string;
  qrCodeValue?: string;
  assetId?: string;
  items?: any[];
  signatories?: {
    roleTitle: string;
    name: string;
    designation: string;
    dateSigned?: string;
  }[];
  customData?: Record<string, any>;
}

interface PrintableFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: PrintableFormData | null;
  onOpenQrTag?: (assetId: string) => void;
}

export const PrintableFormModal: React.FC<PrintableFormModalProps> = ({ isOpen, onClose, data, onOpenQrTag }) => {
  if (!isOpen || !data) return null;

  const handlePrint = () => {
    window.print();
  };

  const formMeta = {
    PR: {
      code: 'Appendix 60',
      title: 'PURCHASE REQUEST',
      subtitle: 'Republic of the Philippines • Carlos Hilado Memorial State University',
    },
    IAR: {
      code: 'Appendix 62',
      title: 'INSPECTION AND ACCEPTANCE REPORT',
      subtitle: 'Government Accounting Manual for SUCs • Physical Asset Gate',
    },
    PAR: {
      code: 'Appendix 71',
      title: 'PROPERTY ACKNOWLEDGMENT RECEIPT (PAR)',
      subtitle: 'Capital Assets (Acquisition Value ≥ PHP 50,000.00)',
    },
    ICS: {
      code: 'Appendix 59',
      title: 'INVENTORY CUSTODIAN SLIP (ICS)',
      subtitle: 'Semi-Expendable Property (Acquisition Value < PHP 50,000.00)',
    },
    JO: {
      code: 'CHMSU-PPMO-04',
      title: 'MAINTENANCE & REPAIR JOB ORDER',
      subtitle: 'Physical Plant and Maintenance Office Work Ticket',
    },
    PTR: {
      code: 'Appendix 76',
      title: 'PROPERTY TRANSFER REPORT (PTR)',
      subtitle: 'Official Custodianship Handover and Inter-Building Relocation',
    },
    IIRUP: {
      code: 'Appendix 74',
      title: 'INVENTORY AND INSPECTION REPORT OF UNSERVICEABLE PROPERTY (IIRUP)',
      subtitle: 'Statutory Decommissioning and Disposal Register (GAM Sec. 38)',
    },
    RLSDDP: {
      code: 'COA Form 2020-006',
      title: 'REPORT OF LOST, STOLEN, DAMAGED OR DESTROYED PROPERTY (RLSDDP)',
      subtitle: 'Institutional Property Relief and Audit Investigation Record',
    },
    PCR: {
      code: 'COA Form 48',
      title: 'REPORT ON THE PHYSICAL COUNT OF PROPERTY, PLANT AND EQUIPMENT',
      subtitle: 'Annual Physical Inventory Audit Reconciliation Form',
    },
  }[data.formType] || { code: 'FORM', title: 'OFFICIAL DOCUMENT', subtitle: 'CHMSU System' };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 z-50 overflow-y-auto">
      <div className="bg-white border border-[#e2e8f0] rounded-lg max-w-4xl w-full shadow-2xl flex flex-col my-auto max-h-[95vh] text-[#161c26]">
        {/* Modal Controls Bar */}
        <div className="px-6 py-3.5 bg-[#f8fafc] border-b border-[#e2e8f0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#007528] bg-[#eaf5ee] px-2 py-0.5 rounded border border-[#007528]/20">
              Printable State Document
            </span>
            <span className="text-xs text-[#5b6472] font-mono">Ref: {data.referenceNo}</span>
          </div>

          <div className="flex items-center gap-2">
            {data.assetId && onOpenQrTag && (
              <button
                onClick={() => onOpenQrTag(data.assetId!)}
                className="px-3 py-1.5 bg-white border border-[#007528] text-[#007528] hover:bg-[#eaf5ee] text-xs font-bold rounded flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Open standalone printable QR property tag sticker"
              >
                <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
                Print QR Sticker
              </button>
            )}
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <span className="material-symbols-outlined text-[16px]">print</span>
              Print Document
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-[#5b6472] hover:text-[#161c26] hover:bg-[#e2e8f0] rounded transition-colors cursor-pointer"
              title="Close modal"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Form Body - Authentic Paper Style */}
        <div className="p-6 sm:p-10 overflow-y-auto space-y-6 text-xs font-sans print:p-0">
          {/* Required Marker: Sample form - not official */}
          <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2 rounded text-center text-xs font-semibold flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-amber-700">info</span>
            <span>Sample form - not official • Typical process - to be confirmed with CHMSU offices</span>
          </div>

          {/* Official Letterhead */}
          <div className="text-center border-b-2 border-[#161c26] pb-4 space-y-1">
            <div className="flex items-center justify-center gap-3">
              <ChmsuSeal size={56} />
              <div className="text-left">
                <div className="text-[11px] uppercase tracking-widest text-[#5b6472]">Republic of the Philippines</div>
                <div className="font-serif font-bold text-base sm:text-lg text-[#007528] uppercase tracking-wider leading-tight">
                  Carlos Hilado Memorial State University
                </div>
                <div className="text-[11px] text-[#5b6472]">
                  Mabini Street, Talisay City, Negros Occidental, Philippines 6115
                </div>
              </div>
            </div>

            <div className="pt-3">
              <span className="text-[10px] font-mono text-[#5b6472] float-right">{formMeta.code}</span>
              <h2 className="text-base sm:text-lg font-black tracking-wide uppercase text-[#161c26]">
                {formMeta.title}
              </h2>
              <p className="text-[11px] text-[#5b6472]">{formMeta.subtitle}</p>
            </div>
          </div>

          {/* Metadata Grid + Auto-Generated Asset QR Code */}
          <div className="flex flex-col sm:flex-row items-stretch gap-3 bg-[#f8fafc] p-3 border border-[#e2e8f0] rounded text-[11px]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1 items-center">
              <div>
                <span className="text-[#5b6472] block uppercase text-[10px] font-bold">Document Number</span>
                <span className="font-mono font-bold text-[#007528] text-xs">{data.referenceNo}</span>
              </div>
              <div>
                <span className="text-[#5b6472] block uppercase text-[10px] font-bold">Campus / Location</span>
                <span className="font-semibold text-[#161c26]">{data.campus || 'Talisay Campus'}</span>
              </div>
              <div>
                <span className="text-[#5b6472] block uppercase text-[10px] font-bold">Originating Office</span>
                <span className="font-semibold text-[#161c26]">{data.department || 'Property & Supply Office'}</span>
              </div>
              <div>
                <span className="text-[#5b6472] block uppercase text-[10px] font-bold">As-of Date</span>
                <span className="font-semibold text-[#161c26] font-mono">{data.date || '2026-10-26'}</span>
              </div>
            </div>
            {data.qrCodeValue && (
              <div className="flex items-center gap-2.5 pl-3 sm:border-l border-[#e2e8f0] shrink-0">
                <AssetQrCode value={data.qrCodeValue} size={64} alt={`QR Tag for ${data.referenceNo}`} />
                <div className="text-[10px] leading-tight">
                  <div className="font-bold text-[#007528] uppercase tracking-wider">Auto-Generated QR</div>
                  <div className="font-mono font-bold text-[#161c26] mt-0.5">{data.referenceNo}</div>
                  <div className="text-[#5b6472]">Scan to verify asset</div>
                </div>
              </div>
            )}
          </div>

          {/* SPECIFIC FORM CONTENT BY TYPE */}

          {/* 1. PURCHASE REQUEST (PR) */}
          {data.formType === 'PR' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center text-[11px]">
                <div>Fund Cluster: <strong className="font-mono">{data.fundCluster || '01 - Regular Agency Fund (GAA)'}</strong></div>
                <div>Purpose: <strong>{data.customData?.purpose || 'Instructional Equipment for Talisay Campus'}</strong></div>
              </div>
              <div className="border border-[#161c26] rounded overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#f1f5f9] border-b border-[#161c26]">
                    <tr className="text-[10px] font-bold uppercase text-[#161c26]">
                      <th className="p-2 border-r border-[#161c26]">Item No.</th>
                      <th className="p-2 border-r border-[#161c26]">Unit</th>
                      <th className="p-2 border-r border-[#161c26]">Item Description</th>
                      <th className="p-2 border-r border-[#161c26] text-center">Qty</th>
                      <th className="p-2 border-r border-[#161c26] text-right">Estimated Unit Cost</th>
                      <th className="p-2 text-right">Estimated Total Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {(data.items || [data.customData?.item]).map((item: any, idx: number) => (
                      <tr key={idx}>
                        <td className="p-2 border-r border-[#161c26] font-mono">{idx + 1}</td>
                        <td className="p-2 border-r border-[#161c26]">unit</td>
                        <td className="p-2 border-r border-[#161c26] font-medium">{item?.name || item?.itemName || 'Office/Academic Equipment'}</td>
                        <td className="p-2 border-r border-[#161c26] text-center font-bold">{item?.quantity || 1}</td>
                        <td className="p-2 border-r border-[#161c26] text-right font-mono">{formatCurrency(item?.unitCost || item?.estimatedCost || 28000)}</td>
                        <td className="p-2 text-right font-mono font-bold">{formatCurrency((item?.quantity || 1) * (item?.unitCost || item?.estimatedCost || 28000))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. INSPECTION AND ACCEPTANCE REPORT (IAR) */}
          {data.formType === 'IAR' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-[11px] p-2 bg-[#f8fafc] border border-[#e2e8f0] rounded">
                <div>Supplier: <strong>{data.customData?.supplier || 'Columbia Computer Center Bacolod'}</strong></div>
                <div>PO No. & Date: <strong className="font-mono">{data.customData?.poNumber || 'PO-2026-0814'} (2026-10-14)</strong></div>
                <div>Invoice / Delivery Receipt No.: <strong className="font-mono">{data.customData?.invoiceNo || 'DR-88912-B'}</strong></div>
                <div>Procurement Mode: <strong>{data.customData?.procurementMode || 'Small Value Procurement'}</strong></div>
              </div>
              <div className="grid grid-cols-2 gap-4 border border-[#161c26] p-3 rounded">
                <div className="border-r border-[#161c26] pr-3 space-y-2">
                  <span className="font-bold uppercase text-[11px] text-[#007528] block">INSPECTION REPORT</span>
                  <p className="text-[11px] leading-relaxed">
                    Date Inspected: <strong>2026-10-26</strong><br />
                    [x] Inspected, verified, and found in order as to quantity and technical specifications.<br />
                    [x] Hardware power-on test successfully executed.
                  </p>
                </div>
                <div className="pl-2 space-y-2">
                  <span className="font-bold uppercase text-[11px] text-[#007528] block">ACCEPTANCE REPORT</span>
                  <p className="text-[11px] leading-relaxed">
                    Date Received: <strong>2026-10-26</strong><br />
                    [x] Complete delivery accepted into warehouse custody.<br />
                    [ ] Partial delivery (explain in remarks).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 3. PAR & ICS (ACCOUNTABILITY RECEIPT) */}
          {(data.formType === 'PAR' || data.formType === 'ICS') && (
            <div className="space-y-4">
              <div className="p-3 bg-[#f8fafc] border border-[#e2e8f0] rounded text-xs space-y-1">
                <div>Accountable Employee (Custodian): <strong>{data.customData?.custodian || 'Engr. Danielle Santos'}</strong></div>
                <div>Designation: <strong>{data.customData?.designation || 'Instructor / Laboratory Custodian'}</strong></div>
                <div>Campus Room Assignment: <strong>{data.customData?.room || 'Engineering Complex Rm 101'}</strong></div>
              </div>

              <div className="border border-[#161c26] rounded overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#f1f5f9] border-b border-[#161c26]">
                    <tr className="text-[10px] font-bold uppercase text-[#161c26]">
                      <th className="p-2 border-r border-[#161c26]">Property No.</th>
                      <th className="p-2 border-r border-[#161c26]">Description & Serial</th>
                      <th className="p-2 border-r border-[#161c26]">Acquisition Date</th>
                      <th className="p-2 border-r border-[#161c26] text-right">Cost (PHP)</th>
                      <th className="p-2 text-center">Life (Yrs)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2 border-r border-[#161c26] font-mono font-bold text-[#007528]">{data.customData?.assetNo || 'FA-2026-00001'}</td>
                      <td className="p-2 border-r border-[#161c26]">
                        <span className="font-bold">{data.customData?.name || 'Lenovo ThinkCentre Neo 50s'}</span>
                        <div className="text-[10px] text-[#5b6472] font-mono">SN: {data.customData?.serialNo || 'SN-IT-2026-9912'}</div>
                      </td>
                      <td className="p-2 border-r border-[#161c26] font-mono">{data.customData?.acquisitionDate || '2026-10-26'}</td>
                      <td className="p-2 border-r border-[#161c26] text-right font-mono font-bold">{formatCurrency(data.customData?.cost || 52000)}</td>
                      <td className="p-2 text-center font-bold">{data.customData?.usefulLifeYears || 5} yrs</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. JOB ORDER (JO) */}
          {data.formType === 'JO' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 p-3 bg-[#f8fafc] border border-[#e2e8f0] rounded text-xs">
                <div>Work Order No.: <strong className="font-mono text-[#007528]">{data.referenceNo}</strong></div>
                <div>Equipment: <strong>{data.customData?.assetName || 'Dell OptiPlex 7000 Workstation'}</strong></div>
                <div>Asset Tag: <strong className="font-mono">{data.customData?.assetNo || 'FA-2023-0104'}</strong></div>
                <div>Location: <strong>{data.customData?.location || 'Engineering Complex Rm 204'}</strong></div>
                <div>Assigned Technician: <strong>{data.customData?.assignedTo || 'Tech J. Dela Cruz'}</strong></div>
                <div>Service Category: <strong>{data.customData?.contractorType || 'Internal Technician'}</strong></div>
              </div>
              <div className="border border-[#161c26] p-3 rounded space-y-2">
                <span className="font-bold uppercase text-[11px] text-[#007528]">WORK TO BE PERFORMED / TECHNICAL FINDINGS</span>
                <p className="text-xs">{data.customData?.issue || 'Motherboard power rail inspection, CMOS battery replacement, and OS re-installation.'}</p>
                <div className="pt-2 border-t border-[#e2e8f0] flex justify-between text-xs">
                  <span>Estimated Cost: <strong>{formatCurrency(data.customData?.estimatedCost || 1500)}</strong></span>
                  <span>Target Date: <strong className="font-mono">{data.customData?.expectedDate || '2026-10-30'}</strong></span>
                </div>
              </div>
            </div>
          )}

          {/* 5. PROPERTY TRANSFER REPORT (PTR) */}
          {data.formType === 'PTR' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 border border-[#161c26] p-3 rounded text-xs">
                <div>
                  <span className="font-bold text-[#007528] uppercase text-[11px] block">FROM (ORIGINATING)</span>
                  <p>Custodian: <strong>{data.customData?.fromCustodian || 'Prof. Maria Sison'}</strong></p>
                  <p>Location: <strong>{data.customData?.fromBuilding || 'Administration'} - {data.customData?.fromRoom || 'Rm 302'}</strong></p>
                </div>
                <div>
                  <span className="font-bold text-[#007528] uppercase text-[11px] block">TO (RECEIVING)</span>
                  <p>Custodian: <strong>{data.customData?.toCustodian || 'Engr. Danielle Santos'}</strong></p>
                  <p>Location: <strong>{data.customData?.toBuilding || 'Engineering Complex'} - {data.customData?.toRoom || 'Rm 101'}</strong></p>
                </div>
              </div>
              <div className="p-3 bg-[#f8fafc] border border-[#e2e8f0] rounded text-xs">
                Reason for Transfer: <strong>{data.customData?.reason || 'Reassignment to new laboratory head for 2nd Semester academic curriculum.'}</strong>
              </div>
            </div>
          )}

          {/* 6. IIRUP (DISPOSAL) */}
          {data.formType === 'IIRUP' && (
            <div className="space-y-4">
              <div className="border border-[#161c26] rounded overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#f1f5f9] border-b border-[#161c26]">
                    <tr className="text-[10px] font-bold uppercase text-[#161c26]">
                      <th className="p-2 border-r border-[#161c26]">Property No.</th>
                      <th className="p-2 border-r border-[#161c26]">Description</th>
                      <th className="p-2 border-r border-[#161c26] text-right">Orig. Cost</th>
                      <th className="p-2 border-r border-[#161c26] text-right">Carrying Book Value</th>
                      <th className="p-2 border-r border-[#161c26] text-right">Appraisal Scrap</th>
                      <th className="p-2 text-center">Disposal Method</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2 border-r border-[#161c26] font-mono font-bold text-[#007528]">{data.customData?.assetNo || 'FA-2020-0012'}</td>
                      <td className="p-2 border-r border-[#161c26] font-medium">{data.customData?.name || 'Toyota HiAce Commuter Van (SGS-482)'}</td>
                      <td className="p-2 border-r border-[#161c26] text-right font-mono">{formatCurrency(data.customData?.cost || 1200000)}</td>
                      <td className="p-2 border-r border-[#161c26] text-right font-mono">{formatCurrency(data.customData?.bookValue || 60000)}</td>
                      <td className="p-2 border-r border-[#161c26] text-right font-mono font-bold text-[#007528]">{formatCurrency(data.customData?.salvageValue || 60000)}</td>
                      <td className="p-2 text-center font-bold">{data.customData?.method || 'Public Auction (Sale)'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="p-3 bg-[#f8fafc] border border-[#e2e8f0] rounded text-xs">
                Appraisal Findings: <strong>{data.customData?.inspectionNotes || 'Unserviceable engine block and transmission wear exceeding economic restoration cost.'}</strong>
              </div>
            </div>
          )}

          {/* 7. RLSDDP (LOSS OR DAMAGE) */}
          {data.formType === 'RLSDDP' && (
            <div className="space-y-4">
              <div className="p-3 bg-red-50 border border-red-200 rounded text-xs space-y-1">
                <span className="font-bold text-red-900 uppercase">INCIDENT NOTIFICATION DETAILS</span>
                <div>Incident Classification: <strong className="text-red-700">{data.customData?.incidentType || 'Lost / Stolen'}</strong></div>
                <div>Reported Property: <strong>{data.customData?.assetName || 'Lenovo ThinkPad X1 Carbon'} ({data.customData?.assetNo || 'FA-2023-0881'})</strong></div>
                <div>Circumstances: <em>{data.customData?.circumstances || 'Reported stolen during campus library break-in over the weekend. Police blotter attached.'}</em></div>
              </div>
            </div>
          )}

          {/* 8. PHYSICAL COUNT REPORT (PCR) */}
          {data.formType === 'PCR' && (
            <div className="space-y-4">
              <div className="p-3 bg-[#f8fafc] border border-[#e2e8f0] rounded text-xs">
                <span className="font-bold uppercase text-[#007528] block mb-1">ANNUAL AUDIT VERIFICATION SUMMARY</span>
                <p>This certifies that the undersigned Property Inventory Committee has completed the comprehensive physical count of institutional assets across the Talisay campus.</p>
              </div>
            </div>
          )}

          {/* Standard Signatures Section */}
          <div className="pt-6 border-t-2 border-[#161c26] grid grid-cols-2 sm:grid-cols-3 gap-6 text-center text-xs">
            <div className="space-y-8">
              <div className="text-[10px] font-bold uppercase text-[#5b6472]">Requested / Accountable Custodian:</div>
              <div>
                <div className="font-bold border-b border-[#161c26] pb-1 inline-block min-w-[160px]">
                  {data.signatories?.[0]?.name || data.customData?.custodian || 'Engr. Danielle Santos'}
                </div>
                <div className="text-[10px] text-[#5b6472]">Faculty / Unit Custodian</div>
              </div>
            </div>

            <div className="space-y-8">
              <div className="text-[10px] font-bold uppercase text-[#5b6472]">Verified / Inspected By:</div>
              <div>
                <div className="font-bold border-b border-[#161c26] pb-1 inline-block min-w-[160px]">
                  {data.signatories?.[1]?.name || 'Mr. Roland Alcantara'}
                </div>
                <div className="text-[10px] text-[#5b6472]">Property & Supply Officer</div>
              </div>
            </div>

            <div className="space-y-8 col-span-2 sm:col-span-1">
              <div className="text-[10px] font-bold uppercase text-[#5b6472]">Approved By Authorized Official:</div>
              <div>
                <div className="font-bold border-b border-[#161c26] pb-1 inline-block min-w-[160px]">
                  {data.signatories?.[2]?.name || 'Dr. Norberto Mangunlay'}
                </div>
                <div className="text-[10px] text-[#5b6472]">University President / Campus Director</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
