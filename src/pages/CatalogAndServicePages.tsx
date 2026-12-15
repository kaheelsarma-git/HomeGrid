import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Filter,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { useHomeGrid } from '../context/HomeGridContext.tsx';
import type { Review, ServiceItem, WorkerProfile } from '../types/homegrid.ts';
import { SafeServiceImage, formatPkr } from '../components/BrandMark.tsx';

function normalizeQuery(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/electrition|elctrician/g, 'electrician')
    .replace(/plumer|plmber/g, 'plumber')
    .replace(/carpantar/g, 'carpenter')
    .replace(/geysar|gizer/g, 'geyser')
    .replace(/refregerator|frige/g, 'fridge')
    .trim();
}

export function ServicesCatalogPage({ initialFilter }: { initialFilter?: string }) {
  const {
    categories,
    services,
    navigate,
    setPreselectedServiceForBooking,
    setAssistModalOpen,
    selectedLocality,
    cities,
    selectedCityId,
  } = useHomeGrid();

  const isCategoryId = Boolean(initialFilter && categories.some((c) => c.id === initialFilter));
  const [searchTerm, setSearchTerm] = useState(isCategoryId ? '' : initialFilter ?? '');
  const [selectedCategory, setSelectedCategory] = useState(isCategoryId ? initialFilter! : 'all');
  const [pricingFilter, setPricingFilter] = useState<'all' | 'fixed' | 'inspection_based'>('all');
  const [maxPricePkr, setMaxPricePkr] = useState<number>(25000);
  const [sortBy, setSortBy] = useState<'popular' | 'price_asc' | 'price_desc' | 'rating'>('popular');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 24;

  useEffect(() => {
    if (initialFilter) {
      if (categories.some((c) => c.id === initialFilter)) {
        setSelectedCategory(initialFilter);
        setSearchTerm('');
      } else {
        setSearchTerm(initialFilter);
        setSelectedCategory('all');
      }
      setPage(1);
    }
  }, [initialFilter, categories]);

  const activeCity = cities.find((c) => c.id === selectedCityId) ?? cities[0];

  const filtered = useMemo(() => {
    const q = normalizeQuery(searchTerm);
    const list = services.filter((srv) => {
      if (!srv.active) return false;
      if (selectedCategory !== 'all' && srv.categoryId !== selectedCategory) return false;
      if (pricingFilter !== 'all' && srv.pricingMode !== pricingFilter) return false;
      if (srv.basePricePkr > maxPricePkr) return false;
      if (q) {
        const haystack = [
          srv.name,
          srv.urduName,
          srv.subcategory,
          srv.shortDescription,
          ...srv.romanKeywords,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.basePricePkr - b.basePricePkr);
    else if (sortBy === 'price_desc') sorted.sort((a, b) => b.basePricePkr - a.basePricePkr);
    else if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else sorted.sort((a, b) => Number(b.popular) - Number(a.popular) || b.reviewCount - a.reviewCount);
    return sorted;
  }, [services, selectedCategory, pricingFilter, maxPricePkr, searchTerm, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end dark:border-slate-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Serving {selectedLocality}, {activeCity?.name ?? 'Multan'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
            HomeGrid Service Catalog ({filtered.length} of {services.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Search in English, Urdu, or Roman Urdu (e.g. “bijli”, “AC gas”, “pani motor”, “geyser”, “solar”).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAssistModalOpen(true)}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600"
        >
          <Sparkles className="h-4 w-4 text-amber-400" />
          <span>Not sure? Ask HomeGrid Assist</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search service, Roman Urdu, Urdu..."
            className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All 22 Categories ({services.length})</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by pricing type"
            value={pricingFilter}
            onChange={(e) => {
              setPricingFilter(e.target.value as 'all' | 'fixed' | 'inspection_based');
              setPage(1);
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Pricing</option>
            <option value="fixed">Fixed Rate</option>
            <option value="inspection_based">Inspection Visit</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Sort services"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="price_asc">Price: Low to High (PKR)</option>
            <option value="price_desc">Price: High to Low (PKR)</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>

        <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
          <label className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
            <Filter className="h-3.5 w-3.5 text-emerald-600" />
            <span>Max Base Price:</span>
            <input
              type="range"
              min={500}
              max={25000}
              step={500}
              value={maxPricePkr}
              onChange={(e) => {
                setMaxPricePkr(Number(e.target.value));
                setPage(1);
              }}
              className="accent-emerald-600"
            />
            <span className="font-mono font-bold text-slate-900 dark:text-white">{formatPkr(maxPricePkr)}</span>
          </label>

          {(searchTerm || selectedCategory !== 'all' || pricingFilter !== 'all' || maxPricePkr < 25000) && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
                setPricingFilter('all');
                setMaxPricePkr(25000);
                setPage(1);
              }}
              className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {paginated.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <Wrench className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            No matching services found
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Try clearing filters or ask HomeGrid Assist to recommend the right trade for your problem.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((srv) => (
            <div
              key={srv.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <SafeServiceImage src={srv.imageUrl} alt={srv.name} className="h-40 w-full object-cover" />
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span>{srv.subcategory}</span>
                    <span className="font-mono">{srv.id}</span>
                  </div>
                  <h2 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                    {srv.name}
                  </h2>
                  <p className="font-urdu text-xs text-slate-500 dark:text-slate-400">{srv.urduName}</p>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                    {srv.shortDescription}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 p-4 dark:border-slate-800">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                      {formatPkr(srv.basePricePkr)}
                    </span>
                    <span className="ml-1.5 text-[11px] text-slate-500">
                      ({srv.pricingMode === 'fixed' ? 'Fixed' : 'Inspection'})
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {srv.durationLabel} · ★ {srv.rating}
                  </span>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('service-detail', srv.id)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Details & Scope
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreselectedServiceForBooking(srv.id);
                      navigate('book');
                    }}
                    className="flex-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    Book Now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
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

export function ServiceDetailPage({ serviceId }: { serviceId?: string }) {
  const { services, categories, navigate, setPreselectedServiceForBooking, apiFetch } = useHomeGrid();
  const [detail, setDetail] = useState<{
    service: ServiceItem;
    eligibleWorkers: WorkerProfile[];
    reviews: Review[];
    related: ServiceItem[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  const fallbackService = useMemo(
    () => services.find((s) => s.id === serviceId) ?? services[0],
    [services, serviceId]
  );

  useEffect(() => {
    const id = serviceId || fallbackService?.id;
    if (!id) return;
    const controller = new AbortController();
    setLoading(true);
    apiFetch<{
      service?: ServiceItem;
      eligibleWorkers?: WorkerProfile[];
      reviews?: Review[];
      related?: ServiceItem[];
    }>(`/api/services/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted && res.ok && res.data?.service) {
          setDetail({
            service: res.data.service,
            eligibleWorkers: res.data.eligibleWorkers ?? [],
            reviews: res.data.reviews ?? [],
            related: res.data.related ?? [],
          });
        }
        if (!controller.signal.aborted) setLoading(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [apiFetch, serviceId, fallbackService?.id]);

  const srv = detail?.service ?? fallbackService;
  if (!srv) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-sm text-slate-600">Service not found.</p>
      </div>
    );
  }

  const category = categories.find((c) => c.id === srv.categoryId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={() => navigate('services', srv.categoryId)}
        className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
      >
        ← Back to {category?.name ?? 'Services'}
      </button>

      <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Main Spec */}
        <div className="lg:col-span-8 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <SafeServiceImage src={srv.imageUrl} alt={srv.name} className="h-64 w-full object-cover sm:h-80" />
            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{srv.id}</span>
                <span>·</span>
                <span>{category?.name}</span>
                <span>·</span>
                <span>{srv.subcategory}</span>
                <span>·</span>
                <span>★ {srv.rating} ({srv.reviewCount} sample reviews)</span>
              </div>

              <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
                {srv.name}
              </h1>
              <p className="font-urdu mt-1 text-base text-slate-600 dark:text-slate-300">{srv.urduName}</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {srv.detailedExplanation}
              </p>
            </div>
          </div>

          {/* Scope: Inclusions & Exclusions */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-sm font-bold text-emerald-700 dark:text-emerald-400">
                What’s Included (Labor & Scope)
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {srv.includedLabor.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
                {srv.includedMaterials.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-sm font-bold text-amber-700 dark:text-amber-400">
                Not Included (Requires Written Quote)
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {srv.excludedItems.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{srv.additionalChargesPolicy}</p>
            </div>
          </div>

          {/* Tools, Preparation & Warranty */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Service Specifications, Safety & Warranty
            </h2>
            <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Tools & Equipment</p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{srv.toolsRequired.join(', ')}</p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Customer Preparation</p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{srv.customerPreparation}</p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Safety & Limitations</p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  {srv.safetyConsiderations} {srv.serviceLimitations}
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Workmanship Warranty</p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  {srv.warrantyDays > 0 ? `${srv.warrantyDays} Days — ` : ''}
                  {srv.warrantyCoverage}
                </p>
              </div>
            </div>
            <p className="border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <strong>Cancellation Policy:</strong> {srv.cancellationPolicy}
            </p>
          </div>

          {/* Eligible Pros */}
          {!loading && detail && detail.eligibleWorkers.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Verified Professionals Offering This Service
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {detail.eligibleWorkers.slice(0, 4).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => navigate('worker-profile', w.id)}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-left hover:border-emerald-600 dark:border-slate-800"
                  >
                    <SafeServiceImage src={w.avatarUrl} alt={w.publicName} className="h-12 w-12 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{w.publicName}</p>
                      <p className="text-xs text-slate-500">
                        ★ {w.rating} · {w.completedJobs} jobs · {w.coverageZones[0]}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* FAQs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Frequently Asked Questions</h2>
            <div className="mt-3 space-y-3">
              {srv.faqs.map((faq) => (
                <div key={faq.question} className="border-b border-slate-100 pb-3 last:border-0 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{faq.question}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sticky Booking Summary Card */}
        <div className="lg:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              {srv.pricingMode === 'fixed' ? 'Fixed Rate Service' : 'Inspection-Based Estimate'}
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-3xl font-extrabold text-slate-900 dark:text-white">
                {formatPkr(srv.basePricePkr * quantity)}
              </span>
              <span className="text-xs text-slate-500">{srv.durationLabel}</span>
            </div>

            <div className="mt-4 space-y-2 border-y border-slate-100 py-3 text-xs dark:border-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Labor Charge ({quantity}x)</span>
                <span className="font-mono font-semibold">{formatPkr(srv.laborPricePkr * quantity)}</span>
              </div>
              {srv.inspectionFeePkr > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Inspection Visit Fee</span>
                  <span className="font-mono font-semibold">{formatPkr(srv.inspectionFeePkr)}</span>
                </div>
              )}
              {srv.estimatedMaterialPkr > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Est. Consumables</span>
                  <span className="font-mono font-semibold">{formatPkr(srv.estimatedMaterialPkr * quantity)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Professionals Assigned</span>
                <span className="font-mono font-semibold">{srv.professionalsRequired}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Units / Quantity</span>
              <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-1 text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  -
                </button>
                <span className="px-3 font-mono text-xs font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  className="px-3 py-1 text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setPreselectedServiceForBooking(srv.id);
                navigate('book', String(quantity));
              }}
              className="mt-5 w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              Proceed to Book This Service →
            </button>

            <div className="mt-4 space-y-2 text-[11px] text-slate-500 dark:text-slate-400">
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Dual-OTP secured arrival & completion
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-emerald-600" />
                {srv.warrantyDays > 0 ? `${srv.warrantyDays}-day HomeGrid Protect warranty` : 'Standard inspection guarantee'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
