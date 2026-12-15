import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getHomeGridDataProvider, type DataProviderMode } from '../data/index.ts';
import { loadSavedDemoSession, saveDemoSession } from '../data/localDemoStorage.ts';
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

const VALID_VIEWS = new Set<AppView>([
  'home',
  'services',
  'service-detail',
  'professionals',
  'worker-profile',
  'book',
  'booking-detail',
  'customer-dashboard',
  'worker-dashboard',
  'business-dashboard',
  'admin',
  'become-a-pro',
  'how-it-works',
  'trust-safety',
  'pricing',
  'warranty',
  'support',
  'about',
  'contact',
  'legal',
  'demo-scenarios',
]);

function parseRouteFromPathname(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { view: 'home' };
  const parts = clean.slice(1).split('/').map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
  const candidate = parts[0] as AppView;
  if (VALID_VIEWS.has(candidate)) {
    return {
      view: candidate,
      param: parts[1] || undefined,
      subTab: parts[2] || undefined,
    };
  }
  return { view: 'not-found' };
}

function routeToPathname(route: RouteState): string {
  if (route.view === 'home') return '/';
  const segments = [encodeURIComponent(route.view)];
  if (route.param) segments.push(encodeURIComponent(route.param));
  if (route.subTab) segments.push(encodeURIComponent(route.subTab));
  return `/${segments.join('/')}`;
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
  dataProviderMode: DataProviderMode;
  storageDescription: string;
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
  const provider = useMemo(() => getHomeGridDataProvider(), []);
  const initialSession = useMemo(
    () => (provider.mode === 'local-demo' ? loadSavedDemoSession() : null),
    [provider.mode]
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [storageDescription, setStorageDescription] = useState<string>(provider.storageDescription);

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

  const [route, setRoute] = useState<RouteState>(() =>
    typeof window !== 'undefined' ? parseRouteFromPathname(window.location.pathname) : { view: 'home' }
  );
  const [token, setToken] = useState<string | null>(initialSession?.token ?? null);
  const [user, setUser] = useState<SessionUser | null>(initialSession?.user ?? null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [assistModalOpen, setAssistModalOpen] = useState(false);
  const [scenariosModalOpen, setScenariosModalOpen] = useState(false);
  const [preselectedServiceForBooking, setPreselectedServiceForBooking] = useState<string | null>(null);
  const [preselectedWorkerForBooking, setPreselectedWorkerForBooking] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toastTimersRef = React.useRef<number[]>([]);
  const mountedRef = React.useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const handlePopState = () => {
      if (typeof window !== 'undefined') {
        setRoute(parseRouteFromPathname(window.location.pathname));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      mountedRef.current = false;
      window.removeEventListener('popstate', handlePopState);
      for (const timerId of toastTimersRef.current) {
        window.clearTimeout(timerId);
      }
      toastTimersRef.current = [];
    };
  }, []);

  const pushToast = useCallback((type: ToastItem['type'], message: string) => {
    if (!mountedRef.current) return;
    const id = `tst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    const timerId = window.setTimeout(() => {
      if (mountedRef.current) {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }
      toastTimersRef.current = toastTimersRef.current.filter((x) => x !== timerId);
    }, 4200);
    toastTimersRef.current.push(timerId);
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
    const nextRoute: RouteState = { view, param, subTab };
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      const targetPath = routeToPathname(nextRoute);
      if (window.location.pathname !== targetPath) {
        try {
          window.history.pushState(nextRoute, '', targetPath);
        } catch {
          // ignore history errors
        }
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const apiFetch = useCallback(
    async <T = unknown,>(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T }> => {
      return provider.request<T>(url, init, token);
    },
    [provider, token]
  );

  const refreshBootstrap = useCallback(
    async (retryCount = 0): Promise<void> => {
      try {
        await provider.initialize();
        const res = await provider.request<BootstrapPayload & { error?: string }>('/api/bootstrap', undefined, token);
        if (!res.ok || !res.data || !Array.isArray(res.data.services)) {
          throw new Error(res.data?.error || `Unable to load HomeGrid marketplace data (HTTP ${res.status}).`);
        }
        if (mountedRef.current) {
          setBootstrap(res.data);
          setStorageDescription(provider.storageDescription);
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        if (retryCount < 1 && mountedRef.current) {
          await new Promise((r) => window.setTimeout(r, 450));
          if (mountedRef.current) {
            await refreshBootstrap(retryCount + 1);
            return;
          }
        }
        if (mountedRef.current) {
          setError(err instanceof Error ? err.message : 'Unable to initialize HomeGrid marketplace.');
          setLoading(false);
        }
      }
    },
    [provider, token]
  );

  useEffect(() => {
    void refreshBootstrap(0);
  }, [refreshBootstrap]);

  const persistSessionIfLocal = useCallback(
    (nextToken: string | null, nextUser: SessionUser | null) => {
      if (provider.mode === 'local-demo') {
        saveDemoSession(nextToken && nextUser ? { token: nextToken, user: nextUser } : null);
      }
    },
    [provider.mode]
  );

  const loginDemoAccount = useCallback(
    async (email: string): Promise<SessionUser | null> => {
      const res = await provider.request<{ token?: string; user?: SessionUser; error?: string }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      if (!res.ok || !res.data.token || !res.data.user) {
        pushToast('error', res.data.error || 'Demo login failed.');
        return null;
      }
      setToken(res.data.token);
      setUser(res.data.user);
      persistSessionIfLocal(res.data.token, res.data.user);
      pushToast('success', `Signed in as ${res.data.user.name} (${res.data.user.roleLabel})`);
      return res.data.user;
    },
    [persistSessionIfLocal, provider, pushToast]
  );

  const loginWithCredentials = useCallback(
    async (email: string, password: string) => {
      const res = await provider.request<{ token?: string; user?: SessionUser; error?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok || !res.data.token || !res.data.user) {
        return { ok: false, error: res.data.error || 'Invalid credentials.' };
      }
      setToken(res.data.token);
      setUser(res.data.user);
      persistSessionIfLocal(res.data.token, res.data.user);
      pushToast('success', `Welcome back, ${res.data.user.name}`);
      return { ok: true };
    },
    [persistSessionIfLocal, provider, pushToast]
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
      const res = await provider.request<{ token?: string; user?: SessionUser; error?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok || !res.data.token || !res.data.user) {
        return { ok: false, error: res.data.error || 'Registration failed.' };
      }
      setToken(res.data.token);
      setUser(res.data.user);
      persistSessionIfLocal(res.data.token, res.data.user);
      await refreshBootstrap();
      pushToast('success', `Account created for ${res.data.user.name}`);
      return { ok: true };
    },
    [persistSessionIfLocal, provider, pushToast, refreshBootstrap]
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    persistSessionIfLocal(null, null);
    pushToast('info', 'Signed out of HomeGrid.');
    if (['customer-dashboard', 'worker-dashboard', 'business-dashboard', 'admin'].includes(route.view)) {
      navigate('home');
    }
  }, [navigate, persistSessionIfLocal, pushToast, route.view]);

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
      const initRes = await apiFetch(`/api/demo/scenarios/${code}/init`, { method: 'POST' });
      if (!initRes.ok) {
        pushToast('error', `Could not initialize Scenario ${code}.`);
        return;
      }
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
        demoMode: bootstrap?.demoMode ?? provider.mode === 'local-demo',
        dataProviderMode: provider.mode,
        storageDescription,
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
