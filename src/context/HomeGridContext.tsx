import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  CityCoverage,
  DemoAccount,
  DemoScenario,
  LanguageCode,
  PlatformSettings,
  PromoCampaign,
  Review,
  ServiceCategory,
  ServiceItem,
  UserRole,
  WorkerProfile,
} from '../types/homegrid.ts';

export type AppView =
  | 'home'
  | 'services'
  | 'service-detail'
  | 'professionals'
  | 'worker-profile'
  | 'book'
  | 'booking-detail'
  | 'customer-dashboard'
  | 'worker-dashboard'
  | 'business-dashboard'
  | 'admin'
  | 'become-a-pro'
  | 'how-it-works'
  | 'trust-safety'
  | 'pricing'
  | 'warranty'
  | 'support'
  | 'about'
  | 'contact'
  | 'legal'
  | 'demo-scenarios'
  | 'not-found';

export interface RouteState {
  view: AppView;
  param?: string;
  subTab?: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  linkedCustomerId?: string;
  linkedWorkerId?: string;
  linkedBusinessId?: string;
  isDemoAccount: boolean;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface BootstrapPayload {
  demoMode: boolean;
  settings: PlatformSettings;
  cities: CityCoverage[];
  categories: ServiceCategory[];
  services: ServiceItem[];
  workers: WorkerProfile[];
  promotions: PromoCampaign[];
  demoAccounts: Array<Omit<DemoAccount, 'demoPassword'> & { hasDemoQuickLogin: boolean }>;
  scenarios: DemoScenario[];
  publicReviews: Review[];
  statsSummary: {
    categoriesCount: number;
    servicesCount: number;
    approvedWorkersCount: number;
    completedBookingsCount: number;
    totalBookingsCount: number;
  };
}

interface HomeGridContextValue {
  loading: boolean;
  error: string | null;
  demoMode: boolean;
  settings: PlatformSettings | null;
  cities: CityCoverage[];
  categories: ServiceCategory[];
  services: ServiceItem[];
  workers: WorkerProfile[];
  promotions: PromoCampaign[];
  demoAccounts: Array<Omit<DemoAccount, 'demoPassword'> & { hasDemoQuickLogin: boolean }>;
  scenarios: DemoScenario[];
  publicReviews: Review[];
  statsSummary: BootstrapPayload['statsSummary'] | null;
  selectedCityId: string;
  setSelectedCityId: (id: string) => void;
  selectedLocality: string;
  setSelectedLocality: (loc: string) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  route: RouteState;
  navigate: (view: AppView, param?: string, subTab?: string) => void;
  user: SessionUser | null;
  token: string | null;
  loginDemoAccount: (email: string) => Promise<SessionUser | null>;
  loginWithCredentials: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerAccount: (payload: {
    name: string;
    email: string;
    password: string;
    role: 'customer' | 'worker';
    phone?: string;
    city?: string;
    locality?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  apiFetch: <T = unknown>(url: string, init?: RequestInit) => Promise<{ ok: boolean; status: number; data: T }>;
  refreshBootstrap: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  runScenario: (code: string) => Promise<void>;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  assistModalOpen: boolean;
  setAssistModalOpen: (open: boolean) => void;
  scenariosModalOpen: boolean;
  setScenariosModalOpen: (open: boolean) => void;
  preselectedServiceForBooking: string | null;
  setPreselectedServiceForBooking: (id: string | null) => void;
  preselectedWorkerForBooking: string | null;
  setPreselectedWorkerForBooking: (id: string | null) => void;
  toasts: ToastItem[];
  pushToast: (type: ToastItem['type'], message: string) => void;
}

const HomeGridContext = createContext<HomeGridContextValue | null>(null);

export function HomeGridProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);

