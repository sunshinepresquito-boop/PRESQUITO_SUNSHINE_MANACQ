import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole, CampusName } from '../types';

export const SettingsUsersScreen: React.FC = () => {
  const {
    users,
    addUser,
    updateUserRole,
    settings,
    updateSettings,
    activityLogs,
    currentRole,
    isAdminUser,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'alerts' | 'users' | 'activity'>('alerts');

  // Alert & Workflow settings local state
  const [ppeThresholdVal, setPpeThresholdVal] = useState(settings.ppeThreshold || 50000);
  const [approachingDaysVal, setApproachingDaysVal] = useState(settings.approachingDays);
  const [recentDaysVal, setRecentDaysVal] = useState(settings.recentDays);
  const [licenseAlertDaysVal, setLicenseAlertDaysVal] = useState(settings.licenseAlertDays || 60);
  const [residualVal, setResidualVal] = useState(settings.residualPercent);

  // Add User modal state
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('Department staff');
  const [newUserCampus, setNewUserCampus] = useState<CampusName>('Talisay');
  const [newUserDept, setNewUserDept] = useState('College of Engineering');

  const handleSaveAlerts = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ppeThreshold: Number(ppeThresholdVal),
      approachingDays: Number(approachingDaysVal),
      recentDays: Number(recentDaysVal),
      licenseAlertDays: Number(licenseAlertDaysVal),
      residualPercent: Number(residualVal),
    });
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) {
      showToast('Please provide both name and institutional email.', 'warning');
      return;
    }
    addUser({
      name: newUserName,
      email: newUserEmail,
      role: newUserRole,
      campus: newUserCampus,
      department: newUserDept,
    });
    setIsAddUserModalOpen(false);
    setNewUserName('');
    setNewUserEmail('');
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#D9DEE7] p-6 rounded-[6px] shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#00279c] tracking-tight">
              Settings, Users & Activity Audit Log
            </h1>
            <span className="px-2 py-0.5 bg-[#f0f3ff] text-[#00279c] text-xs font-semibold rounded border border-[#D9DEE7]">
              System Configuration
            </span>
          </div>
          <p className="text-xs text-[#5B6472] mt-1">
            Configure lifecycle threshold alert days, manage institutional personnel roles, and review the immutable activity trail.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-[#D9DEE7] rounded-[6px] p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-6 border-b border-[#D9DEE7] pb-3 text-xs">
          <button
            onClick={() => setActiveTab('alerts')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'alerts'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">notifications_active</span>
            Alert Thresholds & Depreciation Rules
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'users'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">group</span>
            Personnel Directory & Roles ({users.length})
          </button>

          <button
            onClick={() => setActiveTab('activity')}
            className={`font-bold pb-2 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer text-sm ${
              activeTab === 'activity'
                ? 'border-[#00279c] text-[#00279c]'
                : 'border-transparent text-[#5B6472] hover:text-[#161c26]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">history</span>
            Immutable Activity Log ({activityLogs.length})
          </button>
        </div>

        {/* TAB 1: ALERTS & DEPRECIATION SETTINGS */}
        {activeTab === 'alerts' && (
          <div className="max-w-2xl space-y-6 text-xs">
            <div className="p-3 bg-[#f0f3ff] rounded border border-[#D9DEE7] text-[#00279c]">
              <strong>Immediate Live Update:</strong> Changing these parameters updates the calculations across the Asset summary, Home counters, and Planning help screens in real-time.
            </div>

            <form onSubmit={handleSaveAlerts} className="space-y-4">
              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Capitalization Threshold (ppeThreshold)
                </label>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-sm text-[#007528]">PHP</span>
                  <input
                    type="number"
                    min="5000"
                    max="500000"
                    step="5000"
                    value={ppeThresholdVal}
                    onChange={e => setPpeThresholdVal(Number(e.target.value))}
                    className="w-44 h-9 px-3 border border-[#D9DEE7] rounded font-bold text-sm text-[#007528]"
                  />
                  <span className="text-[#5B6472]">acquisition cost boundary</span>
                </div>
                <span className="text-[11px] text-amber-800 font-semibold block mt-1">
                  confirm with CHMSU Supply and Accounting
                </span>
                <p className="text-[11px] text-[#5B6472] mt-0.5">
                  Cost at or above this value classifies item as Property, Plant and Equipment (generating PAR). Cost below classifies as semi-expendable property (generating ICS). Default: PHP 50,000.00.
                </p>
              </div>

              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Nearing End of Life Threshold (approachingDays)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="30"
                    max="730"
                    value={approachingDaysVal}
                    onChange={e => setApproachingDaysVal(Number(e.target.value))}
                    className="w-36 h-9 px-3 border border-[#D9DEE7] rounded font-bold text-sm text-[#007528]"
                  />
                  <span className="text-[#5B6472]">calendar days before useful life expiration</span>
                </div>
                <p className="text-[11px] text-[#5B6472] mt-1">
                  Default: 180 days. Assets with remaining days between 1 and this value appear in Indicator #7.
                </p>
              </div>

              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Recently Retired Window (recentDays)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="15"
                    max="365"
                    value={recentDaysVal}
                    onChange={e => setRecentDaysVal(Number(e.target.value))}
                    className="w-36 h-9 px-3 border border-[#D9DEE7] rounded font-bold text-sm text-[#007528]"
                  />
                  <span className="text-[#5B6472]">calendar days from today</span>
                </div>
                <p className="text-[11px] text-[#5B6472] mt-1">
                  Default: 90 days. Items decommissioned within this interval appear in Indicator #8.
                </p>
              </div>

              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Software License Renewal Alert Window (licenseAlertDays)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="10"
                    max="180"
                    value={licenseAlertDaysVal}
                    onChange={e => setLicenseAlertDaysVal(Number(e.target.value))}
                    className="w-36 h-9 px-3 border border-[#D9DEE7] rounded font-bold text-sm text-[#007528]"
                  />
                  <span className="text-[#5B6472]">calendar days before license renewal date</span>
                </div>
                <p className="text-[11px] text-[#5B6472] mt-1">
                  Default: 60 days. Software licenses expiring within this interval trigger MIS renewal notifications.
                </p>
              </div>

              <div>
                <label className="font-bold text-[#161c26] block mb-1">
                  Mandatory Residual Scrap Percentage (residualPercent)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="0.5"
                    value={residualVal}
                    onChange={e => setResidualVal(Number(e.target.value))}
                    className="w-36 h-9 px-3 border border-[#D9DEE7] rounded font-bold text-sm text-[#007528]"
                  />
                  <span className="text-[#5B6472]">% of initial acquisition cost</span>
                </div>
                <span className="text-[11px] text-amber-800 font-semibold block mt-1">
                  placeholder — confirm with CHMSU Accounting
                </span>
                <p className="text-[11px] text-[#5B6472] mt-0.5">
                  Establishes the minimum book value floor below which assets will not depreciate further under straight-line rules. Default: 5%.
                </p>
              </div>

              <div className="pt-3 border-t border-[#D9DEE7] flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#007528] hover:bg-[#005c20] text-white font-bold rounded shadow-xs cursor-pointer"
                >
                  Save Settings & Recompute
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: USERS & ROLES */}
        {activeTab === 'users' && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-[#161c26]">
                  University Personnel & Role Access Matrix ({users.length} Personnel)
                </h3>
                <p className="text-[#5B6472]">
                  Assign responsibilities to test role-based access control (RBAC) behavior.
                </p>
              </div>

              <button
                onClick={() => setIsAddUserModalOpen(true)}
                className="px-3.5 py-1.5 bg-[#1E9B3C] hover:bg-[#168031] text-white rounded-[4px] font-bold cursor-pointer"
              >
                + Add Personnel Record
              </button>
            </div>

            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Name & Email</th>
                    <th className="py-2.5 px-4">Campus</th>
                    <th className="py-2.5 px-4">Department / Unit</th>
                    <th className="py-2.5 px-4">Assigned Role</th>
                    <th className="py-2.5 px-4 text-right">Quick Change Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded bg-[#00279c] text-white font-bold flex items-center justify-center text-[10px]">
                            {u.avatarText}
                          </div>
                          <div>
                            <span className="font-bold text-[#161c26] block">{u.name}</span>
                            <span className="text-[11px] text-[#5B6472]">{u.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[#161c26] font-medium">{u.campus}</td>
                      <td className="py-2.5 px-4 text-[#5B6472]">{u.department}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-[#f0f3ff] text-[#00279c] font-semibold text-[11px] border border-[#D9DEE7]">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <select
                          value={u.role}
                          disabled={!isAdminUser || u.role === 'Admin'}
                          title={
                            u.role === 'Admin'
                              ? 'Primary System Admin (only one Admin allowed)'
                              : isAdminUser
                                ? 'Change institutional role'
                                : 'Only Admin can change roles'
                          }
                          onChange={e => updateUserRole(u.id, e.target.value as UserRole)}
                          className="h-7 px-2 text-xs bg-white border border-[#D9DEE7] rounded font-medium focus:border-[#007528] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {u.role === 'Admin' && <option value="Admin">Admin</option>}
                          <option value="Property/Supply officer">Property/Supply officer</option>
                          <option value="Department head">Department head</option>
                          <option value="Department staff">Department staff</option>
                          <option value="Technician">Technician</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: ACTIVITY AUDIT LOG */}
        {activeTab === 'activity' && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-[#161c26]">
                  Institutional Audit Trail & Activity History
                </h3>
                <p className="text-[#5B6472]">
                  Chronological recording of ledger modifications, work orders, room reconciliations, and threshold changes.
                </p>
              </div>
              <span className="font-mono text-xs text-[#00279c] bg-[#e8eefd] px-2.5 py-1 rounded font-bold">
                {activityLogs.length} Events Recorded
              </span>
            </div>

            <div className="overflow-x-auto border border-[#D9DEE7] rounded-[6px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#D9DEE7] text-[11px] font-semibold text-[#5B6472] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Timestamp</th>
                    <th className="py-2.5 px-4">Actor</th>
                    <th className="py-2.5 px-4">Action</th>
                    <th className="py-2.5 px-4">Event Details</th>
                    <th className="py-2.5 px-4 text-right">Campus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE7] bg-white font-mono">
                  {activityLogs.map(log => (
                    <tr key={log.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 text-[#5B6472] whitespace-nowrap text-[11px]">
                        {log.timestamp}
                      </td>
                      <td className="py-2.5 px-4 font-sans font-semibold text-[#161c26] whitespace-nowrap">
                        {log.user}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="font-sans px-2 py-0.5 rounded bg-[#f0f3ff] text-[#00279c] text-[11px] font-bold">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-sans text-[#161c26] leading-relaxed">
                        {log.details}
                      </td>
                      <td className="py-2.5 px-4 text-right font-sans text-[#5B6472] whitespace-nowrap">
                        {log.campus || 'All'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ADD USER MODAL */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#D9DEE7] rounded-[8px] max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[#D9DEE7]">
              <h3 className="font-bold text-sm text-[#161c26]">Add Personnel Member</h3>
              <button onClick={() => setIsAddUserModalOpen(false)} className="text-[#5B6472]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-3">
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={e => setNewUserName(e.target.value)}
                  placeholder="e.g. Engr. Mark Ramos"
                  className="w-full h-8 px-2.5 border border-[#D9DEE7] rounded-[4px]"
                />
              </div>
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={e => setNewUserEmail(e.target.value)}
                  placeholder="e.g. m.ramos@chmsu.edu.ph"
                  className="w-full h-8 px-2.5 border border-[#D9DEE7] rounded-[4px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Role</label>
                  <select
                    value={newUserRole}
                    onChange={e => setNewUserRole(e.target.value as UserRole)}
                    className="w-full h-8 px-2 border border-[#D9DEE7] rounded-[4px]"
                  >
                    <option value="Department staff">Department staff</option>
                    <option value="Department head">Department head</option>
                    <option value="Property/Supply officer">Property/Supply officer</option>
                    <option value="Technician">Technician</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[#161c26] block mb-1">Campus</label>
                  <select
                    value={newUserCampus}
                    onChange={e => setNewUserCampus(e.target.value as any)}
                    className="w-full h-8 px-2 border border-[#D9DEE7] rounded-[4px] bg-[#F5F7FA]"
                  >
                    <option value="Talisay">Talisay</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="font-semibold text-[#161c26] block mb-1">Department</label>
                <input
                  type="text"
                  value={newUserDept}
                  onChange={e => setNewUserDept(e.target.value)}
                  className="w-full h-8 px-2.5 border border-[#D9DEE7] rounded-[4px]"
                />
              </div>
              <div className="pt-3 border-t border-[#D9DEE7] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  className="px-3 py-1.5 border border-[#D9DEE7] rounded-[4px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#1F3FBF] text-white rounded-[4px] font-semibold"
                >
                  Save User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
