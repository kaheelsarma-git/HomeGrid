import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  DollarSign,
  KeyRound,
  ShieldCheck,
  Star,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useHomeGrid } from '../context/HomeGridContext.tsx';
import type {
  Booking,
  PaymentTransaction,
  Review,
  VerificationApplication,
  WarrantyClaim,
  WorkerProfile,
} from '../types/homegrid.ts';
import {
  SafeServiceImage,
  formatBookingStatus,
  formatPkr,
  formatVerificationStatus,
} from '../components/BrandMark.tsx';

export function WorkerDashboardPage() {
  const { user, apiFetch, navigate, pushToast, loginDemoAccount } = useHomeGrid();
  const [data, setData] = useState<{
    worker: WorkerProfile;
    jobs: Booking[];
    transactions: PaymentTransaction[];
    reviews: Review[];
    warranties: WarrantyClaim[];
    verification: VerificationApplication | null;
  } | null>(null);
  const [tab, setTab] = useState<'jobs' | 'earnings' | 'reviews' | 'verification'>('jobs');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadWorker = useCallback(async () => {
    if (!user || !['worker', 'admin'].includes(user.role)) {
      setLoading(false);
      setLoadError(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    const res = await apiFetch<NonNullable<typeof data> & { error?: string }>('/api/dashboard/worker');
    setLoading(false);
    if (res.ok) {
      setData(res.data);
    } else {
      setLoadError(res.data?.error || 'Could not load HomeGrid Pro workspace.');
    }
  }, [apiFetch, user]);

  useEffect(() => {
    void loadWorker();
  }, [loadWorker]);

  if (!user || !['worker', 'admin'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center space-y-4">
        <Wrench className="mx-auto h-12 w-12 text-amber-500" />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          HomeGrid Pro · Technician Portal
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Sign in as a verified Ustaad (e.g. Muhammad Usman or Ali Raza) to manage incoming jobs, verify Start/Completion OTPs, submit change-orders, and track earnings.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => void loginDemoAccount('worker@homegrid.example')}
            className="rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white dark:bg-emerald-600"
          >
            Demo Login: Muhammad Usman (Verified Pro)
          </button>
          <button
            type="button"
            onClick={() => void loginDemoAccount('applicant@homegrid.example')}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold dark:border-slate-700"
          >
            Demo Login: Kamran Bhatti (Pending Applicant)
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="py-14 text-center text-sm text-slate-500">Loading HomeGrid Pro workspace...</div>;
  }

  if (loadError || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 text-center space-y-3">
        <p className="text-sm font-semibold text-red-700 dark:text-red-300">
          {loadError || 'HomeGrid Pro workspace could not be loaded.'}
        </p>
        <button
          type="button"
          onClick={() => void loadWorker()}
          className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white dark:bg-emerald-600"
        >
          Retry Loading Jobs
        </button>
      </div>
    );
  }

  const w = data.worker;
  const totalNetEarnings = data.transactions.reduce((s, t) => s + t.workerEarningsPkr, 0);
  const pendingSettlement = data.transactions
    .filter((t) => t.settlementStatus === 'pending')
    .reduce((s, t) => s + t.workerEarningsPkr, 0);

  const toggleAvailability = async () => {
    const res = await apiFetch<{ worker: WorkerProfile }>('/api/worker/availability', {
      method: 'POST',
      body: JSON.stringify({ availableToday: !w.availableToday }),
    });
    if (res.ok && res.data.worker) {
      setData((prev) => (prev ? { ...prev, worker: res.data.worker } : prev));
      pushToast('success', res.data.worker.availableToday ? 'You are now Online for bookings.' : 'Status set to Offline.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div className="flex items-center gap-4">
          <SafeServiceImage src={w.avatarUrl} alt={w.publicName} className="h-16 w-16 rounded-2xl object-cover" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              HomeGrid Pro Portal · {w.publicCode}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{w.publicName}</h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {w.tradeTitle} · {formatVerificationStatus(w.verificationStatus)} · ★ {w.rating || 'New'} ({w.reviewCount})
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void toggleAvailability()}
          className={`rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
            w.availableToday
              ? 'bg-emerald-700 text-white hover:bg-emerald-800'
              : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
          }`}
        >
          {w.availableToday ? '● Online (Available Today)' : '○ Offline (Paused)'}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Assigned Jobs</p>
          <p className="mt-1 font-mono text-2xl font-bold">{data.jobs.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Net Earnings (Ledger)</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {formatPkr(totalNetEarnings)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Pending Settlement</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-600">{formatPkr(pendingSettlement)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">On-Time Punctuality</p>
          <p className="mt-1 font-mono text-2xl font-bold">{w.onTimePct}%</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
        {(
          [
            { id: 'jobs', label: `My Jobs (${data.jobs.length})` },
            { id: 'earnings', label: `Earnings & Commission (${data.transactions.length})` },
            { id: 'reviews', label: `Reviews & Warranties (${data.reviews.length})` },
            { id: 'verification', label: 'Verification & Safety Standards' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === t.id
                ? 'bg-[#0F172A] text-white dark:bg-emerald-600'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'jobs' && (
        <div className="space-y-3">
          {data.jobs.map((job) => (
            <div
              key={job.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{job.reference}</span>
                  <span>·</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatBookingStatus(job.status)}
                  </span>
                  <span>·</span>
                  <span className="text-slate-500">
                    {job.scheduledDate} ({job.scheduledSlot})
                  </span>
                </div>
                <h2 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                  {job.serviceName}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Customer: {job.customerName} · {job.locality}, {job.city} ·{' '}
                  <span className="font-mono font-semibold">{formatPkr(job.pricing.totalPayablePkr)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('booking-detail', job.reference)}
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 shrink-0"
              >
                Open Job & Enter Customer OTP →
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'earnings' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
            <strong>Fair Commission Rule:</strong> HomeGrid charges <strong>15% commission on Labor only</strong>. Approved spare parts & material reimbursements carry <strong>0% commission</strong> (100% passed through to Ustaad).
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2">Booking</th>
                  <th className="py-2 text-right">Labor Gross</th>
                  <th className="py-2 text-right">Materials (0% Fee)</th>
                  <th className="py-2 text-right">15% Commission</th>
                  <th className="py-2 text-right">Your Payout</th>
                  <th className="py-2 text-right">Settlement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 font-mono font-bold">{tx.bookingReference}</td>
                    <td className="py-2.5 text-right font-mono">{formatPkr(tx.grossServicePkr)}</td>
                    <td className="py-2.5 text-right font-mono">{formatPkr(tx.materialCostPkr)}</td>
                    <td className="py-2.5 text-right font-mono text-amber-700">-{formatPkr(tx.platformCommissionPkr)}</td>
                    <td className="py-2.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {formatPkr(tx.workerEarningsPkr)}
                    </td>
                    <td className="py-2.5 text-right uppercase">{tx.settlementStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold">Customer Ratings ({data.reviews.length})</h2>
            {data.reviews.map((r) => (
              <div key={r.id} className="border-b border-slate-100 pb-2.5 text-xs last:border-0 dark:border-slate-800">
                <div className="flex justify-between font-bold">
                  <span>{r.customerName}</span>
                  <span className="font-mono text-amber-600">★ {r.overallRating}.0</span>
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{r.comment}</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold">Warranty Rework Requests ({data.warranties.length})</h2>
            {data.warranties.map((cl) => (
              <div key={cl.id} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                <p className="font-mono font-bold text-amber-700">{cl.claimNumber} · {cl.status.replace(/_/g, ' ')}</p>
                <p className="mt-1 font-semibold">{cl.serviceName}</p>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">{cl.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'verification' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold">Verification & Quality Standards (Demo)</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(data.verification?.documents ?? []).map((doc) => (
              <div key={doc.id} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                <div className="flex justify-between font-bold">
                  <span>{doc.docType}</span>
                  <span className="uppercase text-emerald-700 dark:text-emerald-400">{doc.status}</span>
                </div>
                <p className="mt-1 font-mono text-slate-500">{doc.maskedRef}</p>
                <p className="mt-1 text-[10px] font-bold text-amber-700">{doc.watermark}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function BecomeAProPage() {
  const { setAuthModalOpen, navigate, registerAccount, cities } = useHomeGrid();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+92 300-');
  const [password, setPassword] = useState('');
  const [locality, setLocality] = useState('Bosan Road');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const multanLocalities = cities.find((c) => c.id === 'city-multan')?.localities ?? [];

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await registerAccount({
      name,
      email,
      password,
      role: 'worker',
      phone,
      city: 'Multan',
      locality,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Application submission failed.');
      return;
    }
    navigate('worker-dashboard');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            HomeGrid Pro Onboarding · Multan & Pakistan
          </p>
          <h1 className="font-display text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
            Grow Your Trade Income With Steady, Dignified Work
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Join verified Ustaads on HomeGrid. Receive steady neighborhood bookings in Multan, keep 100% of spare-part reimbursements (0% commission on materials), and build a verified digital reputation.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
            {[
              { title: '15% Labor Fee Only', desc: '0% commission on spare parts & approved materials.' },
              { title: '7-Step Demo Vetting', desc: 'CNIC, police clearance, address & skills review.' },
              { title: 'Fast Weekly Payouts', desc: 'JazzCash, Easypaisa, Raast, or bank transfer.' },
            ].map((b) => (
              <div key={b.title} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-bold text-slate-900 dark:text-white">{b.title}</p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleApply}
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Apply as a HomeGrid Pro (Demo Onboarding)
          </h2>
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs text-red-900">{error}</div>
          )}
          <div>
            <label className="block text-xs font-semibold">Full Name (as on CNIC)</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tariq Mehmood"
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ustaad@example.com"
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold">Mobile (Demo)</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">Multan Base Locality</label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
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
            <label className="block text-xs font-semibold">Create Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {submitting ? 'Submitting Application...' : 'Submit Worker Application'}
          </button>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="w-full text-center text-xs font-semibold text-slate-600 hover:underline dark:text-slate-400"
          >
            Already registered or testing? Switch Demo Worker Role →
          </button>
        </form>
      </div>
    </div>
  );
}
