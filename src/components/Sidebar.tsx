import React from 'react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { ChmsuSeal } from './ChmsuSeal';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: string;
  label: string;
  icon: string;
  group: string;
  roles: UserRole[];
  count?: number;
}

const ALL_ROLES: UserRole[] = [
  'Admin',
  'Property/Supply officer',
  'Department head',
  'Department staff',
  'Technician',
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const {
    currentRole,
    setRole,
    isAdminUser,
    activeScreen,
    setActiveScreen,
    requests,
    repairTickets,
    assets,
    showToast,
  } = useApp();

  const openRequestsCount = requests.filter(
    r => !['Approved', 'Closed', 'Rejected', 'Cancelled'].includes(r.status)
  ).length;
  const activeRepairsCount = repairTickets.filter(t => t.column !== 'Done').length;

  const navItems: NavItem[] = [
    // Start
    {
      id: 'home',
      label: 'Home',
      icon: 'home',
      group: 'Start',
      roles: ALL_ROLES,
    },
    {
      id: 'asset-summary',
      label: 'Summary & Charts',
      icon: 'bar_chart',
      group: 'Start',
      roles: ['Admin', 'Property/Supply officer', 'Department head'],
    },

    // Equipment & Daily Work
    {
      id: 'all-assets',
      label: 'All Equipment',
      icon: 'inventory_2',
      group: 'Equipment & Requests',
      roles: ALL_ROLES,
      count: assets.length,
    },
    {
      id: 'request-item',
      label: 'Request an Item',
      icon: 'add_box',
      group: 'Equipment & Requests',
      roles: ALL_ROLES,
    },
    {
      id: 'requests',
      label: 'Requests & Approvals',
      icon: 'assignment',
      group: 'Equipment & Requests',
      roles: ['Admin', 'Property/Supply officer', 'Department head', 'Department staff'],
      count: openRequestsCount > 0 ? openRequestsCount : undefined,
    },
    {
      id: 'buying-receiving',
      label: 'Buying & Receiving',
      icon: 'local_shipping',
      group: 'Equipment & Requests',
      roles: ['Admin', 'Property/Supply officer', 'Department head', 'Department staff'],
    },
    {
      id: 'repairs',
      label: 'Repairs & Issues',
      icon: 'build',
      group: 'Equipment & Requests',
      roles: ['Admin', 'Property/Supply officer', 'Department staff', 'Technician'],
      count: activeRepairsCount > 0 ? activeRepairsCount : undefined,
    },
    {
      id: 'report-problem',
      label: 'Report a Problem',
      icon: 'report_problem',
      group: 'Equipment & Requests',
      roles: ALL_ROLES,
    },

    // IT & Audits
    {
      id: 'it-resources',
      label: 'IT & Software',
      icon: 'computer',
      group: 'IT & Audits',
      roles: ['Admin', 'Property/Supply officer', 'Technician'],
    },
    {
      id: 'data-check',
      label: 'Inventory Check',
      icon: 'fact_check',
      group: 'IT & Audits',
      roles: ['Admin', 'Property/Supply officer', 'Technician'],
    },
    {
      id: 'retire-item',
      label: 'Retire an Item',
      icon: 'archive',
      group: 'IT & Audits',
      roles: ['Admin', 'Property/Supply officer', 'Technician'],
    },
    {
      id: 'planning-help',
      label: 'Replacement Plan',
      icon: 'event_repeat',
      group: 'IT & Audits',
      roles: ['Admin', 'Property/Supply officer', 'Department head'],
    },

    // Office & Admin
    {
      id: 'reports',
      label: 'Printable Reports',
      icon: 'description',
      group: 'Office & Admin',
      roles: ['Admin', 'Property/Supply officer', 'Department head'],
    },
    {
      id: 'settings',
      label: 'Settings & Users',
      icon: 'tune',
      group: 'Office & Admin',
      roles: ['Admin', 'Property/Supply officer'],
    },
    {
      id: 'help',
      label: 'Help Guide',
      icon: 'help_outline',
      group: 'Office & Admin',
      roles: ALL_ROLES,
    },
  ];

  const visibleItems = navItems.filter(item => item.roles.includes(currentRole));
  const groups = ['Start', 'Equipment & Requests', 'IT & Audits', 'Office & Admin'];

  const handleSelect = (screenId: string) => {
    setActiveScreen(screenId);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E5E7EB]">
      {/* Brand Lockup */}
      <div className="h-[60px] px-4 flex items-center justify-between border-b border-[#E5E7EB] shrink-0">
        <button
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
        >
          <ChmsuSeal size={34} className="shrink-0" />
          <div className="min-w-0">
            <div className="text-[14px] font-bold text-[#111827] leading-tight truncate">
              CHMSU Property
            </div>
            <div className="text-[11px] text-[#6B7280] leading-tight truncate">
              Talisay Campus
            </div>
          </div>
        </button>

        {/* Close button on mobile drawer */}
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-2 -mr-1 text-[#6B7280] hover:text-[#111827] rounded-md cursor-pointer"
          aria-label="Close navigation menu"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Primary Sidebar" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map(groupName => {
          const items = visibleItems.filter(i => i.group === groupName);
          if (items.length === 0) return null;

          return (
            <div key={groupName}>
              <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[#6B7280]">
                {groupName}
              </div>
              <div className="space-y-0.5">
                {items.map(item => {
                  const isActive = activeScreen === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item.id)}
                      className={`w-full min-h-[40px] px-2.5 py-2 rounded-md flex items-center justify-between gap-2 text-[13.5px] transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#EEF5F0] text-[#006B26] font-semibold'
                          : 'text-[#374151] hover:bg-[#F3F4F6] hover:text-[#111827] font-normal'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`material-symbols-outlined text-[19px] shrink-0 ${
                            isActive ? 'text-[#006B26]' : 'text-[#6B7280]'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={`text-[12px] font-mono tabular-nums shrink-0 ${
                            isActive ? 'text-[#006B26] font-semibold' : 'text-[#6B7280]'
                          }`}
                        >
                          {item.count.toLocaleString()}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Role Control Footer */}
      <div className="p-3.5 border-t border-[#E5E7EB] bg-[#FAFAFB] shrink-0">
        {isAdminUser ? (
          <div className="space-y-1.5">
            <label
              htmlFor="sidebar-role-select"
              className="block text-[11px] font-medium text-[#6B7280]"
            >
              View system as
            </label>
            <select
              id="sidebar-role-select"
              value={currentRole}
              onChange={e => {
                setRole(e.target.value as UserRole);
                showToast(`Switched view to ${e.target.value}`, 'info');
              }}
              className="w-full h-9 px-2.5 text-[13px] font-medium bg-white text-[#111827] border border-[#D1D5DB] rounded-md focus:border-[#006B26] cursor-pointer"
            >
              <option value="Admin">Admin (Full Access)</option>
              <option value="Property/Supply officer">Property / Supply Officer</option>
              <option value="Department head">Department Head</option>
              <option value="Department staff">Department Staff</option>
              <option value="Technician">Technician</option>
            </select>
          </div>
        ) : (
          <div className="text-[12px]">
            <span className="text-[#6B7280] block">Signed in role</span>
            <span className="font-semibold text-[#111827]">{currentRole}</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#111827]/45 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[280px] max-w-[85vw] h-full z-10 shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
