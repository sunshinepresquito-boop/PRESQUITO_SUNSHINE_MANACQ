import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SoftwareLicense, InformationSystem } from '../types';
import { formatCurrency } from '../utils/calculations';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

export const ITResourcesScreen: React.FC = () => {
  const {
    assets,
    softwareLicenses,
    informationSystems,
    campusNetworks,
    itSpending,
    currentCampus,
    currentRole,
    setSelectedAssetId,
    setActiveScreen,
    updateLicense,
    updateSystem,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'hardware' | 'software' | 'systems' | 'network' | 'spending'>('hardware');

  // Modal editing state for IT office
  const [editingLicense, setEditingLicense] = useState<SoftwareLicense | null>(null);
  const [editingSystem, setEditingSystem] = useState<InformationSystem | null>(null);

  const itAssets = assets.filter(a => {
    if (!a.isIT) return false;
    if (currentCampus === 'All campuses') return true;
    return a.campus === currentCampus;
  });

  const canEdit = ['Admin', 'IT office'].includes(currentRole);

  const handleSaveLicense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLicense) return;
    updateLicense(editingLicense.id, editingLicense);
    setEditingLicense(null);
  };

  const handleSaveSystem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSystem) return;
    updateSystem(editingSystem.id, editingSystem);
    setEditingSystem(null);
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#D9DEE7] p-6 rounded-[6px] shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#00279c] tracking-tight">
              IT Equipment & Software Management
            </h1>
            <span className="px-2 py-0.5 bg-[#f0f3ff] text-[#00279c] text-xs font-semibold rounded border border-[#D9DEE7]">
              MIS Infrastructure Hub
            </span>
          </div>
          <p className="text-xs text-[#5B6472] mt-1">
            Computing fleet specs, academic software site licenses, enterprise systems, and campus fiber infrastructure.
          </p>
        </div>

        {canEdit && (
          <span className="px-3 py-1 bg-[#E8F5E9] text-[#006e24] text-xs font-bold rounded border border-[#C8E6C9] flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">verified</span>
            IT Office Edit Mode Enabled
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-4 border-b border-[#D9DEE7] pb-3 text-xs">
          <button
            onClick={() => setActiveTab('hardware')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'hardware'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">memory</span>
            Hardware & Desktops ({itAssets.length})
          </button>

          <button
            onClick={() => setActiveTab('software')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'software'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">apps</span>
            Software & Licenses ({softwareLicenses.length})
          </button>

          <button
            onClick={() => setActiveTab('systems')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'systems'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">hub</span>
            Information Systems ({informationSystems.length})
          </button>

          <button
            onClick={() => setActiveTab('network')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'network'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">router</span>
            Network & Internet
          </button>

          <button
            onClick={() => setActiveTab('spending')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'spending'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">analytics</span>
            IT Spending (2022–2026)
          </button>
        </div>

        {/* TAB 1: HARDWARE */}
        {activeTab === 'hardware' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#5B6472]">
              <span>Showing {itAssets.length} IT Equipment assets ({currentCampus})</span>
              <button
                onClick={() => setActiveScreen('all-assets')}
                className="text-[#00279c] font-semibold hover:underline"
              >
                Open Full Asset Register →
              </button>
            </div>

            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Asset Tag</th>
                    <th className="py-2.5 px-4">Model & Custodian</th>
                    <th className="py-2.5 px-4">Processor & RAM</th>
                    <th className="py-2.5 px-4">OS & Network</th>
                    <th className="py-2.5 px-4">Campus & Room</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  {itAssets.slice(0, 20).map(item => (
                    <tr key={item.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#00279c] whitespace-nowrap">
                        {item.assetNo}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#161c26]">{item.name}</div>
                        <div className="text-[11px] text-[#5B6472]">Custodian: {item.custodian}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[#161c26] font-medium">{item.itSpecs?.processor}</div>
                        <div className="text-[11px] text-[#5B6472]">{item.itSpecs?.ram} • {item.itSpecs?.storage}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[#161c26]">{item.itSpecs?.os}</div>
                        <div className="text-[11px] text-[#5B6472]">{item.itSpecs?.network}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium text-[#161c26]">{item.campus}</span>
                        <span className="block text-[11px] text-[#5B6472]">{item.room || 'Unassigned'}</span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => {
                            setSelectedAssetId(item.id);
                            setActiveScreen('all-assets');
                          }}
                          className="px-2.5 py-1 bg-[#1F3FBF] hover:bg-[#162E8C] text-white text-xs font-semibold rounded-[4px] cursor-pointer"
                        >
                          Open asset record
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: SOFTWARE & LICENSES (24 licenses) */}
        {activeTab === 'software' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#5B6472]">
              <span>Official Academic & Enterprise Software Licenses (24 tracked)</span>
              <span className="font-mono text-[#00279c]">Total Annual Licensing: PHP 5,230,000.00</span>
            </div>

            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Software Name</th>
                    <th className="py-2.5 px-4">Publisher & Type</th>
                    <th className="py-2.5 px-4">Seats In Use / Purchased</th>
                    <th className="py-2.5 px-4">Annual Cost</th>
                    <th className="py-2.5 px-4">Expiration</th>
                    <th className="py-2.5 px-4">Status</th>
                    {canEdit && <th className="py-2.5 px-4 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  {softwareLicenses.map(lic => {
                    const isExpiring = lic.status === 'Expiring soon';
                    const usagePct = Math.round((lic.seatsInUse / lic.seatsPurchased) * 100);

                    return (
                      <tr key={lic.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-3 px-4 font-semibold text-[#161c26]">
                          {lic.softwareName}
                          <span className="block text-[10px] text-[#5B6472] font-normal">
                            Campuses: {lic.allocatedCampuses.join(', ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#5B6472]">
                          <div>{lic.publisher}</div>
                          <span className="text-[10px] text-[#161c26] font-medium">{lic.licenseType}</span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#161c26]">
                            {lic.seatsInUse} / {lic.seatsPurchased}{' '}
                            <span className="text-[11px] text-[#5B6472]">({usagePct}%)</span>
                          </div>
                          <div className="w-24 bg-[#e8eefd] rounded-full h-1.5 mt-1 overflow-hidden">
                            <div
                              className={`h-full ${usagePct > 90 ? 'bg-[#B3261E]' : 'bg-[#00279c]'}`}
                              style={{ width: `${Math.min(100, usagePct)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-[#161c26]">
                          {lic.annualCost > 0 ? formatCurrency(lic.annualCost) : 'Academic Free Grant'}
                        </td>
                        <td className="py-3 px-4 text-[#5B6472] whitespace-nowrap font-mono">
                          {lic.expirationDate}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              isExpiring
                                ? 'bg-[#FEF3C7] text-[#B7791F]'
                                : 'bg-[#E8F5E9] text-[#006e24]'
                            }`}
                          >
                            {lic.status}
                          </span>
                        </td>
                        {canEdit && (
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              onClick={() => setEditingLicense({ ...lic })}
                              className="px-2 py-1 text-[#00279c] hover:bg-[#e8eefd] rounded font-semibold cursor-pointer"
                            >
                              Edit
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: INFORMATION SYSTEMS (9 systems) */}
        {activeTab === 'systems' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {informationSystems.map(sys => (
              <div
                key={sys.id}
                className="bg-white border border-[#D9DEE7] hover:border-[#1f3fbf] p-4 rounded-[6px] space-y-2.5 shadow-xs transition-colors text-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <span className="font-mono font-bold text-[#00279c] bg-[#e8eefd] px-1.5 py-0.5 rounded text-[10px]">
                      {sys.code}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E8F5E9] text-[#006e24]">
                      {sys.status}
                    </span>
                  </div>
                  <h3 className="font-bold text-[#161c26] text-sm">{sys.name}</h3>
                  <p className="text-[11px] text-[#5B6472] mt-1 leading-relaxed">{sys.purpose}</p>
                </div>

                <div className="pt-2 border-t border-[#D9DEE7] space-y-1 text-[11px] text-[#5B6472]">
                  <div className="flex justify-between">
                    <span>Lead Office:</span>
                    <span className="font-semibold text-[#161c26]">{sys.leadOffice}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Hosting Environment:</span>
                    <span className="font-semibold text-[#161c26]">{sys.hosting}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Users:</span>
                    <span className="font-bold text-[#00279c]">{sys.usersCount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Build Version:</span>
                    <span className="font-mono text-[#161c26]">{sys.version}</span>
                  </div>
                </div>

                {canEdit && (
                  <div className="pt-2 border-t border-[#D9DEE7] flex justify-end">
                    <button
                      onClick={() => setEditingSystem({ ...sys })}
                      className="px-2.5 py-1 text-[#00279c] hover:bg-[#e8eefd] rounded font-semibold text-xs cursor-pointer"
                    >
                      Update Registry
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: NETWORK & INTERNET */}
        {activeTab === 'network' && (
          <div className="space-y-4">
            <div className="text-xs text-[#5B6472]">
              Direct Internet Access (DIA) and campus wide-area fiber connections across all 4 campuses.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {campusNetworks.map(net => (
                <div
                  key={net.campus}
                  className="bg-white border border-[#D9DEE7] p-5 rounded-[6px] space-y-3 shadow-xs text-xs"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#D9DEE7]">
                    <div>
                      <h4 className="font-bold text-sm text-[#161c26]">{net.campus} Campus</h4>
                      <span className="text-[11px] text-[#5B6472]">{net.provider}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#E8F5E9] text-[#006e24] font-bold text-[11px] flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#006e24] animate-pulse" />
                      {net.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[#5B6472] block text-[11px]">Dedicated Bandwidth</span>
                      <span className="font-bold text-lg text-[#00279c]">{net.bandwidthMbps} Mbps</span>
                    </div>
                    <div>
                      <span className="text-[#5B6472] block text-[11px]">Monthly Recurring Cost</span>
                      <span className="font-bold text-[#161c26] font-mono">
                        {formatCurrency(net.monthlyCost)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5B6472] block text-[11px]">Circuit Architecture</span>
                      <span className="font-semibold text-[#161c26]">{net.circuitType}</span>
                    </div>
                    <div>
                      <span className="text-[#5B6472] block text-[11px]">Public IP Subnet</span>
                      <span className="font-mono text-[#161c26] bg-[#F5F7FA] px-1.5 py-0.5 rounded border border-[#D9DEE7]">
                        {net.ipSubnet}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: IT SPENDING (2022-2026) */}
        {activeTab === 'spending' && (
          <div className="space-y-6">
            <div className="text-xs text-[#5B6472]">
              Historical and projected IT capital expenditures and operating expenses across fiscal years 2022 to 2026.
            </div>

            {/* Recharts Multi-Year Bar Chart */}
            <div className="bg-[#F8FAFC] border border-[#D9DEE7] p-4 rounded-[6px] h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={itSpending}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D9DEE7" />
                  <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#161c26' }} />
                  <YAxis
                    tickFormatter={val => `PHP ${(val / 1000000).toFixed(1)}M`}
                    tick={{ fontSize: 11, fill: '#5B6472' }}
                  />
                  <Tooltip
                    formatter={(val: any) => [`PHP ${Number(val).toLocaleString()}`, '']}
                  />
                  <Legend />
                  <Bar dataKey="hardware" name="Hardware" fill="#1f3fbf" />
                  <Bar dataKey="software" name="Software & Licenses" fill="#006e24" />
                  <Bar dataKey="networkConnectivity" name="Fiber & Internet" fill="#B7791F" />
                  <Bar dataKey="repairsMaintenance" name="Repairs & Support" fill="#757685" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Spending Table */}
            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Fiscal Year</th>
                    <th className="py-2.5 px-4">Hardware (PHP)</th>
                    <th className="py-2.5 px-4">Software Licenses (PHP)</th>
                    <th className="py-2.5 px-4">Connectivity (PHP)</th>
                    <th className="py-2.5 px-4">Repairs & Maintenance (PHP)</th>
                    <th className="py-2.5 px-4 text-right">Total IT Outlay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  {itSpending.map(s => (
                    <tr key={s.year} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 font-bold text-[#00279c]">FY {s.year}</td>
                      <td className="py-2.5 px-4 font-mono">{formatCurrency(s.hardware)}</td>
                      <td className="py-2.5 px-4 font-mono">{formatCurrency(s.software)}</td>
                      <td className="py-2.5 px-4 font-mono">{formatCurrency(s.networkConnectivity)}</td>
                      <td className="py-2.5 px-4 font-mono">{formatCurrency(s.repairsMaintenance)}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-[#006e24]">
                        {formatCurrency(s.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* EDIT LICENSE MODAL */}
      {editingLicense && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#D9DEE7]">
              <h3 className="font-bold text-sm text-[#161c26]">Edit Software License</h3>
              <button onClick={() => setEditingLicense(null)} className="text-[#5B6472]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSaveLicense} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Software Name</label>
                <input
                  type="text"
                  value={editingLicense.softwareName}
                  onChange={e => setEditingLicense({ ...editingLicense, softwareName: e.target.value })}
                  className="w-full h-8 px-2.5 border border-[#D9DEE7] rounded-[4px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Seats Purchased</label>
                  <input
                    type="number"
                    value={editingLicense.seatsPurchased}
                    onChange={e =>
                      setEditingLicense({ ...editingLicense, seatsPurchased: Number(e.target.value) })
                    }
                    className="w-full h-8 px-2.5 border border-[#D9DEE7] rounded-[4px]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Seats In Use</label>
                  <input
                    type="number"
                    value={editingLicense.seatsInUse}
                    onChange={e =>
                      setEditingLicense({ ...editingLicense, seatsInUse: Number(e.target.value) })
                    }
                    className="w-full h-8 px-2.5 border border-[#D9DEE7] rounded-[4px]"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Expiration Date</label>
                <input
                  type="date"
                  value={editingLicense.expirationDate}
                  onChange={e => setEditingLicense({ ...editingLicense, expirationDate: e.target.value })}
                  className="w-full h-8 px-2.5 border border-[#D9DEE7] rounded-[4px]"
                />
              </div>
              <div className="pt-3 border-t border-[#D9DEE7] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingLicense(null)}
                  className="px-3 py-1.5 border border-[#D9DEE7] rounded-[4px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#1F3FBF] text-white rounded-[4px] font-semibold"
                >
                  Save License
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT SYSTEM MODAL */}
      {editingSystem && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#D9DEE7]">
              <h3 className="font-bold text-sm text-[#161c26]">Edit Information System Record</h3>
              <button onClick={() => setEditingSystem(null)} className="text-[#5B6472]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSaveSystem} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">System Name</label>
                <input
                  type="text"
                  value={editingSystem.name}
                  onChange={e => setEditingSystem({ ...editingSystem, name: e.target.value })}
                  className="w-full h-8 px-2.5 border border-[#D9DEE7] rounded-[4px]"
                />
              </div>
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Status</label>
                <select
                  value={editingSystem.status}
                  onChange={e => setEditingSystem({ ...editingSystem, status: e.target.value as any })}
                  className="w-full h-8 px-2 border border-[#D9DEE7] rounded-[4px]"
                >
                  <option value="Operational">Operational</option>
                  <option value="Under Maintenance">Under Maintenance</option>
                  <option value="Scheduled Upgrade">Scheduled Upgrade</option>
                </select>
              </div>
              <div className="pt-3 border-t border-[#D9DEE7] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSystem(null)}
                  className="px-3 py-1.5 border border-[#D9DEE7] rounded-[4px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#1F3FBF] text-white rounded-[4px] font-semibold"
                >
                  Save System
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
