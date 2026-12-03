import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { RequestItem } from '../types';
import { formatCurrency } from '../utils/calculations';

export const HomeScreen: React.FC = () => {
  const {
    currentUser,
    currentRole,
    indicators,
    requests,
    repairTickets,
    assets,
    setActiveScreen,
    openQrScanner,
  } = useApp();

  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'review' | 'approved'>('all');
  const [selectedReq, setSelectedReq] = useState<RequestItem | null>(null);

  const firstName = currentUser.name.split(' ')[0] || 'there';

  const pendingRequests = requests.filter(
    r => !['Approved', 'Closed', 'Rejected', 'Cancelled'].includes(r.status)
  );
  const openRepairs = repairTickets.filter(t => t.column !== 'Done');
  const missingRoomCount = assets.filter(a => !a.room || a.room.trim() === '').length;

  const displayRequests = requests
    .filter(r => {
      if (filterStatus === 'all') return true;
      if (filterStatus === 'pending')
        return ['Draft', 'Submitted', 'Department approved', 'Approved by department head'].includes(r.status);
      if (filterStatus === 'review')
        return ['Supply review', 'Purchase request created', 'Funds certified'].includes(r.status);
      if (filterStatus === 'approved')
        return ['Approved', 'Approved for purchase', 'Issued from stock', 'Closed'].includes(r.status);
      return true;
    })
    .slice(0, 6);

  const canCreateRequest = [
    'Admin',
    'Department staff',
    'Department head',
    'Property/Supply officer',
    'Maintenance supervisor',
    'IT office',
  ].includes(currentRole);

  const quickTasks = [
    {
      id: 'request-item',
      title: 'Request an Item',
      description: 'Ask for new office, classroom, or IT equipment.',
      icon: 'add_box',
      action: () => setActiveScreen('request-item'),
    },
    {
      id: 'report-problem',
      title: 'Report a Broken Item',
      description: 'Send a repair request to the maintenance team.',
      icon: 'build',
      action: () => setActiveScreen('report-problem'),
    },
    {
      id: 'all-assets',
      title: 'Look Up Equipment',
      description: 'Find who has an item, its room, and QR sticker.',
      icon: 'inventory_2',
      action: () => setActiveScreen('all-assets'),
    },
    {
      id: 'scan-qr',
      title: 'Scan a Property QR Tag',
      description: 'Use your camera to check an item on the spot.',
      icon: 'qr_code_scanner',
      action: openQrScanner,
    },
  ];

  const attentionItems = [
    {
      label: 'Requests waiting for action',
      detail: `${pendingRequests.length} item request${pendingRequests.length === 1 ? '' : 's'} currently in progress`,
      count: pendingRequests.length,
      actionLabel: 'Review',
      screen: 'requests',
    },
    {
      label: 'Active repair tickets',
      detail: `${openRepairs.length} equipment repair${openRepairs.length === 1 ? '' : 's'} not yet completed`,
      count: openRepairs.length,
      actionLabel: 'Open',
      screen: 'repairs',
    },
    {
      label: 'Items without a room recorded',
      detail: `${missingRoomCount} asset${missingRoomCount === 1 ? '' : 's'} need a room location update`,
      count: missingRoomCount,
      actionLabel: 'Fix',
      screen: 'data-check',
    },
    {
      label: 'Equipment nearing replacement',
      detail: `${indicators.nearingEndOfLifeCount} item${indicators.nearingEndOfLifeCount === 1 ? '' : 's'} within replacement window`,
      count: indicators.nearingEndOfLifeCount,
      actionLabel: 'View',
      screen: 'planning-help',
    },
  ];

  const getReadableStatus = (status: string) => {
    if (status === 'Submitted') return 'Waiting for approval';
    return status;
  };

  return (
    <div className="max-w-[1240px] mx-auto space-y-7">
      {/* Greeting & Single Primary Action */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[13px] text-[#6B7280]">
            Talisay Campus · {currentRole}
          </p>
          <h2 className="text-[24px] sm:text-[26px] font-bold text-[#111827] tracking-tight">
            Good day, {firstName}
          </h2>
          <p className="text-[14px] text-[#4B5563]">
            Track campus equipment, submit item requests, and monitor repairs in one place.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setActiveScreen('all-assets')}
            className="h-10 px-4 bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] text-[#111827] text-[13.5px] font-medium rounded-md transition-colors cursor-pointer"
          >
            Browse Equipment
          </button>
          {canCreateRequest && (
            <button
              onClick={() => setActiveScreen('request-item')}
              className="h-10 px-4 bg-[#006B26] hover:bg-[#00551E] text-white text-[13.5px] font-medium rounded-md transition-colors cursor-pointer"
            >
              Request an Item
            </button>
          )}
        </div>
      </section>

      {/* Clean 4-Metric Summary Bar */}
      <section
        aria-label="Campus Property Overview"
        className="bg-white border border-[#E5E7EB] rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]"
      >
        <button
          onClick={() => setActiveScreen('all-assets')}
          className="p-5 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-[#6B7280]">Total Active Equipment</div>
          <div className="mt-1.5 text-[26px] sm:text-[28px] font-bold text-[#111827] font-mono tabular-nums tracking-tight">
            {indicators.totalAssets.toLocaleString()}
          </div>
          <div className="mt-1 text-[12px] text-[#006B26] font-medium">View all records</div>
        </button>

        <button
          onClick={() => setActiveScreen('asset-summary')}
          className="p-5 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-[#6B7280]">Total Asset Value</div>
          <div className="mt-1.5 text-[22px] sm:text-[24px] font-bold text-[#111827] font-mono tabular-nums tracking-tight truncate">
            {formatCurrency(indicators.totalCost)}
          </div>
          <div className="mt-1 text-[12px] text-[#6B7280]">Acquisition cost basis</div>
        </button>

        <button
          onClick={() => setActiveScreen('repairs')}
          className="p-5 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-[#6B7280]">Currently Under Repair</div>
          <div className="mt-1.5 text-[26px] sm:text-[28px] font-bold text-[#111827] font-mono tabular-nums tracking-tight">
            {indicators.underRepairCount.toLocaleString()}
          </div>
          <div className="mt-1 text-[12px] text-[#6B7280]">Open maintenance tickets</div>
        </button>

        <button
          onClick={() => setActiveScreen('planning-help')}
          className="p-5 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-[#6B7280]">Due for Replacement</div>
          <div className="mt-1.5 text-[26px] sm:text-[28px] font-bold text-[#111827] font-mono tabular-nums tracking-tight">
            {indicators.nearingEndOfLifeCount.toLocaleString()}
          </div>
          <div className="mt-1 text-[12px] text-[#6B7280]">Nearing end of useful life</div>
        </button>
      </section>

      {/* Common Everyday Tasks */}
      <section className="space-y-3">
        <h3 className="text-[15px] font-semibold text-[#111827]">What would you like to do?</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickTasks.map(task => (
            <button
              key={task.id}
              onClick={task.action}
              className="group bg-white border border-[#E5E7EB] hover:border-[#006B26] rounded-lg p-4 text-left transition-colors cursor-pointer flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-md bg-[#F3F4F6] group-hover:bg-[#EEF5F0] text-[#374151] group-hover:text-[#006B26] flex items-center justify-center shrink-0 transition-colors">
                <span className="material-symbols-outlined text-[21px]">{task.icon}</span>
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-[#111827] group-hover:text-[#006B26] transition-colors">
                  {task.title}
                </div>
                <p className="text-[12.5px] text-[#4B5563] mt-0.5 leading-snug">
                  {task.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Main Split: Recent Requests + Needs Attention */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Recent Requests (2/3) */}
        <section className="lg:col-span-2 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-[#111827]">Recent Item Requests</h3>
              <p className="text-[12.5px] text-[#6B7280]">
                Latest departmental equipment and supply requests
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F3F4F6] rounded-md self-start sm:self-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'pending', label: 'Waiting' },
                  { id: 'review', label: 'In Review' },
                  { id: 'approved', label: 'Approved' },
                ] as const
              ).map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-2.5 py-1 text-[12px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    filterStatus === tab.id
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {displayRequests.length === 0 ? (
            <div className="px-5 py-12 text-center space-y-2">
              <p className="text-[14px] font-medium text-[#374151]">No requests match this filter.</p>
              <p className="text-[13px] text-[#6B7280]">
                Switch back to All or create a new request to get started.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile List View */}
              <div className="md:hidden divide-y divide-[#F3F4F6]">
                {displayRequests.map(req => (
                  <button
                    key={req.id}
                    onClick={() => setSelectedReq(req)}
                    className="w-full px-5 py-3.5 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12px] font-medium text-[#006B26]">
                        {req.requestNo}
                      </span>
                      <span className="text-[12px] text-[#6B7280] font-mono">
                        {req.dateSubmitted}
                      </span>
                    </div>
                    <div className="text-[14px] font-medium text-[#111827]">{req.itemName}</div>
                    <div className="flex items-center justify-between text-[12.5px] text-[#4B5563]">
                      <span>
                        Qty {req.quantity} · {req.department}
                      </span>
                      <span className="font-medium text-[#111827]">
                        {getReadableStatus(req.status)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#FAFAFB] text-[12px] font-medium text-[#6B7280]">
                      <th className="py-2.5 px-5">Request No.</th>
                      <th className="py-2.5 px-4">Item &amp; Office</th>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {displayRequests.map(req => {
                      const isDone = ['Approved', 'Approved for purchase', 'Issued from stock', 'Closed'].includes(
                        req.status
                      );
                      return (
                        <tr key={req.id} className="hover:bg-[#FAFAFB] transition-colors">
                          <td className="py-3 px-5 font-mono text-[12.5px] font-medium text-[#006B26] whitespace-nowrap">
                            {req.requestNo}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#111827]">{req.itemName}</div>
                            <div className="text-[12px] text-[#6B7280]">
                              Qty {req.quantity} · {req.department}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#4B5563] font-mono text-[12.5px] whitespace-nowrap">
                            {req.dateSubmitted}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`text-[12.5px] font-medium ${
                                isDone ? 'text-[#006B26]' : 'text-[#374151]'
                              }`}
                            >
                              {getReadableStatus(req.status)}
                            </span>
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <button
                              onClick={() => setSelectedReq(req)}
                              className="text-[#006B26] hover:underline font-medium cursor-pointer"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="px-5 py-3 border-t border-[#E5E7EB] bg-[#FAFAFB] flex items-center justify-between text-[12.5px]">
            <span className="text-[#6B7280]">
              Showing {displayRequests.length} of {requests.length} requests
            </span>
            <button
              onClick={() => setActiveScreen('requests')}
              className="text-[#006B26] font-semibold hover:underline cursor-pointer"
            >
              See all requests
            </button>
          </div>
        </section>

        {/* Needs Attention (1/3) */}
        <section className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB]">
            <h3 className="text-[15px] font-semibold text-[#111827]">Needs Attention</h3>
            <p className="text-[12.5px] text-[#6B7280]">
              Live items across Talisay Campus
            </p>
          </div>

          <div className="divide-y divide-[#F3F4F6]">
            {attentionItems.map(item => (
              <div
                key={item.label}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium text-[#111827]">{item.label}</div>
                  <div className="text-[12px] text-[#6B7280] mt-0.5">{item.detail}</div>
                </div>
                <button
                  onClick={() => setActiveScreen(item.screen)}
                  className="px-3 py-1.5 text-[12.5px] font-medium text-[#006B26] hover:bg-[#EEF5F0] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {item.actionLabel}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Request Quick Detail Modal */}
      {selectedReq && (
        <div className="fixed inset-0 bg-[#111827]/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#E5E7EB] rounded-lg max-w-lg w-full p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E5E7EB]">
              <div>
                <p className="font-mono text-[12.5px] font-medium text-[#006B26]">
                  {selectedReq.requestNo}
                </p>
                <h3 className="text-[17px] font-semibold text-[#111827] mt-0.5">
                  {selectedReq.itemName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedReq(null)}
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Close details"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-[13px]">
              <div>
                <span className="text-[#6B7280] block text-[12px]">Office / Department</span>
                <span className="font-medium text-[#111827]">{selectedReq.department}</span>
              </div>
              <div>
                <span className="text-[#6B7280] block text-[12px]">Requested By</span>
                <span className="font-medium text-[#111827]">{selectedReq.requestedBy}</span>
              </div>
              <div>
                <span className="text-[#6B7280] block text-[12px]">Quantity &amp; Estimated Cost</span>
                <span className="font-medium text-[#111827] font-mono tabular-nums">
                  {selectedReq.quantity} · {formatCurrency(selectedReq.estimatedCost)}
                </span>
              </div>
              <div>
                <span className="text-[#6B7280] block text-[12px]">Current Status</span>
                <span className="font-medium text-[#006B26]">
                  {getReadableStatus(selectedReq.status)}
                </span>
              </div>
              <div className="col-span-2 pt-2 border-t border-[#F3F4F6]">
                <span className="text-[#6B7280] block text-[12px]">Purpose</span>
                <p className="mt-1 text-[#374151] leading-relaxed">{selectedReq.justification}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E5E7EB] flex justify-end gap-2">
              <button
                onClick={() => setSelectedReq(null)}
                className="px-4 py-2 border border-[#D1D5DB] text-[#374151] text-[13px] font-medium rounded-md hover:bg-[#F9FAFB] cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setSelectedReq(null);
                  setActiveScreen('requests');
                }}
                className="px-4 py-2 bg-[#006B26] hover:bg-[#00551E] text-white text-[13px] font-medium rounded-md cursor-pointer"
              >
                Open in Requests
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
