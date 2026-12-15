import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  FileCheck2,
  LifeBuoy,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useHomeGrid } from '../context/HomeGridContext.tsx';
import type {
  AuditLogEntry,
  DisputeCase,
  MonthlyAnalyticsPoint,
  PaymentTransaction,
  PromoCampaign,
  SupportTicket,
  VerificationApplication,
  VerificationStatus,
  WarrantyClaim,
} from '../types/homegrid.ts';
import { formatPkr, formatVerificationStatus } from '../components/BrandMark.tsx';

interface AdminOverviewData {
  kpis: {
    totalCustomers: number;
    totalWorkers: number;
    verifiedWorkers: number;
    pendingVerifications: number;
    suspendedWorkers: number;
    totalBookings: number;
    activeBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    totalGmvPkr: number;
    platformRevenuePkr: number;
    workerPayoutsPkr: number;
    pendingSettlementsPkr: number;
    refundsPkr: number;
    avgRating: number;
    totalReviews: number;
    openTickets: number;
    openWarranties: number;
  };
  monthlyAnalytics: MonthlyAnalyticsPoint[];
  verifications: VerificationApplication[];
  supportTickets: SupportTicket[];
  disputes: DisputeCase[];
  warrantyClaims: WarrantyClaim[];
  payments: PaymentTransaction[];
  auditLogs: AuditLogEntry[];
  promotions: PromoCampaign[];
}

