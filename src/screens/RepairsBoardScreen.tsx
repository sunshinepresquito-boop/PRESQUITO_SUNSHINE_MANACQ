import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { RepairTicket, CampusName, LossDamageReport } from '../types';
import { getAllowedActions, TYPICAL_PROCESS_NOTICE, WorkflowAction } from '../config/workflows';
import { formatCurrency, PROTOTYPE_TODAY_STR } from '../utils/calculations';

export const RepairsBoardScreen: React.FC = () => {
  const {
    repairTickets,
    lossDamageReports,
    currentCampus,
    currentRole,
    setActiveScreen,
    showToast,
    executeWorkflowTransition,
    openPrintableForm,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'board' | 'loss_damage'>('board');
  const [selectedTicket, setSelectedTicket] = useState<RepairTicket | null>(null);

  // Kanban columns
  const columns: RepairTicket['column'][] = [
    'New',
    'Assigned',
    'Being repaired',
    'Waiting for parts',
    'Done',
  ];

  // Action input modal
  const [pendingAction, setPendingAction] = useState<{
    recordId: string;
    action: WorkflowAction;
    recordTitle: string;
  } | null>(null);
  const [actionInputValues, setActionInputValues] = useState<Record<string, any>>({});

  // Filter tickets by campus
  const displayTickets = repairTickets.filter(t => {
    if (currentCampus === 'All campuses') return true;
    return t.campus === currentCampus;
  });

  const handleTriggerAction = (recordId: string, action: WorkflowAction, ticket: RepairTicket) => {
    if (action.fieldInputs && action.fieldInputs.length > 0) {
      setPendingAction({ recordId, action, recordTitle: ticket.assetName });
      const initialVals: Record<string, any> = {};
      action.fieldInputs.forEach(f => {
        initialVals[f.name] = f.defaultValue || (f.name === 'expectedDate' ? '2026-03-25' : '');
      });
      setActionInputValues(initialVals);
    } else {
      executeWorkflowTransition('w4', recordId, action.id);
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

    executeWorkflowTransition('w4', pendingAction.recordId, pendingAction.action.id, actionInputValues);
    setPendingAction(null);
  };

  const handlePrintJobOrder = (ticket: RepairTicket) => {
    openPrintableForm({
      formType: 'JO',
      referenceNo: ticket.ticketNo,
      title: 'MAINTENANCE & REPAIR JOB ORDER (CHMSU-PPMO-04)',
      date: ticket.dateReported,
      campus: ticket.campus,
      department: ticket.location,
      items: [
        {
          propertyNo: ticket.assetNo,
          description: ticket.assetName,
          defectReported: ticket.issue,
          assignedTechnician: ticket.assignedTo || 'Unassigned Technician',
          expectedCompletion: ticket.expectedDate || '2026-03-25',
        },
      ],
      signatories: [
        { roleTitle: 'Maintenance Supervisor', name: 'Engr. Danielle Santos', designation: 'Physical Plant & Maintenance' },
        { roleTitle: 'Assigned Technician', name: ticket.assignedTo || 'Technician', designation: ticket.contractorType || 'Internal Technician' },
        { roleTitle: 'Custodian Acknowledgment', name: ticket.reportedBy, designation: 'Accountable Personnel' },
      ],
    });
  };

  const handlePrintRLSDDP = (rep: LossDamageReport) => {
    openPrintableForm({
      formType: 'RLSDDP',
      referenceNo: rep.reportNo,
      title: 'REPORT OF LOST, STOLEN, DAMAGED OR DESTROYED PROPERTY',
      date: rep.dateReported,
      campus: currentCampus === 'All campuses' ? 'Talisay' : currentCampus,
      items: [
        {
          propertyNo: rep.assetNo,
          description: rep.assetName,
          incidentType: rep.incidentType,
          circumstances: rep.circumstances,
        },
      ],
      signatories: [
        { roleTitle: 'Accountable Personnel', name: rep.reportedBy, designation: 'Custodian' },
        { roleTitle: 'Property & Supply Officer', name: 'Property Officer Ramon Lopez', designation: 'Supply Office' },
        { roleTitle: 'Internal Auditor', name: 'Auditor Clarissa Tan', designation: 'Internal Audit Service' },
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
              Repairs & Maintenance Work Orders
            </h1>
            <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-xs font-semibold rounded">
              Workflow W4
            </span>
          </div>
          <p className="text-xs text-[#5b6472] mt-1">
            Dispatch technicians, track spare parts acquisition, generate Job Orders (JO), and return repaired assets to active service.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setActiveScreen('report-problem')}
            className="px-4 py-2 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            + Report Broken Item / Incident
          </button>
        </div>
      </div>

      {/* Operational Notice Banner */}
      <div className="bg-[#f0f9f3] border border-[#c3e6cb] p-3.5 rounded flex items-center justify-between text-xs text-[#007528]">
        <div className="flex items-center gap-2 font-medium">
          <span className="material-symbols-outlined text-base">info</span>
          <span>
            <strong>{TYPICAL_PROCESS_NOTICE}.</strong> Supervisor reviews priority &rarr; assigns technician &rarr; generates Job Order &rarr; parts requested &rarr; completion verified by custodian.
          </span>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-[#c3e6cb]">
          View as: {currentRole}
        </span>
      </div>

      {/* View Tabs */}
      <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
        <div className="flex items-center gap-6 border-b border-[#D9DEE7] pb-3 text-xs">
          <button
            onClick={() => setActiveTab('board')}
            className={`font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'board'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">view_kanban</span>
            W4 Repairs Kanban Board
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#eaf5ee] text-[#007528]">
              {displayTickets.length} orders
            </span>
          </button>

          <button
            onClick={() => setActiveTab('loss_damage')}
            className={`font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'loss_damage'
                ? 'border-red-600 text-red-600'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">warning</span>
            RLSDDP Loss & Damage Registry
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700">
              {lossDamageReports.length} reports
            </span>
          </button>
        </div>

        {/* TAB 1: KANBAN BOARD */}
        {activeTab === 'board' && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-start">
            {columns.map(col => {
              const ticketsInCol = displayTickets.filter(t => t.column === col);

              return (
                <div
                  key={col}
                  className="bg-[#f8fafc] border border-[#e2e8f0] rounded flex flex-col min-h-[560px] shadow-xs"
                >
                  <div className="p-3 border-b border-[#e2e8f0] bg-white rounded-t flex items-center justify-between">
                    <span className="font-bold text-xs text-[#161c26]">{col}</span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      col === 'Done' ? 'bg-[#eaf5ee] text-[#007528]' : 'bg-[#f1f5f9] text-[#161c26]'
                    }`}>
                      {ticketsInCol.length}
                    </span>
                  </div>

                  <div className="p-2 space-y-2.5 flex-1 overflow-y-auto max-h-[640px]">
                    {ticketsInCol.length === 0 ? (
                      <div className="py-8 text-center text-xs text-[#5B6472] italic">
                        No orders in {col}
                      </div>
                    ) : (
                      ticketsInCol.map(ticket => {
                        const allowedActions = getAllowedActions('w4', ticket.column, currentRole);

                        return (
                          <div
                            key={ticket.id}
                            className="bg-white border border-[#e2e8f0] hover:border-[#007528] p-3 rounded space-y-2 shadow-xs transition-colors text-xs"
                          >
                            <div className="flex items-start justify-between gap-1">
                              <span className="font-mono font-bold text-[#007528] text-[11px]">
                                {ticket.ticketNo}
                              </span>
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                ticket.urgency === 'Critical'
                                  ? 'bg-red-100 text-red-800'
                                  : ticket.urgency === 'High'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-[#f1f5f9] text-[#161c26]'
                              }`}>
                                {ticket.urgency}
                              </span>
                            </div>

                            <div>
                              <div className="font-bold text-[#161c26] text-[12px] leading-snug">
                                {ticket.assetName}
                              </div>
                              <span className="font-mono text-[10px] text-[#5B6472] block">
                                {ticket.assetNo}
                              </span>
                            </div>

                            <p className="text-[#5B6472] text-[11px] leading-relaxed line-clamp-2">
                              {ticket.issue}
                            </p>

                            {ticket.workDoneNotes && (
                              <p className="text-[11px] text-[#007528] bg-[#eaf5ee] p-1.5 rounded">
                                <strong>Work Done:</strong> {ticket.workDoneNotes}
                              </p>
                            )}

                            {ticket.partsRequestedReason && (
                              <p className="text-[11px] text-amber-800 bg-amber-50 p-1.5 rounded border border-amber-200">
                                <strong>Parts Needed:</strong> {ticket.partsRequestedReason}
                              </p>
                            )}

                            <div className="pt-1.5 border-t border-[#D9DEE7] flex flex-col gap-1 text-[11px]">
                              <div className="flex justify-between text-[#5B6472]">
                                <span>Location:</span>
                                <span className="font-medium text-[#161c26] truncate max-w-[120px]">
                                  {ticket.location}
                                </span>
                              </div>
                              {ticket.assignedTo && (
                                <div className="flex justify-between text-[#5B6472]">
                                  <span>Tech:</span>
                                  <span className="font-semibold text-[#007528] truncate max-w-[130px]">
                                    {ticket.assignedTo}
                                  </span>
                                </div>
                              )}
                              {ticket.estimatedCost && (
                                <div className="flex justify-between text-[#5B6472]">
                                  <span>Est. Cost:</span>
                                  <span className="font-semibold text-[#007528]">
                                    {formatCurrency(ticket.estimatedCost)}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Job Order Print Button & Allowed Role Actions */}
                            <div className="pt-2 border-t border-[#D9DEE7] flex flex-wrap items-center justify-between gap-1">
                              {['Assigned', 'Being repaired', 'Waiting for parts', 'Done'].includes(ticket.column) && (
                                <button
                                  onClick={() => handlePrintJobOrder(ticket)}
                                  className="px-2 py-0.5 bg-white border border-[#D9DEE7] hover:bg-[#F5F7FA] text-[#007528] rounded text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                                  title="Print Maintenance Job Order (CHMSU-PPMO-04)"
                                >
                                  <span className="material-symbols-outlined text-[13px]">print</span>
                                  Print JO
                                </button>
                              )}

                              <div className="flex items-center gap-1 flex-wrap justify-end">
                                {allowedActions.map(act => (
                                  <button
                                    key={act.id}
                                    onClick={() => handleTriggerAction(ticket.id, act, ticket)}
                                    className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors shadow-2xs flex items-center gap-1 ${
                                      act.buttonVariant === 'danger'
                                        ? 'bg-red-600 hover:bg-red-700 text-white'
                                        : act.buttonVariant === 'warning'
                                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                        : act.buttonVariant === 'secondary'
                                        ? 'bg-white border border-[#D9DEE7] hover:bg-[#F5F7FA] text-[#161c26]'
                                        : 'bg-[#007528] hover:bg-[#005c20] text-white'
                                    }`}
                                  >
                                    {act.icon && <span className="material-symbols-outlined text-[13px]">{act.icon}</span>}
                                    {act.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: RLSDDP LOSS & DAMAGE REGISTRY */}
        {activeTab === 'loss_damage' && (
          <div className="space-y-4">
            <div className="p-3 bg-red-50 rounded border border-red-200 text-xs text-red-900">
              <strong>COA Audit Accountability Registry:</strong> Formal reports of lost, stolen, or accidentally damaged property filed under RLSDDP. These records are reviewed by the Property/Supply officer, Accounting officer, and Internal auditor. Property items remain recorded in university Total Assets until Workflow W5 retirement and disposal committee resolution is finalized.
            </div>

            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Report Ref #</th>
                    <th className="py-2.5 px-4">Affected Asset</th>
                    <th className="py-2.5 px-4">Incident Classification</th>
                    <th className="py-2.5 px-4">Factual Circumstances</th>
                    <th className="py-2.5 px-4">Review Status</th>
                    <th className="py-2.5 px-4 text-right">Official Document</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  {lossDamageReports.map(rep => (
                    <tr key={rep.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono font-bold text-red-700 whitespace-nowrap">
                        {rep.reportNo}
                        <div className="text-[10px] text-[#5b6472] font-normal">{rep.dateReported}</div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#161c26]">{rep.assetName}</p>
                        <span className="font-mono text-[11px] text-[#5b6472]">{rep.assetNo}</span>
                        <div className="text-[10px] text-[#5b6472]">Custodian: {rep.reportedBy}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-800 border border-red-200">
                          {rep.incidentType}
                        </span>
                        {rep.policeReportAttached && (
                          <div className="text-[10px] text-[#007528] font-semibold mt-1 flex items-center gap-1">
                            <span className="material-symbols-outlined text-[13px]">attach_file</span>
                            Police blotter on file
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-[#161c26] italic">"{rep.circumstances}"</p>
                        {rep.reviewNotes && (
                          <p className="text-[11px] text-[#5b6472] mt-1">
                            <strong>Audit notes:</strong> {rep.reviewNotes}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-300 rounded font-semibold text-xs">
                          {rep.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => handlePrintRLSDDP(rep)}
                          className="px-3 py-1.5 bg-white border border-[#D9DEE7] hover:bg-[#F5F7FA] text-[#007528] rounded text-xs font-semibold cursor-pointer flex items-center gap-1 ml-auto"
                          title="Print official RLSDDP document"
                        >
                          <span className="material-symbols-outlined text-[14px]">print</span>
                          Print RLSDDP Form
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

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
                Advancing maintenance stage to: <strong className="text-[#161c26]">"{pendingAction.action.targetStatus}"</strong>.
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
