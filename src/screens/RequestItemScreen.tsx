import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { AssetCategory, CampusName, RequestItem } from '../types';

export const RequestItemScreen: React.FC = () => {
  const { currentCampus, currentUser, createRequest, recordRequestAsAsset, setSelectedAssetId, setActiveScreen, showToast } = useApp();

  // 3-step wizard state
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(3); // Default to Step 3 review to match Screen 8 mockup, but allow 1 & 2!
  const [submittedReq, setSubmittedReq] = useState<RequestItem | null>(null);

  // Form Fields
  const [itemName, setItemName] = useState('Epson EB-X51 XGA 3LCD Projector');
  const [category, setCategory] = useState<AssetCategory>('Audio-Visual');
  const [quantity, setQuantity] = useState(2);
  const [unitCost, setUnitCost] = useState(28000);

  const [campus, setCampusVal] = useState<CampusName>(
    currentCampus === 'All campuses' ? 'Talisay' : currentCampus
  );
  const [department, setDepartment] = useState('College of Engineering');
  const [requiredDate, setRequiredDate] = useState('2026-11-15');
  const [justification, setJustification] = useState(
    'Replacement for burned out classroom projector in Lecture Hall 2 for 1st Semester classes. Existing projector diagnosed with dead power board and optical panel degradation by campus IT technician.'
  );

  const [deliveryRemarks, setDeliveryRemarks] = useState(
    'Please deliver directly to Room COE-LH2, Engineering Complex Bld. Attention: Engr. M. Sison'
  );
  const [chargeCode, setChargeCode] = useState('COE-2024-CAPEX-0921 (Engineering Equipment Fund)');
  const [designatedReceiver, setDesignatedReceiver] = useState('Engr. J. Dela Cruz (Lab Custodian)');
  const [attested, setAttested] = useState(true);

  const totalCost = quantity * unitCost;

  const handleSubmitRequisition = () => {
    if (!attested) {
      showToast('Please certify the COA & RA 9184 compliance attestation checkbox.', 'warning');
      return;
    }
    const req = createRequest({
      itemName,
      category,
      quantity,
      estimatedCost: totalCost,
      campus,
      department,
      justification,
      deliveryRemarks,
      chargeCode,
    });
    setSubmittedReq(req);
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Breadcrumb & Back */}
      <div className="flex items-center justify-between pb-2 border-b border-[#D9DEE7]">
        <div className="flex items-center space-x-2 text-xs text-[#5B6472]">
          <button onClick={() => setActiveScreen('home')} className="hover:text-[#00279c]">
            Home
          </button>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span>Everyday tasks</span>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="font-semibold text-[#161c26]">Request an item (requisition)</span>
        </div>
        <button
          onClick={() => setActiveScreen('home')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D9DEE7] rounded-[4px] text-xs font-semibold text-[#161c26] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[15px]">arrow_back</span>
          Back
        </button>
      </div>

      {/* Confirmation / Requisition Toast Banner (matching Screen 8) */}
      {submittedReq && (
        <div className="bg-white border border-[#006e24]/40 border-l-4 border-l-[#006e24] p-4 rounded-[6px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in fade-in">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#E8F5E9] flex items-center justify-center shrink-0 text-[#006e24]">
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
            </div>
            <div>
              <p className="font-bold text-[#161c26] text-sm">Requisition Transmission Logged</p>
              <p className="text-xs text-[#5B6472]">
                Your request <strong className="text-[#161c26] font-mono">{submittedReq.requestNo}</strong>{' '}
                was sent to your department head (<strong className="text-[#161c26]">Dean R. Villanueva</strong>) for initial signature and technical validation.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (submittedReq) {
                  const asset = recordRequestAsAsset(submittedReq.id);
                  setSelectedAssetId(asset.id);
                  setActiveScreen('all-assets');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#007528] text-white font-bold text-xs rounded hover:bg-[#005c20] whitespace-nowrap shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">playlist_add_check</span>
              Direct Record to Active Assets
            </button>
            <button
              onClick={() => setActiveScreen('requests')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[#161c26] bg-white border border-[#e2e8f0] font-semibold text-xs hover:bg-[#f8fafc] whitespace-nowrap rounded cursor-pointer"
            >
              Track in Requests
              <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
            </button>
          </div>
        </div>
      )}

      {/* 3-Step Requisition Workflow Indicator */}
      <section className="bg-white border border-[#D9DEE7] rounded-[6px] p-5 shadow-xs">
        <div className="text-[11px] font-bold text-[#5B6472] uppercase tracking-wider mb-4">
          Requisition Progress Workflow
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Step 1 */}
          <button
            onClick={() => setCurrentStep(1)}
            className={`flex items-center gap-3 p-3 rounded border text-left cursor-pointer transition-colors ${
              currentStep === 1
                ? 'bg-white border-2 border-[#007528]'
                : currentStep > 1
                ? 'bg-[#eaf5ee] border-[#007528]/40'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                currentStep > 1
                  ? 'bg-[#007528] text-white'
                  : currentStep === 1
                  ? 'bg-[#007528] text-white'
                  : 'bg-[#f1f5f9] text-[#5b6472]'
              }`}
            >
              {currentStep > 1 ? (
                <span className="material-symbols-outlined text-[16px]">check</span>
              ) : (
                '1'
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-bold text-[#5b6472]">
                Step 1 • {currentStep > 1 ? 'Finished' : 'Active'}
              </p>
              <h2 className="text-xs font-bold text-[#161c26] truncate">What do you need</h2>
              <p className="text-[11px] text-[#5b6472] truncate">
                {itemName} (Qty: {quantity})
              </p>
            </div>
          </button>

          {/* Step 2 */}
          <button
            onClick={() => setCurrentStep(2)}
            className={`flex items-center gap-3 p-3 rounded border text-left cursor-pointer transition-colors ${
              currentStep === 2
                ? 'bg-white border-2 border-[#007528]'
                : currentStep > 2
                ? 'bg-[#eaf5ee] border-[#007528]/40'
                : 'bg-white border-[#e2e8f0]'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                currentStep > 2
                  ? 'bg-[#007528] text-white'
                  : currentStep === 2
                  ? 'bg-[#007528] text-white'
                  : 'bg-[#f1f5f9] text-[#5b6472]'
              }`}
            >
              {currentStep > 2 ? (
                <span className="material-symbols-outlined text-[16px]">check</span>
              ) : (
                '2'
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-bold text-[#5b6472]">
                Step 2 • {currentStep > 2 ? 'Finished' : currentStep === 2 ? 'Active' : 'Pending'}
              </p>
              <h2 className="text-xs font-bold text-[#161c26] truncate">Why you need it</h2>
              <p className="text-[11px] text-[#5b6472] truncate">{department} • Class Hall 2</p>
            </div>
          </button>

          {/* Step 3 */}
          <button
            onClick={() => setCurrentStep(3)}
            className={`flex items-center gap-3 p-3 rounded border text-left cursor-pointer transition-colors ${
              currentStep === 3
                ? 'bg-white border-2 border-[#007528]'
                : 'bg-[#f8fafc] border-[#e2e8f0]'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                currentStep === 3 ? 'bg-[#007528] text-white' : 'bg-[#f1f5f9] text-[#5b6472]'
              }`}
            >
              3
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-bold text-[#007528]">Step 3 • Active Review</p>
              <h2 className="text-xs font-bold text-[#161c26] truncate">Review and submit</h2>
              <p className="text-[11px] text-[#5b6472] truncate">Sign-off & dispatch requisition</p>
            </div>
          </button>
        </div>
      </section>

      {/* Main Form & Approval Route Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form Canvas (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
          {/* STEP 1 FORM */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="border-b border-[#D9DEE7] pb-3">
                <h3 className="text-lg font-bold text-[#161c26]">Step 1: Item Details & Specifications</h3>
                <p className="text-xs text-[#5B6472]">Describe the equipment or materials requested.</p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Item Title / Model *</label>
                  <input
                    type="text"
                    value={itemName}
                    onChange={e => setItemName(e.target.value)}
                    className="w-full h-9 px-3 border border-[#D9DEE7] rounded-[4px] text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-[#161c26] block mb-1">Asset Category</label>
                    <select
                      value={category}
                      onChange={e => setCategory(e.target.value as AssetCategory)}
                      className="w-full h-9 px-2 border border-[#D9DEE7] rounded-[4px] text-xs"
                    >
                      <option value="Audio-Visual">Audio-Visual</option>
                      <option value="IT Equipment">IT Equipment</option>
                      <option value="Furniture and Fixtures">Furniture and Fixtures</option>
                      <option value="Laboratory Equipment">Laboratory Equipment</option>
                      <option value="Office Equipment">Office Equipment</option>
                      <option value="Sports Equipment">Sports Equipment</option>
                      <option value="Vehicles">Vehicles</option>
                      <option value="Others">Others</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-[#161c26] block mb-1">Quantity Requested</label>
                    <input
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={e => setQuantity(Number(e.target.value))}
                      className="w-full h-9 px-3 border border-[#D9DEE7] rounded-[4px] text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#161c26] block mb-1">Estimated Unit Price (PHP)</label>
                    <input
                      type="number"
                      min="1"
                      value={unitCost}
                      onChange={e => setUnitCost(Number(e.target.value))}
                      className="w-full h-9 px-3 border border-[#D9DEE7] rounded-[4px] text-xs"
                    />
                  </div>
                </div>

                <div className="p-3 bg-[#f0f3ff] rounded border border-[#D9DEE7] flex justify-between items-center font-semibold text-xs">
                  <span>Computed Total Allocation:</span>
                  <span className="text-[#00279c] font-bold text-sm">
                    PHP {totalCost.toLocaleString()}.00
                  </span>
                </div>

                <div className="pt-3 border-t border-[#D9DEE7] flex justify-end">
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="px-4 py-2 bg-[#1F3FBF] hover:bg-[#162E8C] text-white font-semibold rounded-[4px] text-xs flex items-center gap-1 cursor-pointer"
                  >
                    Proceed to Step 2: Operational Justification
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 FORM */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="border-b border-[#D9DEE7] pb-3">
                <h3 className="text-lg font-bold text-[#161c26]">Step 2: Operational Justification & Target Room</h3>
                <p className="text-xs text-[#5B6472]">State why your college or unit requires this equipment allocation.</p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-[#161c26] block mb-1">Campus</label>
                    <select
                      value={campus}
                      onChange={e => setCampusVal(e.target.value as CampusName)}
                      className="w-full h-9 px-2 border border-[#D9DEE7] rounded-[4px] text-xs bg-[#F5F7FA]"
                    >
                      <option value="Talisay">Talisay Main</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-[#161c26] block mb-1">Department</label>
                    <input
                      type="text"
                      value={department}
                      onChange={e => setDepartment(e.target.value)}
                      className="w-full h-9 px-3 border border-[#D9DEE7] rounded-[4px] text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Required In-Class Date</label>
                  <input
                    type="date"
                    value={requiredDate}
                    onChange={e => setRequiredDate(e.target.value)}
                    className="w-full h-9 px-3 border border-[#D9DEE7] rounded-[4px] text-xs"
                  />
                </div>

                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Operational Justification *</label>
                  <textarea
                    rows={4}
                    value={justification}
                    onChange={e => setJustification(e.target.value)}
                    className="w-full p-3 border border-[#D9DEE7] rounded-[4px] text-xs leading-relaxed"
                  />
                </div>

                <div className="pt-3 border-t border-[#D9DEE7] flex justify-between">
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="px-3.5 py-2 border border-[#D9DEE7] text-[#161c26] rounded-[4px] font-semibold text-xs cursor-pointer"
                  >
                    Back to Step 1
                  </button>
                  <button
                    onClick={() => setCurrentStep(3)}
                    className="px-4 py-2 bg-[#1F3FBF] hover:bg-[#162E8C] text-white font-semibold rounded-[4px] text-xs flex items-center gap-1 cursor-pointer"
                  >
                    Proceed to Step 3: Review & Submit
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3 REVIEW & SUBMIT (Exact Stitch Screen 8 layout) */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#D9DEE7] pb-4">
                <div>
                  <h2 className="text-xl font-bold text-[#161c26]">
                    Requisition Summary & Attestation
                  </h2>
                  <p className="text-xs text-[#5B6472] mt-0.5">
                    Please review item specifications, allocated unit funding, and curriculum requirements before sending.
                  </p>
                </div>
                <span className="px-2.5 py-1 text-[11px] font-bold rounded-[4px] bg-[#FEF3C7] text-[#B7791F] border border-[#FDE68A]">
                  Draft Pending Submission
                </span>
              </div>

              {/* Detailed Summary Box */}
              <div className="bg-[#F5F7FA] border border-[#D9DEE7] rounded-[6px] p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#5B6472]">
                      Selected Item Details
                    </span>
                    <p className="text-base font-bold text-[#161c26] mt-1">{itemName}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="px-2 py-0.5 text-[11px] rounded-[4px] bg-white border border-[#D9DEE7] text-[#5B6472]">
                        Category: {category}
                      </span>
                      <span className="px-2 py-0.5 text-[11px] rounded-[4px] bg-[#E8F5E9] text-[#006e24] font-bold">
                        Quantity: {quantity} units
                      </span>
                    </div>
                  </div>
                  <div className="md:text-right border-t md:border-t-0 pt-2 md:pt-0 border-[#D9DEE7]">
                    <span className="text-[10px] font-bold uppercase text-[#5B6472]">
                      Financial Allocation
                    </span>
                    <p className="text-2xl font-bold text-[#00279c] mt-1">
                      PHP {totalCost.toLocaleString()}.00
                    </p>
                    <p className="text-xs text-[#5B6472]">
                      PHP {unitCost.toLocaleString()}.00 each ({department} Capital Outlay)
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#D9DEE7] pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[11px] text-[#5B6472] block mb-1">Target Campus & Division</span>
                    <div className="flex items-center gap-1.5 text-[#161c26] font-semibold">
                      <span className="material-symbols-outlined text-[16px] text-[#5B6472]">apartment</span>
                      {campus} (Main) — {department}
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#5B6472] block mb-1">Required In-Class Date</span>
                    <div className="flex items-center gap-1.5 text-[#161c26] font-semibold">
                      <span className="material-symbols-outlined text-[16px] text-[#5B6472]">
                        calendar_today
                      </span>
                      {requiredDate} (Prior to Examination Cycle)
                    </div>
                  </div>
                </div>

                {/* Justification quote */}
                <div className="border-t border-[#D9DEE7] pt-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase text-[#5B6472]">
                      Operational Justification
                    </span>
                    <button
                      onClick={() => setCurrentStep(2)}
                      className="text-xs text-[#00279c] hover:underline flex items-center gap-0.5 font-semibold"
                    >
                      <span className="material-symbols-outlined text-[14px]">edit</span> Edit narrative
                    </button>
                  </div>
                  <blockquote className="bg-white border-l-4 border-l-[#1f3fbf] p-3 text-xs text-[#161c26] italic rounded-r-[4px] border border-[#D9DEE7]">
                    "{justification}"
                  </blockquote>
                </div>
              </div>

              {/* Form Validation Fields */}
              <div className="space-y-4 pt-1 text-xs">
                <div>
                  <label className="flex items-center gap-1 font-semibold text-[#161c26] mb-1">
                    Requisitioning Officer Notes / Delivery Remarks
                    <span
                      className="material-symbols-outlined text-[15px] text-[#5B6472] cursor-help"
                      title="Explain special delivery instructions or physical room access constraints"
                    >
                      help_outline
                    </span>
                  </label>
                  <input
                    type="text"
                    value={deliveryRemarks}
                    onChange={e => setDeliveryRemarks(e.target.value)}
                    className="w-full h-9 px-3 bg-white text-xs rounded-[4px] border border-[#D9DEE7] text-[#161c26] focus:border-[#1f3fbf]"
                  />
                  <span className="text-[11px] text-[#5B6472] block mt-1">
                    Specify floor, building room assignment, and contact phone number.
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center gap-1 font-semibold text-[#161c26] mb-1">
                      Account Charge Code
                      <span
                        className="material-symbols-outlined text-[15px] text-[#5B6472] cursor-help"
                        title="Charge code assigned to department for operational supplies"
                      >
                        help_outline
                      </span>
                    </label>
                    <select
                      value={chargeCode}
                      onChange={e => setChargeCode(e.target.value)}
                      className="w-full h-9 px-3 bg-white text-xs rounded-[4px] border border-[#D9DEE7] text-[#161c26] focus:border-[#1f3fbf]"
                    >
                      <option value="COE-2024-CAPEX-0921 (Engineering Equipment Fund)">
                        COE-2024-CAPEX-0921 (Engineering Equipment Fund)
                      </option>
                      <option value="COE-2024-OPEX-0412 (General Maintenance)">
                        COE-2024-OPEX-0412 (General Maintenance)
                      </option>
                      <option value="APP-SUC-2026-ICT (Institutional Tech Upgrades)">
                        APP-SUC-2026-ICT (Institutional Tech Upgrades)
                      </option>
                    </select>
                    <span className="text-[11px] text-[#5B6472] block mt-1">
                      Matches approved 2026 Annual Procurement Plan (APP).
                    </span>
                  </div>
                  <div>
                    <label className="flex items-center gap-1 font-semibold text-[#161c26] mb-1">
                      Designated Receiver Alternate
                      <span
                        className="material-symbols-outlined text-[15px] text-[#5B6472] cursor-help"
                        title="Authorized individual if applicant is in lecture"
                      >
                        help_outline
                      </span>
                    </label>
                    <input
                      type="text"
                      value={designatedReceiver}
                      onChange={e => setDesignatedReceiver(e.target.value)}
                      className="w-full h-9 px-3 bg-white text-xs rounded-[4px] border border-[#D9DEE7] text-[#161c26] focus:border-[#1f3fbf]"
                    />
                    <span className="text-[11px] text-[#5B6472] block mt-1">
                      Must present valid CHMSU Employee ID badge upon inspection.
                    </span>
                  </div>
                </div>

                {/* Attestation Checkbox */}
                <div className="flex items-start gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="attest-checkbox"
                    checked={attested}
                    onChange={e => setAttested(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D9DEE7] text-[#1f3fbf]"
                  />
                  <label htmlFor="attest-checkbox" className="text-xs text-[#5B6472] leading-snug cursor-pointer">
                    I certify that the items requested are strictly for university academic and instruction purposes in accordance with Commission on Audit (COA) circulars and Republic Act 9184 guidelines.
                  </label>
                </div>

                {/* Action Bar */}
                <div className="flex items-center justify-between pt-4 border-t border-[#D9DEE7]">
                  <button
                    type="button"
                    onClick={() => {
                      showToast('Draft saved to local session.', 'info');
                    }}
                    className="px-4 py-2 bg-white border border-[#D9DEE7] text-[#161c26] font-semibold text-xs rounded-[4px] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
                  >
                    Save as Draft
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="px-4 py-2 bg-white border border-[#D9DEE7] text-[#161c26] font-semibold text-xs rounded-[4px] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
                    >
                      Back to Step 2
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitRequisition}
                      className="px-5 py-2 bg-[#007528] hover:bg-[#005c20] text-white font-bold text-xs rounded transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
                    >
                      <span className="material-symbols-outlined text-[17px]">send</span>
                      Transmit Requisition
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Approval Chain Preview (4 cols) matching Screen 8 */}
        <div className="lg:col-span-4 space-y-4 text-xs">
          <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-5 shadow-xs">
            <h3 className="text-base font-bold text-[#161c26] mb-1">Standard Requisition Route</h3>
            <p className="text-[#5B6472] mb-4">
              Hierarchical sign-off required for IT and Capital Outlay requests exceeding PHP 50,000.
            </p>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-[2px] before:bg-[#D9DEE7]">
              {/* Stage 1 */}
              <div className="relative flex items-start gap-3">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-[#006e24] flex items-center justify-center text-white">
                  <span className="material-symbols-outlined text-[13px]">check</span>
                </div>
                <div>
                  <p className="font-bold text-[#161c26]">Requisition Prepared</p>
                  <p className="text-[#5B6472]">{currentUser.name} (Faculty)</p>
                  <span className="text-[10px] font-bold text-[#006e24]">Ready to forward</span>
                </div>
              </div>

              {/* Stage 2 */}
              <div className="relative flex items-start gap-3">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-[#1F3FBF] flex items-center justify-center text-white">
                  <span className="material-symbols-outlined text-[13px]">hourglass_top</span>
                </div>
                <div>
                  <p className="font-bold text-[#161c26]">1st Endorsement</p>
                  <p className="text-[#5B6472]">Dean R. Villanueva (College Dean)</p>
                  <span className="text-[10px] font-bold text-[#00279c]">Immediate Next Recipient</span>
                </div>
              </div>

              {/* Stage 3 */}
              <div className="relative flex items-start gap-3">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-white border-2 border-[#D9DEE7] flex items-center justify-center text-[#5B6472]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D9DEE7]" />
                </div>
                <div>
                  <p className="font-bold text-[#161c26]">Supply & Property Office</p>
                  <p className="text-[#5B6472]">Inventory & Technical Verification</p>
                  <span className="text-[10px] text-[#5B6472]">Pending Dean Approval</span>
                </div>
              </div>

              {/* Stage 4 */}
              <div className="relative flex items-start gap-3">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-white border-2 border-[#D9DEE7] flex items-center justify-center text-[#5B6472]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D9DEE7]" />
                </div>
                <div>
                  <p className="font-bold text-[#161c26]">VP for Administration</p>
                  <p className="text-[#5B6472]">Final Purchase Order Approval</p>
                  <span className="text-[10px] text-[#5B6472]">Financial clearance</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#D9DEE7] bg-[#F5F7FA] -mx-5 -mb-5 p-4 rounded-b-[6px]">
              <div className="flex items-center gap-2 text-[#5B6472]">
                <span className="material-symbols-outlined text-[17px] text-[#B7791F]">timelapse</span>
                <span>
                  Estimated approval turnaround: <strong className="text-[#161c26]">3–5 working days</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Pre-Audit Attachment Card */}
          <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-2 font-bold text-[#161c26]">
              <span className="material-symbols-outlined text-[#00279c] text-[18px]">
                assignment_turned_in
              </span>
              <h4>Attached Pre-Audit Files</h4>
            </div>
            <ul className="divide-y divide-[#D9DEE7] text-xs">
              <li className="py-2 flex items-center justify-between">
                <span className="truncate pr-2 font-medium">IT_Defect_Inspection_Report_LH2.pdf</span>
                <span className="text-[#5B6472] font-mono whitespace-nowrap">420 KB</span>
              </li>
              <li className="py-2 flex items-center justify-between">
                <span className="truncate pr-2 font-medium">Canvass_Three_Quotations.pdf</span>
                <span className="text-[#5B6472] font-mono whitespace-nowrap">1.8 MB</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
