import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency, calculateAssetFinancials } from '../utils/calculations';
import { CampusName } from '../types';

export const PlanningHelpScreen: React.FC = () => {
  const {
    assets,
    currentCampus,
    settings,
    repairTickets,
    setActiveScreen,
    setSelectedAssetId,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'replace' | 'budget' | 'matrix'>('replace');
  const [budgetList, setBudgetList] = useState<string[]>([]); // asset IDs added to budget list

  // Filter assets
  const filteredAssets = assets.filter(a => {
    if (currentCampus === 'All campuses') return true;
    return a.campus === currentCampus;
  });

  // Calculate algorithmic replacement recommendations
  // Algorithm rule from 1.2 & Part 3:
  // - Replace if remaining days <= approachingDays and (2 or more repairs or fully depreciated)
  // - Repair if under repair and under 80% of life used
  // - Otherwise Keep
  const recommendations = filteredAssets.map(asset => {
    const fin = calculateAssetFinancials(asset, settings);
    const repairsCount = asset.repairsCount || 0;
    const isUnderRepair = asset.status === 'Under repair';

    let action: 'Replace' | 'Repair' | 'Keep' = 'Keep';
    let rationale = 'Operating within acceptable useful lifespan thresholds.';

    if (
      fin.remainingDays <= settings.approachingDays &&
      (repairsCount >= 2 || fin.isFullyDepreciated)
    ) {
      action = 'Replace';
      rationale = `Approaching lifecycle end (${fin.remainingDays} days left) with ${repairsCount} repairs and fully amortized book value.`;
    } else if (isUnderRepair && fin.lifeUsedPercent < 80) {
      action = 'Repair';
      rationale = `Asset is under repair but has only utilized ${fin.lifeUsedPercent}% of useful service life. Economical to maintain.`;
    }

    const estReplacementCost = Math.round(asset.cost * 1.1);

    return {
      asset,
      fin,
      action,
      rationale,
      estReplacementCost,
    };
  });

  // Top candidates requiring action (Replace or Repair)
  const actionCandidates = recommendations.filter(r => r.action !== 'Keep');

  // Group budget view by Talisay complexes
  const budgetByComplex: Record<string, { count: number; totalCost: number }> = {
    'Engineering Complex & Tech Hub': { count: 0, totalCost: 0 },
    'Administration & Main Academic Wing': { count: 0, totalCost: 0 },
    'Science Laboratory Wing & Research Annex': { count: 0, totalCost: 0 },
    'Student Center, Gym & Facilities Depot': { count: 0, totalCost: 0 },
  };

  recommendations
    .filter(r => r.action === 'Replace')
    .forEach(r => {
      const bld = r.asset.building || 'Engineering Complex & Tech Hub';
      if (!budgetByComplex[bld]) {
        budgetByComplex[bld] = { count: 0, totalCost: 0 };
      }
      budgetByComplex[bld].count++;
      budgetByComplex[bld].totalCost += r.estReplacementCost;
    });

  const totalReplacementBudget = Object.values(budgetByComplex).reduce(
    (sum, c) => sum + c.totalCost,
    0
  );

  const toggleBudget = (id: string) => {
    if (budgetList.includes(id)) {
      setBudgetList(prev => prev.filter(item => item !== id));
      showToast('Removed asset from budget requisition package.', 'info');
    } else {
      setBudgetList(prev => [...prev, id]);
      showToast('Added asset to upcoming fiscal budget list!', 'success');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#D9DEE7] p-6 rounded-[6px] shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#00279c] tracking-tight">
              Institutional Asset Planning & Replacement Help
            </h1>
            <span className="px-2 py-0.5 bg-[#f0f3ff] text-[#00279c] text-xs font-semibold rounded border border-[#D9DEE7]">
              Decision Support Engine
            </span>
          </div>
          <p className="text-xs text-[#5B6472] mt-1">
            Algorithmic retirement advice, multi-campus replacement budget forecasts, and procurement decision matrices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold bg-[#E8F5E9] text-[#006e24] px-3 py-1.5 rounded border border-[#C8E6C9]">
            Target Outlay: {formatCurrency(totalReplacementBudget)}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-6 border-b border-[#D9DEE7] pb-3 text-xs">
          <button
            onClick={() => setActiveTab('replace')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'replace'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">rule</span>
            What to Replace ({actionCandidates.length} Candidates)
          </button>

          <button
            onClick={() => setActiveTab('budget')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'budget'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">payments</span>
            Budget View (Est. Cost x 1.1)
          </button>

          <button
            onClick={() => setActiveTab('matrix')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'matrix'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">balance</span>
            Buy, Build, or Subscribe?
          </button>
        </div>

        {/* TAB 1: WHAT TO REPLACE */}
        {activeTab === 'replace' && (
          <div className="space-y-4">
            <div className="p-3 bg-[#f0f3ff] rounded border border-[#D9DEE7] text-xs text-[#00279c] flex items-center justify-between">
              <div>
                <strong>Algorithmic Rules:</strong> Replace if remaining useful life ≤ {settings.approachingDays} days AND (≥ 2 repairs OR fully depreciated). Repair if under maintenance and &lt; 80% life used.
              </div>
              <span className="font-semibold text-xs whitespace-nowrap ml-2">
                Approaching Threshold: {settings.approachingDays} Days
              </span>
            </div>

            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Asset Tag</th>
                    <th className="py-2.5 px-4">Item & Campus</th>
                    <th className="py-2.5 px-4">Life Days Left</th>
                    <th className="py-2.5 px-4">Repairs Count</th>
                    <th className="py-2.5 px-4">Algorithmic Suggestion</th>
                    <th className="py-2.5 px-4">Est. Replacement Cost</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  {actionCandidates.slice(0, 25).map(rec => (
                    <tr key={rec.asset.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono font-bold text-[#00279c] whitespace-nowrap">
                        {rec.asset.assetNo}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#161c26]">{rec.asset.name}</div>
                        <span className="text-[11px] text-[#5B6472]">
                          {rec.asset.campus} • {rec.asset.department}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            rec.fin.remainingDays <= 30
                              ? 'bg-[#FEE2E2] text-[#B3261E]'
                              : rec.fin.remainingDays <= 90
                              ? 'bg-[#FEF3C7] text-[#B7791F]'
                              : 'bg-[#e8eefd] text-[#00279c]'
                          }`}
                        >
                          {rec.fin.remainingDays} days left
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#161c26]">
                        {rec.asset.repairsCount || 0} repairs
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                            rec.action === 'Replace'
                              ? 'bg-[#FEE2E2] text-[#B3261E] border border-[#FCA5A5]'
                              : 'bg-[#FEF3C7] text-[#B7791F] border border-[#FDE68A]'
                          }`}
                        >
                          {rec.action}
                        </span>
                        <p className="text-[10px] text-[#5B6472] mt-0.5 leading-snug">
                          {rec.rationale}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-[#161c26] whitespace-nowrap">
                        {formatCurrency(rec.estReplacementCost)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => toggleBudget(rec.asset.id)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors ${
                            budgetList.includes(rec.asset.id)
                              ? 'bg-[#006e24] text-white'
                              : 'bg-white border border-[#D9DEE7] text-[#161c26] hover:bg-[#F5F7FA]'
                          }`}
                        >
                          {budgetList.includes(rec.asset.id) ? '✓ On Budget List' : '+ Add to Budget'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: BUDGET VIEW */}
        {activeTab === 'budget' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {Object.keys(budgetByComplex).map(bld => (
                <div
                  key={bld}
                  className="bg-[#F8FAFC] border border-[#D9DEE7] p-4 rounded-[6px] space-y-1 shadow-xs text-xs"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B6472] line-clamp-1">
                    {bld}
                  </span>
                  <div className="text-xl font-bold text-[#00279c]">
                    {formatCurrency(budgetByComplex[bld].totalCost)}
                  </div>
                  <span className="text-[11px] text-[#5B6472]">
                    {budgetByComplex[bld].count} scheduled replacement items
                  </span>
                </div>
              ))}
            </div>

            <div className="p-4 bg-white border border-[#D9DEE7] rounded-[6px] space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#D9DEE7]">
                <div>
                  <h3 className="font-bold text-sm text-[#161c26]">
                    Curated Requisition Package ({budgetList.length} Items Selected)
                  </h3>
                  <p className="text-[#5B6472]">
                    Target items flagged for upcoming annual procurement plan (APP) submission.
                  </p>
                </div>
                <button
                  onClick={() => {
                    if (budgetList.length === 0) {
                      showToast('Please add items to budget list first.', 'warning');
                      return;
                    }
                    showToast('Exported consolidated budget proposal sheet!', 'success');
                  }}
                  className="px-3 py-1.5 bg-[#1F3FBF] hover:bg-[#162E8C] text-white rounded-[4px] font-semibold"
                >
                  Export Budget Package
                </button>
              </div>

              {budgetList.length === 0 ? (
                <div className="py-8 text-center text-[#5B6472]">
                  No items added yet. Click "+ Add to Budget" in the "What to Replace" table.
                </div>
              ) : (
                <ul className="divide-y divide-[#D9DEE7]">
                  {budgetList.map(id => {
                    const a = assets.find(item => item.id === id);
                    if (!a) return null;
                    return (
                      <li key={id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <span className="font-mono text-[#00279c] font-bold mr-2">{a.assetNo}</span>
                          <span className="font-semibold text-[#161c26]">{a.name}</span>
                          <span className="text-[#5B6472] ml-2">({a.campus} • {a.category})</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-[#006e24]">
                            Est. {formatCurrency(Math.round(a.cost * 1.1))}
                          </span>
                          <button
                            onClick={() => toggleBudget(id)}
                            className="text-[#B3261E] hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: BUY, BUILD, OR SUBSCRIBE? */}
        {activeTab === 'matrix' && (
          <div className="space-y-4 text-xs">
            <p className="text-[#5B6472]">
              Standardized state university scoring matrix for software applications, servers, and institutional computing investments.
            </p>

            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-3 px-4">Evaluation Criteria (Weight)</th>
                    <th className="py-3 px-4">1. Commercial Perpetual (Buy)</th>
                    <th className="py-3 px-4">2. In-House University (Build)</th>
                    <th className="py-3 px-4">3. Cloud SaaS Subscription</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  <tr>
                    <td className="py-3 px-4 font-bold text-[#161c26]">Upfront Capital Outlay (25%)</td>
                    <td className="py-3 px-4">High (Heavy year-1 CAPEX) <span className="font-bold text-[#B7791F]">[3/5]</span></td>
                    <td className="py-3 px-4">Low direct purchase; high developer hours <span className="font-bold text-[#006e24]">[4/5]</span></td>
                    <td className="py-3 px-4">Very Low (Operational OPEX model) <span className="font-bold text-[#006e24]">[5/5]</span></td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-[#161c26]">Maintenance & Upgrades (20%)</td>
                    <td className="py-3 px-4">Annual maintenance fee (18-22%) <span className="font-bold text-[#B7791F]">[3/5]</span></td>
                    <td className="py-3 px-4">High ongoing developer maintenance <span className="font-bold text-[#B3261E]">[2/5]</span></td>
                    <td className="py-3 px-4">Included in vendor cloud SLA <span className="font-bold text-[#006e24]">[5/5]</span></td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-[#161c26]">Customization & Control (20%)</td>
                    <td className="py-3 px-4">Moderate; bound to vendor API <span className="font-bold text-[#B7791F]">[3/5]</span></td>
                    <td className="py-3 px-4">Complete control over CHMSU workflows <span className="font-bold text-[#006e24]">[5/5]</span></td>
                    <td className="py-3 px-4">Rigid multi-tenant workflows <span className="font-bold text-[#B7791F]">[3/5]</span></td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-[#161c26]">Deployment Speed (15%)</td>
                    <td className="py-3 px-4">Medium (3–6 months onboarding) <span className="font-bold text-[#B7791F]">[3/5]</span></td>
                    <td className="py-3 px-4">Slow (12–18 months dev cycle) <span className="font-bold text-[#B3261E]">[1/5]</span></td>
                    <td className="py-3 px-4">Immediate (Weeks) <span className="font-bold text-[#006e24]">[5/5]</span></td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-[#161c26]">GovPH Data Sovereignty (20%)</td>
                    <td className="py-3 px-4">On-premise physical servers <span className="font-bold text-[#006e24]">[5/5]</span></td>
                    <td className="py-3 px-4">Full source code ownership <span className="font-bold text-[#006e24]">[5/5]</span></td>
                    <td className="py-3 px-4">Requires NPC DPA clearance <span className="font-bold text-[#B7791F]">[3/5]</span></td>
                  </tr>
                  <tr className="bg-[#f0f3ff] font-bold text-sm">
                    <td className="py-3 px-4 text-[#00279c]">Weighted Institutional Score</td>
                    <td className="py-3 px-4 text-[#161c26]">3.4 / 5.0 (Viable for core DB)</td>
                    <td className="py-3 px-4 text-[#161c26]">3.5 / 5.0 (Best for SIS / LMS)</td>
                    <td className="py-3 px-4 text-[#006e24]">4.2 / 5.0 (Recommended for Productivity)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
