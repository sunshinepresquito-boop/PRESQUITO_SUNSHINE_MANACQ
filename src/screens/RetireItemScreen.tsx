import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { RetiredAsset } from '../types';
import { getAllowedActions, TYPICAL_PROCESS_NOTICE, WorkflowAction } from '../config/workflows';
import { formatCurrency, PROTOTYPE_TODAY_STR } from '../utils/calculations';

export const RetireItemScreen: React.FC = () => {
  const {
    assets,
    retiredAssets,
    retireAsset,
    selectedAssetId,
    setActiveScreen,
    showToast,
    currentRole,
    executeWorkflowTransition,
    openPrintableForm,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'propose' | 'pipeline'>('propose');

  // Wizard state for Propose tab
  const preselected = assets.find(a => a.id === selectedAssetId) || assets[0];
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [assetId, setAssetId] = useState(preselected?.id || '');
  const [reason, setReason] = useState(
    'Beyond economic repair and completed statutory service life (COA Circular No. 2020-006).'
  );
  const [committeeNo, setCommitteeNo] = useState(
    `IIRUP-2026-${Math.floor(100 + Math.random() * 899)}`
  );
  const [method, setMethod] = useState<RetiredAsset['method']>('Public Auction (Sale)');

  // Pipeline action input modal
  const [pendingAction, setPendingAction] = useState<{
    recordId: string;
    action: WorkflowAction;
    recordTitle: string;
  } | null>(null);
  const [actionInputValues, setActionInputValues] = useState<Record<string, any>>({});

  const targetAsset = assets.find(a => a.id === assetId) || preselected;

  const handleConfirmRetire = () => {
    if (!targetAsset) return;
    retireAsset(targetAsset.id, reason, method, committeeNo);
    setActiveTab('pipeline');
  };

  const handleTriggerAction = (recordId: string, action: WorkflowAction, item: RetiredAsset) => {
    if (action.fieldInputs && action.fieldInputs.length > 0) {
      setPendingAction({ recordId, action, recordTitle: item.name });
      const initialVals: Record<string, any> = {};
      action.fieldInputs.forEach(f => {
        initialVals[f.name] = f.defaultValue || '';
      });
      setActionInputValues(initialVals);
    } else {
      executeWorkflowTransition('w5', recordId, action.id);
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

    executeWorkflowTransition('w5', pendingAction.recordId, pendingAction.action.id, actionInputValues);
    setPendingAction(null);
  };

  const handleOpenPrintIIRUP = (item: RetiredAsset) => {
    openPrintableForm({
      formType: 'IIRUP',
      referenceNo: item.committeeResolutionNo || `IIRUP-2026-${item.id.slice(-4)}`,
      title: 'INVENTORY AND INSPECTION REPORT OF UNSERVICEABLE PROPERTY (Appendix 74)',
      date: item.retiredDate || PROTOTYPE_TODAY_STR,
      campus: item.campus,
      items: [
        {
          itemNo: 1,
          propertyNo: item.assetNo,
          description: item.name,
          dateAcquired: '2021-04-12',
          acquisitionCost: item.cost,
          accumulatedDepreciation: Math.round(item.cost * 0.95),
          carryingAmount: Math.round(item.cost * 0.05),
          appraisedValue: item.salvageValue || Math.round(item.cost * 0.05),
          disposalRecord: item.method,
        },
      ],
      signatories: [
        { roleTitle: 'Inspection Officer', name: 'Property Officer Ramon Lopez', designation: 'Property Inspection Committee' },
        { roleTitle: 'Disposal Committee Chair', name: 'Dr. Fernando Lopez', designation: 'VP for Administration & Finance' },
        { roleTitle: 'COA State Auditor', name: 'Auditor Clarissa Tan', designation: 'COA Resident Auditor' },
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
              Retire an Item (Decommissioning & Disposal)
            </h1>
            <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-xs font-semibold rounded">
              Workflow W5
            </span>
          </div>
          <p className="text-xs text-[#5b6472] mt-1">
            Formal Inventory & Appraisal Committee review, IIRUP generation, COA disposal modes, and book derecognition.
          </p>
        </div>

        <button
          onClick={() => setActiveScreen('asset-summary')}
          className="px-4 py-2 bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#161c26] text-xs font-semibold rounded flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]">archive</span>
          View Decommissioned Log
        </button>
      </div>

      {/* Operational Disclaimer Banner */}
      <div className="bg-[#f0f9f3] border border-[#c3e6cb] p-3.5 rounded flex items-center justify-between text-xs text-[#007528]">
        <div className="flex items-center gap-2 font-medium">
          <span className="material-symbols-outlined text-base">info</span>
          <span>
            <strong>{TYPICAL_PROCESS_NOTICE}.</strong> Proposed &rarr; Inspected (unserviceable) &rarr; Committee appraisal &rarr; Disposal approved &rarr; Mode executed &rarr; Dropped from financial ledger.
          </span>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-[#c3e6cb]">
          View as: {currentRole}
        </span>
      </div>

      {/* Tab Switcher */}
      <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
        <div className="flex items-center gap-6 border-b border-[#D9DEE7] pb-3 text-xs">
          <button
            onClick={() => setActiveTab('propose')}
            className={`font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'propose'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            Propose Asset for Retirement
          </button>

          <button
            onClick={() => setActiveTab('pipeline')}
            className={`font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'pipeline'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">assignment</span>
            W5 Committee Pipeline & IIRUP Records ({retiredAssets.length})
          </button>
        </div>

        {/* TAB 1: PROPOSE WIZARD */}
        {activeTab === 'propose' && (
          <div className="space-y-6">
            {/* Stepper Header */}
            <div className="grid grid-cols-4 gap-2 text-center text-xs max-w-2xl">
              {[
                { s: 1, label: '1. Select Asset' },
                { s: 2, label: '2. Justification' },
                { s: 3, label: '3. Committee Appraisal' },
                { s: 4, label: '4. Disposal Mode' },
              ].map(st => (
                <div
                  key={st.s}
                  className={`p-2.5 rounded font-semibold transition-colors ${
                    step === st.s
                      ? 'bg-[#007528] text-white'
                      : step > st.s
                      ? 'bg-[#eaf5ee] text-[#007528]'
                      : 'bg-[#f1f5f9] text-[#5b6472]'
                  }`}
                >
                  {st.label}
                </div>
              ))}
            </div>

            {/* Wizard Body */}
            <div className="max-w-2xl space-y-4 text-xs">
              {step === 1 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-[#161c26]">Step 1: Choose Asset for Retirement</h3>
                  <div>
                    <label className="font-semibold text-[#161c26] block mb-1">Select from Registered Assets</label>
                    <select
                      value={assetId}
                      onChange={e => setAssetId(e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                    >
                      {assets.slice(0, 50).map(a => (
                        <option key={a.id} value={a.id}>
                          {a.assetNo} - {a.name} ({formatCurrency(a.cost)}) [{a.custodian}]
                        </option>
                      ))}
                    </select>
                  </div>

                  {targetAsset && (
                    <div className="p-3 bg-[#F8FAFC] border border-[#D9DEE7] rounded space-y-1.5 text-[11px]">
                      <div><strong>Asset Tag:</strong> {targetAsset.assetNo}</div>
                      <div><strong>Item Description:</strong> {targetAsset.name}</div>
                      <div><strong>Acquisition Cost:</strong> {formatCurrency(targetAsset.cost)}</div>
                      <div><strong>Campus & Room:</strong> {targetAsset.campus} • {targetAsset.room || 'Unassigned'}</div>
                      <div><strong>Current Custodian:</strong> {targetAsset.custodian}</div>
                    </div>
                  )}

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => setStep(2)}
                      className="px-4 py-2 bg-[#007528] hover:bg-[#005c20] text-white font-bold rounded cursor-pointer"
                    >
                      Continue to Justification &rarr;
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-[#161c26]">Step 2: Technical Unserviceability Justification</h3>
                  <div>
                    <label className="font-semibold text-[#161c26] block mb-1">COA Circular No. 2020-006 Basis</label>
                    <textarea
                      rows={4}
                      value={reason}
                      onChange={e => setReason(e.target.value)}
                      className="w-full p-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                    />
                  </div>

                  <div className="flex justify-between pt-2">
                    <button
                      onClick={() => setStep(1)}
                      className="px-3 py-1.5 border border-[#D9DEE7] text-xs font-semibold rounded cursor-pointer"
                    >
                      &larr; Back
                    </button>
                    <button
                      onClick={() => setStep(3)}
                      className="px-4 py-2 bg-[#007528] hover:bg-[#005c20] text-white font-bold rounded cursor-pointer"
                    >
                      Continue to Committee Review &rarr;
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-[#161c26]">Step 3: Committee Reference & Appraisal</h3>
                  <div>
                    <label className="font-semibold text-[#161c26] block mb-1">
                      Inventory & Appraisal Committee Resolution No.
                    </label>
                    <input
                      type="text"
                      value={committeeNo}
                      onChange={e => setCommitteeNo(e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528] font-mono"
                    />
                  </div>

                  <div className="p-3 bg-[#eaf5ee] text-[#007528] rounded border border-[#007528]/20 text-[11px]">
                    <strong>Estimated Salvage Scrap Value:</strong> {formatCurrency(Math.round((targetAsset?.cost || 25000) * 0.05))} (5% COA baseline).
                  </div>

                  <div className="flex justify-between pt-2">
                    <button
                      onClick={() => setStep(2)}
                      className="px-3 py-1.5 border border-[#D9DEE7] text-xs font-semibold rounded cursor-pointer"
                    >
                      &larr; Back
                    </button>
                    <button
                      onClick={() => setStep(4)}
                      className="px-4 py-2 bg-[#007528] hover:bg-[#005c20] text-white font-bold rounded cursor-pointer"
                    >
                      Continue to Disposal Mode &rarr;
                    </button>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-[#161c26]">Step 4: Disposal Mode & Final Confirmation</h3>
                  <div>
                    <label className="font-semibold text-[#161c26] block mb-1">Designated Disposal Mode</label>
                    <select
                      value={method}
                      onChange={e => setMethod(e.target.value as RetiredAsset['method'])}
                      className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                    >
                      <option value="Public Auction (Sale)">Public Auction (Sale)</option>
                      <option value="Transfer to Other Agency">Transfer to Other Agency</option>
                      <option value="Destruction / Condemnation">Destruction / Condemnation</option>
                      <option value="Cannibalization for Spare Parts">Cannibalization for Spare Parts</option>
                      <option value="Donation to DepEd / SUC">Donation to DepEd / SUC</option>
                    </select>
                  </div>

                  <div className="p-3 bg-amber-50 text-amber-900 rounded border border-amber-200 text-[11px]">
                    Clicking confirm will submit this item into the W5 pipeline as <strong>Proposed</strong>, notify the Inventory & Appraisal Committee, and generate the official printable <strong>IIRUP Form</strong>.
                  </div>

                  <div className="flex justify-between pt-2">
                    <button
                      onClick={() => setStep(3)}
                      className="px-3 py-1.5 border border-[#D9DEE7] text-xs font-semibold rounded cursor-pointer"
                    >
                      &larr; Back
                    </button>
                    <button
                      onClick={handleConfirmRetire}
                      className="px-5 py-2.5 bg-[#007528] hover:bg-[#005c20] text-white font-bold rounded cursor-pointer shadow-xs flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">print</span>
                      Submit Proposal & Open IIRUP
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PIPELINE & IIRUP RECORDS TABLE */}
        {activeTab === 'pipeline' && (
          <div className="space-y-4">
            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Resolution #</th>
                    <th className="py-2.5 px-4">Decommissioned Asset</th>
                    <th className="py-2.5 px-4">Financials & Scrap</th>
                    <th className="py-2.5 px-4">Disposal Method</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Allowed Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  {retiredAssets.map(item => {
                    const allowedActions = getAllowedActions('w5', item.status || 'Proposed', currentRole);

                    return (
                      <tr key={item.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono font-bold text-[#007528] whitespace-nowrap">
                          {item.committeeResolutionNo || 'IIRUP-2026-PENDING'}
                          <div className="text-[10px] text-[#5b6472] font-normal">{item.retiredDate}</div>
                        </td>

                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#161c26]">{item.name}</p>
                          <span className="font-mono text-[11px] text-[#5b6472]">{item.assetNo}</span>
                          <p className="text-[11px] text-[#5b6472] italic line-clamp-1">"{item.reason}"</p>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="font-semibold text-[#161c26]">{formatCurrency(item.cost)}</p>
                          <div className="text-[11px] text-[#007528] font-medium">
                            Scrap: {formatCurrency(item.salvageValue)}
                          </div>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 bg-gray-100 text-gray-800 rounded font-medium text-xs">
                            {item.method}
                          </span>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${
                            item.status === 'Disposed & dropped from books'
                              ? 'bg-gray-100 text-gray-700 border-gray-300'
                              : item.status === 'Disposal approved'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}>
                            {item.status || 'Proposed'}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              onClick={() => handleOpenPrintIIRUP(item)}
                              className="px-2.5 py-1 bg-white hover:bg-[#f8fafc] text-[#007528] border border-[#007528]/40 rounded text-xs font-semibold cursor-pointer flex items-center gap-1"
                              title="Print official IIRUP report (Appendix 74)"
                            >
                              <span className="material-symbols-outlined text-[14px]">print</span>
                              Print IIRUP
                            </button>

                            {allowedActions.map(act => (
                              <button
                                key={act.id}
                                onClick={() => handleTriggerAction(item.id, act, item)}
                                className={`px-2 py-1 text-xs font-semibold rounded cursor-pointer transition-colors shadow-2xs ${
                                  act.buttonVariant === 'danger'
                                    ? 'bg-red-600 hover:bg-red-700 text-white'
                                    : act.buttonVariant === 'warning'
                                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                    : 'bg-[#007528] hover:bg-[#005c20] text-white'
                                }`}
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
                Advancing disposal status to: <strong className="text-[#161c26]">"{pendingAction.action.targetStatus}"</strong>.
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
