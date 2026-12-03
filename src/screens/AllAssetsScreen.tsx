import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { AssetCategory, CampusName } from '../types';
import { formatCurrency, calculateAssetFinancials } from '../utils/calculations';
import { AssetQrCode } from '../components/AssetQrCode';
import { getAssetQrPayload, downloadAssetQrPng } from '../utils/qrHelper';
import { downloadServerCsvExport } from '../services/apiClient';

export const AllAssetsScreen: React.FC = () => {
  const {
    assets,
    currentRole,
    globalSearch,
    selectedAssetId,
    setSelectedAssetId,
    setActiveScreen,
    addAsset,
    updateAsset,
    openQrTagModal,
    openQrScanner,
    showToast,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState(globalSearch || '');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [buildingFilter, setBuildingFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'assetNo' | 'name' | 'cost' | 'acquisitionDate'>('assetNo');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [drawerTab, setDrawerTab] = useState<'general' | 'it' | 'repairs' | 'life'>('general');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Sync top bar search when user presses Enter there
  useEffect(() => {
    if (globalSearch) {
      setSearchTerm(globalSearch);
      setCurrentPage(1);
    }
  }, [globalSearch]);

  // Add Asset form state
  const [newAssetName, setNewAssetName] = useState('');
  const [newAssetCategory, setNewAssetCategory] = useState<AssetCategory>('IT Equipment');
  const [newAssetCampus, setNewAssetCampus] = useState<CampusName>('Talisay');
  const [newAssetBuilding, setNewAssetBuilding] = useState('Engineering Complex & Tech Hub');
  const [newAssetRoom, setNewAssetRoom] = useState('Room 101');
  const [newAssetCustodian, setNewAssetCustodian] = useState('Engr. Danielle Santos');
  const [newAssetCost, setNewAssetCost] = useState(45000);
  const [newAssetSerial, setNewAssetSerial] = useState('SN-IT-2026-9912');

  // Edit Asset controlled form state
  const [editName, setEditName] = useState('');
  const [editBldg, setEditBldg] = useState('');
  const [editRoom, setEditRoom] = useState('');
  const [editCustodian, setEditCustodian] = useState('');

  const filteredAssets = useMemo(() => {
    return assets.filter(item => {
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const matchesQuery =
          item.assetNo.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.serialNo.toLowerCase().includes(q) ||
          item.custodian.toLowerCase().includes(q) ||
          item.room.toLowerCase().includes(q) ||
          item.department.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (buildingFilter !== 'all' && item.building !== buildingFilter) return false;
      return true;
    });
  }, [assets, searchTerm, categoryFilter, statusFilter, buildingFilter]);

  const sortedAssets = useMemo(() => {
    return [...filteredAssets].sort((a, b) => {
      let valA: string | number = a[sortBy];
      let valB: string | number = b[sortBy];
      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredAssets, sortBy, sortOrder]);

  const totalPages = Math.ceil(sortedAssets.length / pageSize) || 1;
  const paginatedAssets = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedAssets.slice(start, start + pageSize);
  }, [sortedAssets, currentPage, pageSize]);

  const selectedAsset = useMemo(() => {
    return assets.find(a => a.id === selectedAssetId) || paginatedAssets[0] || assets[0];
  }, [assets, selectedAssetId, paginatedAssets]);

  const assetFin = useMemo(() => {
    if (!selectedAsset) return null;
    return calculateAssetFinancials(selectedAsset);
  }, [selectedAsset]);

  // Reset tab to 'general' if switching from IT asset to non-IT asset
  useEffect(() => {
    if (selectedAsset && !selectedAsset.isIT && drawerTab === 'it') {
      setDrawerTab('general');
    }
  }, [selectedAsset, drawerTab]);

  const handleSelectAsset = (assetId: string) => {
    setSelectedAssetId(assetId);
    setMobileDetailOpen(true);
  };

  const handleOpenEdit = () => {
    if (!selectedAsset) return;
    setEditName(selectedAsset.name);
    setEditBldg(selectedAsset.building);
    setEditRoom(selectedAsset.room);
    setEditCustodian(selectedAsset.custodian);
    setIsEditModalOpen(true);
  };

  const handleCreateAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssetName.trim()) {
      showToast('Please enter an item name.', 'warning');
      return;
    }
    const created = addAsset({
      name: newAssetName,
      category: newAssetCategory,
      campus: newAssetCampus,
      building: newAssetBuilding,
      room: newAssetRoom,
      custodian: newAssetCustodian,
      cost: Number(newAssetCost),
      serialNo: newAssetSerial,
    });
    setSelectedAssetId(created.id);
    setIsAddModalOpen(false);
    setNewAssetName('');
    openQrTagModal(created);
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    const filename = `CHMSU_Asset_Register_${new Date().toISOString().slice(0, 10)}`;
    const headers = [
      'Asset No',
      'Item Name',
      'Category',
      'Campus',
      'Building',
      'Room',
      'Custodian',
      'Status',
      'Cost (PHP)',
      'Serial No',
    ];
    const rows = sortedAssets.slice(0, 1000).map(a => [
      a.assetNo,
      a.name,
      a.category,
      a.campus,
      a.building,
      a.room || 'Unassigned',
      a.custodian,
      a.status,
      a.cost,
      a.serialNo,
    ]);

    const downloadedFromServer = await downloadServerCsvExport({ filename, headers, rows });

    if (!downloadedFromServer) {
      // Fallback client CSV download
      const csvText = [
        headers.map(h => `"${h}"`).join(','),
        ...rows.map(r => r.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')),
      ].join('\n');
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }

    setIsExporting(false);
    showToast(`Exported ${rows.length.toLocaleString()} equipment records to CSV.`, 'success');
  };

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    buildingFilter !== 'all';

  const renderDetailPanel = () => {
    if (!selectedAsset) return null;

    return (
      <div className="bg-white border border-[#E5E7EB] rounded-lg flex flex-col overflow-hidden h-full">
        {/* Panel Header */}
        <div className="p-5 border-b border-[#E5E7EB] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[12.5px]">
              <button
                onClick={() => setMobileDetailOpen(false)}
                className="xl:hidden -ml-1.5 p-1.5 text-[#4B5563] hover:text-[#111827] rounded-md flex items-center gap-1 cursor-pointer"
                aria-label="Back to equipment list"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                <span className="font-medium">Back</span>
              </button>
              <span className="font-mono font-semibold text-[#006B26]">{selectedAsset.assetNo}</span>
              <span className="text-[#D1D5DB]" aria-hidden="true">
                ·
              </span>
              <span
                className={`font-medium ${
                  selectedAsset.status === 'Under repair' ? 'text-[#B45309]' : 'text-[#006B26]'
                }`}
              >
                {selectedAsset.status}
              </span>
            </div>

            <button
              onClick={() => setActiveScreen('report-problem')}
              className="px-2.5 py-1.5 text-[12px] font-medium text-[#B45309] hover:bg-[#FEF3C7]/60 border border-[#F59E0B]/40 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Report issue
            </button>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-[#111827] leading-snug">
              {selectedAsset.name}
            </h2>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              {selectedAsset.department} · {selectedAsset.campus} Campus
            </p>
          </div>
        </div>

        {/* Clean Tabs */}
        <div className="border-b border-[#E5E7EB] px-5 flex items-center gap-5 text-[13px] overflow-x-auto no-scrollbar">
          {[
            { id: 'general' as const, label: 'Details' },
            ...(selectedAsset.isIT ? [{ id: 'it' as const, label: 'IT Specs' }] : []),
            { id: 'repairs' as const, label: `Repairs (${selectedAsset.repairsCount || 0})` },
            { id: 'life' as const, label: 'History' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setDrawerTab(tab.id)}
              className={`py-3 border-b-2 -mb-px font-medium whitespace-nowrap transition-colors cursor-pointer ${
                drawerTab === tab.id
                  ? 'border-[#006B26] text-[#006B26]'
                  : 'border-transparent text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="p-5 flex-1 overflow-y-auto space-y-5 text-[13px]">
          {drawerTab === 'general' && (
            <div className="space-y-5">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
                <div>
                  <dt className="text-[12px] text-[#6B7280]">Category</dt>
                  <dd className="font-medium text-[#111827] mt-0.5">{selectedAsset.category}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#6B7280]">Serial Number</dt>
                  <dd className="font-mono text-[12.5px] text-[#111827] mt-0.5">
                    {selectedAsset.serialNo}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#6B7280]">Purchase Cost</dt>
                  <dd className="font-mono font-medium text-[#111827] mt-0.5 tabular-nums">
                    {formatCurrency(selectedAsset.cost)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#6B7280]">Current Book Value</dt>
                  <dd className="font-mono font-medium text-[#006B26] mt-0.5 tabular-nums">
                    {formatCurrency(assetFin?.bookValue || 0)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#6B7280]">Location</dt>
                  <dd className="font-medium text-[#111827] mt-0.5">{selectedAsset.building}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#6B7280]">Room</dt>
                  <dd className="font-medium text-[#111827] mt-0.5">
                    {selectedAsset.room || (
                      <span className="text-[#B45309]">Not assigned yet</span>
                    )}
                  </dd>
                </div>
                <div className="col-span-2 pt-3 border-t border-[#F3F4F6]">
                  <dt className="text-[12px] text-[#6B7280]">Person Responsible (Custodian)</dt>
                  <dd className="font-medium text-[#111827] mt-0.5">{selectedAsset.custodian}</dd>
                  <dd className="text-[12px] text-[#6B7280]">{selectedAsset.department}</dd>
                </div>
              </dl>

              {/* Property QR Tag Section */}
              <div className="pt-4 border-t border-[#E5E7EB] flex items-center gap-4">
                <AssetQrCode
                  value={getAssetQrPayload(selectedAsset)}
                  size={84}
                  className="shrink-0"
                  alt={`QR Code for ${selectedAsset.assetNo}`}
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <div className="text-[13.5px] font-semibold text-[#111827]">
                      Property QR Sticker
                    </div>
                    <p className="text-[12px] text-[#6B7280] mt-0.5">
                      {selectedAsset.qrTagPrinted ? 'Sticker printed' : 'Ready to print'} · Encodes tag {selectedAsset.assetNo}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => openQrTagModal(selectedAsset)}
                      className="px-3 py-1.5 bg-[#006B26] hover:bg-[#00551E] text-white text-[12px] font-medium rounded-md cursor-pointer"
                    >
                      Print Sticker
                    </button>
                    <button
                      onClick={() => downloadAssetQrPng(selectedAsset)}
                      className="px-3 py-1.5 bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] text-[#111827] text-[12px] font-medium rounded-md cursor-pointer"
                    >
                      Save PNG
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5E7EB] text-[12px] text-[#4B5563] leading-relaxed">
                <span className="font-semibold text-[#111827]">Depreciation note:</span>{' '}
                {assetFin?.yearsInService} yrs in service out of {selectedAsset.usefulLifeYears} yrs useful life.
                Annual straight-line depreciation is{' '}
                <span className="font-mono tabular-nums">
                  {formatCurrency(assetFin?.yearlyDepreciation || 0)}
                </span>{' '}
                with a 5% residual value floor ({formatCurrency(assetFin?.residualValue || 0)}).
              </div>
            </div>
          )}

          {drawerTab === 'it' && selectedAsset.itSpecs && (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <dt className="text-[12px] text-[#6B7280]">Processor</dt>
                <dd className="font-medium text-[#111827] mt-0.5">{selectedAsset.itSpecs.processor}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#6B7280]">Memory (RAM)</dt>
                <dd className="font-medium text-[#111827] mt-0.5">{selectedAsset.itSpecs.ram}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#6B7280]">Storage</dt>
                <dd className="font-medium text-[#111827] mt-0.5">{selectedAsset.itSpecs.storage}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#6B7280]">Operating System</dt>
                <dd className="font-medium text-[#111827] mt-0.5">{selectedAsset.itSpecs.os}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#6B7280]">Network</dt>
                <dd className="font-medium text-[#111827] mt-0.5">{selectedAsset.itSpecs.network}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#6B7280]">MAC Address</dt>
                <dd className="font-mono text-[12px] text-[#111827] mt-0.5">
                  {selectedAsset.itSpecs.macAddress}
                </dd>
              </div>
              <div className="col-span-2 pt-3 border-t border-[#F3F4F6]">
                <dt className="text-[12px] text-[#6B7280]">Installed Software</dt>
                <dd className="text-[#111827] mt-1">
                  {selectedAsset.itSpecs.installedSoftware.join(' · ') || 'None listed'}
                </dd>
              </div>
            </dl>
          )}

          {drawerTab === 'repairs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#111827]">
                  Past Maintenance ({selectedAsset.repairsCount || 0})
                </span>
                <button
                  onClick={() => setActiveScreen('report-problem')}
                  className="text-[#006B26] font-medium hover:underline cursor-pointer"
                >
                  Log new issue
                </button>
              </div>

              <div className="divide-y divide-[#F3F4F6] border-t border-[#E5E7EB]">
                <div className="py-3 space-y-1">
                  <div className="flex justify-between font-medium text-[#111827]">
                    <span>Battery / Power Replacement</span>
                    <span className="font-mono text-[12px] text-[#6B7280]">2026-01-14</span>
                  </div>
                  <p className="text-[12.5px] text-[#4B5563]">
                    Depleted battery cell replaced under university maintenance contract.
                  </p>
                  <p className="text-[12px] text-[#6B7280] font-mono">
                    PHP 4,200.00 · External Service
                  </p>
                </div>
                <div className="py-3 space-y-1">
                  <div className="flex justify-between font-medium text-[#111827]">
                    <span>Preventative Cleaning &amp; Inspection</span>
                    <span className="font-mono text-[12px] text-[#6B7280]">2025-07-22</span>
                  </div>
                  <p className="text-[12.5px] text-[#4B5563]">
                    Routine cleaning and thermal inspection by Campus MIS Unit.
                  </p>
                  <p className="text-[12px] text-[#6B7280] font-mono">
                    PHP 450.00 · In-House
                  </p>
                </div>
              </div>
            </div>
          )}

          {drawerTab === 'life' && (
            <ol className="space-y-4 border-l border-[#E5E7EB] pl-4 ml-1">
              <li>
                <div className="text-[12px] font-mono text-[#6B7280]">{selectedAsset.acquisitionDate}</div>
                <div className="font-medium text-[#111827]">Requested &amp; Approved</div>
                <div className="text-[12.5px] text-[#4B5563]">
                  Requested by {selectedAsset.department}
                </div>
              </li>
              <li>
                <div className="text-[12px] font-mono text-[#6B7280]">{selectedAsset.inServiceDate}</div>
                <div className="font-medium text-[#111827]">Delivered &amp; Tagged</div>
                <div className="text-[12.5px] text-[#4B5563]">
                  Assigned property number {selectedAsset.assetNo}
                </div>
              </li>
              <li>
                <div className="text-[12px] font-mono text-[#006B26] font-medium">Current</div>
                <div className="font-medium text-[#111827]">Assigned to Custodian</div>
                <div className="text-[12.5px] text-[#4B5563]">
                  In custody of {selectedAsset.custodian}
                </div>
              </li>
            </ol>
          )}
        </div>

        {/* Panel Footer */}
        <div className="px-5 py-3.5 bg-[#FAFAFB] border-t border-[#E5E7EB] flex items-center justify-between gap-2 shrink-0">
          <button
            onClick={() => setActiveScreen('retire-item')}
            className="text-[12.5px] font-medium text-[#B91C1C] hover:underline cursor-pointer"
          >
            Retire item
          </button>

          <div className="flex items-center gap-2">
            {['Admin', 'Property/Supply officer'].includes(currentRole) && (
              <button
                onClick={handleOpenEdit}
                className="px-3.5 py-2 bg-[#006B26] hover:bg-[#00551E] text-white text-[12.5px] font-medium rounded-md transition-colors cursor-pointer"
              >
                Edit Details
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-[1380px] mx-auto space-y-5">
      {/* Clean Page Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold text-[#111827] tracking-tight">All Equipment</h2>
          <p className="text-[13.5px] text-[#4B5563] mt-0.5">
            {sortedAssets.length.toLocaleString()} equipment records in Talisay Campus
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={openQrScanner}
            className="h-10 px-3.5 bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] text-[#111827] text-[13px] font-medium rounded-md flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-[#006B26]">qr_code_scanner</span>
            Scan QR
          </button>
          <button
            onClick={handleExportCSV}
            disabled={isExporting}
            className="h-10 px-3.5 bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] disabled:opacity-60 text-[#111827] text-[13px] font-medium rounded-md flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-[#4B5563]">download</span>
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </button>
          {['Admin', 'Property/Supply officer'].includes(currentRole) && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="h-10 px-4 bg-[#006B26] hover:bg-[#00551E] text-white text-[13px] font-medium rounded-md flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Add Equipment
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg p-3.5 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] text-[19px] pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={e => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by item name, property number, serial, room, or custodian..."
            className="w-full h-10 pl-10 pr-3 bg-[#F9FAFB] border border-[#D1D5DB] rounded-md text-[13.5px] text-[#111827] placeholder:text-[#6B7280] focus:bg-white focus:border-[#006B26]"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={e => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter by category"
            className="h-10 px-3 bg-white border border-[#D1D5DB] rounded-md text-[13px] text-[#111827] focus:border-[#006B26]"
          >
            <option value="all">All Categories</option>
            <option value="IT Equipment">IT Equipment</option>
            <option value="Furniture and Fixtures">Furniture &amp; Fixtures</option>
            <option value="Laboratory Equipment">Lab Equipment</option>
            <option value="Office Equipment">Office Equipment</option>
            <option value="Audio-Visual">Audio-Visual</option>
            <option value="Sports Equipment">Sports</option>
            <option value="Vehicles">Vehicles</option>
            <option value="Others">Others</option>
          </select>

          <select
            value={buildingFilter}
            onChange={e => {
              setBuildingFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter by building"
            className="h-10 px-3 bg-white border border-[#D1D5DB] rounded-md text-[13px] text-[#111827] focus:border-[#006B26]"
          >
            <option value="all">All Buildings</option>
            <option value="Engineering Complex & Tech Hub">Engineering &amp; Tech Hub</option>
            <option value="Administration & Main Academic Wing">Administration &amp; Main Wing</option>
            <option value="Science Laboratory Wing & Research Annex">Science &amp; Research Annex</option>
            <option value="Student Center, Gym & Facilities Depot">Gym &amp; Facilities Depot</option>
          </select>

          <select
            value={statusFilter}
            onChange={e => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter by status"
            className="h-10 px-3 bg-white border border-[#D1D5DB] rounded-md text-[13px] text-[#111827] focus:border-[#006B26]"
          >
            <option value="all">All Statuses</option>
            <option value="In use">In use</option>
            <option value="Under repair">Under repair</option>
            <option value="Reserved">Reserved</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={() => {
                setSearchTerm('');
                setCategoryFilter('all');
                setStatusFilter('all');
                setBuildingFilter('all');
                setCurrentPage(1);
              }}
              className="h-10 px-3 text-[13px] font-medium text-[#006B26] hover:bg-[#EEF5F0] rounded-md cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Main Content: Responsive List/Table + Desktop Side Panel */}
      <div className="flex flex-col xl:flex-row gap-5 items-start">
        <div className="w-full xl:flex-1 min-w-0 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          {/* Sort & Count Sub-bar */}
          <div className="px-4 py-3 border-b border-[#E5E7EB] bg-[#FAFAFB] flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#4B5563]">
            <span>
              Showing{' '}
              <strong className="font-mono text-[#111827]">
                {sortedAssets.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, sortedAssets.length)}
              </strong>{' '}
              of <strong className="font-mono text-[#111827]">{sortedAssets.length.toLocaleString()}</strong>
            </span>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-assets" className="text-[#6B7280]">
                Sort by
              </label>
              <select
                id="sort-assets"
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className="bg-transparent font-medium text-[#111827] cursor-pointer"
              >
                <option value="assetNo">Property No.</option>
                <option value="name">Item Name</option>
                <option value="cost">Cost</option>
                <option value="acquisitionDate">Date Acquired</option>
              </select>
              <button
                onClick={() => setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'))}
                className="p-1 text-[#4B5563] hover:text-[#111827] cursor-pointer"
                aria-label="Toggle sort direction"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {sortOrder === 'asc' ? 'arrow_upward' : 'arrow_downward'}
                </span>
              </button>
            </div>
          </div>

          {paginatedAssets.length === 0 ? (
            <div className="py-16 px-4 text-center space-y-2">
              <p className="text-[14px] font-medium text-[#374151]">No equipment matched your search.</p>
              <p className="text-[13px] text-[#6B7280]">
                Try a different keyword or clear the active filters above.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card List (< md) */}
              <div className="md:hidden divide-y divide-[#F3F4F6]">
                {paginatedAssets.map(item => {
                  const isSelected = selectedAsset?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelectAsset(item.id)}
                      className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer space-y-1 ${
                        isSelected ? 'bg-[#F4F9F5]' : 'hover:bg-[#FAFAFB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12px] font-semibold text-[#006B26]">
                          {item.assetNo}
                        </span>
                        <span
                          className={`text-[12px] font-medium ${
                            item.status === 'Under repair' ? 'text-[#B45309]' : 'text-[#006B26]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <div className="text-[14px] font-medium text-[#111827]">{item.name}</div>
                      <div className="text-[12.5px] text-[#6B7280]">
                        {item.custodian} · {item.room || 'No room recorded'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-[#FAFAFB] border-b border-[#E5E7EB] text-[12px] font-medium text-[#6B7280]">
                      <th className="py-2.5 px-4">Property No.</th>
                      <th className="py-2.5 px-4">Item Name</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4">Location</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Custodian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {paginatedAssets.map(item => {
                      const isSelected = selectedAsset?.id === item.id;
                      const isRepair = item.status === 'Under repair';
                      return (
                        <tr
                          key={item.id}
                          onClick={() => handleSelectAsset(item.id)}
                          className={`transition-colors cursor-pointer ${
                            isSelected ? 'bg-[#EEF5F0]' : 'hover:bg-[#FAFAFB]'
                          }`}
                        >
                          <td className="py-3 px-4 font-mono text-[12.5px] font-medium text-[#006B26] whitespace-nowrap">
                            {item.assetNo}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#111827]">{item.name}</div>
                            <div className="text-[12px] text-[#6B7280] font-mono">
                              SN: {item.serialNo}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#4B5563] whitespace-nowrap">
                            {item.category}
                          </td>
                          <td className="py-3 px-4 text-[#4B5563]">
                            {item.room ? (
                              <span>{item.room}</span>
                            ) : (
                              <span className="text-[#B45309]">No room</span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`font-medium ${
                                isRepair ? 'text-[#B45309]' : 'text-[#006B26]'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#111827] whitespace-nowrap">
                            {item.custodian}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-[#E5E7EB] bg-white flex items-center justify-between text-[13px] text-[#4B5563]">
            <span>
              Page <strong className="font-mono text-[#111827]">{currentPage}</strong> of{' '}
              <strong className="font-mono text-[#111827]">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="h-9 px-3 border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage >= totalPages}
                className="h-9 px-3 border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Side Inspection Drawer */}
        {selectedAsset && (
          <div className="hidden xl:block w-[430px] shrink-0 sticky top-[80px]">
            {renderDetailPanel()}
          </div>
        )}
      </div>

      {/* Mobile & Tablet Asset Details Sheet */}
      {mobileDetailOpen && selectedAsset && (
        <div className="xl:hidden fixed inset-0 z-50 bg-[#111827]/50 flex items-end sm:items-center justify-center sm:p-4">
          <div className="w-full sm:max-w-lg max-h-[90vh] overflow-hidden rounded-t-xl sm:rounded-lg shadow-2xl">
            {renderDetailPanel()}
          </div>
        </div>
      )}

      {/* ADD EQUIPMENT MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-[#111827]/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#E5E7EB] rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div>
                <h3 className="text-[16px] font-semibold text-[#111827]">Add New Equipment</h3>
                <p className="text-[12.5px] text-[#6B7280]">
                  A property number and QR tag will be generated automatically.
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Close"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateAsset} className="space-y-3.5 text-[13px]">
              <div>
                <label className="font-medium text-[#111827] block mb-1">Item Name</label>
                <input
                  type="text"
                  required
                  value={newAssetName}
                  onChange={e => setNewAssetName(e.target.value)}
                  placeholder="e.g. Dell Latitude 5430 Laptop"
                  className="w-full h-10 px-3 border border-[#D1D5DB] rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#111827] block mb-1">Category</label>
                  <select
                    value={newAssetCategory}
                    onChange={e => setNewAssetCategory(e.target.value as AssetCategory)}
                    className="w-full h-10 px-2.5 border border-[#D1D5DB] rounded-md"
                  >
                    <option value="IT Equipment">IT Equipment</option>
                    <option value="Furniture and Fixtures">Furniture &amp; Fixtures</option>
                    <option value="Laboratory Equipment">Laboratory Equipment</option>
                    <option value="Office Equipment">Office Equipment</option>
                    <option value="Audio-Visual">Audio-Visual</option>
                    <option value="Sports Equipment">Sports Equipment</option>
                    <option value="Vehicles">Vehicles</option>
                    <option value="Others">Others</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-[#111827] block mb-1">Campus</label>
                  <select
                    value={newAssetCampus}
                    onChange={e => setNewAssetCampus(e.target.value as CampusName)}
                    className="w-full h-10 px-2.5 border border-[#D1D5DB] rounded-md bg-[#F9FAFB]"
                  >
                    <option value="Talisay">Talisay Campus</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#111827] block mb-1">Building</label>
                  <input
                    type="text"
                    value={newAssetBuilding}
                    onChange={e => setNewAssetBuilding(e.target.value)}
                    className="w-full h-10 px-3 border border-[#D1D5DB] rounded-md"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#111827] block mb-1">Room</label>
                  <input
                    type="text"
                    value={newAssetRoom}
                    onChange={e => setNewAssetRoom(e.target.value)}
                    className="w-full h-10 px-3 border border-[#D1D5DB] rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#111827] block mb-1">Purchase Cost (PHP)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newAssetCost}
                    onChange={e => setNewAssetCost(Number(e.target.value))}
                    className="w-full h-10 px-3 border border-[#D1D5DB] rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#111827] block mb-1">Serial Number</label>
                  <input
                    type="text"
                    required
                    value={newAssetSerial}
                    onChange={e => setNewAssetSerial(e.target.value)}
                    className="w-full h-10 px-3 border border-[#D1D5DB] rounded-md font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-medium text-[#111827] block mb-1">Assigned Custodian</label>
                <input
                  type="text"
                  required
                  value={newAssetCustodian}
                  onChange={e => setNewAssetCustodian(e.target.value)}
                  className="w-full h-10 px-3 border border-[#D1D5DB] rounded-md"
                />
              </div>

              <div className="pt-4 border-t border-[#E5E7EB] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="h-10 px-4 border border-[#D1D5DB] text-[#374151] rounded-md hover:bg-[#F9FAFB] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-4 bg-[#006B26] hover:bg-[#00551E] text-white rounded-md font-medium cursor-pointer"
                >
                  Save Equipment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT EQUIPMENT MODAL */}
      {isEditModalOpen && selectedAsset && (
        <div className="fixed inset-0 bg-[#111827]/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#E5E7EB] rounded-lg max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div>
                <h3 className="text-[16px] font-semibold text-[#111827]">Edit Equipment Record</h3>
                <span className="font-mono text-[12px] text-[#006B26]">{selectedAsset.assetNo}</span>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Close"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-3.5 text-[13px]">
              <div>
                <label className="font-medium text-[#111827] block mb-1">Item Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full h-10 px-3 border border-[#D1D5DB] rounded-md"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#111827] block mb-1">Building</label>
                  <input
                    type="text"
                    value={editBldg}
                    onChange={e => setEditBldg(e.target.value)}
                    className="w-full h-10 px-3 border border-[#D1D5DB] rounded-md"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#111827] block mb-1">Room</label>
                  <input
                    type="text"
                    value={editRoom}
                    onChange={e => setEditRoom(e.target.value)}
                    className="w-full h-10 px-3 border border-[#D1D5DB] rounded-md"
                  />
                </div>
              </div>
              <div>
                <label className="font-medium text-[#111827] block mb-1">Custodian</label>
                <input
                  type="text"
                  value={editCustodian}
                  onChange={e => setEditCustodian(e.target.value)}
                  className="w-full h-10 px-3 border border-[#D1D5DB] rounded-md"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E7EB] flex justify-end gap-2">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="h-10 px-4 border border-[#D1D5DB] rounded-md text-[13px] font-medium text-[#374151] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  updateAsset(selectedAsset.id, {
                    name: editName.trim() || selectedAsset.name,
                    building: editBldg.trim() || selectedAsset.building,
                    room: editRoom.trim(),
                    custodian: editCustodian.trim() || selectedAsset.custodian,
                  });
                  setIsEditModalOpen(false);
                }}
                className="h-10 px-4 bg-[#006B26] hover:bg-[#00551E] text-white rounded-md text-[13px] font-medium cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
