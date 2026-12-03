import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

const SCREEN_TITLES: Record<string, string> = {
  home: 'Home',
  'all-assets': 'All Equipment',
  'asset-summary': 'Summary & Charts',
  'request-item': 'Request an Item',
  requests: 'Requests & Approvals',
  'buying-receiving': 'Buying & Receiving',
  repairs: 'Repairs & Issues',
  'report-problem': 'Report a Problem',
  'retire-item': 'Retire an Item',
  'it-resources': 'IT & Software',
  'planning-help': 'Replacement Plan',
  'data-check': 'Inventory Check',
  reports: 'Printable Reports',
  settings: 'Settings & Users',
  help: 'Help Guide',
};

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const {
    currentRole,
    currentUser,
    signOut,
    openQrScanner,
    globalSearch,
    setGlobalSearch,
    notifications,
    markNotificationRead,
    dismissNotification,
    activeScreen,
    setActiveScreen,
  } = useApp();

  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifDropdown(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowProfileDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const roleSpecificNotifs = notifications.filter(n => {
    if (currentRole === 'Admin') return true;
    if (currentRole === 'Department head')
      return n.title.includes('Endorsement') || n.title.includes('Requisition') || n.title.includes('Approval');
    if (currentRole === 'Property/Supply officer')
      return (
        n.title.includes('Delivery') ||
        n.title.includes('Stock') ||
        n.title.includes('Supply') ||
        n.title.includes('Inspection') ||
        n.title.includes('Transfer') ||
        n.title.includes('Audit') ||
        n.title.includes('Funds') ||
        n.title.includes('Budget')
      );
    if (currentRole === 'Technician')
      return (
        n.title.includes('Repair') ||
        n.title.includes('Work Order') ||
        n.title.includes('Job Order') ||
        n.title.includes('Parts') ||
        n.title.includes('Defect') ||
        n.title.includes('IT') ||
        n.title.includes('License') ||
        n.title.includes('Hardware') ||
        n.title.includes('Network')
      );
    if (currentRole === 'Department staff')
      return n.title.includes('Requisition') || n.title.includes('Transfer') || n.title.includes('Verify');
    return true;
  });

  const unreadCount = roleSpecificNotifs.filter(n => !n.read).length;
  const pageTitle = SCREEN_TITLES[activeScreen] || 'Home';

  return (
    <>
      <header className="sticky top-0 z-30 h-[60px] bg-white border-b border-[#E5E7EB] px-4 lg:px-8 flex items-center justify-between gap-4">
        {/* Left: Mobile Menu Button + Clean Page Heading / Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden w-10 h-10 -ml-2 flex items-center justify-center rounded-md text-[#374151] hover:bg-[#F3F4F6] cursor-pointer shrink-0"
            aria-label="Open navigation menu"
          >
            <span className="material-symbols-outlined text-[22px]">menu</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline text-[13px] text-[#6B7280] whitespace-nowrap">
              CHMSU Talisay
            </span>
            <span className="hidden sm:inline text-[#D1D5DB]" aria-hidden="true">
              /
            </span>
            <h1 className="text-[15px] sm:text-[16px] font-semibold text-[#111827] truncate">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* Right: Search, Scan QR, Notifications, Account */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Desktop Inline Search */}
          <div className="hidden md:block relative w-56 lg:w-64">
            <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] text-[18px] pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={globalSearch}
              onChange={e => setGlobalSearch(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  setActiveScreen('all-assets');
                }
              }}
              placeholder="Find equipment or serial..."
              className="w-full h-9 pl-9 pr-3 text-[13px] bg-[#F7F8FA] border border-[#E5E7EB] rounded-md text-[#111827] placeholder:text-[#6B7280] focus:bg-white focus:border-[#006B26] transition-colors"
            />
          </div>

          {/* Mobile Search Icon */}
          <button
            onClick={() => setShowSearchModal(true)}
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-md text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
            aria-label="Search equipment"
            title="Search equipment"
          >
            <span className="material-symbols-outlined text-[20px]">search</span>
          </button>

          {/* Scan QR Button */}
          <button
            onClick={openQrScanner}
            className="h-9 px-3 bg-[#006B26] hover:bg-[#00551E] text-white text-[13px] font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Scan Asset QR Code"
            title="Scan Asset QR Code"
          >
            <span className="material-symbols-outlined text-[18px]">qr_code_scanner</span>
            <span className="hidden sm:inline">Scan QR</span>
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                setShowNotifDropdown(prev => !prev);
                setShowProfileDropdown(false);
              }}
              className="relative w-10 h-10 flex items-center justify-center rounded-md text-[#374151] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
              aria-label="Notifications"
              title="Notifications"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 bg-[#006B26] text-white text-[10px] font-semibold font-mono rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifDropdown && (
              <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[62px] sm:top-11 sm:w-96 sm:max-w-sm bg-white border border-[#E5E7EB] rounded-lg shadow-lg z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#111827]">Notifications</span>
                  <span className="text-[12px] text-[#6B7280] font-mono tabular-nums">
                    {unreadCount} unread
                  </span>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[#F3F4F6]">
                  {roleSpecificNotifs.length === 0 ? (
                    <div className="px-4 py-8 text-center text-[13px] text-[#6B7280]">
                      You are all caught up.
                    </div>
                  ) : (
                    roleSpecificNotifs.map(n => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 text-[13px] hover:bg-[#F9FAFB] transition-colors ${
                          !n.read ? 'bg-[#F4F9F5]' : ''
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-[#111827]">{n.title}</span>
                          {n.dueText && (
                            <span className="text-[11px] text-[#006B26] font-medium whitespace-nowrap">
                              {n.dueText}
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-[#4B5563] mt-1 leading-relaxed">
                          {n.subtitle}
                        </p>
                        <div className="mt-2 flex items-center gap-3 text-[12px]">
                          {n.actionText && n.actionRoute && (
                            <button
                              onClick={() => {
                                markNotificationRead(n.id);
                                setShowNotifDropdown(false);
                                setActiveScreen(n.actionRoute!);
                              }}
                              className="text-[#006B26] hover:underline font-semibold cursor-pointer"
                            >
                              {n.actionText}
                            </button>
                          )}
                          {!n.read && (
                            <button
                              onClick={() => markNotificationRead(n.id)}
                              className="text-[#6B7280] hover:text-[#111827] cursor-pointer"
                            >
                              Mark read
                            </button>
                          )}
                          <button
                            onClick={() => dismissNotification(n.id)}
                            className="text-[#6B7280] hover:text-[#111827] cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Account Menu */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => {
                setShowProfileDropdown(prev => !prev);
                setShowNotifDropdown(false);
              }}
              className="h-9 px-2 rounded-md flex items-center gap-2 hover:bg-[#F3F4F6] transition-colors cursor-pointer"
              aria-label="Account menu"
            >
              <div className="w-7 h-7 rounded-md bg-[#006B26] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                {currentUser.avatarText || 'CH'}
              </div>
              <span className="hidden xl:inline text-[13px] font-medium text-[#111827] max-w-[130px] truncate">
                {currentUser.name}
              </span>
            </button>

            {showProfileDropdown && (
              <div className="absolute right-0 top-11 w-64 bg-white border border-[#E5E7EB] rounded-lg shadow-lg z-50 py-2">
                <div className="px-4 py-2.5 border-b border-[#F3F4F6]">
                  <p className="text-[13px] font-semibold text-[#111827] truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-[12px] text-[#6B7280] truncate">{currentUser.email}</p>
                  <p className="text-[12px] text-[#006B26] font-medium mt-1">
                    {currentRole} · Talisay Campus
                  </p>
                </div>
                <div className="py-1 text-[13px]">
                  <button
                    onClick={() => {
                      setActiveScreen('settings');
                      setShowProfileDropdown(false);
                    }}
                    className="w-full px-4 py-2 text-left text-[#374151] hover:bg-[#F9FAFB] hover:text-[#111827] cursor-pointer"
                  >
                    Settings & Users
                  </button>
                  <button
                    onClick={() => {
                      setActiveScreen('help');
                      setShowProfileDropdown(false);
                    }}
                    className="w-full px-4 py-2 text-left text-[#374151] hover:bg-[#F9FAFB] hover:text-[#111827] cursor-pointer"
                  >
                    Help Guide
                  </button>
                </div>
                <div className="pt-1 border-t border-[#F3F4F6]">
                  <button
                    onClick={() => {
                      setShowProfileDropdown(false);
                      signOut();
                    }}
                    className="w-full px-4 py-2 text-left text-[13px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">logout</span>
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Search Dialog */}
      {showSearchModal && (
        <div className="fixed inset-0 bg-[#111827]/50 flex items-start justify-center pt-16 p-4 z-50">
          <div className="bg-white border border-[#E5E7EB] rounded-lg max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#111827]">Find Equipment</h2>
              <button
                onClick={() => setShowSearchModal(false)}
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Close search"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <input
              type="text"
              autoFocus
              value={globalSearch}
              onChange={e => setGlobalSearch(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  setShowSearchModal(false);
                  setActiveScreen('all-assets');
                }
              }}
              placeholder="Type asset tag, item name, serial, or custodian..."
              className="w-full h-11 px-3.5 border border-[#D1D5DB] rounded-md text-[14px] text-[#111827] focus:border-[#006B26]"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowSearchModal(false)}
                className="px-4 py-2 text-[13px] font-medium text-[#374151] hover:bg-[#F3F4F6] rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowSearchModal(false);
                  setActiveScreen('all-assets');
                }}
                className="px-4 py-2 bg-[#006B26] hover:bg-[#00551E] text-white text-[13px] font-medium rounded-md cursor-pointer"
              >
                Search
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
