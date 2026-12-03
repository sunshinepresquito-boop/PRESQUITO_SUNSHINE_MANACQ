import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { PrintableFormModal } from './components/PrintableFormModal';
import { AssetQrTagModal } from './components/AssetQrTagModal';
import { QrScannerModal } from './components/QrScannerModal';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';

import { HomeScreen } from './screens/HomeScreen';
import { AllAssetsScreen } from './screens/AllAssetsScreen';
import { AssetSummaryScreen } from './screens/AssetSummaryScreen';
import { RequestItemScreen } from './screens/RequestItemScreen';
import { RequestsScreen } from './screens/RequestsScreen';
import { BuyingReceivingScreen } from './screens/BuyingReceivingScreen';
import { ReportProblemScreen } from './screens/ReportProblemScreen';
import { RepairsBoardScreen } from './screens/RepairsBoardScreen';
import { RetireItemScreen } from './screens/RetireItemScreen';
import { ITResourcesScreen } from './screens/ITResourcesScreen';
import { PlanningHelpScreen } from './screens/PlanningHelpScreen';
import { DataCheckScreen } from './screens/DataCheckScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { SettingsUsersScreen } from './screens/SettingsUsersScreen';
import { HelpScreen } from './screens/HelpScreen';
import { UserRole } from './types';

const screenRolePermissions: Record<string, UserRole[]> = {
  home: ['Admin', 'Property/Supply officer', 'Department head', 'Department staff', 'Technician'],
  'request-item': ['Admin', 'Property/Supply officer', 'Department head', 'Department staff', 'Technician'],
  requests: ['Admin', 'Property/Supply officer', 'Department head', 'Department staff'],
  repairs: ['Admin', 'Property/Supply officer', 'Department staff', 'Technician'],
  'report-problem': ['Admin', 'Property/Supply officer', 'Department head', 'Department staff', 'Technician'],
  'all-assets': ['Admin', 'Property/Supply officer', 'Department head', 'Department staff', 'Technician'],
  'buying-receiving': ['Admin', 'Property/Supply officer', 'Department head', 'Department staff'],
  'retire-item': ['Admin', 'Property/Supply officer', 'Technician'],
  'asset-summary': ['Admin', 'Property/Supply officer', 'Department head'],
  'it-resources': ['Admin', 'Property/Supply officer', 'Technician'],
  'planning-help': ['Admin', 'Property/Supply officer', 'Department head'],
  'data-check': ['Admin', 'Property/Supply officer', 'Technician'],
  reports: ['Admin', 'Property/Supply officer', 'Department head'],
  settings: ['Admin', 'Property/Supply officer'],
  help: ['Admin', 'Property/Supply officer', 'Department head', 'Department staff', 'Technician'],
};

