import type {
  AuditLogEntry,
  Booking,
  BookingStatus,
  DigitalInvoice,
  DisputeCase,
  InvoiceLineItem,
  MessageThread,
  MonthlyAnalyticsPoint,
  NotificationItem,
  PaymentMethod,
  PaymentStatus,
  PaymentTransaction,
  PlatformSettings,
  Review,
  ServiceItem,
  SupportTicket,
  SupportTicketStatus,
  WarrantyClaim,
  WarrantyClaimStatus,
  WorkerProfile,
} from '../types/homegrid.ts';
import { CUSTOMERS_SEED } from './customers.ts';

const PAYMENT_METHODS: PaymentMethod[] = [
  'cash_on_completion',
  'jazzcash',
  'easypaisa',
  'raast',
  'bank_transfer',
  'card',
];

const MULTAN_LOCALITIES = [
  'Bosan Road',
  'DHA Multan',
  'Cantt',
  'Gulgasht Colony',
  'Model Town',
  'Shah Rukn-e-Alam Colony',
  'Wapda Town',
  'Buch Executive Villas',
  'Royal Orchard',
  'Nawan Shehr',
  'Mumtazabad',
  'Bahawalpur Road',
];

const POSITIVE_REVIEWS = [
  'The technician arrived within the scheduled time, explained the charges before starting, and completed the AC service professionally.',
  'Fixed PKR rate with zero bargaining. Ustaad wore ID badge, used clean shoe covers, and verified Completion OTP properly.',
  'Very courteous electrician. Diagnosed our DB breaker trip in 20 minutes and left everything neat and labeled.',
  'Booked for my elderly parents in Gulgasht—HomeGrid shared the technician photo and live tracker so we felt completely safe.',
  'Solar panels wash ke baad output kaafi behtar ho gayi hai. Time par aaye aur kaam bilkul tasalli se kiya.',
  'Transparent invoice mila aur material receipt bhi attach thi. Definitely rebooking the same professional.',
];

const MODERATE_REVIEWS = [
  'The repair was satisfactory, but the technician arrived 20 minutes later than expected due to Bosan Road traffic. Support kept me updated.',
  'Work quality was good and pricing matched the catalog, though cleaning took slightly longer than estimated.',
  'Kaam theek ho gaya, bas spare part market se laane mein thoda waqt lag gaya. Approval process clear tha.',
];

const NEGATIVE_REVIEWS = [
  'The original leakage issue returned after two days. I submitted a warranty claim and requested another inspection.',
  'Technician asked for an extra visit fee not shown in the app—I rejected the change-order and HomeGrid Care resolved it fairly.',
];

const SUPPORT_SUBJECTS = [
  'Late professional arrival notification',
  'Worker no-show — urgent reassignment requested',
  'Incorrect service selected during booking',
  'Appointment rescheduling to evening slot',
  'Unauthorized additional charge attempt reported',
  'JazzCash sandbox payment timeout inquiry',
  'Poor workmanship follow-up',
  'Incomplete service checklist item',
  'Refund status inquiry on cancelled booking',
  'Worker identity card verification check',
  'High-priority safety concern during electrical check',
  'Warranty coverage eligibility question',
  'Account phone verification update',
  'Invoice itemization clarification',
  'Professional conduct feedback',
];

export interface GeneratedOperationsData {
  bookings: Booking[];
  otpSecrets: Record<string, { startOtp: string; completionOtp: string; attempts: number; locked: boolean; expiresAt: number }>;
  payments: PaymentTransaction[];
  invoices: DigitalInvoice[];
  reviews: Review[];
  warrantyClaims: WarrantyClaim[];
  supportTickets: SupportTicket[];
  disputes: DisputeCase[];
  notifications: NotificationItem[];
  messageThreads: MessageThread[];
  monthlyAnalytics: MonthlyAnalyticsPoint[];
  auditLogs: AuditLogEntry[];
  settings: PlatformSettings;
}

