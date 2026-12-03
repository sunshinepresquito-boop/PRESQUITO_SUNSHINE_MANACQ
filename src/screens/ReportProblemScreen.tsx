import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { RepairTicket, LossDamageReport } from '../types';
import { TYPICAL_PROCESS_NOTICE } from '../config/workflows';

export const ReportProblemScreen: React.FC = () => {
  const {
    assets,
    createRepairTicket,
    reportLossOrDamage,
    setActiveScreen,
    selectedAssetId,
    showToast,
  } = useApp();

  const preselected = assets.find(a => a.id === selectedAssetId) || assets[0];

  const [activeMode, setActiveMode] = useState<'defect' | 'loss_damage'>('defect');

  // Defect report state
  const [assetId, setAssetId] = useState(preselected?.id || '');
  const [defectCategory, setDefectCategory] = useState('Power failure / Will not turn on');
  const [customIssueNotes, setCustomIssueNotes] = useState('');
  const [urgency, setUrgency] = useState<RepairTicket['urgency']>('Medium');
  const [photoUploaded, setPhotoUploaded] = useState(false);
  const [createdTicket, setCreatedTicket] = useState<RepairTicket | null>(null);

  // Loss / Damage report state (RLSDDP)
  const [lossAssetId, setLossAssetId] = useState(preselected?.id || '');
  const [incidentType, setIncidentType] = useState<LossDamageReport['incidentType']>('Accidentally Damaged');
  const [circumstances, setCircumstances] = useState('');
  const [policeReportAttached, setPoliceReportAttached] = useState(false);
  const [createdLossReport, setCreatedLossReport] = useState<LossDamageReport | null>(null);

  const currentDefectAsset = assets.find(a => a.id === assetId) || preselected;
  const currentLossAsset = assets.find(a => a.id === lossAssetId) || preselected;

  const defectChoices = [
    'Power failure / Will not turn on',
    'Display artifact / No HDMI signal / Broken panel',
    'Mechanical wear / Structural part broken / Hinges loose',
    'Network / Wi-Fi adapter disconnected or offline',
    'Operating system boot crash / Storage failure',
    'Overheating / Fan bearing noise / Thermal shutdown',
    'Sensor drift / Laboratory calibration error',
    'Other physical or electrical malfunction',
  ];

  const handleDefectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDefectAsset) return;

    const fullIssueDescription = customIssueNotes.trim()
      ? `${defectCategory}: ${customIssueNotes}`
      : defectCategory;

    const ticket = createRepairTicket({
      assetId: currentDefectAsset.id,
      assetNo: currentDefectAsset.assetNo,
      assetName: currentDefectAsset.name,
      campus: currentDefectAsset.campus,
      location: `${currentDefectAsset.building} • ${currentDefectAsset.room || 'Main Office'}`,
      issue: fullIssueDescription,
      urgency,
      notes: photoUploaded ? '[Defect photo attachment uploaded by custodian]' : undefined,
    });

    setCreatedTicket(ticket);
  };

  const handleLossDamageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentLossAsset) return;
    if (!circumstances.trim()) {
      showToast('Please state the factual circumstances of the incident.', 'warning');
      return;
    }

    const report = reportLossOrDamage({
      assetId: currentLossAsset.id,
      assetNo: currentLossAsset.assetNo,
      assetName: currentLossAsset.name,
      incidentType,
      circumstances,
      policeReportAttached,
    });

    setCreatedLossReport(report);
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#e2e8f0] p-6 rounded shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#161c26] tracking-tight">
              Report a Problem or Incident
            </h1>
            <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-xs font-semibold rounded">
              Workflows W4 & RLSDDP
            </span>
          </div>
          <p className="text-xs text-[#5b6472] mt-1">
            Report broken institutional equipment for repair, or submit formal Report of Lost, Stolen, Damaged Property.
          </p>
        </div>

        <button
          onClick={() => setActiveScreen('repairs')}
          className="px-4 py-2 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
        >
          <span className="material-symbols-outlined text-[16px]">view_kanban</span>
          Open Repairs Board
        </button>
      </div>

      {/* Banner */}
      <div className="bg-[#f0f9f3] border border-[#c3e6cb] p-3.5 rounded flex items-center justify-between text-xs text-[#007528]">
        <div className="flex items-center gap-2 font-medium">
          <span className="material-symbols-outlined text-base">info</span>
          <span>
            <strong>{TYPICAL_PROCESS_NOTICE}.</strong> Custodians report defects from curated options with urgency ratings; supervisor receives and assigns job orders.
          </span>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
        <div className="flex items-center gap-6 border-b border-[#D9DEE7] pb-3 text-xs">
          <button
            onClick={() => setActiveMode('defect')}
            className={`font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer text-sm ${
              activeMode === 'defect'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">build</span>
            W4 Report Equipment Defect (Repair Ticket)
          </button>

          <button
            onClick={() => setActiveMode('loss_damage')}
            className={`font-bold pb-2 flex items-center gap-2 border-b-2 transition-colors cursor-pointer text-sm ${
              activeMode === 'loss_damage'
                ? 'border-red-600 text-red-600'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">warning</span>
            Report Loss or Damage (RLSDDP Formal Report)
          </button>
        </div>

        {/* MODE 1: DEFECT REPAIR TICKET (W4) */}
        {activeMode === 'defect' && (
          <div className="space-y-6">
            {createdTicket && (
              <div className="bg-[#f0f9f3] border border-[#007528]/30 border-l-4 border-l-[#007528] p-5 rounded space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#007528] text-white flex items-center justify-center font-bold">
                      <span className="material-symbols-outlined text-[18px]">check</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#161c26]">
                        Defect Ticket {createdTicket.ticketNo} Successfully Logged!
                      </h3>
                      <p className="text-xs text-[#5b6472]">
                        Marked asset <strong className="text-[#161c26]">{createdTicket.assetNo}</strong> as "Under repair". Awaiting supervisor assignment.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveScreen('repairs')}
                    className="px-3.5 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white rounded text-xs font-semibold cursor-pointer"
                  >
                    Track in Repairs Board &rarr;
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleDefectSubmit} className="max-w-2xl space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Select University Asset Under Your Custody <span className="text-red-500">*</span>
                </label>
                <select
                  value={assetId}
                  onChange={e => setAssetId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                >
                  {assets.slice(0, 40).map(a => (
                    <option key={a.id} value={a.id}>
                      {a.assetNo} - {a.name} ({a.campus} • {a.room || 'No Room'}) [{a.custodian}]
                    </option>
                  ))}
                </select>
                {currentDefectAsset && (
                  <div className="mt-1 text-[11px] text-[#5b6472] bg-[#f8fafc] p-2 rounded border border-[#D9DEE7]">
                    <strong>Custodian:</strong> {currentDefectAsset.custodian} • <strong>Location:</strong> {currentDefectAsset.building}, {currentDefectAsset.room || 'Unassigned'} • <strong>Category:</strong> {currentDefectAsset.category}
                  </div>
                )}
              </div>

              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  What is Wrong? (Select Primary Defect Symptom) <span className="text-red-500">*</span>
                </label>
                <select
                  value={defectCategory}
                  onChange={e => setDefectCategory(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                >
                  {defectChoices.map(choice => (
                    <option key={choice} value={choice}>{choice}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Urgency Level
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['Low', 'Medium', 'High', 'Critical'] as const).map(u => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUrgency(u)}
                      className={`p-2 rounded text-center font-bold border transition-colors cursor-pointer ${
                        urgency === u
                          ? u === 'Critical'
                            ? 'bg-red-600 text-white border-red-600'
                            : u === 'High'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-[#007528] text-white border-[#007528]'
                          : 'bg-white text-[#5B6472] border-[#D9DEE7] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Detailed Diagnostic Observations & Context
                </label>
                <textarea
                  rows={3}
                  value={customIssueNotes}
                  onChange={e => setCustomIssueNotes(e.target.value)}
                  placeholder="e.g. Occurred after sudden power flicker in Engineering Computer Lab 2..."
                  className="w-full p-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                />
              </div>

              <div className="p-3 bg-[#f8fafc] border border-[#D9DEE7] rounded flex items-center justify-between">
                <div>
                  <span className="font-semibold text-[#161c26] block">Attach Photo of Defect / Broken Part</span>
                  <span className="text-[11px] text-[#5b6472]">Helps technician determine spare parts required prior to site visit.</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPhotoUploaded(!photoUploaded);
                    showToast(photoUploaded ? 'Photo removed.' : 'Defect photo uploaded successfully!', 'info');
                  }}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer border ${
                    photoUploaded
                      ? 'bg-[#eaf5ee] text-[#007528] border-[#007528]'
                      : 'bg-white text-[#161c26] border-[#D9DEE7] hover:bg-gray-50'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px] align-middle mr-1">
                    {photoUploaded ? 'check_circle' : 'photo_camera'}
                  </span>
                  {photoUploaded ? 'Photo Attached' : 'Attach Photo'}
                </button>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded cursor-pointer shadow-xs"
                >
                  Submit Defect Work Order (W4)
                </button>
              </div>
            </form>
          </div>
        )}

        {/* MODE 2: LOSS OR DAMAGE REPORT (RLSDDP) */}
        {activeMode === 'loss_damage' && (
          <div className="space-y-6">
            {createdLossReport && (
              <div className="bg-amber-50 border border-amber-300 border-l-4 border-l-amber-600 p-5 rounded space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold">
                      <span className="material-symbols-outlined text-[18px]">priority_high</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#161c26]">
                        RLSDDP {createdLossReport.reportNo} Officially Filed!
                      </h3>
                      <p className="text-xs text-[#5b6472]">
                        Status: <strong>For review</strong>. Visible to Property/Supply officer, Accounting officer, and Internal auditor. Asset remains in Total Assets register until formal W5 disposal completion.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveScreen('repairs')}
                    className="px-3.5 py-1.5 bg-[#161c26] text-white rounded text-xs font-semibold cursor-pointer"
                  >
                    View in Repairs &rarr;
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleLossDamageSubmit} className="max-w-2xl space-y-4 text-xs">
              <div className="p-3 bg-red-50 text-red-900 rounded border border-red-200">
                <strong>COA Government Property Accountability:</strong> Filing this report triggers formal administrative inquiry. The item is marked "Reported lost or damaged" but <em>remains counted in university Total Assets</em> until formal disposal proceedings (Workflow W5) are officially concluded.
              </div>

              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Accountable Asset Affected <span className="text-red-500">*</span>
                </label>
                <select
                  value={lossAssetId}
                  onChange={e => setLossAssetId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                >
                  {assets.slice(0, 40).map(a => (
                    <option key={a.id} value={a.id}>
                      {a.assetNo} - {a.name} ({a.campus} • {a.room || 'No Room'}) [{a.custodian}]
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Incident Classification <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(['Lost', 'Stolen', 'Accidentally Damaged'] as const).map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setIncidentType(type)}
                      className={`p-2.5 rounded text-center font-bold border transition-colors cursor-pointer ${
                        incidentType === type
                          ? 'bg-red-700 text-white border-red-700'
                          : 'bg-white text-[#5B6472] border-[#D9DEE7] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Detailed Circumstances of Loss or Damage <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={circumstances}
                  onChange={e => setCircumstances(e.target.value)}
                  placeholder="State exact date, time, physical location, witness testimonies, and factual sequence of events..."
                  className="w-full p-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  required
                />
              </div>

              <div className="p-3 bg-[#f8fafc] border border-[#D9DEE7] rounded flex items-center justify-between">
                <div>
                  <span className="font-semibold text-[#161c26] block">PNP Police Blotter / Incident Report</span>
                  <span className="text-[11px] text-[#5b6472]">Required by Internal Audit for Stolen and Lost items.</span>
                </div>
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs">
                  <input
                    type="checkbox"
                    checked={policeReportAttached}
                    onChange={e => setPoliceReportAttached(e.target.checked)}
                    className="w-4 h-4 text-[#007528] rounded"
                  />
                  <span>Police Report Attached</span>
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs font-bold rounded cursor-pointer shadow-xs flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">print</span>
                  Submit & Generate Printable RLSDDP
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
