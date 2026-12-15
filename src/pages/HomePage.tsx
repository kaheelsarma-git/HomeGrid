import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useHomeGrid } from '../context/HomeGridContext.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { SafeServiceImage, formatPkr } from '../components/BrandMark.tsx';

export function HomePage() {
  const {
    language,
    cities,
    selectedCityId,
    setSelectedCityId,
    selectedLocality,
    setSelectedLocality,
    categories,
    services,
    workers,
    promotions,
    publicReviews,
    statsSummary,
    navigate,
    setAssistModalOpen,
    setPreselectedServiceForBooking,
    setScenariosModalOpen,
  } = useHomeGrid();

  const t = TRANSLATIONS[language];
  const [heroSearch, setHeroSearch] = useState('');

  const activeCity = useMemo(
    () => cities.find((c) => c.id === selectedCityId) ?? cities[0],
    [cities, selectedCityId]
  );

  const popularAreas = useMemo(
    () => (activeCity?.localities ?? []).filter((l) => l.available).slice(0, 5),
    [activeCity]
  );

  const featuredServices = useMemo(
    () => services.filter((s) => s.popular && s.active).slice(0, 8),
    [services]
  );

  const featuredWorkers = useMemo(
    () =>
      workers
        .filter((w) => w.verificationStatus === 'approved' && w.accountStatus === 'active')
        .slice(0, 4),
    [workers]
  );

  const quickCategories = categories.slice(0, 5);
  const activePromos = promotions.filter((p) => p.status === 'active').slice(0, 4);

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('services', heroSearch.trim() || undefined);
  };

  return (
    <div>
      {/* Hero Section matching HomeGrid Pakistani Marketplace Design */}
      <section className="relative overflow-hidden bg-[#0F172A] text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left Copy & Trust */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-amber-400">
                <span>Multan Primary Operational Launch</span>
                <span className="text-slate-500">·</span>
                <span className="font-urdu text-sm text-emerald-400">{t.heroUrduTagline}</span>
              </div>

              <h1
                className={`font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl ${
                  language === 'ur' ? 'font-urdu leading-loose' : 'leading-[1.12]'
                }`}
              >
                {language === 'en' ? (
                  <>
                    Trusted Home Services at{' '}
                    <span className="text-amber-400 underline decoration-amber-400/70 decoration-4 underline-offset-8">
                      Fixed Rates
                    </span>
                  </>
                ) : (
                  t.heroHeadline
                )}
              </h1>

              <p
                className={`max-w-2xl text-sm text-slate-300 sm:text-base ${
                  language === 'ur' ? 'font-urdu leading-loose' : 'leading-relaxed'
                }`}
              >
                {t.heroSubhead}
              </p>

              {/* 4 Trust Indicators */}
              <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
                {[
                  { icon: UserCheck, label: t.trustVerified },
                  { icon: CheckCircle2, label: t.trustFixedPrice },
                  { icon: KeyRound, label: t.trustOtp },
                  { icon: ShieldCheck, label: t.trustWarranty },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex flex-col items-start gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/70 p-3"
                    >
                      <Icon className="h-4 w-4 text-emerald-400" />
                      <span className="text-xs font-semibold text-slate-100">{item.label}</span>
                    </div>
                  );
                })}
              </div>

              {/* Dual Primary + Secondary Action */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('book')}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors"
                >
                  <span>Book a Service</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('become-a-pro')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:border-emerald-500 hover:bg-slate-800 transition-colors"
                >
                  <span>{t.becomePro}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAssistModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-600/60 bg-emerald-950/50 px-4 py-3 text-sm font-semibold text-emerald-300 hover:bg-emerald-900/60 transition-colors"
                >
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <span>{t.askAssist}</span>
                </button>
              </div>
            </div>

            {/* Right Authentic Pakistani Technician Portrait */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl">
                <SafeServiceImage
                  src="/src/assets/images/hero_pakistani_technician_1797292659738.jpg"
                  alt="HomeGrid Verified Pakistani Technician in Multan"
                  className="h-[310px] w-full object-cover object-top sm:h-[360px]"
                />
                <div className="border-t border-slate-800 bg-slate-900/95 px-4 py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-white">Verified Multan Ustaad Network</p>
                    <p className="text-slate-400">
                      {statsSummary?.approvedWorkersCount ?? 86} active pros · {statsSummary?.servicesCount ?? 172} fixed-rate services
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-400 whitespace-nowrap">
                    <ShieldCheck className="h-4 w-4" />
                    Demo Verified
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Search & Location Selector Bar */}
          <form
            onSubmit={handleHeroSearchSubmit}
            className="mt-8 rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder={t.selectServicePlaceholder}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Select city"
                  value={selectedCityId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedCityId(nextId);
                    const nextCity = cities.find((c) => c.id === nextId);
                    const firstAvail = nextCity?.localities.find((l) => l.available);
                    if (firstAvail) setSelectedLocality(firstAvail.name);
                  }}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.operational ? '' : '(Coming Soon)'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  aria-label="Select locality"
                  value={selectedLocality}
                  onChange={(e) => setSelectedLocality(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {(activeCity?.localities ?? []).map((loc) => (
                    <option key={loc.id} value={loc.name}>
                      {loc.name} {!loc.available ? '(Paused)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="h-10 w-full rounded-lg bg-amber-500 px-4 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors"
                >
                  Find Services →
                </button>
              </div>
            </div>

            {/* Popular Multan Area Quick Links */}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-500 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                {t.popularAreasLabel}
              </span>
              {popularAreas.map((area) => (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => {
                    setSelectedLocality(area.name);
                    navigate('services');
                  }}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                    selectedLocality === area.name
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {area.name}
                </button>
              ))}
              {!activeCity?.operational && (
                <span className="text-amber-700 dark:text-amber-400 font-medium">
                  · {activeCity?.launchNote}
                </span>
              )}
            </div>
          </form>

          {/* 5 Top Trade Shortcut Cards */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {quickCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate('services', cat.id)}
                className="flex flex-col items-start rounded-xl border border-slate-700/80 bg-slate-900/70 p-3.5 text-left hover:border-amber-400 hover:bg-slate-800/80 transition-colors"
              >
                <Wrench className="h-4 w-4 text-amber-400" />
                <span className="mt-2 text-sm font-bold text-white">{cat.name}</span>
                <span className="font-urdu text-xs text-slate-400">{cat.urduName}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Household Services Grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Transparent PKR Pricing · No Hidden Bargaining
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
              {t.featuredServicesTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('services')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
          >
            <span>{t.allServicesBtn}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredServices.map((srv) => (
            <div
              key={srv.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <SafeServiceImage src={srv.imageUrl} alt={srv.name} className="h-40 w-full object-cover" />
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {srv.name}
                    </h3>
                  </div>
                  <p className="font-urdu mt-0.5 text-xs text-slate-500 dark:text-slate-400">{srv.urduName}</p>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                    {srv.shortDescription}
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                      {formatPkr(srv.basePricePkr)}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {srv.durationLabel} · ★ {srv.rating} ({srv.reviewCount})
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('service-detail', srv.id)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {t.viewDetails}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPreselectedServiceForBooking(srv.id);
                        navigate('book');
                      }}
                      className="flex-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                    >
                      {t.bookService}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* All 22 Pakistani Home Service Categories */}
      <section className="border-y border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Complete Household & Commercial Coverage
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                Explore All {categories.length} Service Categories
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('services')}
              className="text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Browse Full Catalog →
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate('services', cat.id)}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-left transition-colors hover:border-emerald-600 hover:bg-emerald-50/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{cat.name}</p>
                  <p className="font-urdu mt-0.5 text-xs text-slate-500 dark:text-slate-400">{cat.urduName}</p>
                </div>
                <p className="mt-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {cat.defaultWarrantyDays > 0 ? `${cat.defaultWarrantyDays}-day warranty` : 'Standard check'}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Verified Professionals */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              HomeGrid Verified · CNIC, Police & Skills Checked (Demo)
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
              {t.featuredProsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('professionals')}
            className="text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            View All {workers.length} Professionals →
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredWorkers.map((w) => (
            <div
              key={w.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center gap-3">
                  <SafeServiceImage
                    src={w.avatarUrl}
                    alt={w.publicName}
                    className="h-14 w-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                      {w.publicName}
                    </p>
                    <p className="truncate text-xs text-slate-600 dark:text-slate-400">{w.tradeTitle}</p>
                    <p className="mt-0.5 font-mono text-xs text-emerald-700 dark:text-emerald-400">
                      ★ {w.rating} ({w.reviewCount}) · {w.completedJobs} jobs
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{w.bio}</p>
                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  Demo Verified · {w.coverageZones.slice(0, 3).join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('worker-profile', w.id)}
                className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Inspect Profile & Portfolio
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* HomeGrid Protect & Dual-OTP Architecture */}
      <section className="bg-[#0F172A] py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                HomeGrid Protect · Accountable Delivery
              </p>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                Dual-OTP Verification & Anti-Overcharge Protection
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Every HomeGrid booking protects your household from unverified visitors and surprise price hikes.
                Workers cannot start work without your 4-digit Start OTP, and extra materials require your explicit digital approval before billing.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setScenariosModalOpen(true)}
                  className="rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  Try Interactive OTP & Protection Scenarios (A–J)
                </button>
                <button
                  type="button"
                  onClick={() => navigate('trust-safety')}
                  className="rounded-lg border border-slate-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Read Trust & Safety Policy
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                {
                  icon: KeyRound,
                  title: '1. Start OTP (Arrival)',
                  body: 'Share the 4-digit Start OTP only when the verified technician arrives at your doorstep.',
                },
                {
                  icon: Lock,
                  title: '2. Written Change-Order',
                  body: 'Any parts or extra work discovered during inspection must be approved by you in PKR first.',
                },
                {
                  icon: CheckCircle2,
                  title: '3. Completion OTP',
                  body: 'Inspect the finished repair and test equipment before handing over your Completion OTP.',
                },
                {
                  icon: ShieldCheck,
                  title: '4. 7–30 Day Warranty',
                  body: 'Eligible repairs include digital PKR invoices and trackable workmanship warranty claims.',
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
                    <Icon className="h-5 w-5 text-emerald-400" />
                    <h3 className="mt-2 font-display text-sm font-bold text-white">{step.title}</h3>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">{step.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Seasonal Pakistani Campaigns & Commercial AMC */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 space-y-10">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Seasonal Offers & Campaigns
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                Multan Seasonal Care & Active Promo Codes
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('book')}
              className="text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Apply Code at Checkout →
            </button>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {activePromos.map((promo) => (
              <div
                key={promo.id}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {promo.code}
                  </span>
                  <span className="text-[11px] text-slate-500">{promo.seasonalTag || 'Seasonal'}</span>
                </div>
                <h3 className="mt-1.5 font-display text-sm font-bold text-slate-900 dark:text-white">{promo.title}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{promo.description}</p>
                <p className="mt-2 font-mono text-[11px] text-slate-500">
                  Min {formatPkr(promo.minBookingPkr)} · Valid till {promo.expiryDate}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* HomeGrid Business Callout */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <Building2 className="h-4 w-4" />
                <span>HomeGrid Business · Commercial Maintenance</span>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Facility Maintenance for Offices, Schools, Clinics & Housing Societies
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Manage multiple Multan & Lahore branches, recurring preventive AC/solar schedules, assigned lead technicians, and consolidated monthly corporate PKR invoicing.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('business-dashboard')}
                className="rounded-xl bg-[#0F172A] px-5 py-3 text-xs font-bold text-white hover:bg-slate-800 dark:bg-emerald-600"
              >
                Explore HomeGrid Business
              </button>
            </div>
          </div>
        </div>

        {/* Sample Customer Reviews */}
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Sample Customer Reviews (Demo Dataset)
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Representative sample reviews tied to completed demo bookings in Multan and pilot zones.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {publicReviews.slice(0, 3).map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">{rev.customerName}</span>
                  <span className="font-mono font-semibold text-amber-600">★ {rev.overallRating}.0</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">“{rev.comment}”</p>
                <p className="mt-2 font-mono text-[11px] text-slate-500">
                  Sample Demo Review · {rev.bookingReference}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