export function generateOperationsData(
  services: ServiceItem[],
  workers: WorkerProfile[]
): GeneratedOperationsData {
  const approvedWorkers = workers.filter((w) => w.verificationStatus === 'approved');
  const workersByCat = new Map<string, WorkerProfile[]>();
  for (const w of approvedWorkers) {
    const arr = workersByCat.get(w.primaryCategoryId) ?? [];
    arr.push(w);
    workersByCat.set(w.primaryCategoryId, arr);
  }

  const bookings: Booking[] = [];
  const otpSecrets: GeneratedOperationsData['otpSecrets'] = {};
  const payments: PaymentTransaction[] = [];
  const invoices: DigitalInvoice[] = [];
  const reviews: Review[] = [];
  const warrantyClaims: WarrantyClaim[] = [];
  const supportTickets: SupportTicket[] = [];
  const disputes: DisputeCase[] = [];
  const notifications: NotificationItem[] = [];
  const messageThreads: MessageThread[] = [];

  const commissionRate = 0.15;
  const platformFeePkr = 100;

  const makeTimeline = (status: BookingStatus, dateIso: string, workerName: string | null) => {
    const base = [
      { status: 'pending' as BookingStatus, label: 'Booking Requested', timestamp: `${dateIso}T09:00:00Z`, actor: 'Customer' },
      { status: 'confirmed' as BookingStatus, label: 'Booking Confirmed', timestamp: `${dateIso}T09:05:00Z`, actor: 'HomeGrid Dispatch' },
    ];
    if (workerName) {
      base.push({ status: 'worker_assigned', label: `Assigned to ${workerName}`, timestamp: `${dateIso}T09:10:00Z`, actor: 'HomeGrid Dispatch' });
    }
    if (
      [
        'worker_en_route',
        'worker_arrived',
        'arrival_verification_pending',
        'inspection_in_progress',
        'quotation_awaiting_approval',
        'work_in_progress',
        'completion_verification_pending',
        'completed',
        'payment_settled',
        'warranty_active',
        'disputed',
        'refunded',
      ].includes(status)
    ) {
      base.push({ status: 'worker_en_route', label: 'Technician En Route', timestamp: `${dateIso}T10:35:00Z`, actor: workerName ?? 'Worker' });
    }
    if (
      [
        'worker_arrived',
        'arrival_verification_pending',
        'inspection_in_progress',
        'quotation_awaiting_approval',
        'work_in_progress',
        'completion_verification_pending',
        'completed',
        'payment_settled',
        'warranty_active',
      ].includes(status)
    ) {
      base.push({ status: 'worker_arrived', label: 'Arrived at Doorstep', timestamp: `${dateIso}T10:58:00Z`, actor: workerName ?? 'Worker' });
    }
    if (['work_in_progress', 'completion_verification_pending', 'completed', 'payment_settled', 'warranty_active'].includes(status)) {
      base.push({ status: 'work_in_progress', label: 'Start OTP Verified · Work Started', timestamp: `${dateIso}T11:02:00Z`, actor: 'OTP Gate' });
    }
    if (['completed', 'payment_settled', 'warranty_active'].includes(status)) {
      base.push({ status: 'completed', label: 'Completion OTP Verified · Work Finished', timestamp: `${dateIso}T12:05:00Z`, actor: 'OTP Gate' });
    }
    if (status === 'payment_settled' || status === 'warranty_active') {
      base.push({ status: 'payment_settled', label: 'Demo Payment Recorded & Invoice Issued', timestamp: `${dateIso}T12:08:00Z`, actor: 'Finance Ledger' });
    }
    if (status === 'warranty_active') {
      base.push({ status: 'warranty_active', label: 'Workmanship Warranty Active', timestamp: `${dateIso}T12:09:00Z`, actor: 'HomeGrid Protect' });
    }
    if (status === 'cancelled') {
      base.push({ status: 'cancelled', label: 'Cancelled by Customer', timestamp: `${dateIso}T09:30:00Z`, actor: 'Customer' });
    }
    if (status === 'refunded') {
      base.push({ status: 'refunded', label: 'Demo Refund Processed', timestamp: `${dateIso}T14:20:00Z`, actor: 'Finance Manager' });
    }
    return base;
  };

  // 1. Anchor Guided Demo Scenario Bookings (5 explicit scenario records for CUS-001 & WRK-001)
  const usman = workers[0]; // Muhammad Usman WRK-001
  const ali = workers[1]; // Ali Raza WRK-002
  const ahmed = workers[2]; // Ahmed Hassan WRK-003
  const acService = services.find((s) => s.id === 'HG-AC-007') ?? services[0]; // PKR 3500
  const acGeneral = services.find((s) => s.id === 'HG-AC-001') ?? services[0]; // PKR 1500
  const breakerSvc = services.find((s) => s.id === 'HG-EL-009') ?? services[1];
  const drainSvc = services.find((s) => s.id === 'HG-PL-006') ?? services[2];

  const futureExpiry = Date.now() + 1000 * 60 * 60 * 24 * 7;

  // Scenario A & J: Interactive OTP Demo Booking (HG-DEMO-OTP1)
  bookings.push({
    id: 'BKG-OTP1',
    reference: 'HG-DEMO-OTP1',
    customerId: 'CUS-001',
    customerName: 'Amina Tariq',
    workerId: usman.id,
    workerName: usman.publicName,
    serviceId: acService.id,
    serviceName: acService.name,
    categoryId: acService.categoryId,
    quantity: 1,
    city: 'Multan',
    locality: 'DHA Multan',
    addressText: 'Demo House #42, Sector M, DHA Multan (Fictional)',
    landmark: 'Near Rumanza Golf Gate',
    scheduledDate: '2026-12-15',
    scheduledSlot: '03:00 PM',
    estimatedDurationMin: 90,
    bookingType: 'scheduled',
    pricing: {
      laborPkr: acService.laborPricePkr,
      inspectionFeePkr: 0,
      materialsPkr: acService.estimatedMaterialPkr,
      approvedAdditionalPkr: 0,
      areaSurchargePkr: 150,
      emergencyFeePkr: 0,
      platformFeePkr,
      discountPkr: 0,
      totalPayablePkr: acService.laborPricePkr + acService.estimatedMaterialPkr + 150 + platformFeePkr,
    },
    paymentMethod: 'cash_on_completion',
    paymentStatus: 'pending',
    status: 'arrival_verification_pending',
    timeline: makeTimeline('arrival_verification_pending', '2026-12-15', usman.publicName),
    arrivalOtpVerified: false,
    completionOtpVerified: false,
    hasArrivalOtpPending: true,
    hasCompletionOtpPending: false,
    beforePhotoLabel: 'Split AC indoor coil pre-service condition logged',
    customerInstructions: 'Please check outdoor flare nut for slow gas weep before refilling.',
    workerNotes: 'Arrived at DHA Sector M gate. Ready for Start OTP.',
    reviewEligible: false,
    warrantyEligible: false,
    sharedWithFamilyName: 'Tariq Mahmood (Brother)',
    createdAt: '2026-12-15T09:00:00Z',
    updatedAt: '2026-12-15T14:55:00Z',
    scenarioTag: 'Scenario A & J — Start OTP 4821 / Completion OTP 7396',
  });
  otpSecrets['BKG-OTP1'] = { startOtp: '4821', completionOtp: '7396', attempts: 0, locked: false, expiresAt: futureExpiry };

  // Scenario C: Customer Protection (Unauthorized extra quote rejection)
  bookings.push({
    id: 'BKG-QUO1',
    reference: 'HG-DEMO-QUO1',
    customerId: 'CUS-001',
    customerName: 'Amina Tariq',
    workerId: ahmed.id,
    workerName: ahmed.publicName,
    serviceId: drainSvc.id,
    serviceName: drainSvc.name,
    categoryId: drainSvc.categoryId,
    quantity: 1,
    city: 'Multan',
    locality: 'Bosan Road',
    addressText: 'Demo House #14, Street 3, Bosan Road (Fictional)',
    landmark: 'Near Chase Up Bosan Road',
    scheduledDate: '2026-12-14',
    scheduledSlot: '11:00 AM',
    estimatedDurationMin: 60,
    bookingType: 'scheduled',
    pricing: {
      laborPkr: drainSvc.laborPricePkr,
      inspectionFeePkr: 0,
      materialsPkr: 0,
      approvedAdditionalPkr: 0,
      areaSurchargePkr: 0,
      emergencyFeePkr: 0,
      platformFeePkr,
      discountPkr: 0,
      totalPayablePkr: drainSvc.laborPricePkr + platformFeePkr,
    },
    paymentMethod: 'jazzcash',
    paymentStatus: 'authorized',
    status: 'quotation_awaiting_approval',
    timeline: makeTimeline('quotation_awaiting_approval', '2026-12-14', ahmed.publicName),
    arrivalOtpVerified: true,
    completionOtpVerified: false,
    beforePhotoLabel: 'Kitchen floor trap pre-clearing photo',
    customerInstructions: 'Confirm any extra fee inside the app first.',
    quotation: {
      id: 'QT-DEMO-001',
      bookingId: 'BKG-QUO1',
      submittedByWorkerId: ahmed.id,
      submittedAt: '2026-12-14T11:25:00Z',
      reason: 'Unrequested main-line chemical flush proposal (Customer can reject to test Scenario C protection)',
      items: [
        { id: 'QLI-1', description: 'Unrequested Extra Acid Drain Flush', type: 'labor', quantity: 1, unitPricePkr: 1500, totalPkr: 1500 },
      ],
      totalAdditionalPkr: 1500,
      status: 'awaiting_customer_approval',
    },
    reviewEligible: false,
    warrantyEligible: false,
    createdAt: '2026-12-14T08:00:00Z',
    updatedAt: '2026-12-14T11:25:00Z',
    scenarioTag: 'Scenario C — Reject Unauthorized Extra Charge',
  });
  otpSecrets['BKG-QUO1'] = { startOtp: '4821', completionOtp: '7396', attempts: 0, locked: false, expiresAt: futureExpiry };

  // Scenario G: Approved Additional Quotation (Capacitor swap)
  bookings.push({
    id: 'BKG-QUO2',
    reference: 'HG-DEMO-QUO2',
    customerId: 'CUS-001',
    customerName: 'Amina Tariq',
    workerId: usman.id,
    workerName: usman.publicName,
    serviceId: acGeneral.id,
    serviceName: acGeneral.name,
    categoryId: acGeneral.categoryId,
    quantity: 1,
    city: 'Multan',
    locality: 'Cantt',
    addressText: 'Demo House #8, Mall Plaza Link, Cantt (Fictional)',
    landmark: 'Near Mall Plaza Cantt',
    scheduledDate: '2026-12-14',
    scheduledSlot: '01:00 PM',
    estimatedDurationMin: 60,
    bookingType: 'scheduled',
    pricing: {
      laborPkr: acGeneral.laborPricePkr,
      inspectionFeePkr: 0,
      materialsPkr: 0,
      approvedAdditionalPkr: 0,
      areaSurchargePkr: 0,
      emergencyFeePkr: 0,
      platformFeePkr,
      discountPkr: 0,
      totalPayablePkr: acGeneral.laborPricePkr + platformFeePkr,
    },
    paymentMethod: 'easypaisa',
    paymentStatus: 'pending',
    status: 'quotation_awaiting_approval',
    timeline: makeTimeline('quotation_awaiting_approval', '2026-12-14', usman.publicName),
    arrivalOtpVerified: true,
    completionOtpVerified: false,
    beforePhotoLabel: 'Outdoor condenser weak capacitor reading (18µF vs 35µF)',
    customerInstructions: 'Call on arrival.',
    quotation: {
      id: 'QT-DEMO-002',
      bookingId: 'BKG-QUO2',
      submittedByWorkerId: usman.id,
      submittedAt: '2026-12-14T13:20:00Z',
      reason: 'Weak 35µF outdoor compressor capacitor measured during general service check',
      items: [
        { id: 'QLI-2', description: '35µF Branded Run Capacitor (Material Receipt)', type: 'material', quantity: 1, unitPricePkr: 750, totalPkr: 750 },
        { id: 'QLI-3', description: 'Capacitor Installation & Lug Crimping Labor', type: 'labor', quantity: 1, unitPricePkr: 200, totalPkr: 200 },
      ],
      totalAdditionalPkr: 950,
      status: 'awaiting_customer_approval',
      receiptNote: 'Hardware shop receipt attached in demo mode',
    },
    reviewEligible: false,
    warrantyEligible: false,
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T13:20:00Z',
    scenarioTag: 'Scenario G — Approve Legitimate Change Order',
  });
  otpSecrets['BKG-QUO2'] = { startOtp: '4821', completionOtp: '7396', attempts: 0, locked: false, expiresAt: futureExpiry };

  // Scenario E: Sandbox Payment Failure & Recovery
  bookings.push({
    id: 'BKG-PAY1',
    reference: 'HG-DEMO-PAY1',
    customerId: 'CUS-001',
    customerName: 'Amina Tariq',
    workerId: ali.id,
    workerName: ali.publicName,
    serviceId: breakerSvc.id,
    serviceName: breakerSvc.name,
    categoryId: breakerSvc.categoryId,
    quantity: 1,
    city: 'Multan',
    locality: 'Gulgasht Colony',
    addressText: 'Demo House #19, Gol Bagh Lane, Gulgasht (Fictional)',
    landmark: 'Near Gol Bagh Park',
    scheduledDate: '2026-12-14',
    scheduledSlot: '05:00 PM',
    estimatedDurationMin: 45,
    bookingType: 'scheduled',
    pricing: {
      laborPkr: breakerSvc.laborPricePkr,
      inspectionFeePkr: 0,
      materialsPkr: 0,
      approvedAdditionalPkr: 0,
      areaSurchargePkr: 0,
      emergencyFeePkr: 0,
      platformFeePkr,
      discountPkr: 0,
      totalPayablePkr: breakerSvc.laborPricePkr + platformFeePkr,
    },
    paymentMethod: 'jazzcash',
    paymentStatus: 'failed',
    status: 'completed',
    timeline: makeTimeline('completed', '2026-12-14', ali.publicName),
    arrivalOtpVerified: true,
    completionOtpVerified: true,
    beforePhotoLabel: 'Main DB thermal inspection before tightening',
    afterPhotoLabel: 'Circuit breakers labeled & load balanced',
    customerInstructions: 'Label lounge AC breaker.',
    reviewEligible: true,
    warrantyEligible: true,
    warrantyExpiresAt: '2026-12-21',
    createdAt: '2026-12-14T12:00:00Z',
    updatedAt: '2026-12-14T17:50:00Z',
    scenarioTag: 'Scenario E — Sandbox Payment Failure & Retry',
  });

  // Scenario F: Professional No-Show & Reassignment
  bookings.push({
    id: 'BKG-NOS1',
    reference: 'HG-DEMO-NOS1',
    customerId: 'CUS-001',
    customerName: 'Amina Tariq',
    workerId: workers[14].id,
    workerName: workers[14].publicName,
    serviceId: breakerSvc.id,
    serviceName: breakerSvc.name,
    categoryId: breakerSvc.categoryId,
    quantity: 1,
    city: 'Multan',
    locality: 'Model Town',
    addressText: 'Demo House #5, Block A, Model Town (Fictional)',
    landmark: 'Near Model Town Block A Park',
    scheduledDate: '2026-12-15',
    scheduledSlot: '11:00 AM',
    estimatedDurationMin: 45,
    bookingType: 'same_day',
    pricing: {
      laborPkr: breakerSvc.laborPricePkr,
      inspectionFeePkr: 0,
      materialsPkr: 0,
      approvedAdditionalPkr: 0,
      areaSurchargePkr: 0,
      emergencyFeePkr: 0,
      platformFeePkr,
      discountPkr: 0,
      totalPayablePkr: breakerSvc.laborPricePkr + platformFeePkr,
    },
    paymentMethod: 'cash_on_completion',
    paymentStatus: 'pending',
    status: 'disputed',
    timeline: makeTimeline('disputed', '2026-12-15', workers[14].publicName),
    arrivalOtpVerified: false,
    completionOtpVerified: false,
    customerInstructions: 'No-show escalation demo booking.',
    reviewEligible: false,
    warrantyEligible: false,
    createdAt: '2026-12-15T08:00:00Z',
    updatedAt: '2026-12-15T11:30:00Z',
    scenarioTag: 'Scenario F — Worker No-Show Reassignment',
  });

  // 2. Generate 545 Deterministic Historical & Active Bookings (Total = 550 bookings!)
  const statusPool: BookingStatus[] = [
    'completed', 'completed', 'completed', 'payment_settled', 'payment_settled',
    'payment_settled', 'warranty_active', 'warranty_active', 'completed', 'payment_settled',
    'completed', 'payment_settled', 'warranty_active', 'completed', 'payment_settled',
    'completed', 'payment_settled', 'warranty_active',
    'pending', 'confirmed', 'awaiting_worker_acceptance', 'worker_assigned', 'worker_en_route',
    'worker_arrived', 'work_in_progress', 'completion_verification_pending', 'cancelled', 'rescheduled',
    'disputed', 'refunded',
  ];

  for (let i = 0; i < 545; i++) {
    const seq = i + 1;
    const id = `BKG-${String(seq).padStart(4, '0')}`;
    const reference = `HG-DEMO-${String(seq).padStart(4, '0')}`;
    const service = services[i % services.length];
    const catWorkers = workersByCat.get(service.categoryId) ?? approvedWorkers;
    const worker = catWorkers[i % catWorkers.length];
    // Keep CUS-002 (newcustomer@homegrid.example) with ZERO prior bookings so first-booking promo rules are clean!
    const custIndex = i < 10 ? (i === 0 || i === 3 ? 0 : 3 + i) : 3 + (i % (CUSTOMERS_SEED.length - 3));
    const customer = CUSTOMERS_SEED[custIndex];

    const status = i === 3 ? 'warranty_active' : statusPool[i % statusPool.length];
    const isCompletedGroup = ['completed', 'payment_settled', 'warranty_active', 'disputed', 'refunded'].includes(status);
    const isCancelled = status === 'cancelled';

    const monthNum = (i % 12) + 1;
    const dayNum = (i % 27) + 1;
    const dateIso = `2026-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    const locality = MULTAN_LOCALITIES[i % MULTAN_LOCALITIES.length];
    const surcharge = locality === 'DHA Multan' ? 150 : locality === 'Wapda Town' || locality === 'Buch Executive Villas' ? 100 : 0;
    const discount = i % 6 === 0 ? 150 : 0;
    const materials = service.estimatedMaterialPkr > 0 && i % 2 === 0 ? service.estimatedMaterialPkr : 0;
    const labor = service.laborPricePkr;
    const totalPayable = Math.max(0, labor + service.inspectionFeePkr + materials + surcharge + platformFeePkr - discount);
    const method = PAYMENT_METHODS[i % PAYMENT_METHODS.length];

    let paymentStatus: PaymentStatus = 'pending';
    if (status === 'payment_settled' || status === 'warranty_active') paymentStatus = 'settled';
    else if (status === 'completed') paymentStatus = i % 2 === 0 ? 'paid' : 'settlement_pending';
    else if (status === 'refunded') paymentStatus = 'fully_refunded';
    else if (status === 'cancelled') paymentStatus = 'cancelled';
    else if (method === 'card' || method === 'jazzcash') paymentStatus = 'authorized';

    const assignedWorker = status === 'pending' && i % 3 === 0 ? null : worker;

    const booking: Booking = {
      id,
      reference,
      customerId: customer.id,
      customerName: customer.name,
      workerId: assignedWorker ? assignedWorker.id : null,
      workerName: assignedWorker ? assignedWorker.publicName : null,
      serviceId: service.id,
      serviceName: service.name,
      categoryId: service.categoryId,
      quantity: 1,
      city: 'Multan',
      locality,
      addressText: customer.addresses[0]?.streetDetails ?? `Demo House #${seq}, ${locality}`,
      landmark: customer.addresses[0]?.landmark ?? `Near ${locality} Market`,
      scheduledDate: dateIso,
      scheduledSlot: service.availableSlots[i % service.availableSlots.length],
      estimatedDurationMin: service.estimatedDurationMin,
      bookingType: i % 15 === 0 ? 'emergency' : i % 11 === 0 ? 'recurring' : 'scheduled',
      pricing: {
        laborPkr: labor,
        inspectionFeePkr: service.inspectionFeePkr,
        materialsPkr: materials,
        approvedAdditionalPkr: 0,
        areaSurchargePkr: surcharge,
        emergencyFeePkr: 0,
        platformFeePkr,
        discountPkr: discount,
        promoCode: discount > 0 ? 'WELCOME100' : undefined,
        totalPayablePkr: totalPayable,
      },
      paymentMethod: method,
      paymentStatus,
      status,
      timeline: makeTimeline(status, dateIso, assignedWorker ? assignedWorker.publicName : null),
      arrivalOtpVerified:
        ['work_in_progress', 'completion_verification_pending', 'completed', 'payment_settled', 'warranty_active', 'disputed', 'refunded'].includes(status),
      completionOtpVerified: isCompletedGroup,
      hasArrivalOtpPending: status === 'worker_arrived' || status === 'arrival_verification_pending',
      hasCompletionOtpPending: status === 'completion_verification_pending',
      beforePhotoLabel: isCompletedGroup ? 'Pre-work condition documented' : undefined,
      afterPhotoLabel: isCompletedGroup ? 'Post-service tested & verified' : undefined,
      customerInstructions: i % 3 === 0 ? 'Please ring bell twice and share arrival card.' : 'Call 10 minutes before reaching gate.',
      workerNotes: isCompletedGroup ? 'Completed cleanly per HomeGrid checklist.' : undefined,
      reviewEligible: isCompletedGroup,
      warrantyEligible: isCompletedGroup && service.warrantyDays > 0,
      warrantyExpiresAt: isCompletedGroup && service.warrantyDays > 0 ? '2027-01-10' : undefined,
      createdAt: `${dateIso}T08:30:00Z`,
      updatedAt: `${dateIso}T13:00:00Z`,
    };

    if (booking.hasArrivalOtpPending || booking.hasCompletionOtpPending || status === 'work_in_progress') {
      otpSecrets[id] = {
        startOtp: String(1000 + ((i * 73) % 9000)),
        completionOtp: String(1000 + ((i * 97) % 9000)),
        attempts: 0,
        locked: false,
        expiresAt: futureExpiry,
      };
    }

    // Create Transaction for non-cancelled bookings (465+ transactions)
    if (!isCancelled && payments.length < 470) {
      const commissionBase = labor + service.inspectionFeePkr + surcharge;
      const platformCommission = Math.round(commissionBase * commissionRate);
      const workerEarnings = commissionBase - platformCommission + materials;
      const refundAmt = status === 'refunded' ? totalPayable : 0;

      payments.push({
        id: `TXN-${String(payments.length + 1).padStart(4, '0')}`,
        bookingId: id,
        bookingReference: reference,
        customerId: customer.id,
        workerId: assignedWorker ? assignedWorker.id : null,
        method,
        grossServicePkr: labor + service.inspectionFeePkr + surcharge,
        materialCostPkr: materials,
        discountPkr: discount,
        platformFeePkr,
        commissionRate,
        platformCommissionPkr: isCompletedGroup ? platformCommission : 0,
        workerEarningsPkr: isCompletedGroup ? workerEarnings : 0,
        refundAmountPkr: refundAmt,
        finalAmountPkr: totalPayable - refundAmt,
        status: paymentStatus,
        settlementStatus:
          status === 'payment_settled' || status === 'warranty_active'
            ? 'settled'
            : isCompletedGroup
            ? 'pending'
            : 'not_applicable',
        gatewayMode: 'DEMO_SANDBOX',
        idempotencyKey: `IDEMP-${reference}`,
        createdAt: `${dateIso}T12:10:00Z`,
      });
    }

    // Create Digital Invoice for completed/active-paid bookings (415+ invoices)
    if ((isCompletedGroup || paymentStatus === 'authorized' || invoices.length < 415) && !isCancelled && invoices.length < 420) {
      const invId = `INV-${String(invoices.length + 1).padStart(4, '0')}`;
      booking.invoiceId = invId;
      const items: InvoiceLineItem[] = [
        {
          description: `${service.name} (Labor)`,
          kind: 'labor',
          quantity: 1,
          unitPricePkr: labor,
          amountPkr: labor,
        },
      ];
      if (materials > 0) {
        items.push({ description: 'Consumables / Materials', kind: 'material' as const, quantity: 1, unitPricePkr: materials, amountPkr: materials });
      }
      if (surcharge > 0) {
        items.push({ description: `${locality} Zone Travel Surcharge`, kind: 'fee' as const, quantity: 1, unitPricePkr: surcharge, amountPkr: surcharge });
      }
      items.push({ description: 'HomeGrid Platform & Protection Fee', kind: 'fee' as const, quantity: 1, unitPricePkr: platformFeePkr, amountPkr: platformFeePkr });
      if (discount > 0) {
        items.push({ description: 'Promo Discount (WELCOME100)', kind: 'discount' as const, quantity: 1, unitPricePkr: -discount, amountPkr: -discount });
      }
      const paid = ['paid', 'settled', 'settlement_pending'].includes(paymentStatus) ? totalPayable : 0;

      invoices.push({
        id: invId,
        invoiceNumber: `HG-INV-2026-${String(invoices.length + 1).padStart(4, '0')}`,
        bookingId: id,
        bookingReference: reference,
        customerId: customer.id,
        customerName: customer.name,
        customerAddress: `${booking.addressText}, ${booking.locality}, ${booking.city}`,
        workerName: assignedWorker?.publicName ?? 'Pending Assignment',
        serviceDate: dateIso,
        issuedAt: `${dateIso}T12:15:00Z`,
        items,
        laborTotalPkr: labor + service.inspectionFeePkr,
        materialTotalPkr: materials,
        feesAndTaxesPkr: platformFeePkr + surcharge,
        discountPkr: discount,
        totalPayablePkr: totalPayable,
        amountPaidPkr: paid,
        outstandingPkr: Math.max(0, totalPayable - paid),
        paymentMethod: method,
        paymentStatus,
        warrantyTerms:
          service.warrantyDays > 0
            ? `${service.warrantyDays}-day HomeGrid Demo Workmanship Warranty.`
            : 'Inspection / non-warranty service.',
        supportInfo: 'HomeGrid Care Demo Support · Complaint Ref via Customer Dashboard',
        isDemo: true,
      });
    }

    // Create Verified-Booking Reviews (365 reviews)
    if (isCompletedGroup && assignedWorker && reviews.length < 365) {
      const rIdx = reviews.length;
      const tier = rIdx % 14;
      const stars = tier === 13 ? 2 : tier >= 10 ? 4 : tier === 9 ? 3 : 5;
      const comment =
        stars === 5
          ? POSITIVE_REVIEWS[rIdx % POSITIVE_REVIEWS.length]
          : stars >= 3
          ? MODERATE_REVIEWS[rIdx % MODERATE_REVIEWS.length]
          : NEGATIVE_REVIEWS[rIdx % NEGATIVE_REVIEWS.length];

      const revId = `REV-${String(rIdx + 1).padStart(4, '0')}`;
      booking.reviewId = revId;
      reviews.push({
        id: revId,
        bookingId: id,
        bookingReference: reference,
        serviceId: service.id,
        workerId: assignedWorker.id,
        customerId: customer.id,
        customerName: customer.name,
        overallRating: stars,
        workmanshipRating: stars,
        punctualityRating: stars === 4 ? 3 : stars,
        communicationRating: Math.min(5, stars + (stars < 5 ? 1 : 0)),
        professionalismRating: stars,
        pricingTransparencyRating: 5,
        comment,
        workerResponse:
          rIdx % 4 === 0
            ? 'Shukriya aap ke feedback ka! HomeGrid ke through dobara khidmat ka mauqa zaroor dein.'
            : undefined,
        moderationStatus: 'published',
        createdAt: `${dateIso}T18:00:00Z`,
        isSampleDemo: true,
      });
    }

    bookings.push(booking);
  }

  // Recompute Worker & Service ratings/counts deterministically from linked Bookings & Reviews!
  const workerReviewsMap = new Map<string, Review[]>();
  const serviceReviewsMap = new Map<string, Review[]>();
  for (const rev of reviews) {
    const wr = workerReviewsMap.get(rev.workerId) ?? [];
    wr.push(rev);
    workerReviewsMap.set(rev.workerId, wr);

    const sr = serviceReviewsMap.get(rev.serviceId) ?? [];
    sr.push(rev);
    serviceReviewsMap.set(rev.serviceId, sr);
  }

  for (const w of workers) {
    const wBookings = bookings.filter((b) => b.workerId === w.id);
    const wCompleted = wBookings.filter((b) => ['completed', 'payment_settled', 'warranty_active'].includes(b.status)).length;
    const wCancelled = wBookings.filter((b) => b.status === 'cancelled').length;
    const wRevs = workerReviewsMap.get(w.id) ?? [];
    w.completedJobs = wCompleted;
    w.cancelledJobs = wCancelled;
    w.reviewCount = wRevs.length;
    w.rating = wRevs.length > 0 ? Number((wRevs.reduce((s, r) => s + r.overallRating, 0) / wRevs.length).toFixed(1)) : 4.7;
  }

  for (const srv of services) {
    const sRevs = serviceReviewsMap.get(srv.id) ?? [];
    srv.reviewCount = sRevs.length;
    srv.rating = sRevs.length > 0 ? Number((sRevs.reduce((s, r) => s + r.overallRating, 0) / sRevs.length).toFixed(1)) : 4.8;
  }

  // 3. Create 44 Warranty Claims across all 9 statuses
  const warrantyStatuses: WarrantyClaimStatus[] = [
    'submitted',
    'under_review',
    'inspection_scheduled',
    'approved',
    'rework_assigned',
    'rework_completed',
    'refund_approved',
    'rejected',
    'closed',
  ];
  const warrantyIssues = [
    'AC water leakage returning after servicing',
    'Plumbing joint weeping after repair',
    'Loose electrical switchboard fitting',
    'Cabinet hydraulic hinge became loose',
    'Incomplete kitchen corner degreasing',
    'Solar MC4 clip loose after wind',
    'Washing machine drainage error returned',
  ];
  const eligibleBookings = bookings.filter((b) => b.warrantyEligible && b.workerId);
  for (let i = 0; i < 44; i++) {
    const b = eligibleBookings[i % eligibleBookings.length];
    const st = i === 0 ? 'submitted' : warrantyStatuses[i % warrantyStatuses.length];
    const claimId = `CLM-${String(i + 1).padStart(3, '0')}`;
    if (i === 0) b.warrantyClaimId = claimId;

    warrantyClaims.push({
      id: claimId,
      claimNumber: `CLM-DEMO-${String(i + 1).padStart(3, '0')}`,
      bookingId: b.id,
      bookingReference: b.reference,
      customerId: i === 0 ? 'CUS-001' : b.customerId,
      customerName: i === 0 ? 'Amina Tariq' : b.customerName,
      workerId: b.workerId ?? 'WRK-001',
      workerName: b.workerName ?? 'Muhammad Usman',
      serviceName: b.serviceName,
      warrantyExpiryDate: b.warrantyExpiresAt ?? '2027-01-10',
      eligible: st !== 'rejected',
      issueCategory: warrantyIssues[i % warrantyIssues.length],
      description: `Demo claim: ${warrantyIssues[i % warrantyIssues.length]} observed within active workmanship warranty window.`,
      evidenceLabel: 'Customer follow-up photo evidence attached (Demo)',
      status: st,
      remedyType:
        st === 'rework_assigned' || st === 'rework_completed'
          ? 'free_rework'
          : st === 'refund_approved'
          ? 'partial_refund'
          : st === 'rejected'
          ? 'rejected'
          : undefined,
      resolutionNote:
        st === 'rejected'
          ? 'Demo rejection example: Issue caused by external power surge outside workmanship scope.'
          : st === 'rework_completed'
          ? 'Free rework completed and verified via follow-up inspection.'
          : undefined,
      createdAt: '2026-12-10T10:00:00Z',
      updatedAt: '2026-12-14T11:00:00Z',
    });
  }

  // 4. Create 65 Support Tickets & 34 Disputes
  const ticketStatuses: SupportTicketStatus[] = [
    'open', 'assigned', 'in_progress', 'escalated', 'awaiting_customer', 'resolved', 'closed',
  ];
  const priorities: SupportTicket['priority'][] = ['low', 'medium', 'high', 'urgent_safety'];
  for (let i = 0; i < 65; i++) {
    const b = bookings[(i * 7) % bookings.length];
    const isNoShowDemo = i === 1;
    const refBooking = isNoShowDemo ? bookings.find((x) => x.reference === 'HG-DEMO-NOS1') ?? b : b;
    const subject = isNoShowDemo ? 'Worker no-show — urgent reassignment requested' : SUPPORT_SUBJECTS[i % SUPPORT_SUBJECTS.length];
    const status = isNoShowDemo ? 'escalated' : ticketStatuses[i % ticketStatuses.length];
    const priority = isNoShowDemo ? 'high' : subject.includes('safety') ? 'urgent_safety' : priorities[i % 3];

    supportTickets.push({
      id: `TKT-${String(i + 1).padStart(3, '0')}`,
      ticketRef: `TKT-DEMO-${String(i + 1).padStart(3, '0')}`,
      bookingId: refBooking.id,
      bookingReference: refBooking.reference,
      customerId: i < 4 ? 'CUS-001' : refBooking.customerId,
      customerName: i < 4 ? 'Amina Tariq' : refBooking.customerName,
      workerId: refBooking.workerId ?? undefined,
      category: subject.split('—')[0].trim(),
      priority,
      status,
      assignedAgent: i % 2 === 0 ? 'Sanaullah Khan (Support)' : 'Hira Fatima (Care Lead)',
      subject,
      resolutionDeadline: '2026-12-16T18:00:00Z',
      messages: [
        {
          id: `TM-${i}-1`,
          senderRole: 'customer',
          senderName: i < 4 ? 'Amina Tariq' : refBooking.customerName,
          text: `Demo ticket: ${subject} regarding booking ${refBooking.reference}.`,
          timestamp: '2026-12-14T09:15:00Z',
        },
        {
          id: `TM-${i}-2`,
          senderRole: 'support_agent',
          senderName: 'Sanaullah Khan',
          text: 'Assalam-o-Alaikum. HomeGrid Care has logged your reference and is reviewing the booking timeline.',
          timestamp: '2026-12-14T09:28:00Z',
        },
      ],
      createdAt: '2026-12-14T09:15:00Z',
      updatedAt: '2026-12-14T09:30:00Z',
    });
  }

  const disputeStatuses: DisputeCase['status'][] = [
    'open', 'investigating', 'awaiting_worker_response', 'resolved_refund', 'resolved_rejected', 'escalated',
  ];
  for (let i = 0; i < 34; i++) {
    const b = bookings[(i * 11) % bookings.length];
    const st = disputeStatuses[i % disputeStatuses.length];
    const amt = b.pricing.totalPayablePkr;
    disputes.push({
      id: `DSP-${String(i + 1).padStart(3, '0')}`,
      disputeRef: `DSP-DEMO-${String(i + 1).padStart(3, '0')}`,
      bookingId: b.id,
      bookingReference: b.reference,
      customerId: i === 0 ? 'CUS-001' : b.customerId,
      customerName: i === 0 ? 'Amina Tariq' : b.customerName,
      workerId: b.workerId ?? 'WRK-001',
      workerName: b.workerName ?? 'Muhammad Usman',
      reason: i % 3 === 0 ? 'Disputed extra labor quote' : i % 3 === 1 ? 'Workmanship quality review' : 'Late arrival fee adjustment',
      disputedAmountPkr: amt,
      requestedRefundPkr: Math.round(amt * 0.5),
      approvedRefundPkr: st === 'resolved_refund' ? Math.round(amt * 0.5) : 0,
      status: st,
      workerStatement: 'Technician submitted job notes and arrival photo timestamps for review.',
      resolutionSummary: st === 'resolved_refund' ? 'Partial demo refund credited via HomeGrid Protect.' : undefined,
      createdAt: '2026-12-12T14:00:00Z',
    });
  }

  // 5. Create 215 Notifications
  const notifTemplates: Array<{ cat: NotificationItem['category']; title: string; msg: string; view: string }> = [
    { cat: 'booking', title: 'Booking Confirmed', msg: 'Your HomeGrid booking has been confirmed with fixed PKR pricing.', view: 'booking-detail' },
    { cat: 'otp', title: 'Arrival OTP Ready', msg: 'Share your Start OTP only after verifying the technician ID card at your doorstep.', view: 'booking-detail' },
    { cat: 'payment', title: 'Demo Invoice Issued', msg: 'Your itemized PKR demonstration invoice is ready to view or print.', view: 'customer-dashboard' },
    { cat: 'warranty', title: 'Workmanship Warranty Active', msg: 'Your HomeGrid Protect workmanship warranty is now active.', view: 'customer-dashboard' },
    { cat: 'support', title: 'HomeGrid Care Update', msg: 'A support representative has replied to your ticket.', view: 'support' },
    { cat: 'verification', title: 'Verification Queue Update', msg: 'Demo verification documents reviewed by HomeGrid Verification Officer.', view: 'worker-dashboard' },
    { cat: 'promo', title: 'Summer AC Campaign', msg: 'Use SUMMERAC for 15% off eligible AC servicing in demo mode.', view: 'services' },
  ];

  for (let i = 0; i < 215; i++) {
    const tpl = notifTemplates[i % notifTemplates.length];
    const targetRef = i < 4 ? 'HG-DEMO-OTP1' : bookings[i % bookings.length].reference;
    notifications.push({
      id: `NTF-${String(i + 1).padStart(4, '0')}`,
      userId: i < 18 ? 'CUS-001' : i < 32 ? 'WRK-001' : `CUS-${String((i % 250) + 1).padStart(3, '0')}`,
      roleTarget: i < 18 ? 'customer' : i < 32 ? 'worker' : 'all',
      category: tpl.cat,
      title: tpl.title,
      message: `${tpl.msg} (${targetRef})`,
      linkView: tpl.view,
      linkRef: targetRef,
      read: i > 8 && i % 3 !== 0,
      createdAt: `2026-12-${String((i % 14) + 1).padStart(2, '0')}T10:${String(i % 59).padStart(2, '0')}:00Z`,
    });
  }

  // 6. Customer-Worker Bilingual Chat Threads (English, Urdu & Roman Urdu)
  messageThreads.push(
    {
      id: 'THR-001',
      bookingId: 'BKG-OTP1',
      bookingReference: 'HG-DEMO-OTP1',
      customerId: 'CUS-001',
      customerName: 'Amina Tariq',
      workerId: 'WRK-001',
      workerName: 'Muhammad Usman',
      messages: [
        {
          id: 'MSG-1',
          sender: 'customer',
          senderName: 'Amina Tariq',
          text: 'Assalam-o-Alaikum, technician kitne bajay pohanchain gay?',
          language: 'roman',
          timestamp: '2026-12-15T14:20:00Z',
        },
        {
          id: 'MSG-2',
          sender: 'worker',
          senderName: 'Muhammad Usman',
          text: 'Wa-Alaikum-Assalam. Main scheduled appointment ke mutabiq 3:00 PM se pehle pohanch jaunga.',
          language: 'roman',
          timestamp: '2026-12-15T14:22:00Z',
        },
        {
          id: 'MSG-3',
          sender: 'customer',
          senderName: 'Amina Tariq',
          text: 'Additional charges hon to kaam shuru karne se pehle bata dijiyega.',
          language: 'roman',
          timestamp: '2026-12-15T14:24:00Z',
        },
        {
          id: 'MSG-4',
          sender: 'worker',
          senderName: 'Muhammad Usman',
          text: 'Ji bilkul. Koi bhi additional kaam aapki app approval ke baghair nahi hoga.',
          language: 'roman',
          timestamp: '2026-12-15T14:25:00Z',
        },
      ],
    },
    {
      id: 'THR-002',
      bookingId: 'BKG-QUO2',
      bookingReference: 'HG-DEMO-QUO2',
      customerId: 'CUS-001',
      customerName: 'Amina Tariq',
      workerId: 'WRK-001',
      workerName: 'Muhammad Usman',
      messages: [
        {
          id: 'MSG-5',
          sender: 'worker',
          senderName: 'Muhammad Usman',
          text: 'آؤٹ ڈور یونٹ کا کیپیسٹر کمزور ہے، میں نے ایپ میں بل بھیج دیا ہے۔ براہ کرم منظوری دے دیں۔',
          language: 'ur',
          timestamp: '2026-12-14T13:21:00Z',
        },
        {
          id: 'MSG-6',
          sender: 'customer',
          senderName: 'Amina Tariq',
          text: 'Thank you, I am reviewing the PKR 950 change-order in my HomeGrid booking tracker now.',
          language: 'en',
          timestamp: '2026-12-14T13:23:00Z',
        },
      ],
    }
  );

  // 7. 12 Months Historical Analytics Derived Deterministically From Bookings & Transactions
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyAnalytics: MonthlyAnalyticsPoint[] = months.map((m, idx) => {
    const monthStr = `2026-${String(idx + 1).padStart(2, '0')}`;
    const mBookings = bookings.filter((b) => b.scheduledDate.startsWith(monthStr));
    const mCompleted = mBookings.filter((b) => ['completed', 'payment_settled', 'warranty_active'].includes(b.status));
    const mCancelled = mBookings.filter((b) => b.status === 'cancelled');
    const mTxns = payments.filter((p) => p.createdAt.startsWith(monthStr));
    const gmv = mTxns.reduce((s, p) => s + p.finalAmountPkr, 0);
    const rev = mTxns.reduce((s, p) => s + p.platformCommissionPkr + p.platformFeePkr, 0);
    const payouts = mTxns.reduce((s, p) => s + p.workerEarningsPkr, 0);
    const refunds = mTxns.reduce((s, p) => s + p.refundAmountPkr, 0);

    return {
      month: `${m} 2026`,
      bookings: mBookings.length,
      completedBookings: mCompleted.length,
      cancelledBookings: mCancelled.length,
      gmvPkr: gmv,
      platformRevenuePkr: rev,
      workerPayoutsPkr: payouts,
      newCustomers: 18 + (idx * 2),
      newWorkers: 6 + (idx % 5),
      complaints: 3 + (idx % 5),
      refundsPkr: refunds,
      repeatRatePct: 28 + Math.min(26, idx * 2),
    };
  });

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'AUD-001',
      timestamp: '2026-12-15T08:00:00Z',
      actorName: 'System Seed',
      actorRole: 'admin',
      action: 'DEMO_DATASET_INITIALIZED',
      targetType: 'platform',
      targetId: 'HOMEGRID-DEMO',
      details: `Seeded ${services.length} services, ${workers.length} workers, ${bookings.length} bookings (Demo Mode).`,
    },
    {
      id: 'AUD-002',
      timestamp: '2026-12-14T16:15:00Z',
      actorName: 'Tariq Gilani',
      actorRole: 'verification_officer',
      action: 'VERIFICATION_REVIEWED',
      targetType: 'worker',
      targetId: 'WRK-001',
      details: 'Demo identity, background & skills badges verified.',
    },
    {
      id: 'AUD-003',
      timestamp: '2026-12-14T17:30:00Z',
      actorName: 'Nadia Sheikh',
      actorRole: 'finance_manager',
      action: 'SETTLEMENT_BATCH_RECONCILED',
      targetType: 'payments',
      targetId: 'BATCH-2026-12',
      details: 'Reconciled 15% labor commission and zero-commission material reimbursements.',
    },
  ];

  const settings: PlatformSettings = {
    commissionRatePct: 15,
    platformFeePkr: 100,
    emergencySurchargePkr: 350,
    defaultCurrency: 'PKR',
    demoMode: true,
    supportHours: 'Daily 8:00 AM – 10:00 PM PKT (Priority Safety Desk)',
    supportPhoneDemo: '+92 61-000-0000 (Demo Support Line)',
    whatsappDemoLabel: '+92 300-0000000 (Demo WhatsApp Concierge)',
  };

  return {
    bookings,
    otpSecrets,
    payments,
    invoices,
    reviews,
    warrantyClaims,
    supportTickets,
    disputes,
    notifications,
    messageThreads,
    monthlyAnalytics,
    auditLogs,
    settings,
  };
}
