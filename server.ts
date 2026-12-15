import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  attachOptionalAuth,
  hashPasswordScrypt,
  requireAuth,
  requireRole,
  signAuthToken,
  verifyPasswordScrypt,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { runHomeGridAssist } from './server/gemini.ts';
import { runHomeGridAssist as runOfflineHomeGridAssist } from './src/data/localAssist.ts';
import { store } from './server/store.ts';
import type { Booking, BookingStatus, PaymentMethod, ServiceItem, UserRole, VerificationStatus } from './src/types/homegrid.ts';

dotenv.config();

function resolvePort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  const cliPortRaw = portFlagIdx !== -1 ? process.argv[portFlagIdx + 1] : undefined;
  const raw = cliPortRaw ?? process.env.PORT ?? '3000';
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid server port "${raw}". Expected an integer between 1 and 65535.`);
  }
  return parsed;
}

function resolveHost(): string {
  const hostFlagIdx = process.argv.indexOf('--host');
  const cliHost = hostFlagIdx !== -1 ? process.argv[hostFlagIdx + 1] : undefined;
  return cliHost && !cliHost.startsWith('-') ? cliHost : '0.0.0.0';
}

function shouldDisableHmr(): boolean {
  if (process.env.HOMEGRID_ENABLE_HMR === 'true') {
    return false;
  }
  if (process.env.DISABLE_HMR === 'true' || process.env.HOMEGRID_DISABLE_HMR === 'true') {
    return true;
  }
  const appUrl = process.env.APP_URL;
  if (appUrl && appUrl !== 'MY_APP_URL') {
    return true;
  }
  if (process.env.K_SERVICE || process.env.CLOUD_RUN_JOB) {
    return true;
  }
  return false;
}

const PORT = resolvePort();
const HOST = resolveHost();
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const DEMO_MODE = process.env.HOMEGRID_DEMO_MODE !== 'false' && process.env.DEMO_MODE !== 'false';

function sanitizeBookingForUser(booking: Booking, req: AuthenticatedRequest) {
  const user = req.user;
  const isStaff = user && ['admin', 'support_agent', 'finance_manager', 'verification_officer'].includes(user.role);
  const isCustomerOwner = user && booking.customerId === user.linkedCustomerId;
  const secret = store.db.otpSecrets[booking.id];

  // Workers MUST NEVER receive customer Start or Completion OTPs!
  const canSeeOtps = Boolean(isCustomerOwner || (user?.role === 'admin'));

  return {
    ...booking,
    demoStartOtp: canSeeOtps && !booking.arrivalOtpVerified && secret ? secret.startOtp : undefined,
    demoCompletionOtp:
      canSeeOtps && booking.arrivalOtpVerified && !booking.completionOtpVerified && booking.status === 'completion_verification_pending' && secret
        ? secret.completionOtp
        : undefined,
    otpAttemptsRemaining: secret ? Math.max(0, 5 - secret.attempts) : 5,
    otpLocked: secret?.locked ?? false,
    _authorizedViewer: Boolean(isStaff || isCustomerOwner || (user && booking.workerId === user.linkedWorkerId)),
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));
  app.use(attachOptionalAuth);

  // ================= PUBLIC DISCOVERY & CATALOG =================
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      ok: true,
      application: 'HomeGrid',
      mode: DEMO_MODE ? 'demo' : 'production',
      demoMode: DEMO_MODE,
      hmrDisabled: shouldDisableHmr(),
      serviceCount: store.db.services.length,
    });
  });

  app.get('/api/ready', (_req, res) => {
    const db = store.db;
    const ready =
      Array.isArray(db.services) &&
      db.services.length > 0 &&
      Array.isArray(db.categories) &&
      db.categories.length > 0 &&
      Array.isArray(db.cities) &&
      db.cities.length > 0;
    if (!ready) {
      res.status(503).json({ ready: false, error: 'HomeGrid catalog not initialized.' });
      return;
    }
    res.json({
      ready: true,
      application: 'HomeGrid',
      mode: DEMO_MODE ? 'demo' : 'production',
      counts: {
        categories: db.categories.length,
        services: db.services.length,
        workers: db.workers.length,
      },
    });
  });

  app.get('/api/bootstrap', (_req, res) => {
    const db = store.db;
    const totalBookings = db.bookings.length;
    const completedBookings = db.bookings.filter((b) => ['completed', 'payment_settled', 'warranty_active'].includes(b.status)).length;

    res.json({
      demoMode: DEMO_MODE,
      settings: db.settings,
      cities: db.cities,
      categories: db.categories,
      services: db.services,
      workers: db.workers.map((w) => ({
        ...w,
        // Public worker profile contains NO private CNIC, police certificate files, or residential street address
      })),
      promotions: db.promotions.map((p) => ({ ...p })),
      demoAccounts: DEMO_MODE
        ? db.demoAccounts.map(({ demoPassword: _pw, ...safe }) => ({ ...safe, hasDemoQuickLogin: true }))
        : [],
      scenarios: DEMO_MODE ? db.scenarios : [],
      publicReviews: db.reviews.slice(0, 40),
      statsSummary: {
        categoriesCount: db.categories.length,
        servicesCount: db.services.length,
        approvedWorkersCount: db.workers.filter((w) => w.verificationStatus === 'approved').length,
        completedBookingsCount: completedBookings,
        totalBookingsCount: totalBookings,
      },
    });
  });

  app.get('/api/services/:id', (req, res) => {
    const service = store.db.services.find((s) => s.id === req.params.id);
    if (!service) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    const eligibleWorkers = store.db.workers.filter(
      (w) => w.verificationStatus === 'approved' && w.accountStatus === 'active' && w.primaryCategoryId === service.categoryId
    );
    const reviews = store.db.reviews.filter((r) => r.serviceId === service.id && r.moderationStatus === 'published').slice(0, 12);
    const related = store.db.services.filter((s) => service.relatedServiceIds.includes(s.id));
    res.json({ service, eligibleWorkers, reviews, related });
  });

  app.get('/api/workers/:id', (req, res) => {
    const worker = store.db.workers.find((w) => w.id === req.params.id);
    if (!worker) {
      res.status(404).json({ error: 'Professional profile not found' });
      return;
    }
    const reviews = store.db.reviews.filter((r) => r.workerId === worker.id && r.moderationStatus === 'published').slice(0, 20);
    const services = store.db.services.filter((s) => worker.serviceIdsOffered.includes(s.id));
    res.json({ worker, reviews, services });
  });

  // ================= AUTHENTICATION & DEMO ROLE SWITCH =================
  app.post('/api/auth/demo-login', (req, res) => {
    if (!DEMO_MODE) {
      res.status(403).json({ error: 'Demo login is disabled in production mode.' });
      return;
    }
    const { email } = req.body as { email?: string };
    const acc = store.db.demoAccounts.find((a) => a.email.toLowerCase() === String(email ?? '').toLowerCase());
    if (!acc) {
      res.status(404).json({ error: 'Demo account not found.' });
      return;
    }
    const token = signAuthToken({
      id: acc.id,
      name: acc.name,
      email: acc.email,
      role: acc.role,
      linkedCustomerId: acc.linkedCustomerId,
      linkedWorkerId: acc.linkedWorkerId,
      linkedBusinessId: acc.linkedBusinessId,
      isDemoAccount: true,
    });
    res.json({
      token,
      user: {
        id: acc.id,
        name: acc.name,
        email: acc.email,
        role: acc.role,
        roleLabel: acc.roleLabel,
        linkedCustomerId: acc.linkedCustomerId,
        linkedWorkerId: acc.linkedWorkerId,
        linkedBusinessId: acc.linkedBusinessId,
        isDemoAccount: true,
      },
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role, phone, city, locality } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      role?: 'customer' | 'worker';
      phone?: string;
      city?: string;
      locality?: string;
    };
    if (!name || !email || !password || password.length < 6) {
      res.status(400).json({ error: 'Name, valid email, and password (min 6 characters) are required.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const exists =
      store.db.demoAccounts.some((a) => a.email === cleanEmail) ||
      store.credentials.some((c) => c.email === cleanEmail);
    if (exists) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const chosenRole: UserRole = role === 'worker' ? 'worker' : 'customer';
    const userId = `USR-${Date.now()}`;
    let linkedCustomerId: string | undefined;
    let linkedWorkerId: string | undefined;

    if (chosenRole === 'customer') {
      linkedCustomerId = `CUS-${String(store.db.customers.length + 1).padStart(3, '0')}`;
      store.db.customers.unshift({
        id: linkedCustomerId,
        name: name.trim(),
        email: cleanEmail,
        maskedPhone: phone ? `${phone.slice(0, 5)}-XXXX${phone.slice(-3)}` : '+92 300-XXXX000',
        preferredLanguage: 'en',
        registeredAt: new Date().toISOString().slice(0, 10),
        addresses: [
          {
            id: `ADDR-${linkedCustomerId}-1`,
            label: 'Home',
            city: city || 'Multan',
            locality: locality || 'Bosan Road',
            streetDetails: 'Added during registration',
            landmark: locality || 'Bosan Road',
            isDefault: true,
          },
        ],
        favoriteWorkerIds: [],
        savedServiceIds: [],
        preferredPayment: 'cash_on_completion',
        referralCode: `HG-REF-${Math.floor(2000 + Math.random() * 7999)}`,
        loyaltyPoints: 0,
      });
    } else {
      linkedWorkerId = `WRK-${String(store.db.workers.length + 1).padStart(3, '0')}`;
      store.db.workers.unshift({
        id: linkedWorkerId,
        publicCode: `HG-PRO-${101 + store.db.workers.length}`,
        fullName: name.trim(),
        publicName: name.trim(),
        gender: 'male',
        primaryCategoryId: 'cat-electrical',
        tradeTitle: 'Applicant Technician (Pending Verification)',
        specializations: ['Pending Skills Assessment'],
        yearsExperience: 2,
        bio: 'Newly registered HomeGrid Pro applicant undergoing identity, background, and competency checks.',
        certifications: ['Application Submitted'],
        languages: ['Urdu'],
        cityId: 'city-multan',
        coverageZones: [locality || 'Bosan Road'],
        operationalHub: `${locality || 'Bosan Road'}, ${city || 'Multan'}`,
        availableToday: false,
        weeklySchedule: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        completedJobs: 0,
        cancelledJobs: 0,
        rating: 0,
        reviewCount: 0,
        onTimePct: 100,
        acceptancePct: 100,
        repeatCustomerPct: 0,
        verificationStatus: 'application_submitted',
        badges: { identityDemoVerified: false, policeCheckReviewed: false, addressDemoVerified: false, skillsAssessed: false },
        accountStatus: 'pending',
        joiningDate: new Date().toISOString().slice(0, 10),
        avatarUrl: '/src/assets/images/hero_pakistani_technician_1797292659738.jpg',
        serviceIdsOffered: ['HG-EL-001', 'HG-EL-002'],
        portfolio: [],
      });
    }

    store.credentials.push({
      id: userId,
      name: name.trim(),
      email: cleanEmail,
      role: chosenRole,
      passwordHash: hashPasswordScrypt(password),
      linkedCustomerId,
      linkedWorkerId,
    });
    store.save();

    const token = signAuthToken({
      id: userId,
      name: name.trim(),
      email: cleanEmail,
      role: chosenRole,
      linkedCustomerId,
      linkedWorkerId,
      isDemoAccount: false,
    });

    res.status(201).json({
      token,
      user: {
        id: userId,
        name: name.trim(),
        email: cleanEmail,
        role: chosenRole,
        roleLabel: chosenRole === 'worker' ? 'Worker Applicant' : 'Customer',
        linkedCustomerId,
        linkedWorkerId,
        isDemoAccount: false,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    const cleanPass = String(password ?? '');

    if (DEMO_MODE) {
      const demo = store.db.demoAccounts.find((a) => a.email === cleanEmail && a.demoPassword === cleanPass);
      if (demo) {
        const token = signAuthToken({
          id: demo.id,
          name: demo.name,
          email: demo.email,
          role: demo.role,
          linkedCustomerId: demo.linkedCustomerId,
          linkedWorkerId: demo.linkedWorkerId,
          linkedBusinessId: demo.linkedBusinessId,
          isDemoAccount: true,
        });
        res.json({
          token,
          user: {
            id: demo.id,
            name: demo.name,
            email: demo.email,
            role: demo.role,
            roleLabel: demo.roleLabel,
            linkedCustomerId: demo.linkedCustomerId,
            linkedWorkerId: demo.linkedWorkerId,
            linkedBusinessId: demo.linkedBusinessId,
            isDemoAccount: true,
          },
        });
        return;
      }
    }

    const cred = store.credentials.find((c) => c.email === cleanEmail);
    if (!cred || !verifyPasswordScrypt(cleanPass, cred.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken({
      id: cred.id,
      name: cred.name,
      email: cred.email,
      role: cred.role,
      linkedCustomerId: cred.linkedCustomerId,
      linkedWorkerId: cred.linkedWorkerId,
      isDemoAccount: false,
    });

    res.json({
      token,
      user: {
        id: cred.id,
        name: cred.name,
        email: cred.email,
        role: cred.role,
        roleLabel: cred.role === 'worker' ? 'Worker' : 'Customer',
        linkedCustomerId: cred.linkedCustomerId,
        linkedWorkerId: cred.linkedWorkerId,
        isDemoAccount: false,
      },
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // ================= PROMO VALIDATION =================
  app.post('/api/promotions/validate', (req: AuthenticatedRequest, res) => {
    const { code, serviceId, subtotalPkr } = req.body as { code?: string; serviceId?: string; subtotalPkr?: number };
    const cleanCode = String(code ?? '').trim().toUpperCase();
    const promo = store.db.promotions.find((p) => p.code.toUpperCase() === cleanCode);
    if (!promo) {
      res.status(404).json({ valid: false, error: `Promo code "${cleanCode}" not found.` });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (promo.status !== 'active' || promo.expiryDate < today) {
      res.status(400).json({ valid: false, error: `Promo code "${promo.code}" has expired (${promo.expiryDate}).` });
      return;
    }
    if (promo.usedCount >= promo.usageLimit) {
      res.status(400).json({ valid: false, error: `Promo code "${promo.code}" has reached its usage limit.` });
      return;
    }
    const amount = Number(subtotalPkr ?? 0);
    if (amount < promo.minBookingPkr) {
      res.status(400).json({
        valid: false,
        error: `Minimum booking value of PKR ${promo.minBookingPkr.toLocaleString()} required for ${promo.code}.`,
      });
      return;
    }
    if (promo.applicableCategoryIds.length > 0 && serviceId) {
      const srv = store.db.services.find((s) => s.id === serviceId);
      if (srv && !promo.applicableCategoryIds.includes(srv.categoryId)) {
        res.status(400).json({ valid: false, error: `Promo code "${promo.code}" is not valid for this service category.` });
        return;
      }
    }
    if (promo.firstBookingOnly && req.user?.linkedCustomerId) {
      const priorBookings = store.db.bookings.filter(
        (b) => b.customerId === req.user?.linkedCustomerId && b.status !== 'cancelled'
      );
      if (priorBookings.length > 0) {
        res.status(400).json({
          valid: false,
          error: `Promo code "${promo.code}" is valid for first-time bookings only (try HOMECARE or WELCOME100).`,
        });
        return;
      }
    }

    const rawDiscount =
      promo.discountType === 'percentage' ? Math.round((amount * promo.discountValue) / 100) : promo.discountValue;
    const discountPkr = Math.min(rawDiscount, promo.maxDiscountPkr, amount);
    res.json({ valid: true, promo, discountPkr });
  });

  // ================= BOOKINGS, MATCHING, LIFECYCLE & OTP =================
  app.get('/api/bookings', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    let list: Booking[] = [];
    if (['admin', 'support_agent', 'finance_manager', 'verification_officer'].includes(user.role)) {
      list = store.db.bookings;
    } else if (user.role === 'worker') {
      list = store.db.bookings.filter((b) => b.workerId === user.linkedWorkerId);
    } else {
      list = store.db.bookings.filter((b) => b.customerId === user.linkedCustomerId);
    }
    res.json({ bookings: list.slice(0, 120).map((b) => sanitizeBookingForUser(b, req)) });
  });

  app.get('/api/bookings/:refOrId', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const booking = store.db.bookings.find(
      (b) => b.id === req.params.refOrId || b.reference === req.params.refOrId
    );
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const isStaff = ['admin', 'support_agent', 'finance_manager', 'verification_officer'].includes(user.role);
    const isCustomerOwner = booking.customerId === user.linkedCustomerId;
    const isAssignedWorker = user.role === 'worker' && booking.workerId === user.linkedWorkerId;
    if (!isStaff && !isCustomerOwner && !isAssignedWorker) {
      res.status(403).json({ error: 'Forbidden: You are not authorized to view this customer booking.' });
      return;
    }

    const thread = store.db.messageThreads.find((t) => t.bookingId === booking.id) ?? null;
    const invoice = store.db.invoices.find((inv) => inv.bookingId === booking.id) ?? null;
    const worker = booking.workerId ? store.db.workers.find((w) => w.id === booking.workerId) ?? null : null;

    res.json({
      booking: sanitizeBookingForUser(booking, req),
      worker,
      invoice,
      thread,
    });
  });

  app.post('/api/bookings', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    if (!['customer', 'business', 'admin'].includes(user.role)) {
      res.status(403).json({ error: 'Only customer or business accounts can create service bookings.' });
      return;
    }

    const {
      serviceId,
      quantity = 1,
      city,
      locality,
      addressText,
      landmark,
      scheduledDate,
      scheduledSlot,
      bookingType = 'scheduled',
      preferredWorkerId,
      paymentMethod = 'cash_on_completion',
      promoCode,
      customerInstructions = '',
      femaleProRequested = false,
      sharedWithFamilyName,
    } = req.body as Record<string, unknown>;

    const srv = store.db.services.find((s) => s.id === serviceId);
    if (!srv) {
      res.status(400).json({ error: 'Selected service not found.' });
      return;
    }
    const cityObj = store.db.cities.find((c) => c.name === city || c.id === city);
    if (!cityObj || !cityObj.operational) {
      res.status(400).json({ error: `Service coverage is not yet operationally available in ${String(city)}.` });
      return;
    }
    const locObj = cityObj.localities.find((l) => l.name === locality || l.id === locality);
    if (!locObj || !locObj.available) {
      res.status(400).json({ error: `Service coverage is paused or unavailable in ${String(locality)}.` });
      return;
    }

    const qty = Math.max(1, Math.min(10, Number(quantity) || 1));
    const laborPkr = srv.laborPricePkr * qty;
    const inspectionFeePkr = srv.inspectionFeePkr;
    const materialsPkr = srv.estimatedMaterialPkr * qty;
    const areaSurchargePkr = locObj.surchargePkr;
    const emergencyFeePkr = bookingType === 'emergency' ? store.db.settings.emergencySurchargePkr : 0;
    const platformFeePkr = store.db.settings.platformFeePkr;

    let discountPkr = 0;
    let appliedPromo: string | undefined;
    if (typeof promoCode === 'string' && promoCode.trim()) {
      const promo = store.db.promotions.find((p) => p.code.toUpperCase() === promoCode.trim().toUpperCase() && p.status === 'active');
      if (promo && laborPkr + inspectionFeePkr >= promo.minBookingPkr) {
        const raw = promo.discountType === 'percentage' ? Math.round(((laborPkr + inspectionFeePkr) * promo.discountValue) / 100) : promo.discountValue;
        discountPkr = Math.min(raw, promo.maxDiscountPkr);
        appliedPromo = promo.code;
        promo.usedCount += 1;
      }
    }

    const totalPayablePkr = Math.max(
      0,
      laborPkr + inspectionFeePkr + materialsPkr + areaSurchargePkr + emergencyFeePkr + platformFeePkr - discountPkr
    );

    // Intelligent Worker Matching: only approved + active workers
    let matchedWorker = preferredWorkerId
      ? store.db.workers.find(
          (w) => w.id === preferredWorkerId && w.verificationStatus === 'approved' && w.accountStatus === 'active'
        )
      : undefined;

    if (!matchedWorker) {
      const candidates = store.db.workers.filter(
        (w) =>
          w.verificationStatus === 'approved' &&
          w.accountStatus === 'active' &&
          w.primaryCategoryId === srv.categoryId &&
          (!femaleProRequested || w.gender === 'female')
      );
      candidates.sort((a, b) => {
        const aZone = a.coverageZones.includes(locObj.name) ? 1 : 0;
        const bZone = b.coverageZones.includes(locObj.name) ? 1 : 0;
        if (aZone !== bZone) return bZone - aZone;
        return b.rating - a.rating;
      });
      matchedWorker = candidates[0] ?? store.db.workers.find((w) => w.verificationStatus === 'approved' && w.accountStatus === 'active');
    }

    const seq = store.db.bookings.length + 1;
    const id = `BKG-NEW-${seq}`;
    const reference = `HG-DEMO-${String(seq).padStart(4, '0')}`;
    const nowIso = new Date().toISOString();

    const booking: Booking = {
      id,
      reference,
      customerId: user.linkedCustomerId ?? user.id,
      customerName: user.name,
      workerId: matchedWorker ? matchedWorker.id : null,
      workerName: matchedWorker ? matchedWorker.publicName : null,
      serviceId: srv.id,
      serviceName: srv.name,
      categoryId: srv.categoryId,
      quantity: qty,
      city: cityObj.name,
      locality: locObj.name,
      addressText: String(addressText || `${locObj.name}, ${cityObj.name}`),
      landmark: String(landmark || locObj.popularLandmarks[0] || locObj.name),
      scheduledDate: String(scheduledDate || new Date().toISOString().slice(0, 10)),
      scheduledSlot: String(scheduledSlot || srv.availableSlots[0]),
      estimatedDurationMin: srv.estimatedDurationMin * qty,
      bookingType: (bookingType as Booking['bookingType']) || 'scheduled',
      pricing: {
        laborPkr,
        inspectionFeePkr,
        materialsPkr,
        approvedAdditionalPkr: 0,
        areaSurchargePkr,
        emergencyFeePkr,
        platformFeePkr,
        discountPkr,
        promoCode: appliedPromo,
        totalPayablePkr,
      },
      paymentMethod: (paymentMethod as PaymentMethod) || 'cash_on_completion',
      paymentStatus: 'pending',
      status: matchedWorker ? 'awaiting_worker_acceptance' : 'pending',
      timeline: [
        { status: 'pending', label: 'Booking Requested', timestamp: nowIso, actor: user.name },
        ...(matchedWorker
          ? [
              {
                status: 'awaiting_worker_acceptance' as BookingStatus,
                label: `Matched to ${matchedWorker.publicName} (Awaiting Acceptance)`,
                timestamp: nowIso,
                actor: 'HomeGrid Dispatch',
              },
            ]
          : []),
      ],
      arrivalOtpVerified: false,
      completionOtpVerified: false,
      hasArrivalOtpPending: false,
      hasCompletionOtpPending: false,
      customerInstructions: String(customerInstructions),
      reviewEligible: false,
      warrantyEligible: false,
      femaleProRequested: Boolean(femaleProRequested),
      sharedWithFamilyName: sharedWithFamilyName ? String(sharedWithFamilyName) : undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const startOtp = String(crypto.randomInt(1000, 9999));
    const completionOtp = String(crypto.randomInt(1000, 9999));
    store.db.otpSecrets[id] = {
      startOtp,
      completionOtp,
      attempts: 0,
      locked: false,
      expiresAt: Date.now() + 1000 * 60 * 60 * 24,
    };

    store.db.bookings.unshift(booking);
    store.db.notifications.unshift({
      id: `NTF-${Date.now()}`,
      userId: booking.customerId,
      roleTarget: 'customer',
      category: 'booking',
      title: 'Booking Requested',
      message: `Your booking ${reference} for ${srv.name} has been logged.`,
      linkView: 'booking-detail',
      linkRef: reference,
      read: false,
      createdAt: nowIso,
    });
    store.save();

    res.status(201).json({ booking: sanitizeBookingForUser(booking, req) });
  });

  app.post('/api/bookings/:refOrId/transition', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { nextStatus, note, evidenceLabel, reassignWorkerId, scheduledDate, scheduledSlot, decline } = req.body as {
      nextStatus?: BookingStatus;
      note?: string;
      evidenceLabel?: string;
      reassignWorkerId?: string;
      scheduledDate?: string;
      scheduledSlot?: string;
      decline?: boolean;
    };
    const booking = store.db.bookings.find(
      (b) => b.id === req.params.refOrId || b.reference === req.params.refOrId
    );
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }

    const isStaff = ['admin', 'support_agent'].includes(user.role);
    const isOwner = booking.customerId === user.linkedCustomerId;
    const isWorker = user.role === 'worker' && booking.workerId === user.linkedWorkerId;
    if (!isStaff && !isOwner && !isWorker) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    // Reassignment by Support/Admin
    if (reassignWorkerId && isStaff) {
      const newWorker = store.db.workers.find((w) => w.id === reassignWorkerId && w.verificationStatus === 'approved');
      if (!newWorker) {
        res.status(400).json({ error: 'Selected replacement worker is not approved.' });
        return;
      }
      booking.workerId = newWorker.id;
      booking.workerName = newWorker.publicName;
      booking.status = 'confirmed';
      booking.timeline.push({
        status: 'confirmed',
        label: `Reassigned to ${newWorker.publicName} by ${user.name}`,
        timestamp: new Date().toISOString(),
        actor: user.name,
        note,
      });
      booking.updatedAt = new Date().toISOString();
      store.save();
      res.json({ booking: sanitizeBookingForUser(booking, req) });
      return;
    }

    if (decline && isWorker && booking.status === 'awaiting_worker_acceptance') {
      const prevWorkerId = booking.workerId;
      const backupWorker = store.db.workers.find(
        (w) =>
          w.id !== prevWorkerId &&
          w.verificationStatus === 'approved' &&
          w.accountStatus === 'active' &&
          w.primaryCategoryId === booking.categoryId
      );
      const nowIso = new Date().toISOString();
      if (backupWorker) {
        booking.workerId = backupWorker.id;
        booking.workerName = backupWorker.publicName;
        booking.status = 'awaiting_worker_acceptance';
        booking.timeline.push({
          status: 'awaiting_worker_acceptance',
          label: `Declined by ${user.name} · Auto-reassigned to ${backupWorker.publicName}`,
          timestamp: nowIso,
          actor: user.name,
          note: note || 'Technician unavailable for slot',
        });
      } else {
        booking.workerId = null;
        booking.workerName = null;
        booking.status = 'pending';
        booking.timeline.push({
          status: 'pending',
          label: `Declined by ${user.name} · Awaiting Dispatch`,
          timestamp: nowIso,
          actor: user.name,
          note: note || 'Technician unavailable for slot',
        });
      }
      booking.updatedAt = nowIso;
      store.save();
      res.json({ booking: sanitizeBookingForUser(booking, req) });
      return;
    }

    if (!nextStatus) {
      res.status(400).json({ error: 'nextStatus is required.' });
      return;
    }
    if (!store.canTransition(booking.status, nextStatus)) {
      res.status(400).json({
        error: `Invalid state transition from '${booking.status}' to '${nextStatus}'.`,
      });
      return;
    }

    // Prevent skipping OTP gates
    if (nextStatus === 'work_in_progress' && !booking.arrivalOtpVerified && !isStaff) {
      res.status(400).json({ error: 'Arrival OTP verification is required before starting work.' });
      return;
    }
    if (nextStatus === 'completed' && !booking.completionOtpVerified && !isStaff) {
      res.status(400).json({ error: 'Completion OTP verification is required before completing service.' });
      return;
    }

    booking.status = nextStatus;
    if (nextStatus === 'rescheduled') {
      if (scheduledDate) booking.scheduledDate = scheduledDate;
      if (scheduledSlot) booking.scheduledSlot = scheduledSlot;
    }
    if (nextStatus === 'arrival_verification_pending' || nextStatus === 'worker_arrived') {
      booking.hasArrivalOtpPending = true;
      booking.beforePhotoLabel = evidenceLabel || booking.beforePhotoLabel || 'Pre-work arrival inspection photo logged';
    }
    if (nextStatus === 'completion_verification_pending') {
      booking.hasCompletionOtpPending = true;
      booking.afterPhotoLabel = evidenceLabel || 'Completion photo & post-work test uploaded by technician';
    }
    if (note) booking.workerNotes = note;
    booking.updatedAt = new Date().toISOString();
    booking.timeline.push({
      status: nextStatus,
      label:
        nextStatus === 'rescheduled' && (scheduledDate || scheduledSlot)
          ? `Rescheduled to ${booking.scheduledDate} (${booking.scheduledSlot})`
          : nextStatus.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      timestamp: booking.updatedAt,
      actor: user.name,
      note,
    });
    store.save();

    res.json({ booking: sanitizeBookingForUser(booking, req) });
  });

  app.post('/api/bookings/:refOrId/verify-otp', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { kind, otp } = req.body as { kind?: 'arrival' | 'completion'; otp?: string };
    const booking = store.db.bookings.find(
      (b) => b.id === req.params.refOrId || b.reference === req.params.refOrId
    );
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (user.role !== 'worker' && user.role !== 'admin') {
      res.status(403).json({ error: 'Only the assigned technician submits customer OTPs.' });
      return;
    }
    if (user.role === 'worker' && booking.workerId !== user.linkedWorkerId) {
      res.status(403).json({ error: 'Forbidden: This booking is assigned to another technician.' });
      return;
    }

    const secret = store.db.otpSecrets[booking.id];
    if (!secret) {
      res.status(400).json({ error: 'No active OTP record exists for this booking.' });
      return;
    }
    if (secret.locked) {
      res.status(429).json({
        error: 'OTP verification locked after 5 incorrect attempts. Contact HomeGrid Support or re-initialize demo scenario.',
      });
      return;
    }
    if (Date.now() > secret.expiresAt) {
      res.status(400).json({ error: 'OTP has expired. Customer must request a fresh verification code.' });
      return;
    }

    const submitted = String(otp ?? '').trim();
    if (!/^\d{4}$/.test(submitted)) {
      res.status(400).json({ error: 'Please enter a valid 4-digit OTP.' });
      return;
    }

    if (kind === 'arrival') {
      if (booking.arrivalOtpVerified) {
        res.status(400).json({ error: 'Arrival OTP already verified (replay blocked).' });
        return;
      }
      const match = crypto.timingSafeEqual(Buffer.from(submitted), Buffer.from(secret.startOtp));
      if (!match) {
        secret.attempts += 1;
        if (secret.attempts >= 5) secret.locked = true;
        store.save();
        res.status(400).json({
          error: secret.locked
            ? 'Incorrect OTP. Maximum 5 attempts reached — verification locked.'
            : `Incorrect Start OTP. ${5 - secret.attempts} attempt(s) remaining.`,
          attemptsRemaining: Math.max(0, 5 - secret.attempts),
          locked: secret.locked,
        });
        return;
      }
      secret.attempts = 0;
      booking.arrivalOtpVerified = true;
      booking.hasArrivalOtpPending = false;
      booking.status = 'work_in_progress';
      booking.updatedAt = new Date().toISOString();
      booking.timeline.push({
        status: 'work_in_progress',
        label: 'Start OTP Verified · Work In Progress',
        timestamp: booking.updatedAt,
        actor: user.name,
      });
      store.save();
      res.json({ ok: true, message: 'Start OTP verified. Work started!', booking: sanitizeBookingForUser(booking, req) });
      return;
    }

    if (kind === 'completion') {
      if (!booking.arrivalOtpVerified) {
        res.status(400).json({ error: 'Arrival OTP must be verified before Completion OTP.' });
        return;
      }
      if (booking.completionOtpVerified) {
        res.status(400).json({ error: 'Completion OTP already verified (replay blocked).' });
        return;
      }
      if (booking.status !== 'completion_verification_pending') {
        res.status(400).json({ error: 'Upload completion evidence and request completion before entering Completion OTP.' });
        return;
      }
      const match = crypto.timingSafeEqual(Buffer.from(submitted), Buffer.from(secret.completionOtp));
      if (!match) {
        secret.attempts += 1;
        if (secret.attempts >= 5) secret.locked = true;
        store.save();
        res.status(400).json({
          error: secret.locked
            ? 'Incorrect OTP. Maximum 5 attempts reached — verification locked.'
            : `Incorrect Completion OTP. ${5 - secret.attempts} attempt(s) remaining.`,
          attemptsRemaining: Math.max(0, 5 - secret.attempts),
          locked: secret.locked,
        });
        return;
      }
      secret.attempts = 0;
      booking.completionOtpVerified = true;
      booking.hasCompletionOtpPending = false;
      booking.status = 'completed';
      booking.reviewEligible = true;
      const srv = store.db.services.find((s) => s.id === booking.serviceId);
      booking.warrantyEligible = Boolean(srv && srv.warrantyDays > 0);
      if (srv && srv.warrantyDays > 0) {
        booking.warrantyExpiresAt = new Date(Date.now() + srv.warrantyDays * 86400000).toISOString().slice(0, 10);
      }
      booking.updatedAt = new Date().toISOString();
      booking.timeline.push({
        status: 'completed',
        label: 'Completion OTP Verified · Service Completed',
        timestamp: booking.updatedAt,
        actor: user.name,
      });
      store.upsertInvoiceForBooking(booking);
      store.save();
      res.json({ ok: true, message: 'Completion OTP verified! Proceed to payment settlement & invoice.', booking: sanitizeBookingForUser(booking, req) });
      return;
    }

    res.status(400).json({ error: 'Invalid OTP kind.' });
  });

  // ================= CHANGE-ORDER QUOTATIONS =================
  app.post('/api/bookings/:refOrId/quotation', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const booking = store.db.bookings.find((b) => b.id === req.params.refOrId || b.reference === req.params.refOrId);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (user.role === 'worker' && booking.workerId === user.linkedWorkerId) {
      const { reason, items } = req.body as {
        reason?: string;
        items?: Array<{ description: string; type: 'labor' | 'material'; quantity: number; unitPricePkr: number }>;
      };
      if (!reason || !Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Reason and at least one itemized line item are required.' });
        return;
      }
      const mapped = items.map((it, idx) => ({
        id: `QLI-${Date.now()}-${idx}`,
        description: it.description,
        type: it.type,
        quantity: Math.max(1, Number(it.quantity) || 1),
        unitPricePkr: Math.max(0, Number(it.unitPricePkr) || 0),
        totalPkr: Math.max(1, Number(it.quantity) || 1) * Math.max(0, Number(it.unitPricePkr) || 0),
      }));
      const totalAdditionalPkr = mapped.reduce((s, x) => s + x.totalPkr, 0);
      booking.quotation = {
        id: `QT-${Date.now()}`,
        bookingId: booking.id,
        submittedByWorkerId: user.linkedWorkerId!,
        submittedAt: new Date().toISOString(),
        reason,
        items: mapped,
        totalAdditionalPkr,
        status: 'awaiting_customer_approval',
      };
      booking.status = 'quotation_awaiting_approval';
      booking.timeline.push({
        status: 'quotation_awaiting_approval',
        label: `Additional Quotation Submitted (PKR ${totalAdditionalPkr.toLocaleString()})`,
        timestamp: new Date().toISOString(),
        actor: user.name,
      });
      booking.updatedAt = new Date().toISOString();
      store.save();
      res.json({ booking: sanitizeBookingForUser(booking, req) });
      return;
    }

    res.status(403).json({ error: 'Only the assigned technician can submit an additional quotation.' });
  });

  app.post('/api/bookings/:refOrId/quotation/respond', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { decision } = req.body as { decision?: 'approved' | 'rejected' };
    const booking = store.db.bookings.find((b) => b.id === req.params.refOrId || b.reference === req.params.refOrId);
    if (!booking || !booking.quotation) {
      res.status(404).json({ error: 'Quotation not found for this booking.' });
      return;
    }
    if (booking.customerId !== user.linkedCustomerId && user.role !== 'admin') {
      res.status(403).json({ error: 'Only the booking customer can approve or reject additional charges.' });
      return;
    }
    if (decision !== 'approved' && decision !== 'rejected') {
      res.status(400).json({ error: 'Invalid decision.' });
      return;
    }

    booking.quotation.status = decision;
    booking.quotation.respondedAt = new Date().toISOString();
    if (decision === 'approved') {
      booking.pricing.approvedAdditionalPkr = booking.quotation.totalAdditionalPkr;
      booking.pricing.totalPayablePkr += booking.quotation.totalAdditionalPkr;
      booking.status = 'work_in_progress';
      booking.timeline.push({
        status: 'work_in_progress',
        label: `Customer Approved Quotation (+PKR ${booking.quotation.totalAdditionalPkr.toLocaleString()})`,
        timestamp: new Date().toISOString(),
        actor: user.name,
      });
      store.upsertInvoiceForBooking(booking);
    } else {
      booking.status = 'work_in_progress';
      booking.timeline.push({
        status: 'work_in_progress',
        label: 'Customer Rejected Additional Quotation — Original Price Protected',
        timestamp: new Date().toISOString(),
        actor: user.name,
      });
    }
    booking.updatedAt = new Date().toISOString();
    store.save();
    res.json({ booking: sanitizeBookingForUser(booking, req) });
  });

  // ================= SANDBOX PAYMENT SIMULATOR =================
  app.post('/api/payments/simulate', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { bookingRef, method, outcome, idempotencyKey } = req.body as {
      bookingRef?: string;
      method?: PaymentMethod;
      outcome?: 'success' | 'failure' | 'timeout' | 'cancelled' | 'refund';
      idempotencyKey?: string;
    };
    const booking = store.db.bookings.find((b) => b.id === bookingRef || b.reference === bookingRef);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const isFinanceOrAdmin = ['admin', 'finance_manager', 'support_agent'].includes(user.role);
    if (booking.customerId !== user.linkedCustomerId && !isFinanceOrAdmin) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    const key = idempotencyKey || `${booking.reference}-${outcome}-${Date.now()}`;
    if (outcome === 'success' && store.hasIdempotencyKey(key)) {
      res.status(409).json({ error: 'Duplicate payment request blocked by idempotency guard.' });
      return;
    }
    const result = store.recordBookingPayment(booking, method || booking.paymentMethod, outcome || 'success', key);
    const invoice = store.db.invoices.find((inv) => inv.bookingId === booking.id) ?? null;
    res.status(result.ok ? 200 : 402).json({
      ...result,
      booking: sanitizeBookingForUser(booking, req),
      invoice,
    });
  });

  // ================= REVIEWS, WARRANTIES & SUPPORT =================
  app.post('/api/reviews', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { bookingId, overallRating, comment } = req.body as {
      bookingId?: string;
      overallRating?: number;
      comment?: string;
    };
    const booking = store.db.bookings.find((b) => b.id === bookingId || b.reference === bookingId);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (booking.customerId !== user.linkedCustomerId) {
      res.status(403).json({ error: 'Only the customer who completed this booking can leave a verified review.' });
      return;
    }
    if (!booking.reviewEligible) {
      res.status(400).json({ error: 'Reviews can only be submitted after verified service completion.' });
      return;
    }
    if (booking.reviewId) {
      res.status(409).json({ error: 'A review has already been submitted for this booking.' });
      return;
    }
    const stars = Math.max(1, Math.min(5, Math.round(Number(overallRating) || 5)));
    const rev = {
      id: `REV-${Date.now()}`,
      bookingId: booking.id,
      bookingReference: booking.reference,
      serviceId: booking.serviceId,
      workerId: booking.workerId ?? 'WRK-001',
      customerId: booking.customerId,
      customerName: booking.customerName,
      overallRating: stars,
      workmanshipRating: stars,
      punctualityRating: stars,
      communicationRating: stars,
      professionalismRating: stars,
      pricingTransparencyRating: stars,
      comment: String(comment || 'Verified HomeGrid service completed.'),
      moderationStatus: 'published' as const,
      createdAt: new Date().toISOString(),
      isSampleDemo: true as const,
    };
    booking.reviewId = rev.id;
    store.db.reviews.unshift(rev);
    const worker = store.db.workers.find((w) => w.id === rev.workerId);
    if (worker) {
      const wRevs = store.db.reviews.filter((r) => r.workerId === worker.id);
      worker.reviewCount = wRevs.length;
      worker.rating = Number((wRevs.reduce((s, r) => s + r.overallRating, 0) / wRevs.length).toFixed(1));
    }
    store.save();
    res.status(201).json({ review: rev });
  });

  app.post('/api/warranties', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { bookingRef, issueCategory, description } = req.body as {
      bookingRef?: string;
      issueCategory?: string;
      description?: string;
    };
    const booking = store.db.bookings.find((b) => b.id === bookingRef || b.reference === bookingRef);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (booking.customerId !== user.linkedCustomerId && user.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    const claim = {
      id: `CLM-${Date.now()}`,
      claimNumber: `CLM-DEMO-${String(store.db.warrantyClaims.length + 1).padStart(3, '0')}`,
      bookingId: booking.id,
      bookingReference: booking.reference,
      customerId: booking.customerId,
      customerName: booking.customerName,
      workerId: booking.workerId ?? 'WRK-001',
      workerName: booking.workerName ?? 'Assigned Professional',
      serviceName: booking.serviceName,
      warrantyExpiryDate: booking.warrantyExpiresAt ?? '2027-01-15',
      eligible: booking.warrantyEligible,
      issueCategory: String(issueCategory || 'Workmanship follow-up'),
      description: String(description || 'Issue returned within active warranty period.'),
      evidenceLabel: 'Customer claim photo uploaded (Demo)',
      status: 'submitted' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    booking.warrantyClaimId = claim.id;
    store.db.warrantyClaims.unshift(claim);
    store.save();
    res.status(201).json({ claim });
  });

  app.post('/api/warranties/:id/process', requireAuth, requireRole('admin', 'support_agent'), (req: AuthenticatedRequest, res) => {
    const claim = store.db.warrantyClaims.find((c) => c.id === req.params.id);
    if (!claim) {
      res.status(404).json({ error: 'Warranty claim not found.' });
      return;
    }
    const { status, remedyType, resolutionNote } = req.body as {
      status?: typeof claim.status;
      remedyType?: typeof claim.remedyType;
      resolutionNote?: string;
    };
    if (status) claim.status = status;
    if (remedyType) claim.remedyType = remedyType;
    if (resolutionNote) claim.resolutionNote = resolutionNote;
    claim.updatedAt = new Date().toISOString();
    store.appendAudit(req.user!.name, req.user!.role, 'WARRANTY_CLAIM_UPDATED', 'warranty', claim.claimNumber, `Updated status to ${claim.status}`);
    store.save();
    res.json({ claim });
  });

  app.post('/api/tickets', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { bookingReference, category, subject, message, priority } = req.body as {
      bookingReference?: string;
      category?: string;
      subject?: string;
      message?: string;
      priority?: 'low' | 'medium' | 'high' | 'urgent_safety';
    };
    const ticket = {
      id: `TKT-${Date.now()}`,
      ticketRef: `TKT-DEMO-${String(store.db.supportTickets.length + 1).padStart(3, '0')}`,
      bookingReference,
      customerId: user.linkedCustomerId ?? user.id,
      customerName: user.name,
      category: String(category || 'General Support'),
      priority: priority || 'medium',
      status: priority === 'urgent_safety' ? ('escalated' as const) : ('open' as const),
      assignedAgent: 'Sanaullah Khan (Support)',
      subject: String(subject || 'Support Inquiry'),
      resolutionDeadline: new Date(Date.now() + 86400000 * 2).toISOString(),
      messages: [
        {
          id: `TM-${Date.now()}`,
          senderRole: 'customer' as const,
          senderName: user.name,
          text: String(message || subject || 'Support inquiry submitted.'),
          timestamp: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.db.supportTickets.unshift(ticket);
    store.save();
    res.status(201).json({ ticket });
  });

  app.post('/api/tickets/:id/reply', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const ticket = store.db.supportTickets.find((t) => t.id === req.params.id || t.ticketRef === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    const isStaff = ['admin', 'support_agent'].includes(user.role);
    if (!isStaff && ticket.customerId !== user.linkedCustomerId) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    const { text, status } = req.body as { text?: string; status?: typeof ticket.status };
    if (text && text.trim()) {
      ticket.messages.push({
        id: `TM-${Date.now()}`,
        senderRole: isStaff ? 'support_agent' : 'customer',
        senderName: user.name,
        text: text.trim(),
        timestamp: new Date().toISOString(),
      });
    }
    if (status && isStaff) ticket.status = status;
    ticket.updatedAt = new Date().toISOString();
    store.save();
    res.json({ ticket });
  });

  app.post('/api/bookings/:refOrId/messages', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const booking = store.db.bookings.find((b) => b.id === req.params.refOrId || b.reference === req.params.refOrId);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const isStaff = ['admin', 'support_agent'].includes(user.role);
    if (!isStaff && booking.customerId !== user.linkedCustomerId && booking.workerId !== user.linkedWorkerId) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    const { text, language = 'en' } = req.body as { text?: string; language?: 'en' | 'ur' | 'roman' };
    if (!text || !text.trim()) {
      res.status(400).json({ error: 'Message text required.' });
      return;
    }
    let thread = store.db.messageThreads.find((t) => t.bookingId === booking.id);
    if (!thread) {
      thread = {
        id: `THR-${Date.now()}`,
        bookingId: booking.id,
        bookingReference: booking.reference,
        customerId: booking.customerId,
        customerName: booking.customerName,
        workerId: booking.workerId ?? 'WRK-001',
        workerName: booking.workerName ?? 'Assigned Professional',
        messages: [],
      };
      store.db.messageThreads.unshift(thread);
    }
    thread.messages.push({
      id: `MSG-${Date.now()}`,
      sender: user.role === 'worker' ? 'worker' : isStaff ? 'support' : 'customer',
      senderName: user.name,
      text: text.trim(),
      language,
      timestamp: new Date().toISOString(),
    });
    store.save();
    res.json({ thread });
  });

  // ================= CUSTOMER / WORKER / BUSINESS DASHBOARD DATA =================
  app.get('/api/dashboard/customer', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const cid = user.linkedCustomerId ?? user.id;
    const customer = store.db.customers.find((c) => c.id === cid) ?? null;
    const bookings = store.db.bookings.filter((b) => b.customerId === cid).map((b) => sanitizeBookingForUser(b, req));
    const invoices = store.db.invoices.filter((inv) => inv.customerId === cid);
    const warranties = store.db.warrantyClaims.filter((w) => w.customerId === cid);
    const tickets = store.db.supportTickets.filter((t) => t.customerId === cid);
    const notifications = store.db.notifications.filter((n) => n.userId === cid || n.roleTarget === 'all').slice(0, 30);
    res.json({ customer, bookings, invoices, warranties, tickets, notifications });
  });

  app.get('/api/dashboard/business', requireAuth, requireRole('business', 'admin'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const account = store.db.businessAccounts.find((b) => b.id === (user.linkedBusinessId ?? 'BIZ-001')) ?? store.db.businessAccounts[0];
    const allAccounts = user.role === 'admin' ? store.db.businessAccounts : [account];
    const bookings = store.db.bookings
      .filter((b) => b.customerId === (user.linkedCustomerId ?? 'CUS-003') || b.bookingType === 'recurring')
      .slice(0, 25)
      .map((b) => sanitizeBookingForUser(b, req));
    res.json({ account, allAccounts, bookings });
  });

  app.get('/api/dashboard/worker', requireAuth, requireRole('worker', 'admin'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const wid = user.linkedWorkerId ?? 'WRK-001';
    const worker = store.db.workers.find((w) => w.id === wid);
    const jobs = store.db.bookings.filter((b) => b.workerId === wid).map((b) => sanitizeBookingForUser(b, req));
    const txns = store.db.payments.filter((p) => p.workerId === wid);
    const reviews = store.db.reviews.filter((r) => r.workerId === wid);
    const warranties = store.db.warrantyClaims.filter((w) => w.workerId === wid);
    const verification = store.db.verifications.find((v) => v.workerId === wid) ?? null;
    const notifications = store.db.notifications.filter((n) => n.userId === wid || n.roleTarget === 'worker').slice(0, 25);
    res.json({ worker, jobs, transactions: txns, reviews, warranties, verification, notifications });
  });

  app.post('/api/customer/addresses', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const cid = user.linkedCustomerId ?? user.id;
    const customer = store.db.customers.find((c) => c.id === cid);
    if (!customer) {
      res.status(404).json({ error: 'Customer profile not found.' });
      return;
    }
    const { label, city, locality, streetDetails, landmark } = req.body as {
      label?: string;
      city?: string;
      locality?: string;
      streetDetails?: string;
      landmark?: string;
    };
    if (!streetDetails || !streetDetails.trim()) {
      res.status(400).json({ error: 'Street details are required.' });
      return;
    }
    const addr = {
      id: `ADDR-${Date.now()}`,
      label: String(label || 'Home').trim(),
      city: String(city || 'Multan').trim(),
      locality: String(locality || 'DHA Multan').trim(),
      streetDetails: streetDetails.trim(),
      landmark: String(landmark || locality || 'Main Road').trim(),
      isDefault: customer.addresses.length === 0,
    };
    customer.addresses.unshift(addr);
    store.save();
    res.status(201).json({ addresses: customer.addresses, address: addr });
  });

  app.post('/api/worker/availability', requireAuth, requireRole('worker', 'admin'), (req: AuthenticatedRequest, res) => {
    const wid = req.user!.linkedWorkerId ?? 'WRK-001';
    const worker = store.db.workers.find((w) => w.id === wid);
    if (!worker) {
      res.status(404).json({ error: 'Worker not found.' });
      return;
    }
    const { availableToday } = req.body as { availableToday?: boolean };
    worker.availableToday = Boolean(availableToday);
    store.save();
    res.json({ worker });
  });

  app.post('/api/worker/profile', requireAuth, requireRole('worker', 'admin'), (req: AuthenticatedRequest, res) => {
    const wid = req.user!.linkedWorkerId ?? 'WRK-001';
    const worker = store.db.workers.find((w) => w.id === wid);
    if (!worker) {
      res.status(404).json({ error: 'Worker not found.' });
      return;
    }
    const { bio, weeklySchedule, coverageZones } = req.body as {
      bio?: string;
      weeklySchedule?: string[];
      coverageZones?: string[];
    };
    if (typeof bio === 'string' && bio.trim()) worker.bio = bio.trim();
    if (Array.isArray(weeklySchedule) && weeklySchedule.length > 0) worker.weeklySchedule = weeklySchedule;
    if (Array.isArray(coverageZones) && coverageZones.length > 0) worker.coverageZones = coverageZones;
    store.appendAudit(req.user!.name, req.user!.role, 'WORKER_PROFILE_UPDATED', 'worker', worker.id, 'Updated technician bio / weekly availability');
    store.save();
    res.json({ worker });
  });

  app.post('/api/worker/withdraw', requireAuth, requireRole('worker', 'admin'), (req: AuthenticatedRequest, res) => {
    const wid = req.user!.linkedWorkerId ?? 'WRK-001';
    const worker = store.db.workers.find((w) => w.id === wid);
    if (!worker) {
      res.status(404).json({ error: 'Worker not found.' });
      return;
    }
    const { channel, accountHint } = req.body as { channel?: string; accountHint?: string };
    const pendingTxns = store.db.payments.filter((p) => p.workerId === wid && p.settlementStatus === 'pending');
    const amountPkr = pendingTxns.reduce((s, p) => s + p.workerEarningsPkr, 0);
    if (amountPkr <= 0) {
      res.status(400).json({ error: 'No pending earnings available for simulated payout withdrawal.' });
      return;
    }
    pendingTxns.forEach((tx) => {
      tx.settlementStatus = 'settled';
    });
    store.appendAudit(
      req.user!.name,
      req.user!.role,
      'WORKER_SIMULATED_WITHDRAWAL',
      'worker',
      wid,
      `Settled PKR ${amountPkr.toLocaleString()} via ${channel || 'JazzCash'} (${accountHint || 'Demo Account'})`
    );
    store.save();
    res.json({
      ok: true,
      withdrawnPkr: amountPkr,
      settledCount: pendingTxns.length,
      message: `Simulated payout of PKR ${amountPkr.toLocaleString()} queued via ${channel || 'JazzCash'} (Demo Sandbox).`,
    });
  });

  // ================= RESTRICTED VERIFICATION, ADMIN, SUPPORT & FINANCE =================
  app.get(
    '/api/verification/applications',
    requireAuth,
    requireRole('admin', 'verification_officer'),
    (_req, res) => {
      res.json({ applications: store.db.verifications });
    }
  );

  app.post(
    '/api/verification/:id/decision',
    requireAuth,
    requireRole('admin', 'verification_officer'),
    (req: AuthenticatedRequest, res) => {
      const appRecord = store.db.verifications.find((v) => v.id === req.params.id || v.workerId === req.params.id);
      if (!appRecord) {
        res.status(404).json({ error: 'Verification application not found.' });
        return;
      }
      const { decision, skillsScore, note } = req.body as {
        decision?: VerificationStatus;
        skillsScore?: number;
        note?: string;
      };
      if (!decision) {
        res.status(400).json({ error: 'decision status is required.' });
        return;
      }
      appRecord.status = decision;
      appRecord.updatedAt = new Date().toISOString().slice(0, 10);
      if (skillsScore !== undefined) appRecord.skillsScore = Number(skillsScore);
      if (decision === 'rejected' && note) appRecord.rejectionReason = note;

      const worker = store.db.workers.find((w) => w.id === appRecord.workerId);
      if (worker) {
        worker.verificationStatus = decision;
        if (decision === 'approved') {
          worker.accountStatus = 'active';
          worker.availableToday = true;
          worker.badges = {
            identityDemoVerified: true,
            policeCheckReviewed: true,
            addressDemoVerified: true,
            skillsAssessed: true,
          };
          worker.certifications = ['HomeGrid Demo Safety Training', 'Practical Trade Assessment Passed'];
          appRecord.documents.forEach((d) => {
            d.status = 'verified';
          });
        } else if (decision === 'suspended') {
          worker.accountStatus = 'suspended';
          worker.availableToday = false;
        } else if (decision === 'rejected') {
          worker.accountStatus = 'pending';
          worker.availableToday = false;
        }
      }

      store.appendAudit(
        req.user!.name,
        req.user!.role,
        'VERIFICATION_DECISION',
        'worker',
        appRecord.workerId,
        `Set verification status to ${decision}${note ? ` (${note})` : ''}`
      );
      store.save();
      res.json({ application: appRecord, worker });
    }
  );

  app.get(
    '/api/admin/overview',
    requireAuth,
    requireRole('admin', 'verification_officer', 'support_agent', 'finance_manager'),
    (_req, res) => {
      const db = store.db;
      const totalGmvPkr = db.payments.filter((p) => p.status !== 'failed' && p.status !== 'cancelled').reduce((s, p) => s + p.finalAmountPkr, 0);
      const platformRevenuePkr = db.payments.reduce((s, p) => s + p.platformCommissionPkr + p.platformFeePkr, 0);
      const workerPayoutsPkr = db.payments.reduce((s, p) => s + p.workerEarningsPkr, 0);
      const pendingSettlementsPkr = db.payments
        .filter((p) => p.settlementStatus === 'pending')
        .reduce((s, p) => s + p.workerEarningsPkr, 0);
      const refundsPkr = db.payments.reduce((s, p) => s + p.refundAmountPkr, 0);
      const avgRating =
        db.reviews.length > 0 ? Number((db.reviews.reduce((s, r) => s + r.overallRating, 0) / db.reviews.length).toFixed(2)) : 4.8;

      res.json({
        kpis: {
          totalCustomers: db.customers.length,
          totalWorkers: db.workers.length,
          verifiedWorkers: db.workers.filter((w) => w.verificationStatus === 'approved').length,
          pendingVerifications: db.verifications.filter((v) => v.status !== 'approved').length,
          suspendedWorkers: db.workers.filter((w) => w.accountStatus === 'suspended').length,
          totalBookings: db.bookings.length,
          activeBookings: db.bookings.filter((b) =>
            ['pending', 'confirmed', 'awaiting_worker_acceptance', 'worker_assigned', 'worker_en_route', 'worker_arrived', 'arrival_verification_pending', 'work_in_progress', 'quotation_awaiting_approval', 'completion_verification_pending'].includes(b.status)
          ).length,
          completedBookings: db.bookings.filter((b) => ['completed', 'payment_settled', 'warranty_active'].includes(b.status)).length,
          cancelledBookings: db.bookings.filter((b) => b.status === 'cancelled').length,
          totalGmvPkr,
          platformRevenuePkr,
          workerPayoutsPkr,
          pendingSettlementsPkr,
          refundsPkr,
          avgRating,
          totalReviews: db.reviews.length,
          openTickets: db.supportTickets.filter((t) => !['resolved', 'closed'].includes(t.status)).length,
          openWarranties: db.warrantyClaims.filter((w) => !['closed', 'rejected', 'rework_completed'].includes(w.status)).length,
        },
        monthlyAnalytics: db.monthlyAnalytics,
        verifications: db.verifications,
        supportTickets: db.supportTickets,
        disputes: db.disputes,
        warrantyClaims: db.warrantyClaims,
        payments: db.payments.slice(0, 120),
        auditLogs: db.auditLogs.slice(0, 60),
        promotions: db.promotions,
        customers: db.customers.slice(0, 50),
        bookings: db.bookings.slice(0, 60),
      });
    }
  );

  app.post('/api/admin/disputes/:id/resolve', requireAuth, requireRole('admin', 'support_agent', 'finance_manager'), (req: AuthenticatedRequest, res) => {
    const dispute = store.db.disputes.find((d) => d.id === req.params.id || d.disputeRef === req.params.id);
    if (!dispute) {
      res.status(404).json({ error: 'Dispute not found.' });
      return;
    }
    const { outcome, resolutionNote } = req.body as { outcome?: 'refund' | 'close'; resolutionNote?: string };
    const booking = store.db.bookings.find((b) => b.id === dispute.bookingId || b.reference === dispute.bookingReference);
    if (outcome === 'refund' && booking) {
      store.recordBookingPayment(booking, booking.paymentMethod, 'refund', `DISPUTE-REFUND-${dispute.id}-${Date.now()}`);
      dispute.status = 'resolved_refund';
    } else {
      dispute.status = 'resolved_closed';
      if (booking && booking.status === 'disputed') {
        booking.status = 'completed';
      }
    }
    dispute.resolutionSummary = resolutionNote || (outcome === 'refund' ? 'Simulated refund issued by HomeGrid Support.' : 'Dispute reviewed and closed cleanly.');
    store.appendAudit(req.user!.name, req.user!.role, 'DISPUTE_RESOLVED', 'dispute', dispute.disputeRef, dispute.resolutionSummary);
    store.save();
    res.json({ dispute });
  });

  app.post('/api/admin/categories', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const { id, featured, defaultWarrantyDays } = req.body as { id?: string; featured?: boolean; defaultWarrantyDays?: number };
    const cat = store.db.categories.find((c) => c.id === id);
    if (!cat) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    if (typeof featured === 'boolean') cat.featured = featured;
    if (typeof defaultWarrantyDays === 'number' && defaultWarrantyDays >= 0) cat.defaultWarrantyDays = defaultWarrantyDays;
    store.appendAudit(req.user!.name, req.user!.role, 'CATEGORY_UPDATED', 'category', cat.id, `Updated ${cat.name}`);
    store.save();
    res.json({ category: cat });
  });

  app.post('/api/admin/services', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const { id, name, laborPricePkr, active, warrantyDays } = req.body as Partial<ServiceItem>;
    if (id) {
      const srv = store.db.services.find((s) => s.id === id);
      if (!srv) {
        res.status(404).json({ error: 'Service not found.' });
        return;
      }
      if (name) srv.name = name;
      if (typeof laborPricePkr === 'number' && laborPricePkr >= 0) {
        srv.laborPricePkr = laborPricePkr;
        srv.basePricePkr = laborPricePkr + srv.inspectionFeePkr;
      }
      if (typeof active === 'boolean') srv.active = active;
      if (typeof warrantyDays === 'number') srv.warrantyDays = warrantyDays;
      store.appendAudit(req.user!.name, req.user!.role, 'SERVICE_UPDATED', 'service', srv.id, `Updated ${srv.name} (PKR ${srv.laborPricePkr})`);
      store.save();
      res.json({ service: srv });
      return;
    }
    res.status(400).json({ error: 'Service ID required for update.' });
  });

  app.post('/api/admin/cities/locality', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const { cityId, localityId, available, surchargePkr } = req.body as {
      cityId?: string;
      localityId?: string;
      available?: boolean;
      surchargePkr?: number;
    };
    const city = store.db.cities.find((c) => c.id === cityId);
    const loc = city?.localities.find((l) => l.id === localityId);
    if (!city || !loc) {
      res.status(404).json({ error: 'City or locality not found.' });
      return;
    }
    if (typeof available === 'boolean') loc.available = available;
    if (typeof surchargePkr === 'number') loc.surchargePkr = Math.max(0, surchargePkr);
    store.appendAudit(req.user!.name, req.user!.role, 'COVERAGE_UPDATED', 'locality', loc.id, `${loc.name} available=${loc.available}`);
    store.save();
    res.json({ city });
  });

  app.post('/api/notifications/mark-read', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { id, all } = req.body as { id?: string; all?: boolean };
    if (all) {
      for (const n of store.db.notifications) {
        if (n.userId === (user.linkedCustomerId ?? user.linkedWorkerId ?? user.id) || n.roleTarget === 'all') {
          n.read = true;
        }
      }
    } else if (id) {
      const target = store.db.notifications.find((n) => n.id === id);
      if (target) target.read = true;
    }
    store.save();
    res.json({ ok: true });
  });

  // ================= DEMO SCENARIO & RESET =================
  app.post('/api/demo/reset', (req: AuthenticatedRequest, res) => {
    if (!DEMO_MODE) {
      res.status(403).json({ error: 'Reset is available only in Demo Mode.' });
      return;
    }
    const db = store.resetDemoDatabase(req.user?.name ?? 'Expo Judge', req.user?.role ?? 'admin');
    res.json({ ok: true, message: 'Demonstration dataset restored to clean initial state.', serviceCount: db.services.length });
  });

  app.post('/api/demo/scenarios/:code/init', (req: AuthenticatedRequest, res) => {
    if (!DEMO_MODE) {
      res.status(403).json({ error: 'Disabled outside Demo Mode.' });
      return;
    }
    const code = req.params.code.toUpperCase();
    // Re-initialize scenario anchor records cleanly without wiping unrelated bookings
    if (code === 'A' || code === 'J') {
      const otpBooking = store.db.bookings.find((b) => b.reference === 'HG-DEMO-OTP1');
      if (otpBooking) {
        otpBooking.status = 'arrival_verification_pending';
        otpBooking.arrivalOtpVerified = false;
        otpBooking.completionOtpVerified = false;
        otpBooking.hasArrivalOtpPending = true;
        otpBooking.hasCompletionOtpPending = false;
        otpBooking.paymentStatus = 'pending';
        store.db.otpSecrets[otpBooking.id] = {
          startOtp: '4821',
          completionOtp: '7396',
          attempts: 0,
          locked: false,
          expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7,
        };
      }
    }
    if (code === 'C') {
      const q1 = store.db.bookings.find((b) => b.reference === 'HG-DEMO-QUO1');
      if (q1 && q1.quotation) {
        q1.status = 'quotation_awaiting_approval';
        q1.quotation.status = 'awaiting_customer_approval';
      }
    }
    if (code === 'E') {
      const p1 = store.db.bookings.find((b) => b.reference === 'HG-DEMO-PAY1');
      if (p1) {
        p1.status = 'completed';
        p1.paymentStatus = 'failed';
      }
    }
    if (code === 'G') {
      const q2 = store.db.bookings.find((b) => b.reference === 'HG-DEMO-QUO2');
      if (q2 && q2.quotation) {
        q2.status = 'quotation_awaiting_approval';
        q2.quotation.status = 'awaiting_customer_approval';
        q2.pricing.approvedAdditionalPkr = 0;
        q2.pricing.totalPayablePkr = q2.pricing.laborPkr + q2.pricing.platformFeePkr;
      }
    }
    store.save();
    const scenario = store.db.scenarios.find((s) => s.code === code);
    res.json({ ok: true, scenario });
  });

  // ================= HOMEGRID ASSIST (SERVER-SIDE GEMINI) =================
  app.post('/api/ai/assist', async (req, res) => {
    const { query, language = 'en', imageBase64, imageMimeType } = req.body as {
      query?: string;
      language?: string;
      imageBase64?: string;
      imageMimeType?: string;
    };
    if (!query || !query.trim()) {
      res.status(400).json({ error: 'Please describe your household issue.' });
      return;
    }
    const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    try {
      if (!hasGeminiKey) {
        const offline = await runOfflineHomeGridAssist({
          query: query.trim(),
          language,
          imageBase64,
          imageMimeType,
          categories: store.db.categories,
          services: store.db.services,
          workers: store.db.workers,
        });
        res.json(offline);
        return;
      }
      const result = await runHomeGridAssist({
        query: query.trim(),
        language,
        imageBase64,
        imageMimeType,
        categories: store.db.categories,
        services: store.db.services,
      });
      res.json(result);
    } catch (err) {
      const offline = await runOfflineHomeGridAssist({
        query: query.trim(),
        language,
        imageBase64,
        imageMimeType,
        categories: store.db.categories,
        services: store.db.services,
        workers: store.db.workers,
      });
      res.json(offline);
    }
  });

  // Return structured JSON 404 for unknown API routes before SPA fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Centralized JSON error middleware (never leak raw stack traces)
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    if (err.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Malformed JSON request payload.' });
      return;
    }
    const status = typeof err.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
    res.status(status).json({ error: status === 500 ? 'Internal server error.' : err.message });
  });

  // Single HTTP server shared by Express API + optional Vite middleware
  const httpServer = http.createServer(app);
  let viteServer: { close: () => Promise<void> } | null = null;
  const disableHmr = shouldDisableHmr();

  if (!IS_PRODUCTION) {
    if (disableHmr) {
      // Vite 8 injects /@vite/client and creates a WebSocket connection inside client.mjs even when
      // hmr/ws are false. Serving a clean zero-WebSocket compatibility module preserves updateStyle,
      // removeStyle, createHotContext, and injectQuery for Tailwind & React without opening WSS sockets
      // across reverse proxies that close HMR upgrades.
      const noHmrViteClientModule = `