  const [selectedCityId, setSelectedCityId] = useState<string>('city-multan');
  const [selectedLocality, setSelectedLocality] = useState<string>('DHA Multan');
  const [language, setLanguageState] = useState<LanguageCode>('en');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hg_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [route, setRoute] = useState<RouteState>({ view: 'home' });
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [assistModalOpen, setAssistModalOpen] = useState(false);
  const [scenariosModalOpen, setScenariosModalOpen] = useState(false);
  const [preselectedServiceForBooking, setPreselectedServiceForBooking] = useState<string | null>(null);
  const [preselectedWorkerForBooking, setPreselectedWorkerForBooking] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((type: ToastItem['type'], message: string) => {
    const id = `tst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('hg_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang === 'ur' ? 'ur' : 'en';
  }, []);

  const toggleDarkMode = useCallback(() => setDarkMode((d) => !d), []);

  const navigate = useCallback((view: AppView, param?: string, subTab?: string) => {
    setRoute({ view, param, subTab });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const apiFetch = useCallback(
    async <T = unknown,>(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T }> => {
      const headers = new Headers(init?.headers || {});
      if (!headers.has('Content-Type') && init?.body && typeof init.body === 'string') {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...init, headers });
      let data = {} as T;
      try {
        data = (await res.json()) as T;
      } catch {
        data = {} as T;
      }
      return { ok: res.ok, status: res.status, data };
    },
    [token]
  );

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Unable to load HomeGrid marketplace data.');
      const payload = (await res.json()) as BootstrapPayload;
      setBootstrap(payload);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error loading marketplace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const loginDemoAccount = useCallback(
    async (email: string): Promise<SessionUser | null> => {
      try {
        const res = await fetch('/api/auth/demo-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = (await res.json()) as { token?: string; user?: SessionUser; error?: string };
        if (!res.ok || !data.token || !data.user) {
          pushToast('error', data.error || 'Demo login failed.');
          return null;
        }
        setToken(data.token);
        setUser(data.user);
        pushToast('success', `Signed in as ${data.user.name} (${data.user.roleLabel})`);
        return data.user;
      } catch {
        pushToast('error', 'Network error during demo login.');
        return null;
      }
    },
    [pushToast]
  );

  const loginWithCredentials = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as { token?: string; user?: SessionUser; error?: string };
        if (!res.ok || !data.token || !data.user) {
          return { ok: false, error: data.error || 'Invalid credentials.' };
        }
        setToken(data.token);
        setUser(data.user);
        pushToast('success', `Welcome back, ${data.user.name}`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error.' };
      }
    },
    [pushToast]
  );

  const registerAccount = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      role: 'customer' | 'worker';
      phone?: string;
      city?: string;
      locality?: string;
    }) => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { token?: string; user?: SessionUser; error?: string };
        if (!res.ok || !data.token || !data.user) {
          return { ok: false, error: data.error || 'Registration failed.' };
        }
        setToken(data.token);
        setUser(data.user);
        await refreshBootstrap();
        pushToast('success', `Account created for ${data.user.name}`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error during registration.' };
      }
    },
    [pushToast, refreshBootstrap]
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    pushToast('info', 'Signed out of HomeGrid.');
    if (['customer-dashboard', 'worker-dashboard', 'business-dashboard', 'admin'].includes(route.view)) {
      navigate('home');
    }
  }, [navigate, pushToast, route.view]);

  const resetDemoData = useCallback(async () => {
    const res = await apiFetch<{ ok: boolean; message?: string }>('/api/demo/reset', { method: 'POST' });
    if (res.ok) {
      await refreshBootstrap();
      pushToast('success', 'Demo dataset restored to initial state.');
    } else {
      pushToast('error', 'Failed to reset demo data.');
    }
  }, [apiFetch, pushToast, refreshBootstrap]);

  const runScenario = useCallback(
    async (code: string) => {
      const scenario = bootstrap?.scenarios.find((s) => s.code === code);
      if (!scenario) return;
      await apiFetch(`/api/demo/scenarios/${code}/init`, { method: 'POST' });
      const targetAcc = bootstrap?.demoAccounts.find((a) => a.role === scenario.recommendedRole);
      if (targetAcc) {
        await loginDemoAccount(targetAcc.email);
      }
      setScenariosModalOpen(false);
      navigate(scenario.targetView as AppView, scenario.targetRef);
      pushToast('info', `Scenario ${scenario.code} ready: ${scenario.title}`);
    },
    [apiFetch, bootstrap, loginDemoAccount, navigate, pushToast]
  );

  return (
    <HomeGridContext.Provider
      value={{
        loading,
        error,
        demoMode: bootstrap?.demoMode ?? true,
        settings: bootstrap?.settings ?? null,
        cities: bootstrap?.cities ?? [],
        categories: bootstrap?.categories ?? [],
        services: bootstrap?.services ?? [],
        workers: bootstrap?.workers ?? [],
        promotions: bootstrap?.promotions ?? [],
        demoAccounts: bootstrap?.demoAccounts ?? [],
        scenarios: bootstrap?.scenarios ?? [],
        publicReviews: bootstrap?.publicReviews ?? [],
        statsSummary: bootstrap?.statsSummary ?? null,
        selectedCityId,
        setSelectedCityId,
        selectedLocality,
        setSelectedLocality,
        language,
        setLanguage,
        darkMode,
        toggleDarkMode,
        route,
        navigate,
        user,
        token,
        loginDemoAccount,
        loginWithCredentials,
        registerAccount,
        logout,
        apiFetch,
        refreshBootstrap,
        resetDemoData,
        runScenario,
        authModalOpen,
        setAuthModalOpen,
        assistModalOpen,
        setAssistModalOpen,
        scenariosModalOpen,
        setScenariosModalOpen,
        preselectedServiceForBooking,
        setPreselectedServiceForBooking,
        preselectedWorkerForBooking,
        setPreselectedWorkerForBooking,
        toasts,
        pushToast,
      }}
    >
      {children}
    </HomeGridContext.Provider>
  );
}

export function useHomeGrid() {
  const ctx = useContext(HomeGridContext);
  if (!ctx) throw new Error('useHomeGrid must be used inside HomeGridProvider');
  return ctx;
}
