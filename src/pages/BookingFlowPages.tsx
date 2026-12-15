import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  CreditCard,
  FileText,
  KeyRound,
  Lock,
  MapPin,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Star,
  Tag,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useHomeGrid } from '../context/HomeGridContext.tsx';
import type {
  Booking,
  DigitalInvoice,
  MessageThread,
  PaymentMethod,
  WorkerProfile,
} from '../types/homegrid.ts';
import {
  SafeServiceImage,
  formatBookingStatus,
  formatPaymentMethod,
  formatPkr,
} from '../components/BrandMark.tsx';
import { InvoiceModal } from '../components/Modals.tsx';

export function BookingCheckoutPage({ initialQuantity }: { initialQuantity?: string }) {
  const {
    services,
    workers,
    cities,
    settings,
    selectedCityId,
    setSelectedCityId,
    selectedLocality,
    setSelectedLocality,
    preselectedServiceForBooking,
    preselectedWorkerForBooking,
    user,
    loginDemoAccount,
    setAuthModalOpen,
    apiFetch,
    navigate,
    pushToast,
    promotions,
  } = useHomeGrid();

  const [serviceId, setServiceId] = useState<string>(
    preselectedServiceForBooking || services[0]?.id || 'HG-AC-001'
  );
  const [quantity, setQuantity] = useState<number>(Math.max(1, Number(initialQuantity) || 1));
  const [bookingType, setBookingType] = useState<'scheduled' | 'same_day' | 'emergency' | 'recurring'>('scheduled');
  const [cityId, setCityId] = useState<string>(selectedCityId || 'city-multan');
  const [locality, setLocality] = useState<string>(selectedLocality || 'DHA Multan');
  const [addressText, setAddressText] = useState<string>('House 42, Street 7, Sector K');
  const [landmark, setLandmark] = useState<string>('Near Sector K Commercial Market');
  const [scheduledDate, setScheduledDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [scheduledSlot, setScheduledSlot] = useState<string>('11:00 AM – 01:00 PM');
  const [preferredWorkerId, setPreferredWorkerId] = useState<string>(preselectedWorkerForBooking || '');
  const [femaleProRequested, setFemaleProRequested] = useState<boolean>(false);
  const [sharedWithFamilyName, setSharedWithFamilyName] = useState<string>('');
  const [customerInstructions, setCustomerInstructions] = useState<string>('');
  const [photoLabel, setPhotoLabel] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash_on_completion');
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountPkr: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) ?? services[0],
    [services, serviceId]
  );

  const activeCity = useMemo(
    () => cities.find((c) => c.id === cityId) ?? cities[0],
    [cities, cityId]
  );

  const activeLocalityObj = useMemo(
    () => activeCity?.localities.find((l) => l.name === locality),
    [activeCity, locality]
  );

  const coverageBlocked = !activeCity?.operational || !activeLocalityObj?.available;

  const eligibleWorkers = useMemo(() => {
    if (!selectedService) return [];
    return workers.filter(
      (w) =>
        w.verificationStatus === 'approved' &&
        w.accountStatus === 'active' &&
        w.primaryCategoryId === selectedService.categoryId &&
        (!femaleProRequested || w.gender === 'female')
    );
  }, [workers, selectedService, femaleProRequested]);

  const pricing = useMemo(() => {
    if (!selectedService) {
      return {
        labor: 0,
        inspection: 0,
        materials: 0,
        areaSurcharge: 0,
        emergencyFee: 0,
        platformFee: 0,
        discount: 0,
        total: 0,
      };
    }
    const labor = selectedService.laborPricePkr * quantity;
    const inspection = selectedService.inspectionFeePkr;
    const materials = selectedService.estimatedMaterialPkr * quantity;
    const areaSurcharge = activeLocalityObj?.surchargePkr ?? 0;
    const emergencyFee = bookingType === 'emergency' ? settings?.emergencySurchargePkr ?? 500 : 0;
    const platformFee = settings?.platformFeePkr ?? 120;
    const discount = appliedPromo?.discountPkr ?? 0;
    const total = Math.max(0, labor + inspection + materials + areaSurcharge + emergencyFee + platformFee - discount);
    return { labor, inspection, materials, areaSurcharge, emergencyFee, platformFee, discount, total };
  }, [selectedService, quantity, activeLocalityObj, bookingType, settings, appliedPromo]);

  const handleValidatePromo = async () => {
    setPromoError(null);
    setAppliedPromo(null);
    if (!promoCodeInput.trim() || !selectedService) return;
    const res = await apiFetch<{ valid: boolean; discountPkr?: number; promo?: { code: string }; error?: string }>(
      '/api/promotions/validate',
      {
        method: 'POST',
        body: JSON.stringify({
          code: promoCodeInput.trim(),
          serviceId: selectedService.id,
          subtotalPkr: pricing.labor + pricing.inspection,
        }),
      }
    );
    if (!res.ok || !res.data.valid) {
      setPromoError(res.data.error || 'Promo code is not valid.');
      return;
    }
    setAppliedPromo({
      code: res.data.promo?.code ?? promoCodeInput.trim().toUpperCase(),
      discountPkr: res.data.discountPkr ?? 0,
    });
    pushToast('success', `Promo ${res.data.promo?.code} applied (-${formatPkr(res.data.discountPkr ?? 0)})`);
  };

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (coverageBlocked) {
      setSubmitError('Selected city or locality is currently unavailable. Please choose an active Multan or pilot zone.');
      return;
    }
    if (!acceptedTerms) {
      setSubmitError('Please confirm the transparent pricing & Dual-OTP terms to continue.');
      return;
    }

    if (!user) {
      setSubmitError('Please sign in (or click "Demo Customer Instant Login & Book" below) to finalize your booking.');
      return;
    }

    setSubmitting(true);
    const res = await apiFetch<{ booking?: Booking; error?: string }>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        serviceId: selectedService.id,
        quantity,
        city: activeCity.name,
        locality,
        addressText,
        landmark,
        scheduledDate,
        scheduledSlot,
        bookingType,
        preferredWorkerId: preferredWorkerId || undefined,
        paymentMethod,
        promoCode: appliedPromo?.code,
        customerInstructions: photoLabel ? `${customerInstructions} [Attached photo: ${photoLabel}]` : customerInstructions,
        femaleProRequested,
        sharedWithFamilyName: sharedWithFamilyName || undefined,
      }),
    });
    setSubmitting(false);

    if (!res.ok || !res.data.booking) {
      setSubmitError(res.data.error || 'Could not create booking.');
      return;
    }

    pushToast('success', `Booking ${res.data.booking.reference} confirmed with Start OTP generated!`);
    navigate('booking-detail', res.data.booking.reference);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          HomeGrid Checkout · Transparent PKR Rates & Dual-OTP Protection
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
          Book a Verified Home Professional
        </h1>
      </div>

      <form onSubmit={submitBooking} className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Service Selection */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              1. Service & Problem Description
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Select Service</label>
                <select
                  value={serviceId}
                  onChange={(e) => {
                    setServiceId(e.target.value);
                    setAppliedPromo(null);
                  }}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {services.filter((s) => s.active).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {formatPkr(s.basePricePkr)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Quantity / Units</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  { id: 'scheduled', label: 'Scheduled Slot' },
                  { id: 'same_day', label: 'Same-Day Visit' },
                  { id: 'emergency', label: 'Urgent (+PKR 500)' },
                  { id: 'recurring', label: 'Recurring AMC' },
                ] as const
              ).map((bt) => (
                <button
                  key={bt.id}
                  type="button"
                  onClick={() => setBookingType(bt.id)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    bookingType === bt.id
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {bt.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Describe Problem or Notes (Optional — English, Urdu, or Roman Urdu)
              </label>
              <textarea
                rows={2}
                value={customerInstructions}
                onChange={(e) => setCustomerInstructions(e.target.value)}
                placeholder="e.g. Gate par bell baja dein, 1st floor AC drain pipe check karwana hai"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300">
                <Camera className="h-3.5 w-3.5 text-emerald-600" />
                <span>{photoLabel ? `Photo selected: ${photoLabel}` : 'Attach Problem Photo (Optional)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setPhotoLabel(f.name);
                  }}
                />
              </label>
            </div>
          </section>

          {/* 2. Pakistani Location & Schedule */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              2. Service Address, Landmark & Time Window
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">City</label>
                <select
                  value={cityId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setCityId(nextId);
                    setSelectedCityId(nextId);
                    const nextCity = cities.find((c) => c.id === nextId);
                    const firstLoc = nextCity?.localities[0]?.name ?? '';
                    setLocality(firstLoc);
                    if (firstLoc) setSelectedLocality(firstLoc);
                  }}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.operational ? '(Operational)' : '(Coming Soon)'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Locality / Society / Colony
                </label>
                <select
                  value={locality}
                  onChange={(e) => {
                    setLocality(e.target.value);
                    setSelectedLocality(e.target.value);
                  }}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {(activeCity?.localities ?? []).map((l) => (
                    <option key={l.id} value={l.name}>
                      {l.name} {!l.available ? '(Coverage Paused)' : l.surchargePkr > 0 ? `(+PKR ${l.surchargePkr})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {coverageBlocked && (
              <div className="rounded-xl border border-amber-400 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-100">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <div>
                    <p className="font-bold">Service Coverage Unavailable in Selected Area</p>
                    <p className="mt-0.5">
                      {!activeCity?.operational
                        ? activeCity?.launchNote
                        : `${locality} is currently paused in coverage settings. Select an active locality such as DHA Multan, Bosan Road, or Gulgasht Colony.`}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  House / Flat / Street Number
                </label>
                <input
                  type="text"
                  required
                  value={addressText}
                  onChange={(e) => setAddressText(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nearby Landmark (Mashhoor Jagah)
                </label>
                <input
                  type="text"
                  required
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Near Masjid / School / Chowk"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Preferred Date</label>
                <input
                  type="date"
                  required
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Time Slot</label>
                <select
                  value={scheduledSlot}
                  onChange={(e) => setScheduledSlot(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {(selectedService?.availableSlots ?? ['09:00 AM – 11:00 AM', '11:00 AM – 01:00 PM', '03:00 PM – 05:00 PM']).map(
                    (slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>
          </section>

          {/* 3. Professional Matching & Household Preferences */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              3. Professional Preference & Household Safety
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Assign Verified HomeGrid Pro
                </label>
                <select
                  value={preferredWorkerId}
                  onChange={(e) => setPreferredWorkerId(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="">Auto-Match Nearest Top-Rated Verified Pro</option>
                  {eligibleWorkers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.publicName} (★ {w.rating} · {w.coverageZones[0]})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Share Live Visit Summary With Family Member (Optional)
                </label>
                <input
                  type="text"
                  value={sharedWithFamilyName}
                  onChange={(e) => setSharedWithFamilyName(e.target.value)}
                  placeholder="e.g. Tariq Mehmood (Father / Guardian)"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={femaleProRequested}
                onChange={(e) => setFemaleProRequested(e.target.checked)}
              />
              <span>Prefer female service professional where available (e.g. cleaning / tailoring / female-only household)</span>
            </label>
          </section>

          {/* 4. Payment Method & Promo */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              4. Payment Method (Cash or Sandbox Digital) & Promo Code
            </h2>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {(
                [
                  'cash_on_completion',
                  'jazzcash',
                  'easypaisa',
                  'raast',
                  'bank_transfer',
                  'card',
                ] as PaymentMethod[]
              ).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPaymentMethod(pm)}
                  className={`rounded-xl border p-3 text-left text-xs font-semibold transition-colors ${
                    paymentMethod === pm
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {formatPaymentMethod(pm)}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={promoCodeInput}
                onChange={(e) => setPromoCodeInput(e.target.value)}
                placeholder="Enter promo code (e.g. HOMECARE, SUMMERAC, EXPIRED2025, MAXEDOUT)"
                className="h-10 flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-slate-50 px-3 font-mono text-xs uppercase dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={() => void handleValidatePromo()}
                className="h-10 rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600"
              >
                Apply Promo
              </button>
            </div>
            {promoError && <p className="text-xs font-medium text-red-600">{promoError}</p>}
            {appliedPromo && (
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Promo {appliedPromo.code} active: saving {formatPkr(appliedPromo.discountPkr)}
              </p>
            )}
            <p className="text-[11px] text-slate-500">
              Sample active codes: {promotions.filter((p) => p.status === 'active').slice(0, 4).map((p) => p.code).join(', ')}
            </p>
          </section>
        </div>

        {/* Right Cost Breakdown & Submit */}
        <div className="lg:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Transparent PKR Estimate
            </h2>

            {selectedService && (
              <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{selectedService.name}</p>
                <p className="text-xs text-slate-500">
                  {locality}, {activeCity?.name} · Qty {quantity}
                </p>
              </div>
            )}

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Fixed Labor Charge</span>
                <span className="font-mono font-semibold">{formatPkr(pricing.labor)}</span>
              </div>
              {pricing.inspection > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Inspection Fee</span>
                  <span className="font-mono font-semibold">{formatPkr(pricing.inspection)}</span>
                </div>
              )}
              {pricing.materials > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Standard Consumables</span>
                  <span className="font-mono font-semibold">{formatPkr(pricing.materials)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Platform Safety & Warranty Fee</span>
                <span className="font-mono font-semibold">{formatPkr(pricing.platformFee)}</span>
              </div>
              {pricing.areaSurcharge > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Area Distance Surcharge</span>
                  <span className="font-mono font-semibold">{formatPkr(pricing.areaSurcharge)}</span>
                </div>
              )}
              {pricing.emergencyFee > 0 && (
                <div className="flex justify-between text-amber-700 dark:text-amber-400">
                  <span>Emergency Dispatch</span>
                  <span className="font-mono font-semibold">{formatPkr(pricing.emergencyFee)}</span>
                </div>
              )}
              {pricing.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Promo Discount</span>
                  <span className="font-mono font-semibold">-{formatPkr(pricing.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900 dark:border-slate-700 dark:text-white">
                <span>Estimated Total</span>
                <span className="font-mono">{formatPkr(pricing.total)}</span>
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I understand extra spare parts require my written approval via Change-Order and work starts only after I share my 4-digit Start OTP.
              </span>
            </label>

            {submitError && (
              <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
                {submitError}
              </div>
            )}

            {!user ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => void loginDemoAccount('customer@homegrid.example')}
                  className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Quick Demo Customer Sign-In (Amina Tariq)
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Or Sign In / Create New Account
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting || coverageBlocked}
                className="w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {submitting ? 'Confirming Booking...' : 'Confirm & Generate Start OTP →'}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

interface SanitizedBooking extends Booking {
  demoStartOtp?: string;
  demoCompletionOtp?: string;
  otpAttemptsRemaining?: number;
  otpLocked?: boolean;
}

export function BookingDetailTrackerPage({ bookingRef }: { bookingRef?: string }) {
  const { user, apiFetch, navigate, pushToast, setAuthModalOpen, workers } = useHomeGrid();

  const [booking, setBooking] = useState<SanitizedBooking | null>(null);
  const [worker, setWorker] = useState<WorkerProfile | null>(null);
  const [invoice, setInvoice] = useState<DigitalInvoice | null>(null);
  const [thread, setThread] = useState<MessageThread | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [otpInput, setOtpInput] = useState('');
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState<DigitalInvoice | null>(null);

  const [chatText, setChatText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [warrantyDesc, setWarrantyDesc] = useState('');
  const [quoteReason, setQuoteReason] = useState('Additional spare part required after inspection');
  const [quoteItemName, setQuoteItemName] = useState('Heavy-duty Replacement Part');
  const [quoteItemType, setQuoteItemType] = useState<'material' | 'labor'>('material');
  const [quoteItemPrice, setQuoteItemPrice] = useState(950);
  const [simMethod, setSimMethod] = useState<PaymentMethod>('jazzcash');
  const [simStatusMsg, setSimStatusMsg] = useState<string | null>(null);

  const refKey = bookingRef || 'HG-DEMO-OTP1';

  const loadBooking = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const res = await apiFetch<{
      booking?: SanitizedBooking;
      worker?: WorkerProfile | null;
      invoice?: DigitalInvoice | null;
      thread?: MessageThread | null;
      error?: string;
    }>(`/api/bookings/${encodeURIComponent(refKey)}`);

    setLoading(false);
    if (!res.ok || !res.data.booking) {
      setError(res.data.error || 'Unable to load booking details.');
      return;
    }
    setBooking(res.data.booking);
    setWorker(res.data.worker ?? null);
    setInvoice(res.data.invoice ?? null);
    setThread(res.data.thread ?? null);
    setSimMethod(res.data.booking.paymentMethod);
  }, [apiFetch, refKey, user]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-4">
        <Lock className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Sign In Required to Track Booking {refKey}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          For household privacy and Dual-OTP security, booking trackers and OTP codes are strictly restricted to the authenticated customer, assigned technician, or HomeGrid support staff.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          Sign In / Switch Demo Role
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">
        Loading booking {refKey}...
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-red-300 bg-red-50 p-6 text-center dark:border-red-800 dark:bg-red-950/40">
          <ShieldAlert className="mx-auto h-8 w-8 text-red-600" />
          <h2 className="mt-2 font-display text-lg font-bold text-red-900 dark:text-red-200">
            Access Blocked or Booking Not Found
          </h2>
          <p className="mt-1 text-sm text-red-800 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="mt-4 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  const isCustomer = user.linkedCustomerId === booking.customerId;
  const isAssignedWorker = user.role === 'worker' && user.linkedWorkerId === booking.workerId;
  const isStaff = ['admin', 'support_agent', 'finance_manager'].includes(user.role);

  const handleTransition = async (nextStatus: string, note?: string, evidenceLabel?: string) => {
    const res = await apiFetch<{ booking?: SanitizedBooking; error?: string }>(
      `/api/bookings/${encodeURIComponent(booking.reference)}/transition`,
      {
        method: 'POST',
        body: JSON.stringify({ nextStatus, note, evidenceLabel }),
      }
    );
    if (!res.ok || !res.data.booking) {
      pushToast('error', res.data.error || 'Status update failed.');
      return;
    }
    setBooking(res.data.booking);
    pushToast('success', `Booking updated to ${formatBookingStatus(res.data.booking.status)}`);
  };

  const handleVerifyOtp = async (kind: 'arrival' | 'completion') => {
    setOtpMessage(null);
    const res = await apiFetch<{ ok?: boolean; message?: string; error?: string; booking?: SanitizedBooking }>(
      `/api/bookings/${encodeURIComponent(booking.reference)}/verify-otp`,
      {
        method: 'POST',
        body: JSON.stringify({ kind, otp: otpInput }),
      }
    );
    if (!res.ok) {
      setOtpMessage(res.data.error || 'OTP check failed.');
      await loadBooking();
      return;
    }
    setOtpInput('');
    setOtpMessage(res.data.message || 'OTP verified!');
    pushToast('success', res.data.message || 'OTP verified!');
    await loadBooking();
  };

  const handleQuotationDecision = async (decision: 'approved' | 'rejected') => {
    const res = await apiFetch<{ booking?: SanitizedBooking; error?: string }>(
      `/api/bookings/${encodeURIComponent(booking.reference)}/quotation/respond`,
      {
        method: 'POST',
        body: JSON.stringify({ decision }),
      }
    );
    if (!res.ok) {
      pushToast('error', res.data.error || 'Failed to update quotation.');
      return;
    }
    pushToast('success', decision === 'approved' ? 'Change-order approved.' : 'Unauthorized extra charge rejected.');
    await loadBooking();
  };

  const handleSubmitWorkerQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ booking?: SanitizedBooking; error?: string }>(
      `/api/bookings/${encodeURIComponent(booking.reference)}/quotation`,
      {
        method: 'POST',
        body: JSON.stringify({
          reason: quoteReason,
          items: [
            {
              description: quoteItemName,
              type: quoteItemType,
              quantity: 1,
              unitPricePkr: Number(quoteItemPrice),
            },
          ],
        }),
      }
    );
    if (!res.ok) {
      pushToast('error', res.data.error || 'Failed to submit quotation.');
      return;
    }
    pushToast('success', 'Itemized change-order sent to customer for approval.');
    await loadBooking();
  };

  const handleSimulatePayment = async (outcome: 'success' | 'failure' | 'timeout' | 'refund') => {
    setSimStatusMsg(null);
    const res = await apiFetch<{
      ok?: boolean;
      message?: string;
      error?: string;
      booking?: SanitizedBooking;
      invoice?: DigitalInvoice | null;
    }>('/api/payments/simulate', {
      method: 'POST',
      body: JSON.stringify({
        bookingRef: booking.reference,
        method: simMethod,
        outcome,
      }),
    });
    if (res.data.booking) setBooking(res.data.booking);
    if (res.data.invoice) setInvoice(res.data.invoice);
    setSimStatusMsg(res.data.message || res.data.error || 'Payment simulated.');
    pushToast(res.ok ? 'success' : 'error', res.data.message || res.data.error || 'Payment status updated');
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const res = await apiFetch<{ thread?: MessageThread }>(`/api/bookings/${encodeURIComponent(booking.reference)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text: chatText.trim(), language: 'en' }),
    });
    if (res.ok && res.data.thread) {
      setThread(res.data.thread);
      setChatText('');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ error?: string }>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({ bookingId: booking.id, overallRating: reviewRating, comment: reviewComment }),
    });
    if (!res.ok) {
      pushToast('error', res.data.error || 'Could not submit review.');
      return;
    }
    pushToast('success', 'Verified review published!');
    await loadBooking();
  };

  const handleSubmitWarranty = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ error?: string }>('/api/warranties', {
      method: 'POST',
      body: JSON.stringify({
        bookingRef: booking.reference,
        issueCategory: 'Workmanship follow-up',
        description: warrantyDesc,
      }),
    });
    if (!res.ok) {
      pushToast('error', res.data.error || 'Could not submit warranty claim.');
      return;
    }
    pushToast('success', 'Warranty claim filed with HomeGrid Protect.');
    setWarrantyDesc('');
    await loadBooking();
  };

  const stages = [
    { key: 'confirmed', label: 'Confirmed', done: true },
    {
      key: 'arrival',
      label: 'Arrived / Start OTP',
      done: booking.arrivalOtpVerified || ['work_in_progress', 'completion_verification_pending', 'completed', 'payment_settled', 'warranty_active'].includes(booking.status),
    },
    {
      key: 'work',
      label: 'Work In Progress',
      done: ['completion_verification_pending', 'completed', 'payment_settled', 'warranty_active'].includes(booking.status),
    },
    {
      key: 'completion',
      label: 'Completion OTP',
      done: booking.completionOtpVerified || ['completed', 'payment_settled', 'warranty_active'].includes(booking.status),
    },
    {
      key: 'settled',
      label: 'Paid & Warranty',
      done: ['payment_settled', 'warranty_active'].includes(booking.status),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{booking.reference}</span>
            <span>·</span>
            <span className="font-semibold text-slate-900 dark:text-white">{formatBookingStatus(booking.status)}</span>
            <span>·</span>
            <span className="text-slate-500">
              {booking.scheduledDate} ({booking.scheduledSlot})
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {booking.serviceName}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {booking.addressText}, {booking.locality}, {booking.city} (Landmark: {booking.landmark})
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadBooking()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          {invoice && (
            <button
              type="button"
              onClick={() => setShowInvoiceModal(invoice)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>View / Print Demo Invoice</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Stepper */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {stages.map((st, idx) => (
            <div
              key={st.key}
              className={`rounded-xl border p-3 text-xs ${
                st.done
                  ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold">0{idx + 1}</span>
                <CheckCircle2 className={`h-4 w-4 ${st.done ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-700'}`} />
              </div>
              <p className="mt-1.5 font-semibold">{st.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Operations Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Customer OTP Display Card (Workers NEVER see this) */}
          {(isCustomer || user.role === 'admin') && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50/70 p-5 dark:border-emerald-800 dark:bg-emerald-950/30">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                <KeyRound className="h-4 w-4" />
                <span>Customer-Only Dual-OTP Vault (Demo Simulation Only)</span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-200 bg-white p-4 dark:border-emerald-900 dark:bg-slate-900">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    1. Start OTP (Share at Arrival)
                  </p>
                  {booking.arrivalOtpVerified ? (
                    <p className="mt-2 font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      ✓ Verified at Arrival
                    </p>
                  ) : (
                    <p className="mt-1 font-mono text-3xl font-extrabold tracking-widest text-slate-900 dark:text-white">
                      {booking.demoStartOtp ?? '----'}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-emerald-200 bg-white p-4 dark:border-emerald-900 dark:bg-slate-900">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    2. Completion OTP (Share After Inspection)
                  </p>
                  {booking.completionOtpVerified ? (
                    <p className="mt-2 font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      ✓ Completion Confirmed
                    </p>
                  ) : booking.status === 'completion_verification_pending' ? (
                    <p className="mt-1 font-mono text-3xl font-extrabold tracking-widest text-amber-600 dark:text-amber-400">
                      {booking.demoCompletionOtp ?? '----'}
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      Reveals automatically once technician finishes work & uploads completion photo.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Worker Actions & OTP Entry (Customer OTPs are strictly hidden on backend) */}
          {(isAssignedWorker || isStaff) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Technician Field Controls
                </h2>
                <span className="font-mono text-xs text-slate-500">
                  Attempts left: {booking.otpAttemptsRemaining ?? 5}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {booking.status === 'awaiting_worker_acceptance' && (
                  <button
                    type="button"
                    onClick={() => void handleTransition('confirmed', 'Accepted by technician')}
                    className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    Accept Job
                  </button>
                )}
                {booking.status === 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => void handleTransition('worker_en_route', 'On the way to customer locality')}
                    className="rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    Mark En Route
                  </button>
                )}
                {booking.status === 'worker_en_route' && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleTransition(
                        'arrival_verification_pending',
                        'Arrived at customer door',
                        'Before-work arrival photo logged'
                      )
                    }
                    className="rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
                  >
                    Mark Arrived & Request Start OTP
                  </button>
                )}
                {booking.status === 'work_in_progress' && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleTransition(
                        'completion_verification_pending',
                        'Work finished & tested',
                        'After-work test readings & photo uploaded'
                      )
                    }
                    className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    Upload Completion Photo & Request Completion OTP
                  </button>
                )}
              </div>

              {/* Start or Completion OTP Entry */}
              {(!booking.arrivalOtpVerified || booking.status === 'completion_verification_pending') && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {!booking.arrivalOtpVerified
                      ? 'Enter Customer 4-Digit Start OTP to Begin Work'
                      : 'Enter Customer 4-Digit Completion OTP After Customer Inspection'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    For security, customer OTPs are never displayed on worker accounts. Ask the customer at the property.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="4-digit OTP"
                      className="h-10 w-36 rounded-lg border border-slate-300 bg-white px-3 font-mono text-base font-bold tracking-widest dark:border-slate-600 dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      disabled={booking.otpLocked}
                      onClick={() =>
                        void handleVerifyOtp(!booking.arrivalOtpVerified ? 'arrival' : 'completion')
                      }
                      className="h-10 rounded-lg bg-[#0F172A] px-4 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-emerald-600"
                    >
                      Verify OTP
                    </button>
                  </div>
                  {otpMessage && <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-400">{otpMessage}</p>}
                </div>
              )}

              {/* Submit Additional Change-Order Quotation */}
              {booking.status === 'work_in_progress' && !booking.quotation && (
                <form
                  onSubmit={handleSubmitWorkerQuote}
                  className="rounded-xl border border-slate-200 p-4 space-y-3 dark:border-slate-700"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Submit Itemized Change-Order Quotation (If Extra Parts Needed)
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={quoteItemName}
                      onChange={(e) => setQuoteItemName(e.target.value)}
                      placeholder="Part / labor description"
                      className="h-9 rounded-lg border border-slate-300 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <select
                      value={quoteItemType}
                      onChange={(e) => setQuoteItemType(e.target.value as 'material' | 'labor')}
                      className="h-9 rounded-lg border border-slate-300 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="material">Material (0% Commission)</option>
                      <option value="labor">Extra Labor (15% Commission)</option>
                    </select>
                    <input
                      type="number"
                      min={100}
                      value={quoteItemPrice}
                      onChange={(e) => setQuoteItemPrice(Number(e.target.value))}
                      className="h-9 rounded-lg border border-slate-300 px-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <input
                    type="text"
                    value={quoteReason}
                    onChange={(e) => setQuoteReason(e.target.value)}
                    placeholder="Reason found during inspection"
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800"
                  >
                    Send Change-Order to Customer
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Quotation Change-Order Approval Card */}
          {booking.quotation && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-5 space-y-3 dark:border-amber-700 dark:bg-amber-950/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Additional Change-Order Quotation
                </h2>
                <span className="font-mono text-xs font-bold uppercase text-amber-800 dark:text-amber-300">
                  {booking.quotation.status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">{booking.quotation.reason}</p>
              <div className="overflow-x-auto rounded-lg border border-amber-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      <th className="px-3 py-2">Item</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {booking.quotation.items.map((it) => (
                      <tr key={it.id}>
                        <td className="px-3 py-2 font-medium">{it.description}</td>
                        <td className="px-3 py-2 capitalize text-slate-500">{it.type}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold">{formatPkr(it.totalPkr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {booking.quotation.status === 'awaiting_customer_approval' && (isCustomer || user.role === 'admin') && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleQuotationDecision('approved')}
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    Approve Additional {formatPkr(booking.quotation.totalAdditionalPkr)}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQuotationDecision('rejected')}
                    className="rounded-lg border border-red-400 bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50 dark:bg-slate-900 dark:text-red-300"
                  >
                    Reject Extra Charge (Protect Original Quote)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Sandbox Payment Simulator (for Completed / Payment Failed bookings) */}
          {['completed', 'payment_settled', 'warranty_active'].includes(booking.status) &&
            (isCustomer || isStaff) && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      Sandbox Payment Settlement Simulator
                    </h2>
                    <p className="text-xs text-slate-500">
                      Current Status: <strong className="uppercase">{booking.paymentStatus}</strong> · Total:{' '}
                      <span className="font-mono font-bold">{formatPkr(booking.pricing.totalPayablePkr)}</span>
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-400">
                    DEMO SANDBOX GATEWAY
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select
                    value={simMethod}
                    onChange={(e) => setSimMethod(e.target.value as PaymentMethod)}
                    className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="jazzcash">JazzCash Mobile Wallet (Sandbox)</option>
                    <option value="easypaisa">Easypaisa Mobile Wallet (Sandbox)</option>
                    <option value="raast">Raast Instant Transfer (Sandbox)</option>
                    <option value="cash_on_completion">Cash on Completion (Verified Receipt)</option>
                    <option value="card">Debit / Credit Card (Sandbox)</option>
                  </select>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSimulatePayment('success')}
                      className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      Simulate Success
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSimulatePayment('failure')}
                      className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300"
                    >
                      Simulate Failure
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSimulatePayment('timeout')}
                      className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                    >
                      Timeout
                    </button>
                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => void handleSimulatePayment('refund')}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                      >
                        Simulated Refund
                      </button>
                    )}
                  </div>
                </div>
                {simStatusMsg && <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{simStatusMsg}</p>}
              </div>
            )}

          {/* Review & Warranty Forms when Completed */}
          {booking.reviewEligible && !booking.reviewId && isCustomer && (
            <form
              onSubmit={handleSubmitReview}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Rate Your HomeGrid Professional
              </h2>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      reviewRating >= star ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                    }`}
                  >
                    ★ {star}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share punctuality, cleanliness, and repair quality..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white dark:bg-emerald-600"
              >
                Publish Verified Review
              </button>
            </form>
          )}

          {booking.warrantyEligible && !booking.warrantyClaimId && isCustomer && (
            <form
              onSubmit={handleSubmitWarranty}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Active Workmanship Warranty (Valid till {booking.warrantyExpiresAt})
              </h2>
              <textarea
                rows={2}
                required
                value={warrantyDesc}
                onChange={(e) => setWarrantyDesc(e.target.value)}
                placeholder="Issue returned? Describe the recurring issue to request free rework..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                className="rounded-lg border border-emerald-600 px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400"
              >
                Submit Warranty Claim
              </button>
            </form>
          )}

          {/* Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Audit & Status Timeline</h2>
            <div className="mt-3 space-y-2.5">
              {booking.timeline.map((ev, idx) => (
                <div key={`${ev.timestamp}-${idx}`} className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2 text-xs last:border-0 dark:border-slate-800">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{ev.label}</p>
                    {ev.note && <p className="text-slate-500">{ev.note}</p>}
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                    {ev.actor} · {ev.timestamp.slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Assigned Pro ID Card, PKR Breakdown & Chat */}
        <div className="lg:col-span-4 space-y-6">
          {worker && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Assigned HomeGrid Verified Pro
              </p>
              <div className="flex items-center gap-3">
                <SafeServiceImage src={worker.avatarUrl} alt={worker.publicName} className="h-14 w-14 rounded-xl object-cover" />
                <div>
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">{worker.publicName}</p>
                  <p className="text-xs text-slate-500">{worker.tradeTitle}</p>
                  <p className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                    {worker.publicCode} · ★ {worker.rating}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('worker-profile', worker.id)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
              >
                View Public Pro ID & Portfolio
              </button>
            </div>
          )}

          {/* Support Reassignment Control for Staff */}
          {isStaff && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-bold text-slate-900 dark:text-white">Support Dispatch: Reassign Pro</p>
              <select
                defaultValue=""
                onChange={(e) => {
                  const wid = e.target.value;
                  if (!wid) return;
                  void apiFetch(`/api/bookings/${encodeURIComponent(booking.reference)}/transition`, {
                    method: 'POST',
                    body: JSON.stringify({ reassignWorkerId: wid, note: 'Reassigned by HomeGrid Support' }),
                  }).then(() => {
                    pushToast('success', 'Professional reassigned!');
                    void loadBooking();
                  });
                }}
                className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">Select approved backup Ustaad...</option>
                {workers
                  .filter((w) => w.verificationStatus === 'approved' && w.accountStatus === 'active')
                  .slice(0, 15)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.publicName} ({w.tradeTitle})
                    </option>
                  ))}
              </select>
            </div>
          )}

          {/* Pricing Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">PKR Billing Breakdown</h2>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Labor</span>
              <span className="font-mono font-semibold">{formatPkr(booking.pricing.laborPkr)}</span>
            </div>
            {booking.pricing.approvedAdditionalPkr > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>Approved Change-Order</span>
                <span className="font-mono font-semibold">{formatPkr(booking.pricing.approvedAdditionalPkr)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Platform & Area Fees</span>
              <span className="font-mono font-semibold">
                {formatPkr(booking.pricing.platformFeePkr + booking.pricing.areaSurchargePkr + booking.pricing.emergencyFeePkr)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold dark:border-slate-700">
              <span>Total Payable</span>
              <span className="font-mono">{formatPkr(booking.pricing.totalPayablePkr)}</span>
            </div>
          </div>

          {/* Bilingual Booking Chat */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-emerald-600" />
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                In-App Chat (EN / Roman Urdu)
              </h2>
            </div>
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {(thread?.messages ?? []).length === 0 ? (
                <p className="text-xs text-slate-500">No messages yet. Coordinate arrival landmark or gate details here.</p>
              ) : (
                thread?.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg p-2.5 text-xs ${
                      m.sender === 'customer'
                        ? 'bg-emerald-50 text-slate-900 dark:bg-emerald-950/40 dark:text-slate-100'
                        : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <p className="font-bold text-[11px] text-slate-500">{m.senderName}</p>
                    <p className="mt-0.5">{m.text}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Type message..."
                className="h-9 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                className="h-9 rounded-lg bg-[#0F172A] px-3 text-xs font-semibold text-white dark:bg-emerald-600"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>

      <InvoiceModal invoice={showInvoiceModal} onClose={() => setShowInvoiceModal(null)} />
    </div>
  );
}
