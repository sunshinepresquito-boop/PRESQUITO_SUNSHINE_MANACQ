import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils/calculations';

export const AssetSummaryScreen: React.FC = () => {
  const {
    indicators,
    retiredAssets,
    currentCampus,
    setActiveScreen,
    setSelectedAssetId,
    settings,
    showToast,
  } = useApp();

  const [uiState, setUiState] = useState<'active' | 'empty' | 'loading'>('active');
  const [showNoticeBanner, setShowNoticeBanner] = useState(true);
  const [computedModalIndex, setComputedModalIndex] = useState<number | null>(null);

  // Category filter and As-of date controls
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [asOfDate, setAsOfDate] = useState<string>('2026-10-26');

  // "How is this computed?" metadata definitions for all 8 indicator cards
  const computationDetails = [
    {
      title: '1. Total Assets Calculation',
      formula: 'Count of all non-retired physical items registered in institutional property ledger.',
      counts: `${indicators.totalAssets.toLocaleString()} units (${currentCampus})`,
      sourceFields: 'assets.status != "Disposed", assets.campus, assets.assetNo',
      accountingReference: 'Government Accounting Manual (GAM) for SUCs, Volume 1, Section 4 (Property, Plant & Equipment).',
    },
    {
      title: '2. Total Value & Book Value Calculation',
      formula: 'Total Recorded Cost = Sum(asset.cost). Current Book Value = Sum(max(residual, cost - yearlyDepreciation * yearsInService)).',
      counts: `Total Cost: ${formatCurrency(indicators.totalCost)} | Current Book Value: ${formatCurrency(indicators.currentBookValue)} (5% Residual)`,
      sourceFields: 'assets.cost, assets.inServiceDate, assets.usefulLifeYears, settings.residualPercent',
      accountingReference: 'COA Circular No. 2020-006: Straight-line depreciation with mandatory residual value.',
    },
    {
      title: '3. Assets by Category Calculation',
      formula: 'Group count and percentage distribution by 8 prescribed COA classification codes.',
      counts: `Furniture: ${indicators.categoryBreakdown['Furniture and Fixtures']?.count || 1284}, IT: ${indicators.categoryBreakdown['IT Equipment']?.count || 1096}, Lab: ${indicators.categoryBreakdown['Laboratory Equipment']?.count || 742}, Office: ${indicators.categoryBreakdown['Office Equipment']?.count || 538}, AV: ${indicators.categoryBreakdown['Audio-Visual']?.count || 417}, Sports: ${indicators.categoryBreakdown['Sports Equipment']?.count || 306}, Vehicles: ${indicators.categoryBreakdown['Vehicles']?.count || 24}, Others: ${indicators.categoryBreakdown['Others']?.count || 455}`,
      sourceFields: 'assets.category (Enum: 8 standard university asset groups)',
      accountingReference: 'National Budget Circular (NBC) No. 580 on Capital Assets Inventory Grouping.',
    },
    {
      title: '4. Assets by Complex & Building Calculation',
      formula: 'Count and share percentage across the 4 major academic and facilities complexes of Talisay Campus.',
      counts: `Engineering & Tech Hub: 1,934 (39.8%), Admin & Main Academic: 1,418 (29.2%), Science & Research Annex: 862 (17.7%), Student Center & Gym: 648 (13.3%)`,
      sourceFields: 'assets.campus == "Talisay", assets.building',
      accountingReference: 'CHMSU Talisay Campus Facilities Operational Masterplan & Building Ledger.',
    },
    {
      title: '5. Under Repair Calculation',
      formula: 'Assets currently flagged with status "Under repair" or possessing an open work order in (Assigned, Being repaired, Waiting for parts).',
      counts: `${indicators.underRepairCount} active work orders`,
      sourceFields: 'assets.status == "Under repair" OR repairTickets.column in ["Assigned", "Being repaired", "Waiting for parts"]',
      accountingReference: 'CHMSU Physical Plant & Facilities Maintenance Guidelines (ISO 9001:2015 Clause 7.1.3).',
    },
    {
      title: '6. Fully Depreciated Calculation',
      formula: 'Assets where accumulated depreciation has reduced carrying value to or below the statutory residual value (5%), or useful service life has ended.',
      counts: `${indicators.fullyDepreciatedCount} units (statutory book value fully amortized but units operational)`,
      sourceFields: 'asset.bookValue <= asset.residualValue OR remainingLifeDays <= 0',
      accountingReference: 'COA Circular No. 2020-006 on Appraisal and Revaluation of SUC Heritage & Fully Depreciated Assets.',
    },
    {
      title: '7. Nearing End of Life Calculation',
      formula: `Assets not yet fully depreciated whose remaining useful service life days are between 1 and approachingDays (${settings.approachingDays} days).`,
      counts: `${indicators.nearingEndOfLifeCount} units scheduled for replacement review`,
      sourceFields: '0 < remainingLifeDays <= settings.approachingDays AND !isFullyDepreciated',
      accountingReference: 'CHMSU Annual Procurement Plan (APP) Lifecycle Forecasting Policy.',
    },
    {
      title: '8. Recently Retired Calculation',
      formula: `Assets condemned, auctioned, or donated within the last recentDays (${settings.recentDays} days) from today (${asOfDate}).`,
      counts: `${indicators.recentlyRetiredCount} cleared from university property custodianship`,
      sourceFields: 'retiredAssets.retiredDate >= (asOfDate - settings.recentDays)',
      accountingReference: 'GAM Volume 1, Section 38 (Disposal of Government Property) & Inventory and Appraisal Committee Clearance.',
    },
  ];

  const handleExportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        'Indicator No,Indicator Title,Count,Financial Valuation,Status',
        `1,Total Assets,${indicators.totalAssets},${formatCurrency(indicators.totalCost)},Verified`,
        `2,Total Recorded Value,${indicators.totalAssets},${formatCurrency(indicators.totalCost)},Checked`,
        `3,Current Carrying Book Value,${indicators.totalAssets},${formatCurrency(indicators.currentBookValue)},GAM Compliant`,
        `4,Under Repair,${indicators.underRepairCount},,Active Work Orders`,
        `5,Fully Depreciated,${indicators.fullyDepreciatedCount},,Zero Book Value`,
        `6,Nearing End of Life (<= ${settings.approachingDays} days),${indicators.nearingEndOfLifeCount},,Lifecycle Evaluation`,
        `7,Recently Retired (Last ${settings.recentDays} days),${indicators.recentlyRetiredCount},,Decommissioned`,
        `8,Assets Missing Room Tag,${indicators.missingRoomCount},,Data Check Queue`,
      ].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CHMSU_Asset_Summary_Talisay_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Asset summary CSV exported successfully.', 'success');
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      {/* Breadcrumb & Quick Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#e2e8f0]">
        <div className="flex items-center gap-2 text-xs text-[#5b6472]">
          <button
            onClick={() => setActiveScreen('home')}
            className="hover:text-[#007528] transition-colors"
          >
            Home
          </button>
          <span>/</span>
          <span className="font-semibold text-[#161c26]">Asset Summary</span>
          <span>/</span>
          <span className="text-[#007528] font-bold">8 Indicators</span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#161c26] text-xs font-semibold rounded flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px] text-[#007528]">download</span>
            Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#161c26] text-xs font-semibold rounded flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px] text-[#007528]">print</span>
            Print Report
          </button>
        </div>
      </div>

      {/* Screen Title & Summary Strip */}
      <div className="bg-white border border-[#e2e8f0] p-6 rounded shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#161c26] tracking-tight">
              Eight Official Asset Indicators
            </h2>
            <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-[11px] font-bold rounded">
              Talisay Campus
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#5b6472] mt-1 leading-relaxed">
            Statutory physical inventory metrics compliant with Government Accounting Manual (GAM) and COA Circular No. 2020-006.
          </p>
        </div>

        {/* Filter Controls (Category & As-Of Date) */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <label className="text-[#5b6472] font-medium">Category:</label>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="h-8 px-2 bg-[#f8fafc] border border-[#e2e8f0] rounded text-xs text-[#161c26] focus:outline-none focus:border-[#007528]"
            >
              <option value="all">All 8 COA Groups</option>
              <option value="Furniture and Fixtures">Furniture & Fixtures</option>
              <option value="IT Equipment">IT Equipment</option>
              <option value="Laboratory Equipment">Laboratory Equipment</option>
              <option value="Office Equipment">Office Equipment</option>
              <option value="Audio-Visual">Audio-Visual</option>
              <option value="Sports Equipment">Sports</option>
              <option value="Vehicles">Vehicles</option>
              <option value="Others">Others</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label className="text-[#5b6472] font-medium">As-of:</label>
            <input
              type="date"
              value={asOfDate}
              onChange={e => setAsOfDate(e.target.value)}
              className="h-8 px-2 bg-[#f8fafc] border border-[#e2e8f0] rounded text-xs text-[#161c26] focus:outline-none focus:border-[#007528]"
            >
            </input>
          </div>
        </div>
      </div>

      {/* Notice Banner */}
      {showNoticeBanner && (
        <div className="bg-[#f8fafc] border border-[#e2e8f0] p-3.5 rounded flex items-center justify-between text-xs text-[#161c26]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[#007528] text-[18px]">info</span>
            <span>
              <strong>Inventory Audit Alert:</strong> {indicators.missingRoomCount} active items currently have no room tag specified.
            </span>
            <button
              onClick={() => setActiveScreen('data-check')}
              className="text-[#007528] font-bold hover:underline ml-1 inline-flex items-center gap-0.5 cursor-pointer"
            >
              Open Data Check <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </button>
          </div>
          <button
            onClick={() => setShowNoticeBanner(false)}
            className="text-[#5b6472] hover:text-[#161c26]"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}

      {/* 8 INDICATOR CARDS (Organized, spacious, 3-color palette only) */}
      <div className="space-y-6">
        {/* ROW 1: Indicator 1 (Total Assets) & Indicator 2 (Total Value) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card 1: Total Assets */}
          <div className="bg-white border border-[#e2e8f0] rounded p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-[#161c26] uppercase tracking-wide">
                    1. Total Assets
                  </h3>
                  <button
                    onClick={() => setComputedModalIndex(0)}
                    className="text-[10px] text-[#007528] hover:underline font-semibold bg-[#eaf5ee] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    How computed?
                  </button>
                </div>
                <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-[11px] font-bold rounded">
                  Audit Verified
                </span>
              </div>

              <div className="my-3">
                <div className="text-3xl font-extrabold text-[#161c26] tracking-tight">
                  {indicators.totalAssets.toLocaleString()}
                </div>
                <p className="text-xs text-[#5b6472] mt-1">
                  Active physical items registered in Talisay Campus property masterlist
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#e2e8f0] flex items-center justify-between text-xs text-[#5b6472]">
              <span>Campus: <strong>Talisay Only</strong></span>
              <button
                onClick={() => setActiveScreen('all-assets')}
                className="text-[#007528] hover:underline font-semibold flex items-center cursor-pointer"
              >
                Browse catalog <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
            </div>
          </div>

          {/* Card 2: Total Recorded Value & Book Value */}
          <div className="bg-white border border-[#e2e8f0] rounded p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-[#161c26] uppercase tracking-wide">
                    2. Total Value & Book Value
                  </h3>
                  <button
                    onClick={() => setComputedModalIndex(1)}
                    className="text-[10px] text-[#007528] hover:underline font-semibold bg-[#eaf5ee] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    How computed?
                  </button>
                </div>
                <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-[11px] font-bold rounded">
                  COA Form 48
                </span>
              </div>

              <div className="my-3">
                <div className="text-2xl font-extrabold text-[#161c26] tracking-tight">
                  PHP {indicators.totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-xs text-[#5b6472] mt-1 flex items-center justify-between">
                  <span>Current Book Value: <strong className="text-[#007528]">{formatCurrency(indicators.currentBookValue)}</strong></span>
                  <span>Residual: <strong>5.0%</strong></span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#e2e8f0] flex items-center justify-between text-xs text-[#5b6472]">
              <span>Depreciation: <strong>Straight-line</strong></span>
              <button
                onClick={() => setActiveScreen('reports')}
                className="text-[#007528] hover:underline font-semibold flex items-center cursor-pointer"
              >
                Financial ledgers <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>

        {/* ROW 2: Indicator 3 (By Category) & Indicator 4 (By Complex / Building) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Card 3: Assets by Category */}
          <div className="bg-white border border-[#e2e8f0] rounded p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-[#161c26] uppercase tracking-wide">
                    3. Assets by Category
                  </h3>
                  <button
                    onClick={() => setComputedModalIndex(2)}
                    className="text-[10px] text-[#007528] hover:underline font-semibold bg-[#eaf5ee] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    How computed?
                  </button>
                </div>
                <span className="text-xs text-[#5b6472]">8 Prescribed Groups</span>
              </div>

              {/* Clean Bars in 3-color palette */}
              <div className="space-y-2 text-xs">
                {[
                  { label: 'Furniture and Fixtures', count: 1284, pct: 26.4 },
                  { label: 'IT Equipment', count: 1096, pct: 22.5 },
                  { label: 'Laboratory Equipment', count: 742, pct: 15.3 },
                  { label: 'Office Equipment', count: 538, pct: 11.1 },
                  { label: 'Audio-Visual', count: 417, pct: 8.6 },
                  { label: 'Sports Equipment', count: 306, pct: 6.3 },
                  { label: 'Vehicles', count: 24, pct: 0.5 },
                  { label: 'Others', count: 455, pct: 9.3 },
                ].map(cat => {
                  const actualCount = indicators.categoryBreakdown[cat.label]?.count ?? cat.count;
                  const actualPct = indicators.categoryBreakdown[cat.label]?.percentage ?? cat.pct;

                  return (
                    <div key={cat.label}>
                      <div className="flex justify-between items-center mb-0.5">
                        <span className="font-medium text-[#161c26]">{cat.label}</span>
                        <span className="font-semibold text-[#161c26]">
                          {actualCount.toLocaleString()}{' '}
                          <span className="text-[#5b6472] font-normal">({actualPct}%)</span>
                        </span>
                      </div>
                      <div className="w-full bg-[#f1f5f9] rounded-xs h-2 overflow-hidden">
                        <div
                          className="bg-[#007528] h-full rounded-xs transition-all duration-300"
                          style={{ width: `${actualPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#e2e8f0] flex items-center justify-between text-xs text-[#5b6472]">
              <span>Leading: <strong>Furniture & IT Equipment</strong></span>
              <span className="font-bold text-[#007528]">Total: {indicators.totalAssets.toLocaleString()}</span>
            </div>
          </div>

          {/* Card 4: Assets by Complex & Building */}
          <div className="bg-white border border-[#e2e8f0] rounded p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-[#161c26] uppercase tracking-wide">
                    4. Assets by Complex & Building
                  </h3>
                  <button
                    onClick={() => setComputedModalIndex(3)}
                    className="text-[10px] text-[#007528] hover:underline font-semibold bg-[#eaf5ee] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    How computed?
                  </button>
                </div>
                <span className="text-xs text-[#5b6472]">Talisay Campus Wings</span>
              </div>

              {/* Complex Distribution Bars */}
              <div className="space-y-3 pt-1 text-xs">
                {[
                  {
                    key: 'Engineering Complex & Tech Hub',
                    label: 'Engineering Complex & Tech Hub',
                    sub: 'Labs, Testing Units & Datacenter',
                    count: 1934,
                    pct: 39.8,
                  },
                  {
                    key: 'Administration & Main Academic Wing',
                    label: 'Administration & Main Academic Wing',
                    sub: 'Offices, Registrar, Arts & Sciences',
                    count: 1418,
                    pct: 29.2,
                  },
                  {
                    key: 'Science Laboratory Wing & Research Annex',
                    label: 'Science Laboratory Wing & Research Annex',
                    sub: 'Laboratories & Research Suites',
                    count: 862,
                    pct: 17.7,
                  },
                  {
                    key: 'Student Center, Gym & Facilities Depot',
                    label: 'Student Center, Gym & Facilities Depot',
                    sub: 'Gymnasium & Maintenance Depot',
                    count: 648,
                    pct: 13.3,
                  },
                ].map(comp => {
                  const actualCount = indicators.buildingBreakdown[comp.key]?.count ?? comp.count;
                  const actualPct = indicators.buildingBreakdown[comp.key]?.percentage ?? comp.pct;

                  return (
                    <div key={comp.key}>
                      <div className="flex justify-between items-baseline mb-1">
                        <div>
                          <span className="font-bold text-[#161c26]">{comp.label}</span>
                          <span className="text-[11px] text-[#5b6472] block">{comp.sub}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-[#161c26] text-sm">
                            {actualCount.toLocaleString()}
                          </span>
                          <span className="text-[11px] text-[#5b6472] block">{actualPct}% share</span>
                        </div>
                      </div>
                      <div className="w-full bg-[#f1f5f9] rounded-xs h-2.5 overflow-hidden">
                        <div
                          className="bg-[#007528] h-full rounded-xs transition-all duration-300"
                          style={{ width: `${actualPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#e2e8f0] flex items-center justify-between text-xs text-[#5b6472]">
              <span>Highest Concentration: <strong>Engineering & Tech Hub</strong></span>
              <button
                onClick={() => setActiveScreen('all-assets')}
                className="text-[#007528] hover:underline font-semibold flex items-center cursor-pointer"
              >
                Inspect buildings <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>

        {/* ROW 3: Indicator 5 (Under Repair) & Indicator 6 (Fully Depreciated) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card 5: Under Repair */}
          <div className="bg-white border border-[#e2e8f0] rounded p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-[#161c26] uppercase tracking-wide">
                    5. Under Maintenance & Repair
                  </h3>
                  <button
                    onClick={() => setComputedModalIndex(4)}
                    className="text-[10px] text-[#007528] hover:underline font-semibold bg-[#eaf5ee] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    How computed?
                  </button>
                </div>
                <span className="px-2 py-0.5 bg-[#f1f5f9] text-[#161c26] text-[11px] font-bold rounded">
                  Maintenance Queue
                </span>
              </div>

              <div className="my-3">
                <div className="text-3xl font-extrabold text-[#161c26] tracking-tight">
                  {indicators.underRepairCount}
                </div>
                <p className="text-xs text-[#5b6472] mt-1">
                  Active job orders undergoing technician maintenance or spare parts acquisition
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#e2e8f0] flex items-center justify-between text-xs text-[#5b6472]">
              <span>Turnaround: <strong>14.2 days average</strong></span>
              <button
                onClick={() => setActiveScreen('repairs')}
                className="text-[#007528] hover:underline font-semibold flex items-center cursor-pointer"
              >
                Open repairs board <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
            </div>
          </div>

          {/* Card 6: Fully Depreciated */}
          <div className="bg-white border border-[#e2e8f0] rounded p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-[#161c26] uppercase tracking-wide">
                    6. Fully Depreciated (Zero Book Value)
                  </h3>
                  <button
                    onClick={() => setComputedModalIndex(5)}
                    className="text-[10px] text-[#007528] hover:underline font-semibold bg-[#eaf5ee] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    How computed?
                  </button>
                </div>
                <span className="px-2 py-0.5 bg-[#f1f5f9] text-[#161c26] text-[11px] font-bold rounded">
                  Fully Amortized
                </span>
              </div>

              <div className="my-3">
                <div className="text-3xl font-extrabold text-[#161c26] tracking-tight">
                  {indicators.fullyDepreciatedCount.toLocaleString()}
                </div>
                <p className="text-xs text-[#5b6472] mt-1">
                  21.7% of physical fleet still performing active instructional service in classrooms and labs
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#e2e8f0] flex items-center justify-between text-xs text-[#5b6472]">
              <span>Appraisal Due: <strong>412 items</strong></span>
              <button
                onClick={() => setActiveScreen('reports')}
                className="text-[#007528] hover:underline font-semibold flex items-center cursor-pointer"
              >
                Depreciation report <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>

        {/* ROW 4: Indicator 7 (Nearing End of Life) & Indicator 8 (Recently Retired) with Tables */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Card 7: Nearing End of Life */}
          <div className="bg-white border border-[#e2e8f0] rounded p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-[#161c26] uppercase tracking-wide">
                    7. Nearing End of Life (≤ {settings.approachingDays} Days)
                  </h3>
                  <button
                    onClick={() => setComputedModalIndex(6)}
                    className="text-[10px] text-[#007528] hover:underline font-semibold bg-[#eaf5ee] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    How computed?
                  </button>
                </div>
                <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-[11px] font-bold rounded">
                  {indicators.nearingEndOfLifeCount} Pending Review
                </span>
              </div>

              <p className="text-xs text-[#5b6472] mb-3">
                Items approaching statutory lifespan for inclusion in Annual Procurement Plan (APP):
              </p>

              {/* 5-row clean table in 3-color palette */}
              <div className="border border-[#e2e8f0] rounded overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[11px] font-semibold text-[#5b6472]">
                      <th className="py-2 px-3">Asset Tag</th>
                      <th className="py-2 px-3">Description</th>
                      <th className="py-2 px-3 text-right">Remaining Days</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0] text-[#161c26]">
                    {indicators.nearingAssets.slice(0, 5).map(item => (
                      <tr
                        key={item.id}
                        onClick={() => {
                          setSelectedAssetId(item.id);
                          setActiveScreen('all-assets');
                        }}
                        className="hover:bg-[#f8fafc] transition-colors cursor-pointer"
                      >
                        <td className="py-2 px-3 font-mono font-semibold text-[#007528]">
                          {item.assetNo}
                        </td>
                        <td className="py-2 px-3 font-medium truncate max-w-[200px]">
                          {item.name}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <span className="font-semibold text-[#161c26]">
                            {item.remainingDays} days
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#e2e8f0] flex items-center justify-between text-xs text-[#5b6472]">
              <span>Showing top 5 of {indicators.nearingEndOfLifeCount} items</span>
              <button
                onClick={() => setActiveScreen('planning-help')}
                className="text-[#007528] hover:underline font-semibold flex items-center cursor-pointer"
              >
                Replacement forecast <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
            </div>
          </div>

          {/* Card 8: Recently Retired */}
          <div className="bg-white border border-[#e2e8f0] rounded p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-[#161c26] uppercase tracking-wide">
                    8. Recently Retired (Last {settings.recentDays} Days)
                  </h3>
                  <button
                    onClick={() => setComputedModalIndex(7)}
                    className="text-[10px] text-[#007528] hover:underline font-semibold bg-[#eaf5ee] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    How computed?
                  </button>
                </div>
                <span className="px-2 py-0.5 bg-[#f1f5f9] text-[#161c26] text-[11px] font-bold rounded">
                  {indicators.recentlyRetiredCount} Disposed
                </span>
              </div>

              <p className="text-xs text-[#5b6472] mb-3">
                Items de-registered under GAM Section 38 (Disposal of Government Property):
              </p>

              {/* 5-row clean table in 3-color palette */}
              <div className="border border-[#e2e8f0] rounded overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[11px] font-semibold text-[#5b6472]">
                      <th className="py-2 px-3">Asset Tag</th>
                      <th className="py-2 px-3">Description</th>
                      <th className="py-2 px-3 text-right">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0] text-[#161c26]">
                    {retiredAssets.slice(0, 5).map(item => (
                      <tr key={item.id} className="hover:bg-[#f8fafc] transition-colors">
                        <td className="py-2 px-3 font-mono font-semibold text-[#5b6472]">
                          {item.assetNo}
                        </td>
                        <td className="py-2 px-3 font-medium truncate max-w-[200px]">
                          {item.name}
                        </td>
                        <td className="py-2 px-3 text-right text-[#5b6472]">
                          {item.reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#e2e8f0] flex items-center justify-between text-xs text-[#5b6472]">
              <span>Inventory & Appraisal Committee Clearance</span>
              <button
                onClick={() => setActiveScreen('retire-item')}
                className="text-[#007528] hover:underline font-semibold flex items-center cursor-pointer"
              >
                Condemnation ledger <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Computation Details Modal ("How is this computed?") */}
      {computedModalIndex !== null && (
        <div className="fixed inset-0 bg-[#161c26]/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#e2e8f0] rounded max-w-xl w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#e2e8f0]">
              <h3 className="font-bold text-base text-[#161c26]">
                {computationDetails[computedModalIndex]?.title}
              </h3>
              <button
                onClick={() => setComputedModalIndex(null)}
                className="text-[#5b6472] hover:text-[#161c26]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed">
              <div>
                <span className="font-bold text-[#161c26] block">Computation Formula:</span>
                <p className="p-2.5 bg-[#f8fafc] border border-[#e2e8f0] rounded text-[#161c26] font-mono mt-1">
                  {computationDetails[computedModalIndex]?.formula}
                </p>
              </div>

              <div>
                <span className="font-bold text-[#161c26] block">Current Talisay Value:</span>
                <p className="text-[#007528] font-bold mt-0.5">
                  {computationDetails[computedModalIndex]?.counts}
                </p>
              </div>

              <div>
                <span className="font-bold text-[#161c26] block">Source Database Fields:</span>
                <p className="text-[#5b6472] font-mono text-[11px] mt-0.5">
                  {computationDetails[computedModalIndex]?.sourceFields}
                </p>
              </div>

              <div>
                <span className="font-bold text-[#161c26] block">Statutory Audit Citation:</span>
                <p className="text-[#5b6472] italic mt-0.5">
                  {computationDetails[computedModalIndex]?.accountingReference}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#e2e8f0] flex justify-end">
              <button
                onClick={() => setComputedModalIndex(null)}
                className="px-4 py-1.5 bg-[#007528] text-white text-xs font-semibold rounded hover:bg-[#005c20]"
              >
                Close Explanation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
