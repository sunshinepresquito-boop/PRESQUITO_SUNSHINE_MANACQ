import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ProcurementOrder, CampusName } from '../types';
import { getAllowedActions, TYPICAL_PROCESS_NOTICE, WorkflowAction } from '../config/workflows';
import { formatCurrency, PROTOTYPE_TODAY_STR } from '../utils/calculations';
import { AssetQrCode } from '../components/AssetQrCode';
import { buildAssetQrPayload, getAssetQrPayload } from '../utils/qrHelper';

export const BuyingReceivingScreen: React.FC = () => {
  const {
    procurementOrders,
    assets,
    settings,
    currentRole,
    setActiveScreen,
    setSelectedAssetId,
    showToast,
    executeWorkflowTransition,
    openPrintableForm,
    openQrTagModal,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'all' | 'procurement' | 'inspection' | 'completed'>('all');
  const [selectedPo, setSelectedPo] = useState<ProcurementOrder | null>(null);

  // Workflow Action Input Modal
  const [pendingAction, setPendingAction] = useState<{
    recordId: string;
    action: WorkflowAction;
    recordTitle: string;
  } | null>(null);
  const [actionInputValues, setActionInputValues] = useState<Record<string, any>>({});

  // Intake Recording Modal (W2: Accepted -> Recorded as asset)
  const [intakePo, setIntakePo] = useState<ProcurementOrder | null>(null);
  const [intakeSerialNo, setIntakeSerialNo] = useState('');
  const [intakeCampus, setIntakeCampus] = useState<CampusName>('Talisay');
  const [intakeBuilding, setIntakeBuilding] = useState('Engineering Complex & Technology Hub');
  const [intakeRoom, setIntakeRoom] = useState('Room 101');
  const [intakeCustodian, setIntakeCustodian] = useState('Dr. Angela Gomez');
  const [intakeUsefulLife, setIntakeUsefulLife] = useState(5);
  // IT specs
  const [intakeProcessor, setIntakeProcessor] = useState('Intel Core i7-13700 (16-Core)');
  const [intakeRam, setIntakeRam] = useState('16GB DDR5 4800MHz');
  const [intakeStorage, setIntakeStorage] = useState('512GB NVMe M.2 SSD');
  const [intakeOs, setIntakeOs] = useState('Windows 11 Pro Edu');
  const [intakeNetwork, setIntakeNetwork] = useState('CHMSU-ENTERPRISE-SECURE');

  // Filter orders
  const filteredOrders = procurementOrders.filter(po => {
    if (activeTab === 'procurement') {
      return ['Purchase request approved', 'Procurement in progress', 'Purchase order issued', 'Waiting for delivery', 'To buy'].includes(po.status);
    }
    if (activeTab === 'inspection') {
      return ['Delivered', 'Under inspection', 'Accepted', 'Rejected, returned to supplier'].includes(po.status);
    }
    if (activeTab === 'completed') {
      return ['Recorded as asset', 'Issued to custodian', 'Received'].includes(po.status);
    }
    return true;
  });

  const handleTriggerAction = (recordId: string, action: WorkflowAction, po: ProcurementOrder) => {
    // Special case for record_as_asset: open the full Asset Recording Modal
    if (action.id === 'record_as_asset') {
      setIntakePo(po);
      setIntakeCampus(po.campus);
      setIntakeSerialNo(`SN-${po.category.slice(0, 2).toUpperCase()}-2026-${Math.floor(1000 + Math.random() * 9000)}`);
      setIntakeUsefulLife(po.category === 'Furniture and Fixtures' || po.category === 'Vehicles' ? 10 : po.category === 'Laboratory Equipment' ? 8 : 5);
      return;
    }

    if (action.fieldInputs && action.fieldInputs.length > 0) {
      setPendingAction({ recordId, action, recordTitle: po.itemDescription });
      const initialVals: Record<string, any> = {};
      action.fieldInputs.forEach(f => {
        initialVals[f.name] = f.defaultValue || '';
      });
      setActionInputValues(initialVals);
    } else {
      executeWorkflowTransition('w2', recordId, action.id);
    }
  };

  const handleConfirmActionModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAction) return;

    if (pendingAction.action.fieldInputs) {
      for (const field of pendingAction.action.fieldInputs) {
        if (field.required && !actionInputValues[field.name]?.toString().trim()) {
          showToast(`Please enter ${field.label}.`, 'warning');
          return;
        }
      }
    }

    executeWorkflowTransition('w2', pendingAction.recordId, pendingAction.action.id, actionInputValues);
    setPendingAction(null);
  };

  const handleConfirmIntake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intakePo) return;

    // Duplicate serial check
    const duplicate = assets.find(a => a.serialNo?.trim().toLowerCase() === intakeSerialNo.trim().toLowerCase());
    if (duplicate) {
      showToast(`Duplicate serial number detected: "${intakeSerialNo}" is already registered to ${duplicate.assetNo} (${duplicate.name}).`, 'error');
      return;
    }

    executeWorkflowTransition('w2', intakePo.id, 'record_as_asset', {
      serialNo: intakeSerialNo,
      campus: intakeCampus,
      building: intakeBuilding,
      room: intakeRoom,
      custodian: intakeCustodian,
      usefulLifeYears: intakeUsefulLife,
      processor: intakeProcessor,
      ram: intakeRam,
      storage: intakeStorage,
      os: intakeOs,
      network: intakeNetwork,
    });

    setIntakePo(null);
  };

  const handleOpenPrintIAR = (po: ProcurementOrder) => {
    openPrintableForm({
      formType: 'IAR',
      referenceNo: po.iarNumber || `IAR-2026-${po.id.slice(-4)}`,
      title: 'INSPECTION AND ACCEPTANCE REPORT (Appendix 62)',
      date: po.deliveryDate || PROTOTYPE_TODAY_STR,
      campus: po.campus,
      department: po.department,
      items: [
        {
          itemNo: 1,
          unit: 'unit',
          description: po.itemDescription,
          quantity: po.quantity,
          unitCost: po.unitCost,
          totalCost: po.totalCost,
        },
      ],
      signatories: [
        { roleTitle: 'Inspection Officer / Committee', name: po.inspectorName || 'Engr. Danielle Santos', designation: 'Inspection Committee' },
        { roleTitle: 'Property / Supply Officer', name: 'Property Officer Ramon Lopez', designation: 'Supply Office' },
      ],
    });
  };

  const handleOpenPrintPARorICS = (po: ProcurementOrder) => {
    const isPPE = po.totalCost >= (settings.ppeThreshold || 50000);
    const formCode = isPPE ? 'PAR' : 'ICS';
    const linkedAsset = po.recordedAssetId ? assets.find(a => a.id === po.recordedAssetId) : undefined;
    openPrintableForm({
      formType: formCode as any,
      referenceNo: po.recordedAssetNo || po.poNumber,
      title: isPPE ? 'PROPERTY ACKNOWLEDGMENT RECEIPT (Appendix 71)' : 'INVENTORY CUSTODIAN SLIP (Appendix 59)',
      date: po.deliveryDate || PROTOTYPE_TODAY_STR,
      campus: po.campus,
      department: po.department,
      qrCodeValue: linkedAsset ? getAssetQrPayload(linkedAsset) : undefined,
      assetId: linkedAsset?.id,
      items: [
        {
          itemNo: 1,
          quantity: po.quantity,
          unit: 'unit',
          description: po.itemDescription,
          propertyNo: po.recordedAssetNo || 'PENDING-TAG',
          dateAcquired: po.deliveryDate || PROTOTYPE_TODAY_STR,
          amount: po.totalCost,
        },
      ],
      signatories: [
        { roleTitle: 'Received from (Supply Officer)', name: 'Property Officer Ramon Lopez', designation: 'Property & Supply Office' },
        { roleTitle: 'Received by (Accountable Custodian)', name: linkedAsset?.custodian || 'Accountable Personnel', designation: po.department },
      ],
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#e2e8f0] p-6 rounded shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#161c26] tracking-tight">
              Buying & Receiving (Acquisition Pipeline)
            </h1>
            <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-xs font-semibold rounded">
              Workflow W2
            </span>
          </div>
          <p className="text-xs text-[#5b6472] mt-1">
            Governs Purchase Orders, physical delivery, inspection gate (IAR), asset tagging (PAR/ICS), and custodian issuance.
          </p>
        </div>

        <button
          onClick={() => setActiveScreen('all-assets')}
          className="px-4 py-2 bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#161c26] text-xs font-semibold rounded flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]">inventory_2</span>
          View All Assets Ledger
        </button>
      </div>

      {/* Typical Process & Consumables Disclaimer */}
      <div className="bg-[#f0f9f3] border border-[#c3e6cb] p-3.5 rounded flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#007528]">
        <div className="flex items-center gap-2 font-medium">
          <span className="material-symbols-outlined text-base">verified</span>
          <span>
            <strong>{TYPICAL_PROCESS_NOTICE}.</strong> Note: Supplies and consumables are issued directly through W1 and are <strong>NOT</strong> added to the permanent asset register.
          </span>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-[#c3e6cb]">
          Capital Threshold: {formatCurrency(settings.ppeThreshold || 50000)}
        </span>
      </div>

      {/* Orders Filter Tabs */}
      <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-6 border-b border-[#D9DEE7] pb-3 text-xs">
          <button
            onClick={() => setActiveTab('all')}
            className={`font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'all'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            All Intake Orders
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#eaf5ee] text-[#007528]">
              {procurementOrders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('procurement')}
            className={`font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'procurement'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            Procurement & In-Transit
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700">
              {procurementOrders.filter(p => ['Purchase request approved', 'Procurement in progress', 'Purchase order issued', 'Waiting for delivery', 'To buy'].includes(p.status)).length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('inspection')}
            className={`font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'inspection'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            Inspection Gate (IAR)
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
              {procurementOrders.filter(p => ['Delivered', 'Under inspection', 'Accepted', 'Rejected, returned to supplier'].includes(p.status)).length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('completed')}
            className={`font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'completed'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            Recorded in Register & Issued
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
              {procurementOrders.filter(p => ['Recorded as asset', 'Issued to custodian', 'Received'].includes(p.status)).length}
            </span>
          </button>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                <th className="py-2.5 px-4">PO / Intake Ref</th>
                <th className="py-2.5 px-4">Item & Supplier</th>
                <th className="py-2.5 px-4">Financials & Classification</th>
                <th className="py-2.5 px-4">Destination Unit</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Allowed Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9DEE7] bg-white">
              {filteredOrders.map(po => {
                const allowedActions = getAllowedActions('w2', po.status, currentRole);
                const isCapital = po.totalCost >= (settings.ppeThreshold || 50000);

                return (
                  <tr key={po.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#007528]">
                      <div>{po.poNumber}</div>
                      {po.iarNumber && <div className="text-[10px] text-[#5b6472] font-normal">IAR: {po.iarNumber}</div>}
                    </td>

                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#161c26]">{po.itemDescription}</p>
                      <p className="text-[#5B6472] text-[11px]">
                        Supplier: <strong className="text-[#161c26]">{po.supplier}</strong>
                        {po.procurementMode && ` • ${po.procurementMode}`}
                      </p>
                      {po.rejectionReason && (
                        <p className="text-[11px] text-red-700 bg-red-50 p-1 rounded mt-1 border border-red-200">
                          <strong>Inspection Defect:</strong> {po.rejectionReason}
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-semibold text-[#161c26]">{formatCurrency(po.totalCost)}</p>
                      <span className={`inline-block px-1.5 py-0.5 text-[10px] font-bold rounded mt-0.5 border ${
                        isCapital
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-teal-50 text-teal-700 border-teal-200'
                      }`}>
                        {isCapital ? 'PPE (PAR Slip)' : 'Semi-Expendable (ICS Slip)'}
                      </span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-medium text-[#161c26]">{po.department}</p>
                      <p className="text-[#5B6472] text-[11px]">{po.campus} Campus</p>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${
                        po.status === 'Issued to custodian' || po.status === 'Recorded as asset' || po.status === 'Received'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : po.status === 'Accepted'
                          ? 'bg-teal-50 text-teal-800 border-teal-300'
                          : po.status === 'Under inspection' || po.status === 'Delivered'
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : po.status === 'Rejected, returned to supplier'
                          ? 'bg-red-50 text-red-800 border-red-300'
                          : 'bg-blue-50 text-blue-800 border-blue-300'
                      }`}>
                        {po.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {/* Printable Forms */}
                        {['Under inspection', 'Accepted', 'Recorded as asset', 'Issued to custodian'].includes(po.status) && (
                          <button
                            onClick={() => handleOpenPrintIAR(po)}
                            className="px-2 py-1 bg-white hover:bg-[#f8fafc] text-[#007528] border border-[#007528]/40 rounded text-xs font-semibold cursor-pointer flex items-center gap-1"
                            title="Print Inspection and Acceptance Report (Appendix 62)"
                          >
                            <span className="material-symbols-outlined text-[13px]">print</span>
                            Print IAR
                          </button>
                        )}

                        {['Recorded as asset', 'Issued to custodian', 'Received'].includes(po.status) && (
                          <button
                            onClick={() => handleOpenPrintPARorICS(po)}
                            className="px-2 py-1 bg-white hover:bg-[#f8fafc] text-[#007528] border border-[#007528]/40 rounded text-xs font-semibold cursor-pointer flex items-center gap-1"
                            title={isCapital ? 'Print Property Acknowledgment Receipt' : 'Print Inventory Custodian Slip'}
                          >
                            <span className="material-symbols-outlined text-[13px]">description</span>
                            {isCapital ? 'Print PAR' : 'Print ICS'}
                          </button>
                        )}

                        {/* State Machine Action Buttons */}
                        {allowedActions.length > 0 ? (
                          allowedActions.map(act => (
                            <button
                              key={act.id}
                              onClick={() => handleTriggerAction(po.id, act, po)}
                              className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer transition-colors shadow-2xs flex items-center gap-1 ${
                                act.buttonVariant === 'danger'
                                  ? 'bg-red-600 hover:bg-red-700 text-white'
                                  : act.buttonVariant === 'warning'
                                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                  : act.buttonVariant === 'secondary'
                                  ? 'bg-white border border-[#D9DEE7] hover:bg-[#F5F7FA] text-[#161c26]'
                                  : 'bg-[#007528] hover:bg-[#005c20] text-white'
                              }`}
                            >
                              {act.icon && <span className="material-symbols-outlined text-[14px]">{act.icon}</span>}
                              {act.label}
                            </button>
                          ))
                        ) : (
                          <span className="text-[11px] text-[#5b6472] italic">
                            Waiting on next role
                          </span>
                        )}

                        {/* Linked asset QR Tag & Register view */}
                        {po.recordedAssetId && (
                          <>
                            <button
                              onClick={() => openQrTagModal(po.recordedAssetId!)}
                              className="px-2 py-1 bg-white hover:bg-[#eaf5ee] text-[#007528] border border-[#007528]/40 rounded text-xs font-semibold cursor-pointer flex items-center gap-1"
                              title="View & Print Auto-Generated QR Property Tag"
                            >
                              <span className="material-symbols-outlined text-[13px]">qr_code_2</span>
                              QR Tag
                            </button>
                            <button
                              onClick={() => {
                                setSelectedAssetId(po.recordedAssetId!);
                                setActiveScreen('all-assets');
                              }}
                              className="px-2 py-1 bg-[#eaf5ee] hover:bg-[#d8eedf] text-[#007528] border border-[#007528]/20 rounded text-xs font-bold cursor-pointer"
                            >
                              View in Register &rarr;
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* INTAKE ASSET RECORDING MODAL (W2: Accepted -> Recorded as asset) */}
      {intakePo && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-[#D9DEE7]">
              <div>
                <h3 className="text-base font-bold text-[#161c26]">
                  Record Equipment into Active University Register
                </h3>
                <span className="text-xs text-[#007528] font-mono">{intakePo.poNumber} • {intakePo.itemDescription}</span>
              </div>
              <button onClick={() => setIntakePo(null)} className="text-[#5B6472]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleConfirmIntake} className="space-y-4 text-xs">
              <div className="p-3 bg-[#f0f9f3] rounded border border-[#c3e6cb] text-[#007528] flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="bg-white p-1.5 rounded border border-[#c3e6cb] shrink-0 self-start sm:self-center">
                  <AssetQrCode
                    value={buildAssetQrPayload({
                      assetNo: 'FA-2026-AUTO',
                      name: intakePo.itemDescription,
                      serialNo: intakeSerialNo || 'PENDING',
                      campus: intakeCampus,
                      building: intakeBuilding || 'Main Building',
                      room: intakeRoom || 'Unassigned',
                      custodian: intakeCustodian || 'Pending Custodian',
                      acquisitionDate: PROTOTYPE_TODAY_STR,
                      cost: intakePo.totalCost,
                    })}
                    size={72}
                    alt="Auto-generated QR preview"
                  />
                </div>
                <div className="space-y-1">
                  <div>
                    <strong>Automated Capitalization & QR Tagging:</strong> Item cost is {formatCurrency(intakePo.totalCost)} (threshold: {formatCurrency(settings.ppeThreshold || 50000)}).
                  </div>
                  <div className="text-[11px] text-[#161c26]">
                    Recording this acquisition automatically assigns a permanent property number, encodes a scannable <strong>CHMSU QR Property Tag</strong>, and embeds it onto the printable{' '}
                    <strong>{intakePo.totalCost >= (settings.ppeThreshold || 50000) ? 'PAR' : 'ICS'}</strong> slip.
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">
                    Serial Number <span className="text-red-500">* (Enforces duplicate check)</span>
                  </label>
                  <input
                    type="text"
                    value={intakeSerialNo}
                    onChange={e => setIntakeSerialNo(e.target.value)}
                    required
                    className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528] font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Useful Life (Years)</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={intakeUsefulLife}
                    onChange={e => setIntakeUsefulLife(Number(e.target.value))}
                    required
                    className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Campus Allocation</label>
                  <select
                    value={intakeCampus}
                    onChange={e => setIntakeCampus(e.target.value as CampusName)}
                    className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  >
                    <option value="Talisay">Talisay</option>
                    <option value="Fortune Towne">Fortune Towne</option>
                    <option value="Binalbagan">Binalbagan</option>
                    <option value="Alijis">Alijis</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Assigned Building</label>
                  <input
                    type="text"
                    value={intakeBuilding}
                    onChange={e => setIntakeBuilding(e.target.value)}
                    required
                    className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Assigned Room</label>
                  <input
                    type="text"
                    value={intakeRoom}
                    onChange={e => setIntakeRoom(e.target.value)}
                    required
                    className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Accountable Custodian</label>
                  <input
                    type="text"
                    value={intakeCustodian}
                    onChange={e => setIntakeCustodian(e.target.value)}
                    required
                    className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  />
                </div>
              </div>

              {/* If IT item: capture detailed IT specifications */}
              {(intakePo.category === 'IT Equipment' || intakePo.category === 'Audio-Visual') && (
                <div className="p-3 bg-blue-50/60 rounded border border-blue-200 space-y-3">
                  <div className="flex items-center gap-1.5 font-bold text-blue-900 text-xs">
                    <span className="material-symbols-outlined text-[17px]">memory</span>
                    IT & Technical Hardware Specifications (W2 IT Form)
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-blue-950 block mb-0.5">Processor / SoC</label>
                      <input
                        type="text"
                        value={intakeProcessor}
                        onChange={e => setIntakeProcessor(e.target.value)}
                        className="w-full h-8 px-2 bg-white border border-blue-200 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-blue-950 block mb-0.5">Memory (RAM)</label>
                      <input
                        type="text"
                        value={intakeRam}
                        onChange={e => setIntakeRam(e.target.value)}
                        className="w-full h-8 px-2 bg-white border border-blue-200 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-blue-950 block mb-0.5">Storage Capacity</label>
                      <input
                        type="text"
                        value={intakeStorage}
                        onChange={e => setIntakeStorage(e.target.value)}
                        className="w-full h-8 px-2 bg-white border border-blue-200 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-blue-950 block mb-0.5">Operating System</label>
                      <input
                        type="text"
                        value={intakeOs}
                        onChange={e => setIntakeOs(e.target.value)}
                        className="w-full h-8 px-2 bg-white border border-blue-200 rounded text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#D9DEE7] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIntakePo(null)}
                  className="px-3 py-1.5 border border-[#D9DEE7] text-xs font-semibold rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-semibold rounded cursor-pointer"
                >
                  Create Asset, QR Tag & {intakePo.totalCost >= (settings.ppeThreshold || 50000) ? 'PAR' : 'ICS'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ACTION INPUT MODAL */}
      {pendingAction && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#D9DEE7]">
              <div>
                <h3 className="text-base font-bold text-[#161c26]">
                  {pendingAction.action.label}
                </h3>
                <span className="text-xs text-[#007528] font-semibold">{pendingAction.recordTitle}</span>
              </div>
              <button onClick={() => setPendingAction(null)} className="text-[#5B6472]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleConfirmActionModal} className="space-y-3 text-xs">
              <p className="text-[#5B6472]">
                Advancing procurement step to: <strong className="text-[#161c26]">"{pendingAction.action.targetStatus}"</strong>.
              </p>

              {pendingAction.action.fieldInputs?.map(field => (
                <div key={field.name} className="space-y-1">
                  <label className="font-semibold text-[#161c26] block">
                    {field.label} {field.required && <span className="text-red-500">*</span>}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      value={actionInputValues[field.name] || ''}
                      onChange={e => setActionInputValues(prev => ({ ...prev, [field.name]: e.target.value }))}
                      placeholder={field.placeholder}
                      className="w-full p-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                      required={field.required}
                    />
                  ) : field.type === 'select' ? (
                    <select
                      value={actionInputValues[field.name] || ''}
                      onChange={e => setActionInputValues(prev => ({ ...prev, [field.name]: e.target.value }))}
                      className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                      required={field.required}
                    >
                      <option value="">Select option...</option>
                      {field.options?.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type}
                      value={actionInputValues[field.name] || ''}
                      onChange={e => setActionInputValues(prev => ({ ...prev, [field.name]: e.target.value }))}
                      placeholder={field.placeholder}
                      className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                      required={field.required}
                    />
                  )}
                </div>
              ))}

              <div className="pt-3 border-t border-[#D9DEE7] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="px-3 py-1.5 border border-[#D9DEE7] text-xs font-semibold rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-semibold rounded cursor-pointer"
                >
                  Confirm & Advance Step
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