const MainContent: React.FC = () => {
  const {
    firebaseUser,
    authLoading,
    isAdminUser,
    assets,
    activeScreen,
    setActiveScreen,
    currentRole,
    setRole,
    activePrintableForm,
    closePrintableForm,
    activeQrTagAsset,
    openQrTagModal,
    closeQrTagModal,
    markAssetQrPrinted,
    isQrScannerOpen,
    closeQrScanner,
    verifyAssetViaQrScan,
    setSelectedAssetId,
    settings,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeScreen]);

  if (authLoading || !firebaseUser) {
    return <AuthGate authLoading={authLoading} />;
  }

  const allowedRoles = screenRolePermissions[activeScreen] || ['Admin'];
  const hasAccess = allowedRoles.includes(currentRole);

  const renderScreen = () => {
    if (!hasAccess) {
      return (
        <div className="max-w-lg mx-auto my-12 bg-white border border-[#E5E7EB] p-8 rounded-lg text-center space-y-4">
          <div className="w-11 h-11 rounded-md bg-[#F3F4F6] text-[#374151] flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-[24px]">lock</span>
          </div>
          <h2 className="text-[18px] font-semibold text-[#111827]">
            This section is restricted for {currentRole}
          </h2>
          <p className="text-[13.5px] text-[#4B5563] leading-relaxed">
            Access is assigned to {allowedRoles.join(', ')}.{' '}
            {isAdminUser
              ? 'You can switch your preview role from the sidebar or return home.'
              : 'Please contact the System Administrator if your office needs access.'}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-2.5">
            <button
              onClick={() => setActiveScreen('home')}
              className="px-4 py-2 border border-[#D1D5DB] text-[13px] font-medium rounded-md hover:bg-[#F9FAFB] text-[#111827] cursor-pointer"
            >
              Back to Home
            </button>
            {isAdminUser && (
              <button
                onClick={() => setRole(allowedRoles[0] || 'Admin')}
                className="px-4 py-2 bg-[#006B26] hover:bg-[#00551E] text-white text-[13px] font-medium rounded-md cursor-pointer"
              >
                Preview as {allowedRoles[0]}
              </button>
            )}
          </div>
        </div>
      );
    }

    switch (activeScreen) {
      case 'home':
        return <HomeScreen />;
      case 'all-assets':
        return <AllAssetsScreen />;
      case 'asset-summary':
        return <AssetSummaryScreen />;
      case 'request-item':
        return <RequestItemScreen />;
      case 'requests':
        return <RequestsScreen />;
      case 'buying-receiving':
        return <BuyingReceivingScreen />;
      case 'report-problem':
        return <ReportProblemScreen />;
      case 'repairs':
        return <RepairsBoardScreen />;
      case 'retire-item':
        return <RetireItemScreen />;
      case 'it-resources':
        return <ITResourcesScreen />;
      case 'planning-help':
        return <PlanningHelpScreen />;
      case 'data-check':
        return <DataCheckScreen />;
      case 'reports':
        return <ReportsScreen />;
      case 'settings':
        return <SettingsUsersScreen />;
      case 'help':
        return <HelpScreen />;
      default:
        return <HomeScreen />;
    }
  };

  const mobileQuickTabs = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'all-assets', label: 'Equipment', icon: 'inventory_2' },
    { id: 'requests', label: 'Requests', icon: 'assignment' },
    { id: 'repairs', label: 'Repairs', icon: 'build' },
  ];

  return (
    <div className="min-h-screen flex bg-[#F7F8FA]">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 min-w-0 px-4 py-5 sm:px-6 lg:px-8 pb-24 md:pb-8">
          {renderScreen()}
        </main>

        <div className="hidden md:block">
          <Footer />
        </div>
      </div>

      {/* Mobile Bottom Quick Navigation */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E5E7EB] grid grid-cols-5 h-14"
      >
        {mobileQuickTabs.map(tab => {
          const isActive = activeScreen === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveScreen(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                isActive ? 'text-[#006B26]' : 'text-[#6B7280]'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#6B7280] cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">menu</span>
          <span>More</span>
        </button>
      </nav>

      <ToastContainer />
      <PrintableFormModal
        isOpen={Boolean(activePrintableForm)}
        onClose={closePrintableForm}
        data={activePrintableForm}
        onOpenQrTag={assetId => {
          closePrintableForm();
          openQrTagModal(assetId);
        }}
      />
      <AssetQrTagModal
        isOpen={Boolean(activeQrTagAsset)}
        asset={activeQrTagAsset}
        ppeThreshold={settings.ppeThreshold}
        onClose={closeQrTagModal}
        onPrinted={markAssetQrPrinted}
        onViewInRegister={assetId => {
          setSelectedAssetId(assetId);
          setActiveScreen('all-assets');
        }}
      />
      <QrScannerModal
        isOpen={isQrScannerOpen}
        assets={assets}
        onClose={closeQrScanner}
        onInspectAsset={assetId => {
          setSelectedAssetId(assetId);
          setActiveScreen('all-assets');
        }}
        onReportProblem={assetId => {
          setSelectedAssetId(assetId);
          setActiveScreen('report-problem');
        }}
        onOpenQrTag={assetId => openQrTagModal(assetId)}
        onVerifyPhysicalScan={verifyAssetViaQrScan}
      />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
