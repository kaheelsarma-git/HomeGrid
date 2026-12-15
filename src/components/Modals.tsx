import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Compass,
  FileText,
  KeyRound,
  Lock,
  Play,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useHomeGrid, type AppView } from '../context/HomeGridContext.tsx';
import type { DigitalInvoice } from '../types/homegrid.ts';
import { HomeGridLogo, formatPaymentMethod, formatPkr } from './BrandMark.tsx';

interface AiAssistResponse {
  preliminaryGuidance: string;
  safetyAlert: string | null;
  detectedLanguage: 'en' | 'ur' | 'roman';
  recommendedCategoryIds: string[];
  recommendedServices: Array<{
    id: string;
    name: string;
    urduName: string;
    basePricePkr: number;
    durationLabel: string;
    reason: string;
  }>;
  nextStepAdvice: string;
}

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    demoMode,
    demoAccounts,
    loginDemoAccount,
    loginWithCredentials,
    registerAccount,
    navigate,
    cities,
  } = useHomeGrid();

  const [tab, setTab] = useState<'demo' | 'login' | 'register'>('demo');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+92 300-');
  const [role, setRole] = useState<'customer' | 'worker'>('customer');
  const [locality, setLocality] = useState('DHA Multan');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const multanLocalities = cities.find((c) => c.id === 'city-multan')?.localities.filter((l) => l.available) ?? [];

  const routeAfterLogin = (userRole: string) => {
    setAuthModalOpen(false);
    if (userRole === 'worker') navigate('worker-dashboard');
    else if (userRole === 'business') navigate('business-dashboard');
    else if (['admin', 'verification_officer', 'support_agent', 'finance_manager'].includes(userRole)) navigate('admin');
    else navigate('customer-dashboard');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const res = await loginWithCredentials(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error || 'Invalid credentials.');
      return;
    }
    setAuthModalOpen(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const res = await registerAccount({ name, email, password, role, phone, city: 'Multan', locality });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error || 'Registration failed.');
      return;
    }
    routeAfterLogin(role);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <HomeGridLogo compact lightText={false} />
            <h2 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
              Sign In to HomeGrid
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Use instant one-click Demo Accounts for exhibition testing, or register a new customer / worker profile.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex gap-2 border-b border-slate-200 dark:border-slate-800">
          {[
            ...(demoMode ? [{ id: 'demo' as const, label: 'Quick Demo Roles (9)' }] : []),
            { id: 'login' as const, label: 'Email & Password' },
            { id: 'register' as const, label: 'Create Account' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setFormError(null);
              }}
              className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'demo' && demoMode && (
          <div className="mt-4 space-y-3">
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
              <strong>Demo Mode:</strong> Click any account below to authenticate cleanly with an in-memory role-scoped session token.
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    void loginDemoAccount(acc.email).then((logged) => {
                      if (logged) routeAfterLogin(logged.role);
                    });
                  }}
                  className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-emerald-600 hover:bg-emerald-50/40 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-emerald-500"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{acc.roleLabel}</span>
                    <span className="font-mono text-[11px] text-slate-500">Demo Login →</span>
                  </div>
                  <span className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{acc.name}</span>
                  <span className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{acc.subtitle}</span>
                  <span className="mt-1 font-mono text-[11px] text-slate-500">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="mt-4 space-y-4">
            {formError && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
                {formError}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@homegrid.example"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (demo: HomeGrid@Demo2026)"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-emerald-600"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} className="mt-4 space-y-3.5">
            {formError && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  role === 'customer'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Customer Account
              </button>
              <button
                type="button"
                onClick={() => setRole('worker')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  role === 'worker'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Technician / Ustaad Applicant
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Bilal Siddiqui"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Mobile Number (Demo)</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300-XXXX123"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Multan Locality</label>
                <select
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {multanLocalities.map((l) => (
                    <option key={l.id} value={l.name}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Creating Account...' : 'Create HomeGrid Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function HomeGridAssistModal() {
  const {
    assistModalOpen,
    setAssistModalOpen,
    language,
    navigate,
    setPreselectedServiceForBooking,
    apiFetch,
  } = useHomeGrid();

  const [query, setQuery] = useState('');
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<string | undefined>(undefined);
  const [imageName, setImageName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiAssistResponse | null>(null);

  if (!assistModalOpen) return null;

  const quickPrompts = [
    'AC thandi hawa nahi de raha aur pani tapak raha hai',
    'Main breaker baar baar trip ho raha hai, mild burning smell near DB box',
    'Pani ki motor chal rahi hai magar chhat ki tanki mein pani nahi charh raha',
    'Solar panels par Multan ki gard jam gayi hai, output kam ho gaya',
  ];

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Please pick a photo smaller than 4 MB.');
      return;
    }
    setError(null);
    setImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const parts = dataUrl.split(',');
      if (parts.length === 2) {
        setImageBase64(parts[1]);
        setImageMimeType(file.type || 'image/jpeg');
      }
    };
    reader.onerror = () => {
      setImageName(null);
      setImageBase64(undefined);
      setImageMimeType(undefined);
      setError('Could not read the selected photo. Please try a different image.');
    };
    reader.readAsDataURL(file);
  };

  const runAssist = async (customQuery?: string) => {
    const text = (customQuery ?? query).trim();
    if (!text) return;
    if (customQuery) setQuery(customQuery);
    setLoading(true);
    setError(null);
    setResult(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 40000);
    try {
      const res = await apiFetch<AiAssistResponse & { error?: string }>('/api/ai/assist', {
        method: 'POST',
        body: JSON.stringify({ query: text, language, imageBase64, imageMimeType }),
        signal: controller.signal,
      });
      if (!res.ok || !res.data || !res.data.preliminaryGuidance) {
        setError(res.data?.error || 'HomeGrid Assist could not process this request.');
      } else {
        setResult(res.data);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('HomeGrid Assist timed out while analyzing. Please try again or browse the service catalog.');
      } else {
        setError('Network error communicating with HomeGrid Assist.');
      }
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Sparkles className="h-4 w-4" />
              <span>HomeGrid Assist</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              Describe Your Home Issue (English, Urdu, or Roman Urdu)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Provides preliminary guidance and matches verified HomeGrid catalog services with fixed PKR pricing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAssistModalOpen(false)}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => void runAssist(qp)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-xs text-slate-700 hover:border-emerald-600 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {qp}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='e.g. "Mere inverter AC se pani tapak raha hai" or "UPS battery backup bahut kam ho gaya hai"'
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              <Camera className="h-4 w-4 text-emerald-600" />
              <span>{imageName ? `Photo: ${imageName}` : 'Attach Problem Photo (Optional)'}</span>
              <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
            </label>

            <button
              type="button"
              disabled={loading || !query.trim()}
              onClick={() => void runAssist()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-emerald-600"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>{loading ? 'Analyzing Issue...' : 'Get Preliminary Guidance'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">HomeGrid Assist Unavailable</p>
                <p className="mt-0.5">{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    setAssistModalOpen(false);
                    navigate('services');
                  }}
                  className="mt-2 font-semibold underline"
                >
                  Browse the 177-service catalog manually →
                </button>
              </div>
            </div>
          </div>
        )}

        {result && (
          <div className="mt-5 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            {result.safetyAlert && (
              <div className="rounded-xl border border-red-400 bg-red-50 p-3.5 text-xs text-red-950 dark:border-red-700 dark:bg-red-950/60 dark:text-red-100">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                  <div>
                    <p className="font-bold uppercase tracking-wide">Immediate Safety Guidance</p>
                    <p className="mt-1 leading-relaxed">{result.safetyAlert}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Preliminary Guidance (Not a Final On-Site Diagnosis)
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {result.preliminaryGuidance}
              </p>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{result.nextStepAdvice}</p>
            </div>

            {result.recommendedServices.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Matching HomeGrid Catalog Services
                </h3>
                <div className="mt-2 space-y-2.5">
                  {result.recommendedServices.map((srv) => (
                    <div
                      key={srv.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{srv.name}</p>
                        <p className="font-urdu text-xs text-slate-600 dark:text-slate-400">{srv.urduName}</p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{srv.reason}</p>
                        <p className="mt-1 font-mono text-xs text-slate-500">
                          {formatPkr(srv.basePricePkr)} · {srv.durationLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setAssistModalOpen(false);
                            navigate('service-detail', srv.id);
                          }}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPreselectedServiceForBooking(srv.id);
                            setAssistModalOpen(false);
                            navigate('book');
                          }}
                          className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                        >
                          Book Service
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function DemoScenariosModal() {
  const {
    scenariosModalOpen,
    setScenariosModalOpen,
    scenarios,
    runScenario,
    apiFetch,
    user,
    loginDemoAccount,
  } = useHomeGrid();

  const [rbacReport, setRbacReport] = useState<Array<{ endpoint: string; status: number; passed: boolean; note: string }> | null>(null);
  const [testingRbac, setTestingRbac] = useState(false);

  if (!scenariosModalOpen) return null;

  const runLiveRbacProbe = async () => {
    setTestingRbac(true);
    try {
      if (!user || user.role !== 'customer') {
        await loginDemoAccount('customer@homegrid.example');
      }
      const [adminRes, foreignBookingRes, adminOverviewRes] = await Promise.all([
        apiFetch('/api/verification/applications'),
        apiFetch('/api/bookings/HG-DEMO-0020'),
        apiFetch('/api/admin/overview'),
      ]);
      setRbacReport([
        {
          endpoint: 'GET /api/verification/applications (Admin/Officer only)',
          status: adminRes.status,
          passed: adminRes.status === 403 || adminRes.status === 401,
          note: adminRes.status === 403 ? 'Blocked cleanly with HTTP 403 Forbidden' : `Returned HTTP ${adminRes.status}`,
        },
        {
          endpoint: 'GET /api/bookings/HG-DEMO-0020 (Foreign customer booking)',
          status: foreignBookingRes.status,
          passed: foreignBookingRes.status === 403 || foreignBookingRes.status === 404,
          note: foreignBookingRes.status === 403 ? 'Cross-customer access blocked (HTTP 403)' : `Returned HTTP ${foreignBookingRes.status}`,
        },
        {
          endpoint: 'GET /api/admin/overview (Staff analytics)',
          status: adminOverviewRes.status,
          passed: adminOverviewRes.status === 403 || adminOverviewRes.status === 401,
          note: adminOverviewRes.status === 403 ? 'Admin dashboard locked for customer role (HTTP 403)' : `Returned HTTP ${adminOverviewRes.status}`,
        },
      ]);
    } catch {
      setRbacReport([
        {
          endpoint: 'RBAC Probe',
          status: 0,
          passed: false,
          note: 'Network error running live RBAC probe.',
        },
      ]);
    } finally {
      setTestingRbac(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <Compass className="h-4 w-4" />
              <span>Exhibition Judge Scripted Walkthroughs</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              HomeGrid Interactive Demo Scenarios (A–J)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Click “Launch Scenario” on any item to initialize the exact server records, switch into the recommended role, and open the target screen.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setScenariosModalOpen(false)}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Demo OTP Cheat-Sheet (Scenario A & J — Booking HG-DEMO-OTP1)
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Start OTP: <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">4821</span> · Completion OTP:{' '}
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">7396</span> (Customer sees OTP; Worker dashboard hides it).
              </p>
            </div>
            <button
              type="button"
              onClick={() => void runLiveRbacProbe()}
              disabled={testingRbac}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>{testingRbac ? 'Testing RBAC...' : 'Run Live RBAC Security Check (Scenario I)'}</span>
            </button>
          </div>

          {rbacReport && (
            <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-700">
              {rbacReport.map((item) => (
                <div key={item.endpoint} className="flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-700 dark:text-slate-300">{item.endpoint}</span>
                  <span className={`font-semibold ${item.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                    {item.note}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {scenarios.map((sc) => (
            <div
              key={sc.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
                    SCENARIO {sc.code} · Role: {sc.recommendedRole}
                  </span>
                  {sc.targetRef && <span className="font-mono text-[11px] text-slate-500">{sc.targetRef}</span>}
                </div>
                <h3 className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">{sc.title}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{sc.subtitle}</p>
                <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">
                  <strong>Expected:</strong> {sc.expectedOutcome}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void runScenario(sc.code)}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Launch Scenario {sc.code}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function InvoiceModal({
  invoice,
  onClose,
}: {
  invoice: DigitalInvoice | null;
  onClose: () => void;
}) {
  if (!invoice) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">
        {/* Visible DEMO Watermark */}
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center opacity-10">
          <span className="rotate-[-28deg] font-display text-7xl font-black tracking-widest text-slate-900">
            DEMO INVOICE
          </span>
        </div>

        <div className="no-print mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
            <FileText className="h-4 w-4" />
            HomeGrid Digital PKR Invoice (Demo Exhibition Document)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
          </div>
        </div>

        <div className="relative space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <HomeGridLogo compact={false} lightText={false} />
              <p className="mt-1 text-xs text-slate-500">Har Ghar Ka Bharosa · Multan & Pakistan Service Network</p>
              <p className="mt-1 text-[11px] font-bold text-amber-700">DEMO RECEIPT — FOR DEMONSTRATION ONLY</p>
            </div>
            <div className="text-right text-xs">
              <p className="font-mono font-bold text-slate-900">{invoice.invoiceNumber}</p>
              <p className="text-slate-600">Booking Ref: {invoice.bookingReference}</p>
              <p className="text-slate-600">Issued: {invoice.issuedAt.slice(0, 10)}</p>
              <p className="mt-1 font-semibold uppercase text-emerald-700">{invoice.paymentStatus.replace(/_/g, ' ')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div>
              <p className="font-bold uppercase tracking-wider text-slate-500">Billed To Customer</p>
              <p className="mt-1 font-semibold text-slate-900">{invoice.customerName}</p>
              <p className="text-slate-600">{invoice.customerAddress}</p>
            </div>
            <div>
              <p className="font-bold uppercase tracking-wider text-slate-500">Assigned HomeGrid Pro</p>
              <p className="mt-1 font-semibold text-slate-900">{invoice.workerName}</p>
              <p className="text-slate-600">Service Date: {invoice.serviceDate}</p>
              <p className="text-slate-600">Method: {formatPaymentMethod(invoice.paymentMethod)}</p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3 py-2 font-semibold">Item Description</th>
                  <th className="px-3 py-2 font-semibold">Category</th>
                  <th className="px-3 py-2 font-semibold text-right">Qty</th>
                  <th className="px-3 py-2 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {invoice.items.map((item, idx) => (
                  <tr key={`${item.description}-${idx}`}>
                    <td className="px-3 py-2 font-medium text-slate-900">{item.description}</td>
                    <td className="px-3 py-2 capitalize text-slate-600">{item.kind}</td>
                    <td className="px-3 py-2 text-right font-mono">{item.quantity}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold">
                      {item.amountPkr < 0 ? `-${formatPkr(Math.abs(item.amountPkr))}` : formatPkr(item.amountPkr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-end space-y-1 text-xs">
            <div className="flex w-64 justify-between text-slate-600">
              <span>Labor Subtotal:</span>
              <span className="font-mono">{formatPkr(invoice.laborTotalPkr)}</span>
            </div>
            <div className="flex w-64 justify-between text-slate-600">
              <span>Materials / Parts:</span>
              <span className="font-mono">{formatPkr(invoice.materialTotalPkr)}</span>
            </div>
            <div className="flex w-64 justify-between text-slate-600">
              <span>Platform & Area Fees:</span>
              <span className="font-mono">{formatPkr(invoice.feesAndTaxesPkr)}</span>
            </div>
            {invoice.discountPkr > 0 && (
              <div className="flex w-64 justify-between text-emerald-700">
                <span>Promo Discount:</span>
                <span className="font-mono">-{formatPkr(invoice.discountPkr)}</span>
              </div>
            )}
            <div className="flex w-64 justify-between border-t border-slate-300 pt-1.5 text-sm font-bold text-slate-900">
              <span>Total Payable:</span>
              <span className="font-mono">{formatPkr(invoice.totalPayablePkr)}</span>
            </div>
            <div className="flex w-64 justify-between text-emerald-700 font-semibold">
              <span>Paid:</span>
              <span className="font-mono">{formatPkr(invoice.amountPaidPkr)}</span>
            </div>
            <div className="flex w-64 justify-between text-slate-700 font-semibold">
              <span>Balance Due:</span>
              <span className="font-mono">{formatPkr(invoice.outstandingPkr)}</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600 space-y-1">
            <p>
              <strong>Warranty Coverage:</strong> {invoice.warrantyTerms}
            </p>
            <p>
              <strong>HomeGrid Care:</strong> {invoice.supportInfo}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