export function AdminPortalPage({ initialTab }: { initialTab?: string }) {
  const {
    user,
    apiFetch,
    loginDemoAccount,
    services,
    cities,
    refreshBootstrap,
    navigate,
    pushToast,
  } = useHomeGrid();

  const defaultTab = useMemo(() => {
    if (initialTab && ['overview', 'vetting', 'support', 'warranties', 'finance', 'catalog'].includes(initialTab)) {
      return initialTab as 'overview' | 'vetting' | 'support' | 'warranties' | 'finance' | 'catalog';
    }
    if (user?.role === 'verification_officer') return 'vetting';
    if (user?.role === 'support_agent') return 'support';
    if (user?.role === 'finance_manager') return 'finance';
    return 'overview';
  }, [initialTab, user?.role]);

  const [tab, setTab] = useState<'overview' | 'vetting' | 'support' | 'warranties' | 'finance' | 'catalog'>(defaultTab);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [vetFilter, setVetFilter] = useState<string>('all');
  const [selectedApp, setSelectedApp] = useState<VerificationApplication | null>(null);
  const [skillsScore, setSkillsScore] = useState<number>(88);
  const [vetNote, setVetNote] = useState<string>('');
  const [ticketReply, setTicketReply] = useState<Record<string, string>>({});
  const [editingPrice, setEditingPrice] = useState<Record<string, number>>({});

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const loadAdmin = useCallback(async () => {
    if (!user || !['admin', 'verification_officer', 'support_agent', 'finance_manager'].includes(user.role)) {
      setLoading(false);
      setLoadError(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    const res = await apiFetch<AdminOverviewData & { error?: string }>('/api/admin/overview');
    setLoading(false);
    if (res.ok) {
      setData(res.data);
      setSelectedApp((prev) => {
        if (prev) {
          return res.data.verifications.find((v) => v.id === prev.id) ?? prev;
        }
        return res.data.verifications.find((v) => v.status !== 'approved') ?? res.data.verifications[0] ?? null;
      });
    } else {
      setLoadError(res.data?.error || 'Could not load HomeGrid Operations Console.');
    }
  }, [apiFetch, user]);

  useEffect(() => {
    void loadAdmin();
  }, [loadAdmin]);

  if (!user || !['admin', 'verification_officer', 'support_agent', 'finance_manager'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center space-y-4">
        <ShieldCheck className="mx-auto h-12 w-12 text-emerald-700" />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          HomeGrid Operations & Admin Portal
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Strictly restricted to Operations Admin, Verification Officer, Support Agent, and Finance Manager roles.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => void loginDemoAccount('admin@homegrid.example')}
            className="rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white dark:bg-emerald-600"
          >
            Login as Operations Admin
          </button>
          <button
            type="button"
            onClick={() => void loginDemoAccount('verification@homegrid.example')}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold dark:border-slate-700"
          >
            Verification Officer
          </button>
          <button
            type="button"
            onClick={() => void loginDemoAccount('support@homegrid.example')}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold dark:border-slate-700"
          >
            Support Agent
          </button>
          <button
            type="button"
            onClick={() => void loginDemoAccount('finance@homegrid.example')}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold dark:border-slate-700"
          >
            Finance Manager
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="py-14 text-center text-sm text-slate-500">Loading operations console...</div>;
  }

  if (loadError || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 text-center space-y-3">
        <p className="text-sm font-semibold text-red-700 dark:text-red-300">
          {loadError || 'Operations console could not be loaded.'}
        </p>
        <button
          type="button"
          onClick={() => void loadAdmin()}
          className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white dark:bg-emerald-600"
        >
          Retry Loading Operations Console
        </button>
      </div>
    );
  }

  const handleVerificationDecision = async (appId: string, decision: VerificationStatus) => {
    const res = await apiFetch<{ application?: VerificationApplication; error?: string }>(
      `/api/verification/${encodeURIComponent(appId)}/decision`,
      {
        method: 'POST',
        body: JSON.stringify({ decision, skillsScore, note: vetNote }),
      }
    );
    if (!res.ok) {
      pushToast('error', res.data.error || 'Could not update verification status.');
      return;
    }
    pushToast('success', `Application updated to ${formatVerificationStatus(decision)}`);
    setSelectedApp(res.data.application ?? null);
    await refreshBootstrap();
    await loadAdmin();
  };

  const handleTicketReply = async (ticketId: string, status?: SupportTicket['status']) => {
    const text = ticketReply[ticketId] ?? '';
    const res = await apiFetch(`/api/tickets/${encodeURIComponent(ticketId)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ text, status }),
    });
    if (res.ok) {
      setTicketReply((prev) => ({ ...prev, [ticketId]: '' }));
      pushToast('success', 'Support ticket updated.');
      await loadAdmin();
    }
  };

  const handleWarrantyDecision = async (claimId: string, status: WarrantyClaim['status'], remedyType: WarrantyClaim['remedyType']) => {
    const res = await apiFetch(`/api/warranties/${encodeURIComponent(claimId)}/process`, {
      method: 'POST',
      body: JSON.stringify({
        status,
        remedyType,
        resolutionNote: `Processed by ${user.name} (${status.replace(/_/g, ' ')})`,
      }),
    });
    if (res.ok) {
      pushToast('success', 'Warranty claim updated.');
      await loadAdmin();
    }
  };

  const exportAnalyticsCsv = () => {
    const header = 'Month,Bookings,Completed,Cancelled,GMV_PKR,PlatformRevenue_PKR,WorkerPayouts_PKR\n';
    const rows = data.monthlyAnalytics
      .map(
        (m) =>
          `${m.month},${m.bookings},${m.completedBookings},${m.cancelledBookings},${m.gmvPkr},${m.platformRevenuePkr},${m.workerPayoutsPkr}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'homegrid-demo-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxBookings = Math.max(...data.monthlyAnalytics.map((m) => m.bookings), 1);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            HomeGrid Operations Console · Signed in as {user.roleLabel}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Marketplace Operations, Vetting & Financial Control
          </h1>
        </div>

        <button
          type="button"
          onClick={exportAnalyticsCsv}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export Analytics CSV</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
        {[
          { id: 'overview', label: 'Analytics & KPIs', icon: BarChart3 },
          { id: 'vetting', label: `Worker Vetting (${data.verifications.length})`, icon: FileCheck2 },
          { id: 'support', label: `Support & Disputes (${data.supportTickets.length + data.disputes.length})`, icon: LifeBuoy },
          { id: 'warranties', label: `Warranty Claims (${data.warrantyClaims.length})`, icon: ShieldCheck },
          { id: 'finance', label: `Finance Ledger (${data.payments.length}+)`, icon: Wallet },
          { id: 'catalog', label: 'Catalog, Coverage & Audit', icon: Wrench },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                tab === item.id
                  ? 'bg-[#0F172A] text-white dark:bg-emerald-600'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Total Bookings', value: data.kpis.totalBookings.toLocaleString() },
              { label: 'Verified Pros / Total', value: `${data.kpis.verifiedWorkers} / ${data.kpis.totalWorkers}` },
              { label: 'Total GMV (Demo)', value: formatPkr(data.kpis.totalGmvPkr) },
              { label: 'Platform Revenue (15% Labor)', value: formatPkr(data.kpis.platformRevenuePkr) },
              { label: 'Worker Payouts', value: formatPkr(data.kpis.workerPayoutsPkr) },
              { label: 'Pending Vetting Apps', value: data.kpis.pendingVerifications },
              { label: 'Open Support Tickets', value: data.kpis.openTickets },
              { label: 'Avg Rating', value: `★ ${data.kpis.avgRating} (${data.kpis.totalReviews})` },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">{k.label}</p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white">{k.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              12-Month Booking Volume & GMV Trend (Demo Analytics)
            </h2>
            <div className="mt-5 grid grid-cols-12 items-end gap-2 h-48">
              {data.monthlyAnalytics.map((m) => {
                const heightPct = Math.max(12, Math.round((m.bookings / maxBookings) * 100));
                return (
                  <div key={m.month} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="font-mono text-[10px] text-slate-500">{m.bookings}</span>
                    <div
                      title={`${m.month}: ${m.bookings} bookings · ${formatPkr(m.gmvPkr)}`}
                      style={{ height: `${heightPct}%` }}
                      className="w-full rounded-t-md bg-emerald-600/90 hover:bg-amber-500 transition-colors"
                    />
                    <span className="font-mono text-[10px] text-slate-500">{m.month.slice(0, 3)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* WORKER VETTING QUEUE */}
      {tab === 'vetting' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold">Verification Queue ({data.verifications.length})</h2>
              <select
                value={vetFilter}
                onChange={(e) => setVetFilter(e.target.value)}
                className="h-8 rounded border border-slate-300 bg-slate-50 px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All 14 Statuses</option>
                <option value="pending">Actionable / Non-Approved</option>
                <option value="approved">Approved</option>
                <option value="suspended">Suspended</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="max-h-[540px] overflow-y-auto space-y-2 pr-1">
              {data.verifications
                .filter((v) => {
                  if (vetFilter === 'all') return true;
                  if (vetFilter === 'pending') return v.status !== 'approved';
                  return v.status === vetFilter;
                })
                .map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedApp(v);
                      setSkillsScore(v.skillsScore ?? 88);
                    }}
                    className={`w-full rounded-xl border p-3 text-left text-xs transition-colors ${
                      selectedApp?.id === v.id
                        ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex justify-between font-mono">
                      <span className="font-bold">{v.workerId}</span>
                      <span className={v.status === 'approved' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700'}>
                        {formatVerificationStatus(v.status)}
                      </span>
                    </div>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">{v.workerName}</p>
                    <p className="text-slate-500">
                      {v.tradeTitle} · {v.locality}, {v.city}
                    </p>
                  </button>
                ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            {selectedApp && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {selectedApp.id} · Worker {selectedApp.workerId}
                    </p>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      {selectedApp.workerName}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {selectedApp.tradeTitle} · {selectedApp.locality}, {selectedApp.city}
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-500">
                      Masked CNIC: {selectedApp.maskedCnic} · Phone: {selectedApp.maskedPhone} · Address: {selectedApp.maskedAddress}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {formatVerificationStatus(selectedApp.status)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {selectedApp.documents.map((doc) => (
                    <div key={doc.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/50">
                      <div className="flex justify-between font-bold">
                        <span>{doc.docType}</span>
                        <span className="uppercase text-emerald-700 dark:text-emerald-400">{doc.status}</span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">{doc.maskedRef}</p>
                      <p className="mt-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">{doc.watermark}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
                  <div>
                    <label className="block text-xs font-semibold">Practical Skills Assessment Score (0–100)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={skillsScore}
                      onChange={(e) => setSkillsScore(Number(e.target.value))}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">Officer Review Note</label>
                    <input
                      type="text"
                      value={vetNote}
                      onChange={(e) => setVetNote(e.target.value)}
                      placeholder="e.g. Verified practical soldering & safety tools"
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleVerificationDecision(selectedApp.id, 'approved')}
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    Approve & Unlock Bookings
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleVerificationDecision(selectedApp.id, 'additional_info_required')}
                    className="rounded-lg border border-amber-400 px-3.5 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300"
                  >
                    Request Additional Info
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleVerificationDecision(selectedApp.id, 'rejected')}
                    className="rounded-lg border border-red-300 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleVerificationDecision(selectedApp.id, 'suspended')}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    Suspend Account
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUPPORT & DISPUTES */}
      {tab === 'support' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-base font-bold">Customer Support Tickets ({data.supportTickets.length})</h2>
            {data.supportTickets.slice(0, 15).map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {t.ticketRef} {t.bookingReference ? `· ${t.bookingReference}` : ''}
                  </span>
                  <span className="font-bold uppercase text-amber-700 dark:text-amber-400">
                    {t.priority} · {t.status}
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{t.subject}</p>
                <p className="text-slate-600 dark:text-slate-300">
                  Customer: {t.customerName} · {t.messages[t.messages.length - 1]?.text}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={ticketReply[t.id] ?? ''}
                    onChange={(e) => setTicketReply((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    placeholder="Type support response..."
                    className="h-8 flex-1 min-w-[180px] rounded-lg border border-slate-300 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => void handleTicketReply(t.id, 'resolved')}
                    className="h-8 rounded-lg bg-emerald-700 px-3 font-semibold text-white"
                  >
                    Reply & Resolve
                  </button>
                  {t.bookingReference && (
                    <button
                      type="button"
                      onClick={() => navigate('booking-detail', t.bookingReference)}
                      className="h-8 rounded-lg border border-slate-300 px-3 font-semibold dark:border-slate-700"
                    >
                      Open Booking / Reassign
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h2 className="font-display text-base font-bold">Active Disputes ({data.disputes.length})</h2>
            {data.disputes.slice(0, 12).map((d) => (
              <div key={d.id} className="rounded-2xl border border-slate-200 bg-white p-4 text-xs space-y-1.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex justify-between font-mono font-bold">
                  <span>{d.disputeRef} · {d.bookingReference}</span>
                  <span className="uppercase text-amber-700">{d.status.replace(/_/g, ' ')}</span>
                </div>
                <p className="font-bold text-slate-900 dark:text-white">{d.reason}</p>
                <p className="text-slate-600 dark:text-slate-300">
                  {d.customerName} vs {d.workerName} · Disputed: {formatPkr(d.disputedAmountPkr)}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('booking-detail', d.bookingReference)}
                  className="text-emerald-700 font-semibold hover:underline dark:text-emerald-400"
                >
                  Inspect Booking & Issue Refund →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WARRANTIES */}
      {tab === 'warranties' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.warrantyClaims.slice(0, 20).map((cl) => (
            <div key={cl.id} className="rounded-2xl border border-slate-200 bg-white p-4 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex justify-between font-mono font-bold">
                <span>{cl.claimNumber} · {cl.bookingReference}</span>
                <span className="uppercase text-amber-700 dark:text-amber-400">{cl.status.replace(/_/g, ' ')}</span>
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {cl.serviceName} — {cl.issueCategory}
              </p>
              <p className="text-slate-600 dark:text-slate-300">{cl.description}</p>
              <p className="text-slate-500">Customer: {cl.customerName} · Worker: {cl.workerName}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleWarrantyDecision(cl.id, 'rework_assigned', 'free_rework')}
                  className="rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white"
                >
                  Approve Free Rework
                </button>
                <button
                  type="button"
                  onClick={() => void handleWarrantyDecision(cl.id, 'refund_approved', 'partial_refund')}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold dark:border-slate-700"
                >
                  Approve Refund
                </button>
                <button
                  type="button"
                  onClick={() => void handleWarrantyDecision(cl.id, 'rejected', 'rejected')}
                  className="rounded-lg border border-red-300 px-3 py-1.5 font-semibold text-red-700 dark:text-red-300"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FINANCE */}
      {tab === 'finance' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="font-bold text-slate-900 dark:text-white">
              Transaction Ledger & Commission Reconciliation (15% Labor / 0% Material)
            </p>
            <span className="font-mono text-amber-700">
              Pending Worker Settlements: {formatPkr(data.kpis.pendingSettlementsPkr)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2">Booking</th>
                  <th className="py-2">Method</th>
                  <th className="py-2 text-right">Labor</th>
                  <th className="py-2 text-right">Material</th>
                  <th className="py-2 text-right">Commission (15%)</th>
                  <th className="py-2 text-right">Worker Net</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.payments.slice(0, 30).map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 font-mono font-bold">{tx.bookingReference}</td>
                    <td className="py-2">{tx.method}</td>
                    <td className="py-2 text-right font-mono">{formatPkr(tx.grossServicePkr)}</td>
                    <td className="py-2 text-right font-mono">{formatPkr(tx.materialCostPkr)}</td>
                    <td className="py-2 text-right font-mono text-amber-700">{formatPkr(tx.platformCommissionPkr)}</td>
                    <td className="py-2 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {formatPkr(tx.workerEarningsPkr)}
                    </td>
                    <td className="py-2 text-right uppercase">{tx.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CATALOG, COVERAGE & AUDIT */}
      {tab === 'catalog' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold">City & Locality Coverage Controls</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(cities[0]?.localities ?? []).map((loc) => (
                <div key={loc.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                  <div>
                    <p className="font-bold">{loc.name}</p>
                    <p className="text-slate-500">Surcharge: {formatPkr(loc.surchargePkr)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void apiFetch('/api/admin/cities/locality', {
                        method: 'POST',
                        body: JSON.stringify({
                          cityId: cities[0].id,
                          localityId: loc.id,
                          available: !loc.available,
                        }),
                      }).then(() => {
                        pushToast('success', `${loc.name} coverage updated.`);
                        void refreshBootstrap();
                      });
                    }}
                    className={`rounded-lg px-3 py-1.5 font-semibold ${
                      loc.available ? 'bg-emerald-700 text-white' : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {loc.available ? 'Active' : 'Paused'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold">Quick Service Labor Rate Editor (Sample 10)</h2>
            <div className="space-y-2">
              {services.slice(0, 10).map((srv) => (
                <div key={srv.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-xs dark:border-slate-800">
                  <span className="font-semibold">{srv.name} ({srv.id})</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={editingPrice[srv.id] ?? srv.laborPricePkr}
                      onChange={(e) => setEditingPrice((prev) => ({ ...prev, [srv.id]: Number(e.target.value) }))}
                      className="h-8 w-28 rounded border border-slate-300 px-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const newPrice = editingPrice[srv.id] ?? srv.laborPricePkr;
                        void apiFetch('/api/admin/services', {
                          method: 'POST',
                          body: JSON.stringify({ id: srv.id, laborPricePkr: newPrice }),
                        }).then(() => {
                          pushToast('success', `Updated ${srv.name} labor price.`);
                          void refreshBootstrap();
                        });
                      }}
                      className="h-8 rounded-lg bg-[#0F172A] px-3 font-semibold text-white"
                    >
                      Save PKR
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold">Recent Audit Logs</h2>
            {data.auditLogs.slice(0, 15).map((log) => (
              <div key={log.id} className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-1.5 text-xs dark:border-slate-800">
                <span>
                  <strong className="font-mono">{log.action}</strong> — {log.details}
                </span>
                <span className="font-mono text-slate-500">
                  {log.actorName} ({log.actorRole}) · {log.timestamp.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
