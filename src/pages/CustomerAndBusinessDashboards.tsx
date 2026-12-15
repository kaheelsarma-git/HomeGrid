import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Building2,
  CalendarClock,
  FileText,
  Heart,
  LifeBuoy,
  MapPin,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useHomeGrid } from '../context/HomeGridContext.tsx';
import type {
  Booking,
  BusinessAccount,
  CustomerProfile,
  DigitalInvoice,
  NotificationItem,
  SupportTicket,
  WarrantyClaim,
} from '../types/homegrid.ts';
import { formatBookingStatus, formatPkr } from '../components/BrandMark.tsx';
import { InvoiceModal } from '../components/Modals.tsx';

export function CustomerDashboardPage({ initialTab }: { initialTab?: string }) {
  const {
    user,
    apiFetch,
    navigate,
    setAuthModalOpen,
    setPreselectedServiceForBooking,
    workers,
    services,
    pushToast,
  } = useHomeGrid();

  const [tab, setTab] = useState<'bookings' | 'invoices' | 'warranties' | 'tickets' | 'notifications' | 'saved'>(
    (initialTab as 'bookings' | 'invoices' | 'warranties' | 'tickets' | 'notifications' | 'saved') || 'bookings'
  );
  const [data, setData] = useState<{
    customer: CustomerProfile | null;
    bookings: Booking[];
    invoices: DigitalInvoice[];
    warranties: WarrantyClaim[];
    tickets: SupportTicket[];
    notifications: NotificationItem[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<DigitalInvoice | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user) {
      setLoading(false);
      setLoadError(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    const res = await apiFetch<NonNullable<typeof data> & { error?: string }>('/api/dashboard/customer');
    setLoading(false);
    if (res.ok) {
      setData(res.data);
    } else {
      setLoadError(res.data?.error || 'Could not load your customer dashboard records.');
    }
  }, [apiFetch, user]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (initialTab && ['bookings', 'invoices', 'warranties', 'tickets', 'notifications', 'saved'].includes(initialTab)) {
      setTab(initialTab as typeof tab);
    }
  }, [initialTab]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Customer Portal Sign-In
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Sign in as Demo Customer Amina Tariq or your registered account to view active OTPs, bookings, invoices, warranties, and tickets.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950"
        >
          Sign In / Switch Demo Account
        </button>
      </div>
    );
  }

  const unreadCount = (data?.notifications ?? []).filter((n) => !n.read).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            HomeGrid Customer Dashboard
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Welcome, {data?.customer?.name ?? user.name}
          </h1>
          <p className="mt-0.5 font-mono text-xs text-slate-500">
            Referral Code: {data?.customer?.referralCode ?? 'HG-REF-2026'} · Loyalty Points:{' '}
            {data?.customer?.loyaltyPoints ?? 120}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('book')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Book New Service</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Total Bookings', value: data?.bookings.length ?? 0 },
          {
            label: 'Active / Upcoming',
            value: (data?.bookings ?? []).filter(
              (b) => !['completed', 'payment_settled', 'warranty_active', 'cancelled', 'refunded'].includes(b.status)
            ).length,
          },
          { label: 'Digital Invoices', value: data?.invoices.length ?? 0 },
          { label: 'Warranty Claims', value: data?.warranties.length ?? 0 },
          { label: 'Unread Alerts', value: unreadCount },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
        {(
          [
            { id: 'bookings', label: `Bookings (${data?.bookings.length ?? 0})` },
            { id: 'invoices', label: `Invoices (${data?.invoices.length ?? 0})` },
            { id: 'warranties', label: `Warranties (${data?.warranties.length ?? 0})` },
            { id: 'tickets', label: `Support Tickets (${data?.tickets.length ?? 0})` },
            { id: 'notifications', label: `Notifications (${unreadCount} unread)` },
            { id: 'saved', label: 'Addresses & Favorites' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#0F172A] text-white dark:bg-emerald-600'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-500">Loading your HomeGrid records...</p>
      ) : loadError ? (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-6 text-center space-y-3 dark:border-red-800 dark:bg-red-950/40">
          <p className="text-sm font-semibold text-red-900 dark:text-red-200">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white dark:bg-emerald-600"
          >
            Retry Loading Dashboard
          </button>
        </div>
      ) : (
        <>
          {tab === 'bookings' && (
            <div className="space-y-3">
              {(data?.bookings ?? []).length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm text-slate-600 dark:text-slate-300">No bookings yet.</p>
                </div>
              ) : (
                (data?.bookings ?? []).map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {b.reference}
                        </span>
                        <span>·</span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {formatBookingStatus(b.status)}
                        </span>
                        <span>·</span>
                        <span className="text-slate-500">
                          {b.scheduledDate} · {b.locality}
                        </span>
                      </div>
                      <h2 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                        {b.serviceName}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Pro: {b.workerName ?? 'Dispatching...'} · Payment: {b.paymentStatus} ·{' '}
                        <span className="font-mono font-semibold">{formatPkr(b.pricing.totalPayablePkr)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setPreselectedServiceForBooking(b.serviceId);
                          navigate('book');
                        }}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
                      >
                        Quick Rebook
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('booking-detail', b.reference)}
                        className="rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-emerald-600"
                      >
                        Track / OTP / Pay →
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'invoices' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(data?.invoices ?? []).map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {inv.invoiceNumber}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      Booking {inv.bookingReference} · {formatPkr(inv.totalPayablePkr)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {inv.serviceDate} · {inv.paymentStatus.toUpperCase()} · DEMO RECEIPT
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedInvoice(inv)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
                  >
                    Open Invoice
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'warranties' && (
            <div className="space-y-3">
              {(data?.warranties ?? []).map((w) => (
                <div
                  key={w.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {w.claimNumber} · Booking {w.bookingReference}
                    </span>
                    <span className="font-bold uppercase text-amber-700 dark:text-amber-400">
                      {w.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
                    {w.serviceName} — {w.issueCategory}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{w.description}</p>
                  {w.resolutionNote && (
                    <p className="mt-2 rounded bg-emerald-50 px-3 py-1.5 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                      Resolution: {w.resolutionNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'tickets' && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => navigate('support')}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950"
                >
                  Open New Support Ticket
                </button>
              </div>
              {(data?.tickets ?? []).map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-slate-500">{t.ticketRef}</span>
                    <span className="font-bold uppercase text-emerald-700 dark:text-emerald-400">{t.status}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{t.subject}</h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {t.messages[t.messages.length - 1]?.text}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    void apiFetch('/api/notifications/mark-read', {
                      method: 'POST',
                      body: JSON.stringify({ all: true }),
                    }).then(() => {
                      pushToast('success', 'All notifications marked read.');
                      void loadDashboard();
                    });
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Mark All Read
                </button>
              </div>
              {(data?.notifications ?? []).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    void apiFetch('/api/notifications/mark-read', {
                      method: 'POST',
                      body: JSON.stringify({ id: n.id }),
                    });
                    if (n.linkView === 'booking-detail' && n.linkRef) {
                      navigate('booking-detail', n.linkRef);
                    }
                  }}
                  className={`block w-full rounded-xl border p-4 text-left ${
                    n.read
                      ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                      : 'border-emerald-400 bg-emerald-50/50 dark:border-emerald-700 dark:bg-emerald-950/30'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">{n.title}</span>
                    <span className="font-mono text-[11px] text-slate-500">{n.createdAt.slice(0, 10)}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                </button>
              ))}
            </div>
          )}

          {tab === 'saved' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Saved Addresses</h2>
                {(data?.customer?.addresses ?? []).map((addr) => (
                  <div key={addr.id} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {addr.label} {addr.isDefault ? '· Default' : ''}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      {addr.streetDetails}, {addr.locality}, {addr.city}
                    </p>
                    <p className="text-slate-500">Landmark: {addr.landmark}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Favorite Pros & Quick Rebook Services
                </h2>
                {workers
                  .filter((w) => (data?.customer?.favoriteWorkerIds ?? []).includes(w.id))
                  .map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => navigate('worker-profile', w.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-xs hover:border-emerald-600 dark:border-slate-800"
                    >
                      <span className="font-bold">{w.publicName} ({w.tradeTitle})</span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-400">★ {w.rating}</span>
                    </button>
                  ))}
                {services
                  .filter((s) => (data?.customer?.savedServiceIds ?? []).includes(s.id))
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => navigate('service-detail', s.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-xs hover:border-emerald-600 dark:border-slate-800"
                    >
                      <span className="font-semibold">{s.name}</span>
                      <span className="font-mono font-bold">{formatPkr(s.basePricePkr)}</span>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </>
      )}

      <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}

export function BusinessDashboardPage() {
  const { user, apiFetch, loginDemoAccount, navigate, workers, pushToast } = useHomeGrid();
  const [data, setData] = useState<{
    account: BusinessAccount;
    allAccounts: BusinessAccount[];
    bookings: Booking[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadBusiness = useCallback(async () => {
    if (!user || !['business', 'admin'].includes(user.role)) {
      setLoading(false);
      setLoadError(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    const res = await apiFetch<NonNullable<typeof data> & { error?: string }>('/api/dashboard/business');
    setLoading(false);
    if (res.ok) {
      setData(res.data);
    } else {
      setLoadError(res.data?.error || 'Could not load commercial account details.');
    }
  }, [apiFetch, user]);

  useEffect(() => {
    void loadBusiness();
  }, [loadBusiness]);

  if (!user || !['business', 'admin'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 text-center space-y-4">
        <Building2 className="mx-auto h-12 w-12 text-emerald-700" />
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          HomeGrid Business · Commercial Facility Maintenance
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Dedicated AMC preventive maintenance, multi-branch dispatch, assigned lead technicians, and monthly corporate PKR invoicing for offices, schools, restaurants, and housing societies.
        </p>
        <button
          type="button"
          onClick={() => void loginDemoAccount('business@homegrid.example')}
          className="rounded-xl bg-[#0F172A] px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 dark:bg-emerald-600"
        >
          Open Demo Business Portal (Multan Horizon Group)
        </button>
      </div>
    );
  }

  if (loading) {
    return <div className="py-14 text-center text-sm text-slate-500">Loading commercial account...</div>;
  }

  if (loadError || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 text-center space-y-3">
        <p className="text-sm font-semibold text-red-700 dark:text-red-300">
          {loadError || 'Commercial account data could not be loaded.'}
        </p>
        <button
          type="button"
          onClick={() => void loadBusiness()}
          className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white dark:bg-emerald-600"
        >
          Retry
        </button>
      </div>
    );
  }

  const acc = data.account;
  const assignedLeadPros = workers.filter((w) => acc.assignedLeadWorkerIds.includes(w.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            HomeGrid Business · {acc.businessType} AMC Portal
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">{acc.companyName}</h1>
          <p className="text-xs text-slate-500">
            Plan: {acc.contractPlan} · Retainer: {formatPkr(acc.monthlyRetainerPkr)}/mo · Renewal: {acc.contractRenewalDate}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            pushToast('info', 'Opening commercial branch booking flow...');
            navigate('book');
          }}
          className="rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
        >
          + Schedule Branch Maintenance Visit
        </button>
      </div>

      {/* Multi-location Properties & Lead Technicians */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Managed Properties & Branches ({acc.locations.length})
          </h2>
          {acc.locations.map((loc) => (
            <div key={loc.id} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
              <p className="font-bold text-slate-900 dark:text-white">{loc.name}</p>
              <p className="text-slate-600 dark:text-slate-300">
                {loc.address} · {loc.locality}
              </p>
            </div>
          ))}
          <p className="pt-2 text-xs text-slate-500">
            <strong>Recurring Schedule:</strong> {acc.recurringSchedule}
          </p>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Assigned Lead Technicians & Monthly Statements
          </h2>
          <div className="space-y-2">
            {assignedLeadPros.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => navigate('worker-profile', w.id)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-xs hover:border-emerald-600 dark:border-slate-800"
              >
                <span className="font-bold">{w.publicName} · {w.tradeTitle}</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">★ {w.rating}</span>
              </button>
            ))}
          </div>
          <div className="border-t border-slate-100 pt-3 dark:border-slate-800 space-y-2">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Monthly Corporate Invoices (Demo)</p>
            {acc.monthlyInvoices.map((inv) => (
              <div key={inv.invoiceNumber} className="flex items-center justify-between text-xs">
                <span className="font-mono">{inv.invoiceNumber} ({inv.month})</span>
                <span className="font-mono font-bold">
                  {formatPkr(inv.amountPkr)} · <span className="uppercase text-emerald-700">{inv.status}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Corporate Bookings */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Commercial Maintenance Work Orders
        </h2>
        <div className="mt-3 space-y-2.5">
          {data.bookings.map((b) => (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
            >
              <div>
                <p className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{b.reference}</p>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {b.serviceName} · {b.locality}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold">{formatPkr(b.pricing.totalPayablePkr)}</span>
                <button
                  type="button"
                  onClick={() => navigate('booking-detail', b.reference)}
                  className="rounded-lg bg-[#0F172A] px-3 py-1.5 font-semibold text-white dark:bg-emerald-600"
                >
                  Inspect
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
