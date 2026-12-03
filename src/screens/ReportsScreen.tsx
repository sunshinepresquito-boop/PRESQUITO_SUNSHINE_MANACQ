import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils/calculations';
import { ChmsuSeal } from '../components/ChmsuSeal';
import {
  downloadServerCsvExport,
  fetchServerDepreciationSummary,
  ServerDepreciationSummary,
} from '../services/apiClient';

export const ReportsScreen: React.FC = () => {
  const { assets, retiredAssets, currentCampus, indicators, settings, showToast } = useApp();

  const [activeReportId, setActiveReportId] = useState<string>('inv-reg');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [serverSummary, setServerSummary] = useState<ServerDepreciationSummary | null>(null);
  const [runningAudit, setRunningAudit] = useState(false);

  const reportsList = [
    {
      id: 'inv-reg',
      title: 'Campus Equipment Inventory List (COA Form 48)',
      description: 'Complete physical property list for annual campus verification.',
      category: 'Inventory',
      lastRun: '2026-10-26',
    },
    {
      id: 'depr-sched',
      title: 'Depreciation & Current Book Values',
      description: 'Straight-line depreciation showing original cost, depreciation, and current value.',
      category: 'Finance',
      lastRun: '2026-10-26',
    },
    {
      id: 'it-fleet',
      title: 'IT Computers & Network Equipment List',
      description: 'List of campus laptops, desktops, servers, switches, and access points.',
      category: 'IT Office',
      lastRun: '2026-10-24',
    },
    {
      id: 'decom-log',
      title: 'Retired & Disposed Property Register',
      description: 'Items cleared for disposal, transfer, donation, or recycling.',
      category: 'Disposal',
      lastRun: '2026-10-20',
    },
    {
      id: 'maint-log',
      title: 'Repairs & Maintenance Summary',
      description: 'Summary of maintenance work orders and repair costs.',
      category: 'Maintenance',
      lastRun: '2026-10-25',
    },
  ];

  const handleRunServerDepreciationAudit = async () => {
    setRunningAudit(true);
    const result = await fetchServerDepreciationSummary(
      assets,
      settings.residualPercent,
      settings.approachingDays
    );
    setRunningAudit(false);
    if (result) {
      setServerSummary(result);
      showToast('Server depreciation calculation completed.', 'success');
    } else {
      showToast('Unable to reach server audit endpoint. Local figures remain shown.', 'warning');
    }
  };

  const handleDownloadCSV = async (reportId: string) => {
    const filename = `CHMSU_${reportId.toUpperCase()}_Report_2026`;
    let headers: string[] = [];
    let rows: (string | number)[][] = [];

    if (reportId === 'inv-reg' || reportId === 'it-fleet') {
      const items = reportId === 'it-fleet' ? assets.filter(a => a.isIT) : assets.slice(0, 1000);
      headers = ['Asset Tag', 'Item Name', 'Category', 'Campus', 'Building', 'Room', 'Custodian', 'Status', 'Cost'];
      rows = items.map(a => [
        a.assetNo,
        a.name,
        a.category,
        a.campus,
        a.building,
        a.room || 'Unassigned',
        a.custodian,
        a.status,
        a.cost,
      ]);
    } else if (reportId === 'decom-log') {
      headers = ['Asset Tag', 'Item Name', 'Category', 'Campus', 'Retired Date', 'Method', 'Cost', 'Salvage Value', 'Resolution No'];
      rows = retiredAssets.map(r => [
        r.assetNo,
        r.name,
        r.category,
        r.campus,
        r.retiredDate,
        r.method,
        r.cost,
        r.salvageValue,
        r.committeeResolutionNo,
      ]);
    } else {
      headers = ['Asset Tag', 'Item Name', 'Acquisition Cost', 'Useful Life (Years)', 'Campus'];
      rows = assets.slice(0, 500).map(a => [a.assetNo, a.name, a.cost, a.usefulLifeYears, a.campus]);
    }

    const ok = await downloadServerCsvExport({ filename, headers, rows });
    if (!ok) {
      const csvData = [
        headers.map(h => `"${h}"`).join(','),
        ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')),
      ].join('\n');
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }

    showToast('Report CSV downloaded.', 'success');
  };

  const currentReport = reportsList.find(r => r.id === activeReportId) || reportsList[0];

  return (
    <div className="max-w-[1240px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold text-[#111827] tracking-tight">
            Printable Reports
          </h2>
          <p className="text-[13.5px] text-[#4B5563] mt-0.5">
            Download spreadsheet files or print official inventory summaries for Talisay Campus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleRunServerDepreciationAudit}
            disabled={runningAudit}
            className="h-10 px-4 bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] disabled:opacity-60 text-[#111827] text-[13px] font-medium rounded-md flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-[#006B26]">calculate</span>
            {runningAudit ? 'Calculating...' : 'Verify Depreciation Totals'}
          </button>
          <button
            onClick={() => setIsPrintModalOpen(true)}
            className="h-10 px-4 bg-[#006B26] hover:bg-[#00551E] text-white text-[13px] font-medium rounded-md flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
            Print Summary Packet
          </button>
        </div>
      </div>

      {/* Verified Server Depreciation Summary (shown after clicking Verify) */}
      {serverSummary && (
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <div className="text-[12px] text-[#6B7280]">Verified Assets</div>
            <div className="text-[20px] font-bold font-mono text-[#111827] tabular-nums mt-0.5">
              {serverSummary.totalAssets.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[#6B7280]">Total Purchase Cost</div>
            <div className="text-[18px] font-bold font-mono text-[#111827] tabular-nums mt-0.5">
              {formatCurrency(serverSummary.totalAcquisitionCost)}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[#6B7280]">Current Book Value</div>
            <div className="text-[18px] font-bold font-mono text-[#006B26] tabular-nums mt-0.5">
              {formatCurrency(serverSummary.totalBookValue)}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[#6B7280]">Accumulated Depreciation</div>
            <div className="text-[18px] font-bold font-mono text-[#4B5563] tabular-nums mt-0.5">
              {formatCurrency(serverSummary.totalAccumulatedDepreciation)}
            </div>
          </div>
        </div>
      )}

      {/* Reports Directory */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB]">
          <h3 className="font-semibold text-[15px] text-[#111827]">Available Reports</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-[#E5E7EB] text-[12px] font-medium text-[#6B7280]">
                <th className="py-2.5 px-5">Report Name</th>
                <th className="py-2.5 px-4">Type</th>
                <th className="py-2.5 px-4">Campus</th>
                <th className="py-2.5 px-4">Updated</th>
                <th className="py-2.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] bg-white">
              {reportsList.map(rep => (
                <tr key={rep.id} className="hover:bg-[#FAFAFB]">
                  <td className="py-3.5 px-5">
                    <span className="font-semibold text-[#111827] block">{rep.title}</span>
                    <span className="text-[12px] text-[#6B7280]">{rep.description}</span>
                  </td>
                  <td className="py-3.5 px-4 text-[#4B5563] whitespace-nowrap">
                    {rep.category}
                  </td>
                  <td className="py-3.5 px-4 text-[#111827] whitespace-nowrap">
                    {currentCampus}
                  </td>
                  <td className="py-3.5 px-4 text-[#6B7280] font-mono text-[12px] whitespace-nowrap">
                    {rep.lastRun}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleDownloadCSV(rep.id)}
                        className="px-3 py-1.5 bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] text-[#111827] rounded-md text-[12.5px] font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">download</span>
                        CSV
                      </button>
                      <button
                        onClick={() => {
                          setActiveReportId(rep.id);
                          setIsPrintModalOpen(true);
                        }}
                        className="px-3 py-1 bg-[#1F3FBF] hover:bg-[#162E8C] text-white rounded-[4px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px]">print</span>
                        Print View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* PRINT VIEW MODAL */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-4xl w-full p-8 shadow-2xl space-y-6 my-8 text-xs">
            {/* Formal University Header */}
            <div className="text-center border-b-2 border-[#161c26] pb-4 space-y-2">
              <div className="flex items-center justify-center gap-3">
                <ChmsuSeal size={48} />
                <div className="text-left">
                  <div className="font-serif font-bold text-base text-[#007528] uppercase tracking-wider leading-tight">
                    Carlos Hilado Memorial State University
                  </div>
                  <div className="text-[11px] text-[#5b6472]">
                    Mabini Street, Talisay City, Negros Occidental, Philippines 6115
                  </div>
                </div>
              </div>
              <div className="font-bold text-sm text-[#161c26] pt-1 uppercase">
                {currentReport.title}
              </div>
              <div className="text-[11px] font-mono text-[#5b6472]">
                AS-OF DATE: 26 OCTOBER 2026 • LOCATION: {currentCampus.toUpperCase()}
              </div>
            </div>

            {/* Top Aggregate Summary */}
            <div className="grid grid-cols-4 gap-4 p-3 bg-[#F8FAFC] border border-[#D9DEE7] rounded">
              <div>
                <span className="text-[#5B6472] block text-[10px] uppercase">Active Count</span>
                <span className="font-bold text-base text-[#00279c]">
                  {indicators.totalAssets.toLocaleString()} units
                </span>
              </div>
              <div>
                <span className="text-[#5B6472] block text-[10px] uppercase">Total Acquisition Cost</span>
                <span className="font-bold text-base text-[#161c26]">
                  {formatCurrency(indicators.totalCost)}
                </span>
              </div>
              <div>
                <span className="text-[#5B6472] block text-[10px] uppercase">Current Book Value</span>
                <span className="font-bold text-base text-[#006e24]">
                  {formatCurrency(indicators.currentBookValue)}
                </span>
              </div>
              <div>
                <span className="text-[#5B6472] block text-[10px] uppercase">Under Maintenance</span>
                <span className="font-bold text-base text-[#B7791F]">
                  {indicators.underRepairCount} units
                </span>
              </div>
            </div>

            {/* Sample Tabular Data Slice */}
            <div className="border border-[#D9DEE7] rounded overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[10px] font-bold uppercase text-[#5B6472]">
                    <th className="py-2 px-3">Property No.</th>
                    <th className="py-2 px-3">Item Description</th>
                    <th className="py-2 px-3">Classification</th>
                    <th className="py-2 px-3">Acquired</th>
                    <th className="py-2 px-3">Location & Custodian</th>
                    <th className="py-2 px-3 text-right">Cost (PHP)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7]">
                  {assets.slice(0, 15).map(a => (
                    <tr key={a.id}>
                      <td className="py-1.5 px-3 font-mono text-[11px] font-semibold text-[#00279c]">
                        {a.assetNo}
                      </td>
                      <td className="py-1.5 px-3 font-medium text-[#161c26]">{a.name}</td>
                      <td className="py-1.5 px-3 text-[#5B6472]">{a.category}</td>
                      <td className="py-1.5 px-3 text-[#5B6472] font-mono">{a.acquisitionDate}</td>
                      <td className="py-1.5 px-3 text-[#161c26]">
                        {a.building} ({a.custodian})
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono font-semibold">
                        {formatCurrency(a.cost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Signature Block */}
            <div className="pt-6 border-t border-[#161c26] grid grid-cols-3 gap-6 text-center text-xs">
              <div>
                <div className="h-10" />
                <div className="border-t border-[#161c26] pt-1 font-bold text-[#161c26]">
                  ENGR. DANIELLE SANTOS
                </div>
                <div className="text-[10px] text-[#5B6472]">Property Custodian Officer</div>
              </div>
              <div>
                <div className="h-10" />
                <div className="border-t border-[#161c26] pt-1 font-bold text-[#161c26]">
                  ROLAND ALCANTARA
                </div>
                <div className="text-[10px] text-[#5B6472]">Supply & Inventory Officer</div>
              </div>
              <div>
                <div className="h-10" />
                <div className="border-t border-[#161c26] pt-1 font-bold text-[#161c26]">
                  SHIRLEY BANZON, CPA
                </div>
                <div className="text-[10px] text-[#5B6472]">Resident COA State Auditor</div>
              </div>
            </div>

            {/* Modal Controls */}
            <div className="flex justify-end gap-2 pt-2 border-t border-[#D9DEE7]">
              <button
                onClick={() => setIsPrintModalOpen(false)}
                className="px-4 py-1.5 border border-[#D9DEE7] text-xs font-semibold rounded-[4px] hover:bg-[#F5F7FA]"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                  setIsPrintModalOpen(false);
                }}
                className="px-4 py-1.5 bg-[#1F3FBF] hover:bg-[#162E8C] text-white text-xs font-bold rounded-[4px] flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">print</span>
                Send to Printer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
