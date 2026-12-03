import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Asset, PhysicalCountItem } from '../types';
import { TYPICAL_PROCESS_NOTICE } from '../config/workflows';
import { PROTOTYPE_TODAY_STR } from '../utils/calculations';

export const DataCheckScreen: React.FC = () => {
  const {
    assets,
    fixAssetRoom,
    fixAssetSerial,
    sampleDifferences,
    fixSampleDifference,
    testGroups,
    runAutomatedTests,
    physicalCounts,
    updatePhysicalCountItem,
    resolvePhysicalCountItem,
    openPrintableForm,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'physical_count' | 'live' | 'sample200' | 'tests64'>('physical_count');

  // Fix room modal
  const [fixingRoomAsset, setFixingRoomAsset] = useState<Asset | null>(null);
  const [assignedRoom, setAssignedRoom] = useState('Room 204');

  // Fix serial modal
  const [fixingSerialAsset, setFixingSerialAsset] = useState<Asset | null>(null);
  const [newSerialVal, setNewSerialVal] = useState('');

  // Physical count state
  const activeCount = physicalCounts[0];
  const [wrongRoomModalItem, setWrongRoomModalItem] = useState<PhysicalCountItem | null>(null);
  const [actualRoomInput, setActualRoomInput] = useState('Computer Lab 3');

  // Live missing room assets
  const missingRoomAssets = assets.filter(a => !a.room || a.room.trim() === '');
  const duplicateSerialAssets = assets.filter(a => a.hasDuplicateSerial);

  const handleOpenFixRoom = (a: Asset) => {
    setFixingRoomAsset(a);
    setAssignedRoom('Room 204');
  };

  const handleConfirmFixRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fixingRoomAsset) return;
    fixAssetRoom(fixingRoomAsset.id, assignedRoom);
    setFixingRoomAsset(null);
  };

  const handleOpenFixSerial = (a: Asset) => {
    setFixingSerialAsset(a);
    setNewSerialVal(`SN-${a.category.slice(0, 2).toUpperCase()}-FIXED-${Math.floor(1000 + Math.random() * 8999)}`);
  };

  const handleConfirmFixSerial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fixingSerialAsset) return;
    fixAssetSerial(fixingSerialAsset.id, newSerialVal);
    setFixingSerialAsset(null);
  };

  const handlePrintPCR = () => {
    if (!activeCount) return;
    openPrintableForm({
      formType: 'PCR',
      referenceNo: activeCount.countNo,
      title: 'REPORT ON THE PHYSICAL COUNT OF PROPERTY, PLANT AND EQUIPMENT',
      date: PROTOTYPE_TODAY_STR,
      campus: activeCount.campus,
      department: activeCount.department,
      items: activeCount.items.map((item, idx) => ({
        itemNo: idx + 1,
        propertyNo: item.assetNo,
        description: item.name,
        expectedLocation: `${item.expectedBuilding} - ${item.expectedRoom}`,
        foundStatus: item.foundStatus,
        findings: item.actualRoom ? `Found in ${item.actualRoom}` : item.notes || (item.isResolved ? 'Verified' : 'Pending check'),
      })),
      signatories: [
        { roleTitle: 'Inventory Counting Team Chair', name: 'Engr. Danielle Santos', designation: 'Physical Inventory Committee' },
        { roleTitle: 'Property / Supply Officer', name: 'Property Officer Ramon Lopez', designation: 'Supply Office' },
        { roleTitle: 'COA State Auditor Witness', name: 'Auditor Clarissa Tan', designation: 'Resident Auditor' },
      ],
    });
  };

  const handleConfirmWrongRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wrongRoomModalItem || !activeCount) return;
    updatePhysicalCountItem(activeCount.id, wrongRoomModalItem.assetId, 'Found in another room', actualRoomInput);
    setWrongRoomModalItem(null);
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#e2e8f0] p-6 rounded shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#161c26] tracking-tight">
              Physical Count & Inventory Data Verification
            </h1>
            <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-xs font-semibold rounded">
              Workflow W6 & COA Audit
            </span>
          </div>
          <p className="text-xs text-[#5b6472] mt-1">
            Conduct physical count walk-throughs, detect spatial omissions, resolve discrepancies, and generate Physical Count Reports (PCR).
          </p>
        </div>

        <button
          onClick={runAutomatedTests}
          className="px-4 py-2 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
        >
          <span className="material-symbols-outlined text-[17px]">restart_alt</span>
          Run 64 Integrity Tests
        </button>
      </div>

      {/* Operational Disclaimer Banner */}
      <div className="bg-[#f0f9f3] border border-[#c3e6cb] p-3.5 rounded flex items-center justify-between text-xs text-[#007528]">
        <div className="flex items-center gap-2 font-medium">
          <span className="material-symbols-outlined text-base">info</span>
          <span>
            <strong>{TYPICAL_PROCESS_NOTICE}.</strong> Physical Count status: Planned &rarr; Counting &rarr; Discrepancies found / Reconciled &rarr; Report ready &rarr; Closed.
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-6 border-b border-[#D9DEE7] pb-3 text-xs">
          <button
            onClick={() => setActiveTab('physical_count')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'physical_count'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">checklist</span>
            W6 Physical Count Audit Sheet ({activeCount ? activeCount.countNo : 'Active'})
          </button>

          <button
            onClick={() => setActiveTab('live')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'live'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">error_outline</span>
            Missing Rooms & Duplicate Serials ({missingRoomAssets.length + duplicateSerialAssets.length})
          </button>

          <button
            onClick={() => setActiveTab('sample200')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'sample200'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">find_in_page</span>
            200-Record Sample Audit (6 Discrepancies)
          </button>

          <button
            onClick={() => setActiveTab('tests64')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'tests64'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">verified</span>
            Automated Tests Suite (64 Tests in 8 Groups)
          </button>
        </div>

        {/* TAB 0: W6 PHYSICAL COUNT AUDIT SHEET */}
        {activeTab === 'physical_count' && activeCount && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-[#f8fafc] border border-[#D9DEE7] rounded">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#007528] text-sm">{activeCount.countNo}</span>
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-[#eaf5ee] text-[#007528] border border-[#c3e6cb]">
                    Status: {activeCount.status}
                  </span>
                </div>
                <p className="text-xs text-[#5b6472] mt-0.5">
                  Target: <strong>{activeCount.department}</strong> • {activeCount.campus} Campus • Date Planned: {activeCount.datePlanned}
                </p>
              </div>

              <button
                onClick={handlePrintPCR}
                className="px-4 py-2 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]">print</span>
                Print Physical Count Report (PCR)
              </button>
            </div>

            {/* Discrepancies to Fix Drawer */}
            {activeCount.items.some(i => i.foundStatus !== 'Found' && !i.isResolved) && (
              <div className="p-4 bg-amber-50 rounded border border-amber-300 space-y-3">
                <div className="flex items-center gap-2 font-bold text-amber-900 text-xs">
                  <span className="material-symbols-outlined text-[18px]">rule</span>
                  Items to Fix & Reconcile in Count Sheet (W6 Discrepancies)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {activeCount.items
                    .filter(i => i.foundStatus !== 'Found' && !i.isResolved)
                    .map(item => (
                      <div key={item.assetId} className="p-3 bg-white rounded border border-amber-200 space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="font-bold text-[#161c26] block">{item.name}</span>
                            <span className="font-mono text-[11px] text-[#5b6472]">{item.assetNo}</span>
                          </div>
                          <span className="px-2 py-0.5 text-[11px] font-bold bg-amber-100 text-amber-800 rounded">
                            {item.foundStatus}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5b6472]">
                          Expected: {item.expectedBuilding} • {item.expectedRoom}
                          {item.actualRoom && ` | Actual: ${item.actualRoom}`}
                          {item.notes && ` | Notes: ${item.notes}`}
                        </p>
                        <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
                          {item.foundStatus === 'Found in another room' && item.actualRoom && (
                            <button
                              onClick={() => resolvePhysicalCountItem(activeCount.id, item.assetId, 'Updated Room', item.actualRoom)}
                              className="px-2.5 py-1 bg-[#007528] text-white rounded font-semibold text-[11px] hover:bg-[#005c20] cursor-pointer"
                            >
                              Update Ledger Room to {item.actualRoom}
                            </button>
                          )}
                          {item.foundStatus === 'Needs repair' && (
                            <button
                              onClick={() => resolvePhysicalCountItem(activeCount.id, item.assetId, 'Transferred')}
                              className="px-2.5 py-1 bg-[#161c26] text-white rounded font-semibold text-[11px] hover:bg-black cursor-pointer"
                            >
                              Mark Checked for Repair
                            </button>
                          )}
                          {item.foundStatus === 'Not found' && (
                            <button
                              onClick={() => resolvePhysicalCountItem(activeCount.id, item.assetId, 'Marked Lost')}
                              className="px-2.5 py-1 bg-red-700 text-white rounded font-semibold text-[11px] hover:bg-red-800 cursor-pointer"
                            >
                              Mark for Loss Inquiry
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Items Counting Table */}
            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Asset Tag</th>
                    <th className="py-2.5 px-4">Item & Custodian</th>
                    <th className="py-2.5 px-4">Expected Location</th>
                    <th className="py-2.5 px-4">Physical Walkthrough Tally</th>
                    <th className="py-2.5 px-4 text-right">Audit Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  {activeCount.items.map(item => (
                    <tr key={item.assetId} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono font-bold text-[#007528]">
                        {item.assetNo}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#161c26]">{item.name}</p>
                        <p className="text-[11px] text-[#5b6472]">Custodian: {item.custodian}</p>
                        {item.notes && <p className="text-[11px] text-amber-700 italic">"{item.notes}"</p>}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#161c26]">{item.expectedRoom}</p>
                        <p className="text-[11px] text-[#5b6472]">{item.expectedBuilding}</p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => updatePhysicalCountItem(activeCount.id, item.assetId, 'Found')}
                            className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                              item.foundStatus === 'Found'
                                ? 'bg-[#007528] text-white border-[#007528]'
                                : 'bg-white text-[#5b6472] border-[#D9DEE7] hover:bg-gray-50'
                            }`}
                          >
                            ✓ Found
                          </button>
                          <button
                            onClick={() => {
                              setWrongRoomModalItem(item);
                              setActualRoomInput(item.actualRoom || 'Room 205');
                            }}
                            className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                              item.foundStatus === 'Found in another room'
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-white text-[#5b6472] border-[#D9DEE7] hover:bg-gray-50'
                            }`}
                          >
                            Wrong Room...
                          </button>
                          <button
                            onClick={() => updatePhysicalCountItem(activeCount.id, item.assetId, 'Needs repair', undefined, 'Requires technician review')}
                            className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                              item.foundStatus === 'Needs repair'
                                ? 'bg-purple-600 text-white border-purple-600'
                                : 'bg-white text-[#5b6472] border-[#D9DEE7] hover:bg-gray-50'
                            }`}
                          >
                            Needs Repair
                          </button>
                          <button
                            onClick={() => updatePhysicalCountItem(activeCount.id, item.assetId, 'Not found')}
                            className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                              item.foundStatus === 'Not found'
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-white text-[#5b6472] border-[#D9DEE7] hover:bg-gray-50'
                            }`}
                          >
                            Not Found
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {item.isResolved ? (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#eaf5ee] text-[#007528]">
                            Reconciled ✓
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800">
                            Action Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 1: LIVE MISSING ROOMS & DUPLICATE SERIALS */}
        {activeTab === 'live' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#161c26] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[#B7791F] text-[18px]">warning</span>
                    Assets with No Room Recorded ({missingRoomAssets.length} Total)
                  </h3>
                  <p className="text-xs text-[#5B6472]">
                    Campus is recognized in the ledger, but physical room tags are empty. Assigning a room decrements this counter immediately.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-[#B7791F] bg-[#FEF3C7] px-2.5 py-1 rounded">
                  Live: {missingRoomAssets.length} Unresolved
                </span>
              </div>

              <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                      <th className="py-2.5 px-4">Asset Tag</th>
                      <th className="py-2.5 px-4">Item Name</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4">Campus & Building</th>
                      <th className="py-2.5 px-4">Custodian</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9DEE7] bg-white">
                    {missingRoomAssets.slice(0, 10).map(a => (
                      <tr key={a.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-4 font-mono font-bold text-[#007528] whitespace-nowrap">
                          {a.assetNo}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-[#161c26]">{a.name}</td>
                        <td className="py-2.5 px-4 text-[#5B6472]">{a.category}</td>
                        <td className="py-2.5 px-4 text-[#161c26]">
                          {a.campus} — {a.building}
                        </td>
                        <td className="py-2.5 px-4 text-[#5B6472]">{a.custodian}</td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleOpenFixRoom(a)}
                            className="px-3 py-1 bg-[#007528] hover:bg-[#005c20] text-white rounded font-semibold text-xs cursor-pointer"
                          >
                            Fix Room
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Duplicate Serials */}
            <div className="space-y-3 pt-4 border-t border-[#D9DEE7]">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#161c26] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[#B3261E] text-[18px]">fingerprint</span>
                    Shared Duplicate Manufacturer Serials ({duplicateSerialAssets.length} Assets)
                  </h3>
                  <p className="text-xs text-[#5B6472]">
                    Hardware manufacturer serials duplicated across departments. Updating clears collision tags.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                      <th className="py-2.5 px-4">Duplicate Serial</th>
                      <th className="py-2.5 px-4">Asset Tag</th>
                      <th className="py-2.5 px-4">Item Name</th>
                      <th className="py-2.5 px-4">Location</th>
                      <th className="py-2.5 px-4 text-right">Resolve Collision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9DEE7] bg-white">
                    {duplicateSerialAssets.slice(0, 8).map(a => (
                      <tr key={a.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-4 font-mono font-bold text-red-700">{a.serialNo}</td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-[#161c26]">{a.assetNo}</td>
                        <td className="py-2.5 px-4 font-medium text-[#161c26]">{a.name}</td>
                        <td className="py-2.5 px-4 text-[#5B6472]">{a.campus} • {a.room || 'No Room'}</td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => handleOpenFixSerial(a)}
                            className="px-3 py-1 bg-[#007528] hover:bg-[#005c20] text-white rounded font-semibold text-xs cursor-pointer"
                          >
                            Assign Unique Serial
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SAMPLE 200 AUDIT */}
        {activeTab === 'sample200' && (
          <div className="space-y-4 text-xs">
            <p className="text-[#5B6472]">
              Simulated COA test of 200 physical inventory entries comparing dashboard ledger entries against original signed Property Acknowledgment Receipts:
            </p>
            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2 px-3">Asset #</th>
                    <th className="py-2 px-3">Item Description</th>
                    <th className="py-2 px-3">Field</th>
                    <th className="py-2 px-3">Dashboard Ledger</th>
                    <th className="py-2 px-3">Original Source Doc</th>
                    <th className="py-2 px-3 text-right">Resolution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  {sampleDifferences.map(diff => (
                    <tr key={diff.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#007528]">{diff.assetNo}</td>
                      <td className="py-2.5 px-3 font-medium text-[#161c26]">{diff.itemName}</td>
                      <td className="py-2.5 px-3 font-bold text-[#5b6472]">{diff.field}</td>
                      <td className="py-2.5 px-3 text-red-700 bg-red-50/50">{diff.dashboardValue}</td>
                      <td className="py-2.5 px-3 text-[#007528] bg-emerald-50/50 font-semibold">{diff.sourceValue}</td>
                      <td className="py-2.5 px-3 text-right">
                        {diff.status === 'Fixed' ? (
                          <span className="text-[#007528] font-bold">✓ Reconciled</span>
                        ) : (
                          <button
                            onClick={() => fixSampleDifference(diff.id)}
                            className="px-2.5 py-1 bg-[#007528] text-white rounded font-semibold text-xs hover:bg-[#005c20] cursor-pointer"
                          >
                            Reconcile to Source
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: TESTS 64 SUITE */}
        {activeTab === 'tests64' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {testGroups.map(grp => (
                <div key={grp.id} className="p-4 bg-[#f8fafc] rounded border border-[#D9DEE7] space-y-2 text-xs">
                  <h4 className="font-bold text-[#161c26] text-xs">{grp.title}</h4>
                  <div className="space-y-1">
                    {grp.tests.slice(0, 4).map((t, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[11px] p-1.5 bg-white rounded border border-gray-100">
                        <span className="text-[#161c26]">{t.name}</span>
                        <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                          t.status === 'Passed' ? 'bg-[#eaf5ee] text-[#007528]' : 'bg-red-100 text-red-800'
                        }`}>
                          {t.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* FIX ROOM MODAL */}
      {fixingRoomAsset && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-[#161c26]">Assign Room to Asset</h3>
            <p className="text-[#5B6472]">
              Asset <strong className="text-[#161c26]">{fixingRoomAsset.assetNo}</strong> ({fixingRoomAsset.name}) is allocated to {fixingRoomAsset.building}, {fixingRoomAsset.campus}.
            </p>
            <form onSubmit={handleConfirmFixRoom} className="space-y-3">
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Room Designation</label>
                <input
                  type="text"
                  value={assignedRoom}
                  onChange={e => setAssignedRoom(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#D9DEE7]">
                <button
                  type="button"
                  onClick={() => setFixingRoomAsset(null)}
                  className="px-3 py-1.5 border border-[#D9DEE7] rounded font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white rounded font-semibold cursor-pointer"
                >
                  Save & Verify Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FIX SERIAL MODAL */}
      {fixingSerialAsset && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-[#161c26]">Resolve Serial Number Collision</h3>
            <p className="text-[#5B6472]">
              Assign verified unique manufacturer serial number for <strong className="text-[#161c26]">{fixingSerialAsset.assetNo}</strong>:
            </p>
            <form onSubmit={handleConfirmFixSerial} className="space-y-3">
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Unique Manufacturer Serial</label>
                <input
                  type="text"
                  value={newSerialVal}
                  onChange={e => setNewSerialVal(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528] font-mono"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#D9DEE7]">
                <button
                  type="button"
                  onClick={() => setFixingSerialAsset(null)}
                  className="px-3 py-1.5 border border-[#D9DEE7] rounded font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white rounded font-semibold cursor-pointer"
                >
                  Update & Clear Duplicate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WRONG ROOM MODAL */}
      {wrongRoomModalItem && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-[#161c26]">Found in Another Room</h3>
            <p className="text-[#5B6472]">
              Asset <strong className="text-[#161c26]">{wrongRoomModalItem.name}</strong> was expected in <strong>{wrongRoomModalItem.expectedRoom}</strong>. Where was it physically discovered?
            </p>
            <form onSubmit={handleConfirmWrongRoom} className="space-y-3">
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Actual Physical Room Discovered</label>
                <input
                  type="text"
                  value={actualRoomInput}
                  onChange={e => setActualRoomInput(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#D9DEE7]">
                <button
                  type="button"
                  onClick={() => setWrongRoomModalItem(null)}
                  className="px-3 py-1.5 border border-[#D9DEE7] rounded font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white rounded font-semibold cursor-pointer"
                >
                  Tag Location Discrepancy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
