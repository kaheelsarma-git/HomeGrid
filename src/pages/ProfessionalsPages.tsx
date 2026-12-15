import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MapPin, Search, ShieldCheck, Star, UserCheck } from 'lucide-react';
import { useHomeGrid } from '../context/HomeGridContext.tsx';
import type { Review, ServiceItem, WorkerProfile } from '../types/homegrid.ts';
import { SafeServiceImage, formatPkr, formatVerificationStatus } from '../components/BrandMark.tsx';

export function ProfessionalsDirectoryPage() {
  const { workers, categories, cities, navigate, setPreselectedWorkerForBooking } = useHomeGrid();

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyFemale, setOnlyFemale] = useState(false);
  const [includePending, setIncludePending] = useState(false);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 24;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workers.filter((w) => {
      if (!includePending && (w.verificationStatus !== 'approved' || w.accountStatus !== 'active')) return false;
      if (catFilter !== 'all' && w.primaryCategoryId !== catFilter) return false;
      if (cityFilter !== 'all' && w.cityId !== cityFilter) return false;
      if (onlyAvailable && !w.availableToday) return false;
      if (onlyFemale && w.gender !== 'female') return false;
      if (q) {
        const hay = `${w.publicName} ${w.tradeTitle} ${w.coverageZones.join(' ')} ${w.specializations.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [workers, includePending, catFilter, cityFilter, onlyAvailable, onlyFemale, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          HomeGrid Verified Network (Demo Environment)
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
          Verified Professionals & Local Ustaads ({filtered.length})
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Browse skilled professionals with Demo Verification badges, locality coverage, ratings, and before/after portfolios. Private CNICs and home addresses are never publicly exposed.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search Ustaad name, trade, DHA, Gulgasht..."
            className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter by trade"
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Trades (22)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by city"
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Cities</option>
            {cities.filter((c) => c.operational).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-300">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => {
                setOnlyAvailable(e.target.checked);
                setPage(1);
              }}
            />
            <span>Available Today</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyFemale}
              onChange={(e) => {
                setOnlyFemale(e.target.checked);
                setPage(1);
              }}
            />
            <span>Female Pros</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includePending}
              onChange={(e) => {
                setIncludePending(e.target.checked);
                setPage(1);
              }}
            />
            <span>Show Unverified Applicants</span>
          </label>
        </div>
      </div>

      {/* Grid */}
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {paginated.map((w) => {
          const isApproved = w.verificationStatus === 'approved' && w.accountStatus === 'active';
          return (
            <div
              key={w.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <SafeServiceImage
                    src={w.avatarUrl}
                    alt={w.publicName}
                    className="h-16 w-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-slate-500">{w.publicCode}</span>
                      <span
                        className={`text-[11px] font-bold ${
                          isApproved ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-600'
                        }`}
                      >
                        {isApproved ? 'Demo Verified' : formatVerificationStatus(w.verificationStatus)}
                      </span>
                    </div>
                    <h2 className="truncate font-display text-base font-bold text-slate-900 dark:text-white">
                      {w.publicName}
                    </h2>
                    <p className="truncate text-xs text-slate-600 dark:text-slate-400">{w.tradeTitle}</p>
                    <p className="mt-1 font-mono text-xs text-slate-700 dark:text-slate-300">
                      ★ {w.rating || 'New'} ({w.reviewCount}) · {w.completedJobs} jobs · {w.yearsExperience}y exp
                    </p>
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{w.bio}</p>

                <div className="mt-3 flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-600" />
                  <span className="truncate">{w.coverageZones.join(', ')}</span>
                </div>
              </div>

              <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => navigate('worker-profile', w.id)}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  View Profile
                </button>
                <button
                  type="button"
                  disabled={!isApproved}
                  onClick={() => {
                    setPreselectedWorkerForBooking(w.id);
                    navigate('book');
                  }}
                  className="flex-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isApproved ? 'Book Pro' : 'Pending Vetting'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40 dark:border-slate-700"
          >
            Previous
          </button>
          <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40 dark:border-slate-700"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export function WorkerProfilePage({ workerId }: { workerId?: string }) {
  const { workers, navigate, setPreselectedWorkerForBooking, setPreselectedServiceForBooking, apiFetch } = useHomeGrid();
  const [detail, setDetail] = useState<{
    worker: WorkerProfile;
    reviews: Review[];
    services: ServiceItem[];
  } | null>(null);

  const fallback = useMemo(() => workers.find((w) => w.id === workerId) ?? workers[0], [workers, workerId]);

  useEffect(() => {
    const id = workerId || fallback?.id;
    if (!id) return;
    const controller = new AbortController();
    apiFetch<{
      worker?: WorkerProfile;
      reviews?: Review[];
      services?: ServiceItem[];
    }>(`/api/workers/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted && res.ok && res.data?.worker) {
          setDetail({
            worker: res.data.worker,
            reviews: res.data.reviews ?? [],
            services: res.data.services ?? [],
          });
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [apiFetch, workerId, fallback?.id]);

  const w = detail?.worker ?? fallback;
  if (!w) return null;
  const isApproved = w.verificationStatus === 'approved' && w.accountStatus === 'active';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <button
        type="button"
        onClick={() => navigate('professionals')}
        className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
      >
        ← Back to Professionals Directory
      </button>

      {/* Header Profile Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <SafeServiceImage src={w.avatarUrl} alt={w.publicName} className="h-24 w-24 rounded-2xl object-cover shrink-0" />
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-bold text-slate-500">{w.publicCode}</span>
                <span>·</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatVerificationStatus(w.verificationStatus)}
                </span>
                <span>·</span>
                <span>{w.operationalHub}</span>
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">{w.publicName}</h1>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{w.tradeTitle}</p>
              <p className="mt-1.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                ★ {w.rating || 'New'} ({w.reviewCount} reviews) · {w.completedJobs} completed jobs · {w.onTimePct}% on-time · {w.acceptancePct}% acceptance
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!isApproved}
            onClick={() => {
              setPreselectedWorkerForBooking(w.id);
              navigate('book');
            }}
            className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-45 shrink-0"
          >
            {isApproved ? 'Book With This Pro →' : 'Not Yet Eligible for Bookings'}
          </button>
        </div>

        <p className="mt-4 text-sm text-slate-700 dark:text-slate-300">{w.bio}</p>

        {/* Demo Verification Checklist */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4 dark:border-slate-800">
          {[
            { label: 'CNIC Identity (Demo Checked)', ok: w.badges.identityDemoVerified },
            { label: 'Police Clearance Reviewed', ok: w.badges.policeCheckReviewed },
            { label: 'Address (Demo Checked)', ok: w.badges.addressDemoVerified },
            { label: 'Skills Assessment Passed', ok: w.badges.skillsAssessed },
          ].map((b) => (
            <div key={b.label} className="flex items-center gap-2">
              <CheckCircle2 className={`h-4 w-4 shrink-0 ${b.ok ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span className={b.ok ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-500'}>
                {b.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Coverage & Offered Services */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Coverage & Languages</h2>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              <strong>Localities:</strong> {w.coverageZones.join(', ')}
            </p>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              <strong>Languages:</strong> {w.languages.join(', ')}
            </p>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              <strong>Schedule:</strong> {w.weeklySchedule.join(', ')}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Services Offered</h2>
            <div className="mt-3 space-y-2">
              {(detail?.services ?? []).slice(0, 6).map((srv) => (
                <div
                  key={srv.id}
                  className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 text-xs last:border-0 dark:border-slate-800"
                >
                  <button
                    type="button"
                    onClick={() => navigate('service-detail', srv.id)}
                    className="font-semibold text-slate-800 hover:text-emerald-700 text-left dark:text-slate-200"
                  >
                    {srv.name}
                  </button>
                  <button
                    type="button"
                    disabled={!isApproved}
                    onClick={() => {
                      setPreselectedWorkerForBooking(w.id);
                      setPreselectedServiceForBooking(srv.id);
                      navigate('book');
                    }}
                    className="font-mono font-bold text-emerald-700 hover:underline shrink-0 dark:text-emerald-400"
                  >
                    {formatPkr(srv.basePricePkr)}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Portfolio & Reviews */}
        <div className="lg:col-span-7 space-y-6">
          {w.portfolio.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Before & After Work Portfolio (Demo)
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {w.portfolio.map((item) => (
                  <div key={item.id} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                    <SafeServiceImage src={item.imageUrl} alt={item.title} className="h-32 w-full object-cover" />
                    <div className="p-3 text-xs space-y-1">
                      <p className="font-bold text-slate-900 dark:text-white">{item.title}</p>
                      <p className="text-slate-500">
                        {item.locality} · {item.completedDate}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        <strong>Before:</strong> {item.beforeCaption}
                      </p>
                      <p className="text-emerald-700 dark:text-emerald-400">
                        <strong>After:</strong> {item.afterCaption}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Sample Customer Reviews ({detail?.reviews.length ?? 0})
            </h2>
            <div className="mt-3 space-y-3">
              {(detail?.reviews ?? []).slice(0, 6).map((rev) => (
                <div key={rev.id} className="border-b border-slate-100 pb-3 text-xs last:border-0 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">{rev.customerName}</span>
                    <span className="font-mono font-bold text-amber-600">★ {rev.overallRating}.0</span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{rev.comment}</p>
                  {rev.workerResponse && (
                    <p className="mt-1 rounded bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <strong>Pro Reply:</strong> {rev.workerResponse}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