const sheetsMap = new Map();
function updateStyle(id, content) {
  if (typeof document === 'undefined') return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
function removeStyle(id) {
  if (typeof document === 'undefined') return;
  document
    .querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]')
    .forEach((el) => el.remove());
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
  }
  sheetsMap.delete(id);
}
function createHotContext() {
  const data = {};
  const noop = () => {};
  return {
    get data() {
      return data;
    },
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const parsed = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (parsed.search ? '&' + parsed.search.slice(1) : '') + (parsed.hash || '');
}
class ErrorOverlay extends HTMLElement {}
export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };
`.trimStart();

      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(noHmrViteClientModule);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : true,
        ws: disableHmr ? false : { server: httpServer },
        watch: disableHmr ? null : undefined,
      },
      appType: 'spa',
    });
    viteServer = vite;
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.join(distPath, 'index.html');
    if (!fs.existsSync(indexHtmlPath)) {
      throw new Error(`Production build missing at ${indexHtmlPath}. Run "npm run build" before starting in production mode.`);
    }
    app.use(express.static(distPath, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  }

  await new Promise<void>((resolve, reject) => {
    const onError = (err: NodeJS.ErrnoException) => {
      httpServer.off('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      httpServer.off('error', onError);
      resolve();
    };
    httpServer.once('error', onError);
    httpServer.once('listening', onListening);
    httpServer.listen(PORT, HOST);
  });

  console.log(
    `HomeGrid server running on http://${HOST}:${PORT} (mode=${IS_PRODUCTION ? 'production' : disableHmr ? 'preview-no-hmr' : 'development'})`
  );

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}. Shutting down HomeGrid server gracefully...`);
    Promise.resolve(viteServer ? viteServer.close() : undefined)
      .catch(() => {})
      .finally(() => {
        httpServer.close(() => {
          process.exit(0);
        });
        setTimeout(() => process.exit(0), 3000).unref();
      });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start HomeGrid server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
