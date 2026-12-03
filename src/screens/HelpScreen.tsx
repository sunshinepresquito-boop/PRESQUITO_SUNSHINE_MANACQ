import React, { useState } from 'react';
import { WORKFLOWS, TYPICAL_PROCESS_NOTICE } from '../config/workflows';

interface GlossaryTerm {
  term: string;
  acronym?: string;
  meaning: string;
  example: string;
}

export const HelpScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'process_maps' | 'glossary' | 'faqs'>('process_maps');
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>('w1');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const glossaryTerms: GlossaryTerm[] = [
    {
      term: 'Government Accounting Manual',
      acronym: 'GAM',
      meaning: 'The official rulebook published by the Commission on Audit (COA) specifying how Philippine government universities record, value, and account for institutional property.',
      example: 'GAM Volume 1 prescribes the straight-line method for physical equipment depreciation.',
    },
    {
      term: 'Property Acknowledgement Receipt',
      acronym: 'PAR',
      meaning: 'A formal document signed by an employee acknowledging that they have received and are responsible for capital university equipment (acquisition cost >= PHP 50,000.00).',
      example: 'When a faculty member receives a laboratory server or university laptop, they sign a PAR.',
    },
    {
      term: 'Inventory Custodian Slip',
      acronym: 'ICS',
      meaning: 'The accountability slip used for semi-expendable equipment whose acquisition value is below the capital threshold (cost < PHP 50,000.00).',
      example: 'Standard office fans, desk printers, and lab tools are tracked under an ICS.',
    },
    {
      term: 'Inspection and Acceptance Report',
      acronym: 'IAR',
      meaning: 'The official document certifying that physical deliveries from contractors or suppliers have been inspected for technical compliance, quantity, and completeness prior to payment and asset tagging.',
      example: 'The Property Inspection Committee issues an IAR upon unboxing delivered computer lab PCs.',
    },
    {
      term: 'Property Transfer Report',
      acronym: 'PTR',
      meaning: 'The document evidencing relocation of university assets or turnover of accountability between custodians or campus sites.',
      example: 'Moving a sound mixer from Talisay Gymnasium to Alijis campus requires an approved PTR.',
    },
    {
      term: 'Inventory and Inspection Report of Unserviceable Property',
      acronym: 'IIRUP',
      meaning: 'The statutory COA report prepared by the Inventory and Appraisal Committee recommending condemned assets for auction, transfer, destruction, or cannibalization.',
      example: 'Ten-year-old unserviceable server blades are listed in an IIRUP for public bidding.',
    },
    {
      term: 'Straight-Line Depreciation',
      meaning: 'A fair way of spreading an item’s cost evenly over the years it is expected to operate, retaining a mandatory 5% residual scrap salvage baseline.',
      example: 'A PHP 50,000 computer with 5 years of useful life depreciates PHP 9,500 annually down to PHP 2,500 scrap baseline.',
    },
    {
      term: 'Residual Value (Scrap Baseline)',
      meaning: 'The estimated scrap or salvage value remaining at the end of useful life. Default: 5% of cost (placeholder - confirm with CHMSU Accounting).',
      example: 'An asset will never depreciate below its 5% residual value on university balance sheets.',
    },
  ];

  const faqs = [
    {
      q: 'How does the workflow state machine enforce university policy?',
      a: 'All 8 workflows (W1 through W8) are centrally configured in src/config/workflows.ts. Allowed actions, role permissions, required input fields, notifications, and printable government forms are driven by state definitions, ensuring consistent compliance without hardcoded logic.',
    },
    {
      q: 'Why are supplies and consumables excluded from the asset register?',
      a: 'Under Commission on Audit regulations, office stationery, toners, and consumables are issued directly to departments via Workflow W1 and expensed immediately upon release, rather than being tracked on the permanent fixed asset capital ledger.',
    },
    {
      q: 'When does an item receive a PAR vs an ICS?',
      a: 'The system evaluates the item cost against the ppeThreshold (default PHP 50,000.00, configurable in Settings). If cost is at or above 50,000, it is classified as Property, Plant and Equipment and generates a Property Acknowledgment Receipt (PAR). If below 50,000, it is classified as semi-expendable and produces an Inventory Custodian Slip (ICS).',
    },
    {
      q: 'What happens when an asset is reported lost, stolen, or damaged?',
      a: 'The custodian files an RLSDDP report. The item is flagged as "Reported lost or damaged" and enters an audit review queue for the Property Officer, Accounting Officer, and Internal Auditor. Critically, it remains in Total Assets until Workflow W5 retirement and disposal committee resolution is officially completed.',
    },
  ];

  const filteredGlossary = glossaryTerms.filter(g => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      g.term.toLowerCase().includes(q) ||
      (g.acronym && g.acronym.toLowerCase().includes(q)) ||
      g.meaning.toLowerCase().includes(q)
    );
  });

  const selectedWf = WORKFLOWS[selectedWorkflowId] || WORKFLOWS.w1;

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#e2e8f0] p-6 rounded shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#161c26] tracking-tight">
              Institutional Help, Process Maps & COA Standards
            </h1>
            <span className="px-2 py-0.5 bg-[#eaf5ee] text-[#007528] text-xs font-semibold rounded">
              Workflows W1 - W8
            </span>
          </div>
          <p className="text-xs text-[#5b6472] mt-1">
            Dynamic flowchart process maps showing who acts at each step, statutory forms produced, and institutional terminology.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-6 border-b border-[#D9DEE7] pb-3 text-xs">
          <button
            onClick={() => setActiveTab('process_maps')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'process_maps'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">account_tree</span>
            Process Maps & Role Flowcharts (W1 - W8)
          </button>

          <button
            onClick={() => setActiveTab('glossary')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'glossary'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">menu_book</span>
            Government Accounting Glossary ({glossaryTerms.length})
          </button>

          <button
            onClick={() => setActiveTab('faqs')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'faqs'
                ? 'border-[#007528] text-[#007528]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">quiz</span>
            Frequently Asked Questions ({faqs.length})
          </button>
        </div>

        {/* TAB 1: DYNAMIC PROCESS MAPS */}
        {activeTab === 'process_maps' && (
          <div className="space-y-6">
            {/* Disclaimer */}
            <div className="p-3 bg-[#f0f9f3] rounded border border-[#c3e6cb] text-xs text-[#007528] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-base">verified</span>
                <span>
                  <strong>Config-Driven Engine:</strong> {TYPICAL_PROCESS_NOTICE}. This flowchart is rendered directly from <code>src/config/workflows.ts</code>.
                </span>
              </div>
            </div>

            {/* Workflow Selector Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              {Object.values(WORKFLOWS).map(wf => (
                <button
                  key={wf.id}
                  onClick={() => setSelectedWorkflowId(wf.id)}
                  className={`px-3 py-1.5 rounded text-xs font-bold border transition-colors cursor-pointer ${
                    selectedWorkflowId === wf.id
                      ? 'bg-[#007528] text-white border-[#007528]'
                      : 'bg-white text-[#161c26] border-[#D9DEE7] hover:bg-gray-50'
                  }`}
                >
                  {wf.code}: {wf.name}
                </button>
              ))}
            </div>

            {/* Selected Workflow Overview */}
            <div className="p-4 bg-[#f8fafc] rounded border border-[#D9DEE7] space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-xs text-[#007528] uppercase">{selectedWf.code}</span>
                  <h3 className="text-base font-bold text-[#161c26]">{selectedWf.name}</h3>
                </div>
                <span className="text-[11px] font-semibold text-[#5b6472] bg-white px-2.5 py-1 rounded border border-[#D9DEE7]">
                  {Object.keys(selectedWf.states).length} Total States
                </span>
              </div>
              <p className="text-xs text-[#5b6472]">{selectedWf.shortDesc}</p>
              <p className="text-xs text-[#161c26] italic bg-white p-2.5 rounded border border-gray-100">{selectedWf.longDesc}</p>
            </div>

            {/* Visual Step-by-Step Flowchart Cards */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-[#5B6472] uppercase tracking-wider">
                State Machine Progression & Action Permissions
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.values(selectedWf.states).map((state, idx) => (
                  <div
                    key={state.status}
                    className="p-4 bg-white rounded border border-[#D9DEE7] shadow-xs space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-mono text-[#5b6472] font-bold">
                          Step #{idx + 1}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${state.badgeColor}`}>
                          {state.label}
                        </span>
                      </div>

                      <p className="text-xs text-[#5b6472] leading-relaxed">
                        {state.description}
                      </p>

                      {state.isWaitingOnRole && (
                        <div className="text-[11px] text-[#161c26]">
                          <span className="text-[#5b6472] font-semibold">Action Waiting On:</span>
                          <div className="flex items-center gap-1 flex-wrap mt-0.5">
                            {state.isWaitingOnRole.map(role => (
                              <span key={role} className="px-1.5 py-0.5 bg-[#eaf5ee] text-[#007528] rounded font-bold text-[10px]">
                                {role}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#D9DEE7] space-y-2 text-[11px]">
                      {state.allowedActions.length > 0 ? (
                        <div>
                          <span className="text-[#5b6472] font-semibold block mb-1">
                            Available Transitions:
                          </span>
                          <div className="space-y-1.5">
                            {state.allowedActions.map(action => (
                              <div key={action.id} className="p-2 bg-[#f8fafc] rounded border border-gray-100">
                                <div className="flex items-center justify-between font-bold text-[#161c26]">
                                  <span>{action.label}</span>
                                  <span className="text-[10px] text-[#007528]">&rarr; {action.targetStatus}</span>
                                </div>
                                <div className="text-[10px] text-[#5b6472] mt-0.5">
                                  <strong>Allowed Roles:</strong> {action.allowedRoles.join(', ')}
                                </div>
                                {action.formProduced && (
                                  <div className="text-[10px] text-[#007528] font-bold mt-0.5 flex items-center gap-1">
                                    <span className="material-symbols-outlined text-[12px]">description</span>
                                    Produces: {action.formProduced.formName} ({action.formProduced.formCode})
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-1 text-[#5b6472] italic text-[11px]">
                          {state.isTerminal ? 'Terminal Milestone / Completed' : 'Waiting for external event'}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: GLOSSARY */}
        {activeTab === 'glossary' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search acronyms or terms (e.g. PAR, IAR, GAM, residual)..."
                className="w-full max-w-md h-9 px-3 border border-[#D9DEE7] rounded text-xs focus:border-[#007528]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGlossary.map((g, idx) => (
                <div key={idx} className="p-4 bg-white rounded border border-[#D9DEE7] space-y-1.5 shadow-xs text-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-[#161c26] text-sm">{g.term}</h4>
                    {g.acronym && (
                      <span className="font-mono font-bold px-2 py-0.5 bg-[#eaf5ee] text-[#007528] rounded">
                        {g.acronym}
                      </span>
                    )}
                  </div>
                  <p className="text-[#5B6472] leading-relaxed">{g.meaning}</p>
                  <p className="text-[11px] text-[#007528] bg-[#f8fafc] p-2 rounded border border-gray-100">
                    <strong>Example:</strong> {g.example}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: FAQS */}
        {activeTab === 'faqs' && (
          <div className="max-w-3xl space-y-3 text-xs">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div key={idx} className="border border-[#D9DEE7] rounded overflow-hidden">
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : idx)}
                    className="w-full p-3.5 bg-white text-left font-bold text-[#161c26] flex items-center justify-between hover:bg-gray-50 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <span className="material-symbols-outlined text-[18px] text-[#5b6472]">
                      {isOpen ? 'expand_less' : 'expand_more'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="p-3.5 bg-[#f8fafc] border-t border-[#D9DEE7] text-[#5B6472] leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
