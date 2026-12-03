import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { RequestItem, TransferRecord, CampusName } from '../types';
import { getAllowedActions, TYPICAL_PROCESS_NOTICE, WorkflowAction } from '../config/workflows';
import { formatCurrency, PROTOTYPE_TODAY_STR } from '../utils/calculations';

export const RequestsScreen: React.FC = () => {
  const {
    requests,
    transferRecords,
    setSelectedAssetId,
    currentUser,
    currentRole,
    setActiveScreen,
    showToast,
    executeWorkflowTransition,
    openPrintableForm,
    createTransferRecord,
    assets,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'requisitions' | 'transfers'>('requisitions');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedReq, setSelectedReq] = useState<RequestItem | null>(null);

  // Workflow Action Input Modal
  const [pendingAction, setPendingAction] = useState<{
    workflowId: string;
    recordId: string;
    action: WorkflowAction;
    recordTitle: string;
  } | null>(null);
  const [actionInputValues, setActionInputValues] = useState<Record<string, any>>({});

  // Transfer creation modal
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferAssetId, setTransferAssetId] = useState(assets[0]?.id || '');
  const [transferToCustodian, setTransferToCustodian] = useState('Engr. Roberto Tan');
  const [transferToCampus, setTransferToCampus] = useState<CampusName>('Talisay');
  const [transferToBuilding, setTransferToBuilding] = useState('Engineering Complex');
  const [transferToRoom, setTransferToRoom] = useState('Tech Hub 204');
  const [transferReason, setTransferReason] = useState('Laboratory equipment reallocation for robotics instructional course.');

  // Filter requests
  const filteredRequests = requests.filter(r => {
    if (statusFilter !== 'all' && r.status !== statusFilter) {
      return false;
    }
    return true;
  });

  const handleTriggerAction = (workflowId: string, recordId: string, action: WorkflowAction, recordTitle: string) => {
    if (action.fieldInputs && action.fieldInputs.length > 0) {
      setPendingAction({ workflowId, recordId, action, recordTitle });
      const initialVals: Record<string, any> = {};
      action.fieldInputs.forEach(f => {
        initialVals[f.name] = f.defaultValue || '';
      });
      setActionInputValues(initialVals);
    } else {
      executeWorkflowTransition(workflowId, recordId, action.id);
    }
  };

  const handleConfirmActionModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAction) return;

    // Validate required fields
    if (pendingAction.action.fieldInputs) {
      for (const field of pendingAction.action.fieldInputs) {
        if (field.required && !actionInputValues[field.name]?.toString().trim()) {
          showToast(`Please enter ${field.label}.`, 'warning');
          return;
        }
      }
    }

    executeWorkflowTransition(
      pendingAction.workflowId,
      pendingAction.recordId,
      pendingAction.action.id,
      actionInputValues
    );
    setPendingAction(null);
  };

  const handleOpenPrintPR = (req: RequestItem) => {
    openPrintableForm({
      formType: 'PR',
      referenceNo: req.requestNo,
      title: 'PURCHASE REQUEST (Appendix 60)',
      date: req.dateSubmitted,
      campus: req.campus,
      department: req.department,
      items: [
        {
          itemNo: 1,
          unit: 'unit',
          description: req.itemName,
          quantity: req.quantity,
          unitCost: Math.round(req.estimatedCost / (req.quantity || 1)),
          totalCost: req.estimatedCost,
        },
      ],
      signatories: [
        { roleTitle: 'Requested By', name: req.requestedBy, designation: 'Requisitioner' },
        { roleTitle: 'Approved by (Dept Head)', name: 'Dean Maria Santos', designation: 'Academic Unit Dean' },
        { roleTitle: 'Property / Supply Officer', name: 'Ramon Lopez', designation: 'Property & Supply Office' },
      ],
    });
  };

  const handleOpenPrintPTR = (trf: TransferRecord) => {
    openPrintableForm({
      formType: 'PTR',
      referenceNo: trf.trfNo,
      title: 'PROPERTY TRANSFER REPORT (Appendix 63)',
      date: trf.dateRequested,
      campus: trf.toCampus,
      department: trf.toBuilding,
      items: [
        {
          itemNo: 1,
          propertyNo: trf.assetNo,
          description: trf.assetName,
          transferType: 'Relocation & Custodianship Transfer',
          condition: 'Serviceable / Operational',
        },
      ],
      signatories: [
        { roleTitle: 'Approved by (Supply Officer)', name: 'Property Officer Ramon Lopez', designation: 'Supply Office' },
        { roleTitle: 'Released by (From Custodian)', name: trf.fromCustodian, designation: 'Relinquishing Personnel' },
        { roleTitle: 'Received by (To Custodian)', name: trf.toCustodian, designation: 'New Accountable Custodian' },
      ],
    });
  };

  const handleCreateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const assetObj = assets.find(a => a.id === transferAssetId);
    if (!assetObj) return;

    createTransferRecord({
      assetId: assetObj.id,
      assetNo: assetObj.assetNo,
      assetName: assetObj.name,
      category: assetObj.category,
      cost: assetObj.cost,
      fromCustodian: assetObj.custodian,
      toCustodian: transferToCustodian,
      fromCampus: assetObj.campus,
      toCampus: transferToCampus,
      fromBuilding: assetObj.building,
      toBuilding: transferToBuilding,
      fromRoom: assetObj.room || 'Room 101',
      toRoom: transferToRoom,
      reason: transferReason,
    });

    setIsTransferModalOpen(false);
  };

  // Check if overdue (>3 days)
  const isOverdue = (dateStr: string) => {
    try {
      const today = new Date(PROTOTYPE_TODAY_STR);
      const submitted = new Date(dateStr);
      const diffDays = Math.floor((today.getTime() - submitted.getTime()) / (1000 * 3600 * 24));
      return diffDays > 3;
    } catch {
      return false;
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#e2e8f0] p-6 rounded shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#161c26] tracking-tight">
              Requisitions & Custodian Transfers
            </h1>
            <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-xs font-semibold rounded">
              Workflows W1 & W3
            </span>
          </div>
          <p className="text-xs text-[#5b6472] mt-1">
            Requisition pipeline, multi-role endorsements, stock issuance, and property transfers.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsTransferModalOpen(true)}
            className="px-3.5 py-2 bg-white border border-[#007528] text-[#007528] hover:bg-[#eaf5ee] text-xs font-bold rounded flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[17px]">sync_alt</span>
            File Transfer (PTR)
          </button>
          <button
            onClick={() => setActiveScreen('request-item')}
            className="px-4 py-2 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Requisition Form
          </button>
        </div>
      </div>

      {/* Operational Disclaimer Banner */}
      <div className="bg-[#f0f9f3] border border-[#c3e6cb] p-3.5 rounded flex items-center justify-between text-xs text-[#007528]">
        <div className="flex items-center gap-2 font-medium">
          <span className="material-symbols-outlined text-base">info</span>
          <span>
            <strong>State Machine Operational:</strong> {TYPICAL_PROCESS_NOTICE}. Steps update live records, trigger role-based notifications, recalculate asset summary indicators, and generate official printable forms.
          </span>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-[#c3e6cb]">
          View as: {currentRole}
        </span>
      </div>

      {/* Tabs */}
      <section className="bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#D9DEE7] pb-4">
          <div className="flex items-center gap-6">
            <button
              onClick={() => setActiveTab('requisitions')}
              className={`text-sm font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'requisitions'
                  ? 'border-[#007528] text-[#007528]'
                  : 'border-transparent text-[#5b6472] hover:text-[#161c26]'
              }`}
            >
              W1 Requisitions Pipeline
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-[#eaf5ee] text-[#007528]">
                {requests.length} items
              </span>
            </button>

            <button
              onClick={() => setActiveTab('transfers')}
              className={`text-sm font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'transfers'
                  ? 'border-[#007528] text-[#007528]'
                  : 'border-transparent text-[#5b6472] hover:text-[#161c26]'
              }`}
            >
              W3 Transfers & Custody Changes
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-[#eaf5ee] text-[#007528]">
                {transferRecords.length} records
              </span>
            </button>
          </div>

          {activeTab === 'requisitions' && (
            <div className="flex items-center gap-3 text-xs">
              <span className="text-[#5B6472] font-semibold">Filter Status:</span>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="h-8 px-2.5 bg-white text-xs rounded-[4px] border border-[#D9DEE7] text-[#161c26] focus:border-[#007528]"
              >
                <option value="all">All Statuses</option>
                <option value="Submitted">Submitted (Waiting Dept Head)</option>
                <option value="Approved by department head">Approved by Dept Head</option>
                <option value="Supply review">Supply Review (Stock Check)</option>
                <option value="Issued from stock">Issued from Stock</option>
                <option value="Purchase request created">PR Created</option>
                <option value="Funds certified">Funds Certified</option>
                <option value="Approved for purchase">Approved for Purchase</option>
                <option value="Closed">Closed / Completed</option>
                <option value="Returned for changes">Returned for Changes</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          )}
        </div>

        {/* TAB 1: REQUISITIONS TABLE (W1) */}
        {activeTab === 'requisitions' && (
          <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                  <th className="py-2.5 px-4">Request #</th>
                  <th className="py-2.5 px-4">Item & Specifications</th>
                  <th className="py-2.5 px-4">Requested By</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Current Status</th>
                  <th className="py-2.5 px-4 text-right">Allowed Role Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9DEE7] bg-white">
                {filteredRequests.map(req => {
                  const allowedActions = getAllowedActions('w1', req.status, currentRole);
                  const waitingOverdue = ['Submitted', 'Approved by department head', 'Supply review'].includes(req.status) && isOverdue(req.dateSubmitted);

                  return (
                    <tr key={req.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#007528] whitespace-nowrap">
                        <div>{req.requestNo}</div>
                        {req.chargeCode && <div className="text-[10px] text-[#5b6472] font-normal">{req.chargeCode}</div>}
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#161c26]">{req.itemName}</p>
                        <p className="text-[#5B6472] text-[11px]">
                          Qty: {req.quantity} units • {formatCurrency(req.estimatedCost)} • {req.category}
                        </p>
                        {req.returnNote && (
                          <p className="text-[11px] text-amber-700 bg-amber-50 p-1 rounded mt-1 border border-amber-200">
                            <strong>Note:</strong> {req.returnNote}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-semibold text-[#161c26]">{req.requestedBy}</p>
                        <p className="text-[#5B6472] text-[11px]">{req.department} ({req.campus})</p>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="text-[#5B6472]">{req.dateSubmitted}</span>
                        {waitingOverdue && (
                          <div className="text-[10px] font-bold text-red-600 flex items-center gap-1 mt-0.5">
                            <span className="material-symbols-outlined text-[13px]">alarm</span>
                            Overdue (&gt;3 days)
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${
                          req.status === 'Closed' || req.status === 'Approved for purchase' || req.status === 'Issued from stock'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : req.status === 'Returned for changes' || req.status === 'Returned for note'
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : req.status === 'Rejected' || req.status === 'Cancelled'
                            ? 'bg-red-50 text-red-800 border-red-300'
                            : 'bg-blue-50 text-blue-800 border-blue-300'
                        }`}>
                          {req.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {/* If recorded as asset */}
                          {req.recordedAssetNo && (
                            <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-[11px] font-bold rounded flex items-center gap-1 border border-[#007528]/20">
                              <span className="material-symbols-outlined text-[13px]">check_circle</span>
                              {req.recordedAssetNo}
                            </span>
                          )}

                          {/* Print PR form button if PR created or later */}
                          {['Purchase request created', 'Funds certified', 'Approved for purchase', 'Closed'].includes(req.status) && (
                            <button
                              onClick={() => handleOpenPrintPR(req)}
                              className="px-2 py-1 bg-white hover:bg-[#f8fafc] text-[#007528] border border-[#007528]/40 rounded text-xs font-semibold cursor-pointer flex items-center gap-1"
                              title="Print official Purchase Request form (Appendix 60)"
                            >
                              <span className="material-symbols-outlined text-[14px]">print</span>
                              Print PR
                            </button>
                          )}

                          {/* Dynamic State Machine Actions */}
                          {allowedActions.length > 0 ? (
                            allowedActions.map(act => (
                              <button
                                key={act.id}
                                onClick={() => handleTriggerAction('w1', req.id, act, req.itemName)}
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

                          <button
                            onClick={() => setSelectedReq(req)}
                            className="px-2 py-1 border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#5b6472] hover:text-[#161c26] rounded text-xs font-semibold cursor-pointer"
                          >
                            Inspect
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: TRANSFERS TABLE (W3) */}
        {activeTab === 'transfers' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#5B6472] bg-[#f8fafc] p-3 rounded border border-[#D9DEE7]">
              <span>
                <strong>Workflow W3:</strong> Custodian files transfer &rarr; Receiving custodian accepts &rarr; Supply officer approves &rarr; Asset record & location updated in register.
              </span>
              <button
                onClick={() => setIsTransferModalOpen(true)}
                className="px-3 py-1 bg-[#007528] text-white font-bold rounded hover:bg-[#005c20] cursor-pointer"
              >
                + Request New Transfer
              </button>
            </div>

            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Transfer #</th>
                    <th className="py-2.5 px-4">Asset & Property No.</th>
                    <th className="py-2.5 px-4">From Custodian / Room</th>
                    <th className="py-2.5 px-4">To Custodian / Room</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Allowed Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  {transferRecords.map(trf => {
                    const allowedActions = getAllowedActions('w3', trf.status, currentRole);

                    return (
                      <tr key={trf.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono font-bold text-[#007528]">
                          {trf.trfNo}
                          <div className="text-[10px] text-[#5b6472] font-normal">{trf.dateRequested}</div>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#161c26]">{trf.assetName}</p>
                          <p className="text-[#5B6472] text-[11px]">Property No: {trf.assetNo}</p>
                          <p className="text-[11px] text-[#5B6472] italic">"{trf.reason}"</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#161c26]">{trf.fromCustodian}</p>
                          <p className="text-[11px] text-[#5B6472]">{trf.fromCampus} • {trf.fromRoom}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#161c26]">{trf.toCustodian}</p>
                          <p className="text-[11px] text-[#5B6472]">{trf.toCampus} • {trf.toRoom}</p>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${
                            trf.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : trf.status === 'Declined' || trf.status === 'Cancelled'
                              ? 'bg-red-50 text-red-800 border-red-300'
                              : 'bg-blue-50 text-blue-800 border-blue-300'
                          }`}>
                            {trf.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenPrintPTR(trf)}
                              className="px-2 py-1 bg-white hover:bg-[#f8fafc] text-[#007528] border border-[#007528]/40 rounded text-xs font-semibold cursor-pointer flex items-center gap-1"
                              title="Print Property Transfer Report (Appendix 63)"
                            >
                              <span className="material-symbols-outlined text-[14px]">print</span>
                              Print PTR
                            </button>

                            {allowedActions.map(act => (
                              <button
                                key={act.id}
                                onClick={() => handleTriggerAction('w3', trf.id, act, trf.trfNo)}
                                className="px-2.5 py-1 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-semibold rounded cursor-pointer"
                              >
                                {act.label}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* WORKFLOW ACTION INPUT MODAL */}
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
                This action advances the item to: <strong className="text-[#161c26]">"{pendingAction.action.targetStatus}"</strong>. Please confirm required details:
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
                  Confirm & Execute
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE TRANSFER MODAL (W3) */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#D9DEE7]">
              <div>
                <h3 className="text-base font-bold text-[#161c26]">Request Property Transfer (W3 PTR)</h3>
                <span className="text-xs text-[#5B6472]">Official Property Transfer Report (Appendix 63)</span>
              </div>
              <button onClick={() => setIsTransferModalOpen(false)} className="text-[#5B6472]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateTransfer} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Select Asset to Transfer</label>
                <select
                  value={transferAssetId}
                  onChange={e => setTransferAssetId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                >
                  {assets.slice(0, 30).map(a => (
                    <option key={a.id} value={a.id}>
                      {a.assetNo} - {a.name} (Current: {a.custodian}, {a.room || 'No Room'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">New Custodian Name</label>
                  <input
                    type="text"
                    value={transferToCustodian}
                    onChange={e => setTransferToCustodian(e.target.value)}
                    required
                    className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Destination Campus</label>
                  <select
                    value={transferToCampus}
                    onChange={e => setTransferToCampus(e.target.value as CampusName)}
                    className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  >
                    <option value="Talisay">Talisay Campus</option>
                    <option value="Fortune Towne">Fortune Towne Campus</option>
                    <option value="Binalbagan">Binalbagan Campus</option>
                    <option value="Alijis">Alijis Campus</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Destination Building</label>
                  <input
                    type="text"
                    value={transferToBuilding}
                    onChange={e => setTransferToBuilding(e.target.value)}
                    required
                    className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Destination Room</label>
                  <input
                    type="text"
                    value={transferToRoom}
                    onChange={e => setTransferToRoom(e.target.value)}
                    required
                    className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Reason for Transfer</label>
                <textarea
                  rows={2}
                  value={transferReason}
                  onChange={e => setTransferReason(e.target.value)}
                  required
                  className="w-full p-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                />
              </div>

              <div className="pt-3 border-t border-[#D9DEE7] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="px-3 py-1.5 border border-[#D9DEE7] text-xs font-semibold rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-semibold rounded cursor-pointer"
                >
                  File Transfer Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INSPECT REQUISITION MODAL */}
      {selectedReq && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-[#D9DEE7]">
              <div>
                <span className="text-xs font-mono font-bold text-[#007528] bg-[#eaf5ee] px-2 py-0.5 rounded">
                  {selectedReq.requestNo}
                </span>
                <h3 className="text-lg font-bold text-[#161c26] mt-1">{selectedReq.itemName}</h3>
              </div>
              <button onClick={() => setSelectedReq(null)} className="text-[#5B6472]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#5B6472] block">Department & Campus</span>
                <span className="font-semibold text-[#161c26]">
                  {selectedReq.department} ({selectedReq.campus})
                </span>
              </div>
              <div>
                <span className="text-[#5B6472] block">Requisitioner</span>
                <span className="font-semibold text-[#161c26]">{selectedReq.requestedBy}</span>
              </div>
              <div>
                <span className="text-[#5B6472] block">Financial Allocation</span>
                <span className="font-semibold text-[#007528]">
                  {formatCurrency(selectedReq.estimatedCost)} (Qty: {selectedReq.quantity})
                </span>
              </div>
              <div>
                <span className="text-[#5B6472] block">Current Stage</span>
                <span className="font-bold text-[#007528]">{selectedReq.status}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[#5B6472] block">Operational Justification</span>
                <p className="mt-1 p-3 bg-[#F5F7FA] rounded border border-[#D9DEE7] italic text-[#161c26]">
                  "{selectedReq.justification}"
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#D9DEE7] flex items-center justify-between">
              <button
                onClick={() => handleOpenPrintPR(selectedReq)}
                className="px-3 py-1.5 border border-[#D9DEE7] hover:bg-[#F5F7FA] text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer text-[#007528]"
              >
                <span className="material-symbols-outlined text-[16px]">print</span>
                Print Purchase Request (PR)
              </button>

              <button
                onClick={() => setSelectedReq(null)}
                className="px-3 py-1.5 bg-white border border-[#e2e8f0] text-xs font-semibold rounded hover:bg-[#f8fafc] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
