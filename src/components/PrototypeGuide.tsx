import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export const PrototypeGuide: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const {
    guideScenario,
    setGuideScenario,
    setActiveScreen,
    setRole,
    setCampus,
    showToast,
  } = useApp();

  const scenarios = [
    {
      id: 1,
      title: '1. Raise a Request & Endorse It',
      description: 'Fill out the 3-step requisition wizard as faculty, then switch to Dean or Management to approve.',
      actionLabel: 'Launch Requisition Wizard',
      run: () => {
        setRole('Department staff');
        setActiveScreen('request-item');
        setGuideScenario(1);
        showToast('Switched to Department Staff & opened Requisition Form.', 'info');
      },
    },
    {
      id: 2,
      title: '2. Receive an Item & Watch Assets Rise',
      description: 'Open Buying & Receiving, click "Receive and add to assets", and watch Active Assets count increase!',
      actionLabel: 'Go to Buying & Receiving',
      run: () => {
        setRole('Property/Supply officer');
        setActiveScreen('buying-receiving');
        setGuideScenario(2);
        showToast('Switched to Property Officer & opened Buying & Receiving.', 'info');
      },
    },
    {
      id: 3,
      title: '3. Report a Problem & Move to Done',
      description: 'Report equipment issue, move card across Kanban columns to "Done", and watch asset return to "In use".',
      actionLabel: 'Go to Repairs Board',
      run: () => {
        setRole('Technician');
        setActiveScreen('repairs');
        setGuideScenario(3);
        showToast('Switched to Technician & opened Repairs Board.', 'info');
      },
    },
    {
      id: 4,
      title: '4. Retire an Item & COA Clearance',
      description: 'Select an asset, specify committee resolution and method (Auction, E-waste, Donation), and see it leave Total Assets.',
      actionLabel: 'Launch Retirement Wizard',
      run: () => {
        setRole('Property/Supply officer');
        setActiveScreen('retire-item');
        setGuideScenario(4);
        showToast('Switched to Property Officer & opened Retirement Wizard.', 'info');
      },
    },
    {
      id: 5,
      title: '5. Change 180-Day Setting & Watch Indicator',
      description: 'Change the approaching end-of-life threshold from 180 to 240 days in Settings, and watch indicator #7 update live.',
      actionLabel: 'Open Alert Thresholds',
      run: () => {
        setRole('Admin');
        setActiveScreen('settings');
        setGuideScenario(5);
        showToast('Opened System Settings to test threshold calculation.', 'info');
      },
    },
    {
      id: 6,
      title: '6. Fix a Missing Room in Data Check',
      description: 'Identify an asset with no room recorded (190 initial), click "Fix", assign room, and verify ledger count decrements.',
      actionLabel: 'Go to Data Check',
      run: () => {
        setRole('Property/Supply officer');
        setActiveScreen('data-check');
        setGuideScenario(6);
        showToast('Opened Data Check to fix spatial room anomalies.', 'info');
      },
    },
    {
      id: 7,
      title: '7. IT Resources & Planning Help',
      description: 'Review software licenses, university systems, and the "What to Replace" algorithmic advice.',
      actionLabel: 'Open Planning Help',
      run: () => {
        setRole('Department head');
        setActiveScreen('planning-help');
        setGuideScenario(7);
        showToast('Opened Planning Help to inspect replacement algorithms.', 'info');
      },
    },
    {
      id: 8,
      title: '8. Role-Based Navigation & Permissions',
      description: 'Test the "Role" switcher in the sidebar to observe dynamic navigation menus and permission gates.',
      actionLabel: 'Test Role Switching',
      run: () => {
        setRole('Property/Supply officer');
        setActiveScreen('asset-summary');
        setCampus('Talisay');
        setGuideScenario(8);
        showToast('Switched to Property/Supply Officer.', 'info');
      },
    },
  ];

  return (
    <>
      {/* Floating Toggle Button */}
      <div className="fixed bottom-4 right-4 z-40">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="px-3 py-2 bg-[#007528] hover:bg-[#005c20] text-white rounded shadow-lg flex items-center gap-2 text-xs font-bold transition-all cursor-pointer"
          title="Interactive Prototype Guide (8 Scenarios)"
        >
          <span className="material-symbols-outlined text-[17px]">checklist</span>
          <span>Prototype Guide ({scenarios.length} Scenarios)</span>
          <span className="material-symbols-outlined text-[16px]">
            {isOpen ? 'expand_more' : 'expand_less'}
          </span>
        </button>
      </div>

      {/* Guide Drawer / Modal */}
      {isOpen && (
        <div className="fixed bottom-16 right-4 w-96 max-h-[560px] bg-white border border-[#e2e8f0] rounded shadow-2xl z-40 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-3 bg-[#007528] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">verified</span>
              <div>
                <h3 className="font-bold text-xs leading-tight">Prototype Walkthrough Guide</h3>
                <p className="text-[10px] text-white/80">Talisay Campus Workflows</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-white/20 rounded text-white"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>

          {/* Guide list */}
          <div className="p-3 overflow-y-auto space-y-2 max-h-[440px]">
            <p className="text-[11px] text-[#5b6472]">
              Select a scenario to configure roles and jump into the designated workflow:
            </p>
            {scenarios.map(sc => {
              const isActive = guideScenario === sc.id;
              return (
                <div
                  key={sc.id}
                  className={`p-2.5 rounded border text-xs transition-colors ${
                    isActive
                      ? 'bg-[#eaf5ee] border-[#007528]'
                      : 'bg-[#f8fafc] border-[#e2e8f0] hover:border-[#007528]/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="font-bold text-[#161c26] text-xs">{sc.title}</span>
                    {isActive && (
                      <span className="px-1.5 py-0.2 rounded bg-[#007528] text-white text-[9px] font-bold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[#5b6472] mt-1 text-[11px] leading-relaxed">{sc.description}</p>
                  <div className="mt-2 flex items-center justify-between pt-1 border-t border-[#e2e8f0]">
                    <button
                      onClick={() => {
                        sc.run();
                        setIsOpen(false);
                      }}
                      className="px-2 py-0.5 bg-[#007528] hover:bg-[#005c20] text-white font-semibold rounded text-[11px] flex items-center gap-1 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[13px]">play_arrow</span>
                      {sc.actionLabel}
                    </button>
                    {isActive && (
                      <button
                        onClick={() => setGuideScenario(null)}
                        className="text-[10px] text-[#5b6472] hover:text-[#161c26]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-2 bg-[#f8fafc] border-t border-[#e2e8f0] text-center text-[10px] text-[#5b6472]">
            Talisay Campus Live Prototype Simulation
          </div>
        </div>
      )}
    </>
  );
};
