import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Compass,
  FileCheck2,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useHomeGrid, type AppView } from '../context/HomeGridContext.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { LanguageCode } from '../types/homegrid.ts';
import { HomeGridLogo } from './BrandMark.tsx';

export function LayoutChrome({ children }: { children: React.ReactNode }) {
  const {
    demoMode,
    dataProviderMode,
    demoAccounts,
    user,
    loginDemoAccount,
    logout,
    resetDemoData,
    language,
    setLanguage,
    darkMode,
    toggleDarkMode,
    route,
    navigate,
    setAuthModalOpen,
    setAssistModalOpen,
    setScenariosModalOpen,
    toasts,
  } = useHomeGrid();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const t = TRANSLATIONS[language];

  const dashboardRouteForUser = (): AppView => {
    if (!user) return 'home';
    if (user.role === 'worker') return 'worker-dashboard';
    if (user.role === 'business') return 'business-dashboard';
    if (['admin', 'verification_officer', 'support_agent', 'finance_manager'].includes(user.role)) return 'admin';
    return 'customer-dashboard';
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Slim Exhibition Demo Toolbar (<=40px height on desktop, clean utility strip) */}
      {demoMode && (
        <div className="no-print border-b border-amber-500/30 bg-amber-50 text-slate-900 dark:border-amber-500/20 dark:bg-slate-900 dark:text-slate-200">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
            <div className="flex items-center gap-2 font-medium">
              <span className="font-semibold text-amber-800 dark:text-amber-400">DEMO MODE</span>
              <span className="hidden sm:inline text-slate-600 dark:text-slate-400">·</span>
              <span className="hidden lg:inline text-slate-700 dark:text-slate-300">
                {dataProviderMode === 'local-demo'
                  ? 'Local Browser Demo Storage (Does not sync across devices · No Real Payments / CNICs)'
                  : 'Sample Pakistani Marketplace Data (No Real Payments / CNICs)'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Role Switcher */}
              <label className="sr-only" htmlFor="demo-role-switcher">
                Demo Role Switcher
              </label>
              <select
                id="demo-role-switcher"
                value={user?.email ?? ''}
                onChange={(e) => {
                  const email = e.target.value;
                  if (!email) return;
                  void loginDemoAccount(email).then((logged) => {
                    if (!logged) return;
                    if (logged.role === 'worker') navigate('worker-dashboard');
                    else if (logged.role === 'business') navigate('business-dashboard');
                    else if (['admin', 'verification_officer', 'support_agent', 'finance_manager'].includes(logged.role))
                      navigate('admin');
                    else navigate('customer-dashboard');
                  });
                }}
                className="h-7 rounded border border-slate-300 bg-white px-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Switch Demo Role...</option>
                {demoAccounts.map((acc) => (
                  <option key={acc.id} value={acc.email}>
                    {acc.roleLabel}: {acc.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setScenariosModalOpen(true)}
                className="inline-flex h-7 items-center gap-1 rounded bg-slate-900 px-2.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Demo Scenarios (A–J)</span>
              </button>

              {/* Language selector */}
              <div className="inline-flex h-7 items-center rounded border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
                {(['en', 'ur', 'roman'] as LanguageCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      language === code
                        ? 'bg-slate-900 text-white dark:bg-emerald-600'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {code === 'en' ? 'EN' : code === 'ur' ? 'اردو' : 'Roman'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label="Toggle dark mode"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">Reset Demo</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      void resetDemoData();
                    }}
                    className="h-7 rounded bg-red-600 px-2 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="h-7 rounded border border-slate-300 bg-white px-2 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Cancel
                  </button>
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-800 bg-[#0F172A] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single clean wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-md"
          >
            <HomeGridLogo lightText />
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200">
            <button
              type="button"
              onClick={() => navigate('services')}
              className={`hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 ${
                route.view === 'services' || route.view === 'service-detail' ? 'text-amber-400 underline underline-offset-8' : ''
              }`}
            >
              {t.navServices}
            </button>
            <button
              type="button"
              onClick={() => navigate('professionals')}
              className={`hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 ${
                route.view === 'professionals' || route.view === 'worker-profile' ? 'text-amber-400 underline underline-offset-8' : ''
              }`}
            >
              {t.navPros}
            </button>
            <button
              type="button"
              onClick={() => navigate('how-it-works')}
              className={`hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 ${
                route.view === 'how-it-works' ? 'text-amber-400 underline underline-offset-8' : ''
              }`}
            >
              {t.navHowItWorks}
            </button>
            <button
              type="button"
              onClick={() => navigate(user?.role === 'business' ? 'business-dashboard' : 'become-a-pro')}
              className={`hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 ${
                route.view === 'business-dashboard' || route.view === 'become-a-pro'
                  ? 'text-amber-400 underline underline-offset-8'
                  : ''
              }`}
            >
              {user?.role === 'business' ? t.navBusiness : 'For Workers'}
            </button>
            <button
              type="button"
              onClick={() => navigate('support')}
              className={`hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 ${
                route.view === 'support' ? 'text-amber-400 underline underline-offset-8' : ''
              }`}
            >
              {t.navSupport}
            </button>
          </nav>

          {/* Zone 3: Single primary action (plus mobile menu toggle on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <div className="hidden md:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(dashboardRouteForUser())}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span className="max-w-[140px] truncate">{user.name}</span>
                </button>
                <button
                  type="button"
                  onClick={logout}
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                <User className="h-3.5 w-3.5" />
                <span>Sign In / Book</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-slate-900 px-4 py-3 space-y-2">
            {[
              { label: t.navServices, view: 'services' as AppView },
              { label: t.navPros, view: 'professionals' as AppView },
              { label: t.navHowItWorks, view: 'how-it-works' as AppView },
              { label: 'HomeGrid Protect & Safety', view: 'trust-safety' as AppView },
              { label: 'Become a HomeGrid Pro', view: 'become-a-pro' as AppView },
              { label: t.navSupport, view: 'support' as AppView },
            ].map((item) => (
              <button
                key={item.view}
                type="button"
                onClick={() => {
                  navigate(item.view);
                  setMobileMenuOpen(false);
                }}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-slate-800 flex items-center gap-2">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(dashboardRouteForUser());
                      setMobileMenuOpen(false);
                    }}
                    className="flex-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950"
                  >
                    Open Dashboard ({user.name})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                    className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="w-full rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950"
                >
                  Sign In / Demo Login
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-16 md:pb-0">{children}</main>

      {/* Footer */}
      <footer className="no-print border-t border-slate-800 bg-[#0F172A] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <HomeGridLogo lightText />
              <p className="text-sm text-slate-400">
                Trusted Professionals. Connected Homes. Pakistan’s verified digital ecosystem for transparent home maintenance, repairs, and commercial facility care.
              </p>
              <p className="font-urdu text-sm text-amber-400">ہر گھر کا بھروسہ — مقامی استاد، پیشہ ورانہ معیار</p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-3">HomeGrid Ecosystem</h3>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <button type="button" onClick={() => navigate('services')} className="hover:text-white">
                    HomeGrid Services (Catalog)
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('professionals')} className="hover:text-white">
                    HomeGrid Verified Pros
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('become-a-pro')} className="hover:text-white">
                    HomeGrid Pro Onboarding
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('business-dashboard')} className="hover:text-white">
                    HomeGrid Business (AMC)
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setAssistModalOpen(true)} className="hover:text-white">
                    HomeGrid Assist (AI Guidance)
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Trust, Care & Coverage</h3>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <button type="button" onClick={() => navigate('trust-safety')} className="hover:text-white">
                    HomeGrid Protect & Trust Center
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('pricing')} className="hover:text-white">
                    Transparent Pricing Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('warranty')} className="hover:text-white">
                    Workmanship Warranty
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('support')} className="hover:text-white">
                    HomeGrid Care & Complaints
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('about')} className="hover:text-white">
                    About HomeGrid & Contact
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Policies (Prototype Drafts)</h3>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <button type="button" onClick={() => navigate('legal', 'terms')} className="hover:text-white">
                    Terms & Conditions
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('legal', 'privacy')} className="hover:text-white">
                    Privacy & Data Protection
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('legal', 'refund')} className="hover:text-white">
                    Refund & Cancellation Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('legal', 'cookies')} className="hover:text-white">
                    Cookie & Consent Settings
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('demo-scenarios')} className="text-amber-400 hover:text-amber-300">
                    Expo Judge Scenarios (A–J)
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
            <p>
              © 2026 HomeGrid Pakistan. Demonstration environment — sample service records, demo verification badges, and sandbox payments only.
            </p>
            <p>Support Hours: Daily 8:00 AM – 10:00 PM PKT</p>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (<= 56px, visible < md only) */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 h-14 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="grid h-full grid-cols-5">
          {[
            { label: 'Home', icon: Home, onClick: () => navigate('home'), active: route.view === 'home' },
            { label: 'Services', icon: Wrench, onClick: () => navigate('services'), active: route.view === 'services' },
            { label: 'Book', icon: FileCheck2, onClick: () => navigate('book'), active: route.view === 'book' },
            { label: 'Assist', icon: Sparkles, onClick: () => setAssistModalOpen(true), active: false },
            {
              label: user ? 'Portal' : 'Sign In',
              icon: user ? Briefcase : ShieldCheck,
              onClick: () => (user ? navigate(dashboardRouteForUser()) : setAuthModalOpen(true)),
              active: ['customer-dashboard', 'worker-dashboard', 'admin', 'business-dashboard'].includes(route.view),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  item.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Container */}
      <div className="no-print fixed bottom-16 md:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${
              toast.type === 'error'
                ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100'
                : toast.type === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100'
                : 'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
