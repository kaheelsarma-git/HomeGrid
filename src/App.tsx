/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { HomeGridProvider, useHomeGrid } from './context/HomeGridContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LayoutChrome } from './components/LayoutChrome.tsx';
import { AuthModal, DemoScenariosModal, HomeGridAssistModal } from './components/Modals.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ServiceDetailPage, ServicesCatalogPage } from './pages/CatalogAndServicePages.tsx';
import { ProfessionalsDirectoryPage, WorkerProfilePage } from './pages/ProfessionalsPages.tsx';
import { BookingCheckoutPage, BookingDetailTrackerPage } from './pages/BookingFlowPages.tsx';
import { BusinessDashboardPage, CustomerDashboardPage } from './pages/CustomerAndBusinessDashboards.tsx';
import { BecomeAProPage, WorkerDashboardPage } from './pages/WorkerPortalPages.tsx';
import { AdminPortalPage } from './pages/AdminPortalPage.tsx';
import {
  AboutContactPage,
  DemoScenariosPage,
  HowItWorksPage,
  LegalDocumentPage,
  NotFoundPage,
  PricingPolicyPage,
  SupportCenterPage,
  TrustSafetyPage,
  WarrantyInfoPage,
} from './pages/InfoAndLegalPages.tsx';

function HomeGridRouter() {
  const { loading, error, dataProviderMode, refreshBootstrap, resetDemoData, route, navigate } = useHomeGrid();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
        <p className="font-display text-sm font-semibold text-slate-700 dark:text-slate-300">
          Loading HomeGrid Pakistan Marketplace...
        </p>
      </div>
    );
  }

  if (error) {
    const isLocalDemo = dataProviderMode === 'local-demo';
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          {isLocalDemo ? 'Unable to Initialize Local Demo Store' : 'Unable to Connect to HomeGrid Server'}
        </h1>
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => void refreshBootstrap()}
            className="rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-emerald-600"
          >
            {isLocalDemo ? 'Retry Initialization' : 'Retry Connection'}
          </button>
          {isLocalDemo && (
            <button
              type="button"
              onClick={() => void resetDemoData()}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
            >
              Restore Fresh Demo Seed
            </button>
          )}
        </div>
      </div>
    );
  }

  const renderView = () => {
    switch (route.view) {
      case 'home':
        return <HomePage />;
      case 'services':
        return <ServicesCatalogPage initialFilter={route.param} />;
      case 'service-detail':
        return <ServiceDetailPage serviceId={route.param} />;
      case 'professionals':
        return <ProfessionalsDirectoryPage />;
      case 'worker-profile':
        return <WorkerProfilePage workerId={route.param} />;
      case 'book':
        return <BookingCheckoutPage initialQuantity={route.param} />;
      case 'booking-detail':
        return <BookingDetailTrackerPage bookingRef={route.param} />;
      case 'customer-dashboard':
        return <CustomerDashboardPage initialTab={route.param} />;
      case 'worker-dashboard':
        return <WorkerDashboardPage />;
      case 'business-dashboard':
        return <BusinessDashboardPage />;
      case 'admin':
        return <AdminPortalPage initialTab={route.param} />;
      case 'become-a-pro':
        return <BecomeAProPage />;
      case 'how-it-works':
        return <HowItWorksPage />;
      case 'trust-safety':
        return <TrustSafetyPage />;
      case 'pricing':
        return <PricingPolicyPage />;
      case 'warranty':
        return <WarrantyInfoPage />;
      case 'support':
        return <SupportCenterPage />;
      case 'about':
      case 'contact':
        return <AboutContactPage />;
      case 'legal':
        return <LegalDocumentPage docType={route.param} />;
      case 'demo-scenarios':
        return <DemoScenariosPage />;
      default:
        return <NotFoundPage />;
    }
  };

  return <ErrorBoundary onResetView={() => navigate('home')}>{renderView()}</ErrorBoundary>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <HomeGridProvider>
        <LayoutChrome>
          <HomeGridRouter />
        </LayoutChrome>
        <AuthModal />
        <HomeGridAssistModal />
        <DemoScenariosModal />
      </HomeGridProvider>
    </ErrorBoundary>
  );
}
