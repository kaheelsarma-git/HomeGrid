export type UserRole =
  | 'customer'
  | 'worker'
  | 'admin'
  | 'verification_officer'
  | 'support_agent'
  | 'finance_manager'
  | 'business';

export type LanguageCode = 'en' | 'ur' | 'roman';

export type BookingStatus =
  | 'pending'
  | 'payment_authorization_pending'
  | 'awaiting_worker_acceptance'
  | 'worker_assigned'
  | 'confirmed'
  | 'worker_en_route'
  | 'worker_arrived'
  | 'arrival_verification_pending'
  | 'inspection_in_progress'
  | 'quotation_awaiting_approval'
  | 'work_in_progress'
  | 'completion_verification_pending'
  | 'completed'
  | 'payment_settled'
  | 'warranty_active'
  | 'rescheduled'
  | 'disputed'
  | 'cancelled'
  | 'refunded';

export type VerificationStatus =
  | 'application_submitted'
  | 'cnic_review_pending'
  | 'identity_verified'
  | 'police_clearance_pending'
  | 'police_clearance_reviewed'
  | 'address_verification_pending'
  | 'address_verified'
  | 'skills_assessment_scheduled'
  | 'skills_assessment_passed'
  | 'additional_info_required'
  | 'approved'
  | 'rejected'
  | 'suspended'
  | 'verification_expired';

export type PaymentMethod =
  | 'cash_on_completion'
  | 'jazzcash'
  | 'easypaisa'
  | 'raast'
  | 'bank_transfer'
  | 'card';

export type PaymentStatus =
  | 'pending'
  | 'authorized'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'partially_refunded'
  | 'fully_refunded'
  | 'settlement_pending'
  | 'settled';

export type WarrantyClaimStatus =
  | 'submitted'
  | 'under_review'
  | 'inspection_scheduled'
  | 'approved'
  | 'rework_assigned'
  | 'rework_completed'
  | 'refund_approved'
  | 'rejected'
  | 'closed';

export type SupportTicketStatus =
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'escalated'
  | 'awaiting_customer'
  | 'resolved'
  | 'closed';

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  subtitle: string;
  linkedCustomerId?: string;
  linkedWorkerId?: string;
  linkedBusinessId?: string;
  demoPassword: string;
}

export interface Locality {
  id: string;
  name: string;
  urduName: string;
  zoneType: 'society' | 'colony' | 'commercial' | 'cantonment';
  available: boolean;
  surchargePkr: number;
  etaMinutes: number;
  popularLandmarks: string[];
}

export interface CityCoverage {
  id: string;
  name: string;
  urduName: string;
  province: string;
  isPrimaryLaunch: boolean;
  operational: boolean;
  launchNote: string;
  localities: Locality[];
}

export interface ServiceCategory {
  id: string;
  slug: string;
  name: string;
  urduName: string;
  romanKeywords: string[];
  icon: string;
  description: string;
  defaultWarrantyDays: number;
  featured: boolean;
  imageUrl: string;
}

export interface ServiceFAQ {
  question: string;
  answer: string;
}

export interface ServiceItem {
  id: string;
  categoryId: string;
  subcategory: string;
  name: string;
  urduName: string;
  romanKeywords: string[];
  shortDescription: string;
  detailedExplanation: string;
  pricingMode: 'fixed' | 'inspection_based';
  laborPricePkr: number;
  inspectionFeePkr: number;
  estimatedMaterialPkr: number;
  basePricePkr: number;
  estimatedDurationMin: number;
  durationLabel: string;
  professionalsRequired: number;
  includedLabor: string[];
  includedMaterials: string[];
  excludedItems: string[];
  inspectionRequirements: string;
  additionalChargesPolicy: string;
  toolsRequired: string[];
  customerPreparation: string;
  safetyConsiderations: string;
  serviceLimitations: string;
  warrantyDays: number;
  warrantyCoverage: string;
  cancellationPolicy: string;
  availableSlots: string[];
  rating: number;
  reviewCount: number;
  popular: boolean;
  active: boolean;
  imageUrl: string;
  faqs: ServiceFAQ[];
  relatedServiceIds: string[];
}

export interface PortfolioEntry {
  id: string;
  workerId: string;
  title: string;
  categoryId: string;
  locality: string;
  completedDate: string;
  summary: string;
  beforeCaption: string;
  afterCaption: string;
  imageUrl: string;
}

export interface WorkerProfile {
  id: string;
  publicCode: string;
  fullName: string;
  publicName: string;
  gender: 'male' | 'female';
  primaryCategoryId: string;
  tradeTitle: string;
  specializations: string[];
  yearsExperience: number;
  bio: string;
  certifications: string[];
  languages: string[];
  cityId: string;
  coverageZones: string[];
  operationalHub: string;
  availableToday: boolean;
  weeklySchedule: string[];
  completedJobs: number;
  cancelledJobs: number;
  rating: number;
  reviewCount: number;
  onTimePct: number;
  acceptancePct: number;
  repeatCustomerPct: number;
  verificationStatus: VerificationStatus;
  badges: {
    identityDemoVerified: boolean;
    policeCheckReviewed: boolean;
    addressDemoVerified: boolean;
    skillsAssessed: boolean;
  };
  accountStatus: 'active' | 'pending' | 'suspended' | 'expired';
  joiningDate: string;
  avatarUrl: string;
  serviceIdsOffered: string[];
  portfolio: PortfolioEntry[];
  isDemoFeatured?: boolean;
}

export interface VerificationDocument {
  id: string;
  docType:
    | 'CNIC Front'
    | 'CNIC Back'
    | 'Profile Photograph'
    | 'Police Character Certificate'
    | 'Proof of Residence'
    | 'Training Certificate'
    | 'Skills Assessment Report'
    | 'Employment Reference';
  status: 'pending' | 'verified' | 'rejected' | 'resubmit_required';
  maskedRef: string;
  uploadedAt: string;
  watermark: 'DEMO DOCUMENT — NOT VALID FOR IDENTIFICATION';
  reviewerNote?: string;
}

export interface VerificationApplication {
  id: string;
  workerId: string;
  workerName: string;
  tradeTitle: string;
  city: string;
  locality: string;
  maskedCnic: string;
  maskedPhone: string;
  maskedAddress: string;
  submittedAt: string;
  updatedAt: string;
  status: VerificationStatus;
  assignedOfficer: string;
  skillsScore?: number;
  rejectionReason?: string;
  appealNote?: string;
  expiryDate?: string;
  documents: VerificationDocument[];
}

export interface CustomerAddress {
  id: string;
  label: string;
  city: string;
  locality: string;
  streetDetails: string;
  landmark: string;
  isDefault: boolean;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  maskedPhone: string;
  preferredLanguage: LanguageCode;
  registeredAt: string;
  addresses: CustomerAddress[];
  favoriteWorkerIds: string[];
  savedServiceIds: string[];
  preferredPayment: PaymentMethod;
  referralCode: string;
  loyaltyPoints: number;
  isBusiness?: boolean;
  companyName?: string;
}

export interface BookingStatusEvent {
  status: BookingStatus;
  label: string;
  timestamp: string;
  actor: string;
  note?: string;
}

export interface QuotationLineItem {
  id: string;
  description: string;
  type: 'labor' | 'material';
  quantity: number;
  unitPricePkr: number;
  totalPkr: number;
}

export interface QuotationChangeOrder {
  id: string;
  bookingId: string;
  submittedByWorkerId: string;
  submittedAt: string;
  reason: string;
  items: QuotationLineItem[];
  totalAdditionalPkr: number;
  status: 'awaiting_customer_approval' | 'approved' | 'rejected';
  respondedAt?: string;
  receiptNote?: string;
}

export interface Booking {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  workerId: string | null;
  workerName: string | null;
  serviceId: string;
  serviceName: string;
  categoryId: string;
  quantity: number;
  city: string;
  locality: string;
  addressText: string;
  landmark: string;
  scheduledDate: string;
  scheduledSlot: string;
  estimatedDurationMin: number;
  bookingType: 'scheduled' | 'same_day' | 'emergency' | 'recurring';
  pricing: {
    laborPkr: number;
    inspectionFeePkr: number;
    materialsPkr: number;
    approvedAdditionalPkr: number;
    areaSurchargePkr: number;
    emergencyFeePkr: number;
    platformFeePkr: number;
    discountPkr: number;
    promoCode?: string;
    totalPayablePkr: number;
  };
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: BookingStatus;
  timeline: BookingStatusEvent[];
  arrivalOtpVerified: boolean;
  completionOtpVerified: boolean;
  hasArrivalOtpPending?: boolean;
  hasCompletionOtpPending?: boolean;
  beforePhotoLabel?: string;
  afterPhotoLabel?: string;
  customerInstructions: string;
  workerNotes?: string;
  quotation?: QuotationChangeOrder;
  invoiceId?: string;
  reviewId?: string;
  warrantyClaimId?: string;
  warrantyExpiresAt?: string;
  reviewEligible: boolean;
  warrantyEligible: boolean;
  sharedWithFamilyName?: string;
  femaleProRequested?: boolean;
  createdAt: string;
  updatedAt: string;
  scenarioTag?: string;
}

export interface PaymentTransaction {
  id: string;
  bookingId: string;
  bookingReference: string;
  customerId: string;
  workerId: string | null;
  method: PaymentMethod;
  grossServicePkr: number;
  materialCostPkr: number;
  discountPkr: number;
  platformFeePkr: number;
  commissionRate: number;
  platformCommissionPkr: number;
  workerEarningsPkr: number;
  refundAmountPkr: number;
  finalAmountPkr: number;
  status: PaymentStatus;
  settlementStatus: 'pending' | 'settled' | 'not_applicable';
  gatewayMode: 'DEMO_SANDBOX';
  idempotencyKey: string;
  createdAt: string;
}

export interface InvoiceLineItem {
  description: string;
  kind: 'labor' | 'material' | 'inspection' | 'fee' | 'discount';
  quantity: number;
  unitPricePkr: number;
  amountPkr: number;
}

export interface DigitalInvoice {
  id: string;
  invoiceNumber: string;
  bookingId: string;
  bookingReference: string;
  customerId: string;
  customerName: string;
  customerAddress: string;
  workerName: string;
  serviceDate: string;
  issuedAt: string;
  items: InvoiceLineItem[];
  laborTotalPkr: number;
  materialTotalPkr: number;
  feesAndTaxesPkr: number;
  discountPkr: number;
  totalPayablePkr: number;
  amountPaidPkr: number;
  outstandingPkr: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  warrantyTerms: string;
  supportInfo: string;
  isDemo: true;
}

export interface Review {
  id: string;
  bookingId: string;
  bookingReference: string;
  serviceId: string;
  workerId: string;
  customerId: string;
  customerName: string;
  overallRating: number;
  workmanshipRating: number;
  punctualityRating: number;
  communicationRating: number;
  professionalismRating: number;
  pricingTransparencyRating: number;
  comment: string;
  workerResponse?: string;
  moderationStatus: 'published' | 'flagged' | 'under_review';
  createdAt: string;
  isSampleDemo: true;
}

export interface WarrantyClaim {
  id: string;
  claimNumber: string;
  bookingId: string;
  bookingReference: string;
  customerId: string;
  customerName: string;
  workerId: string;
  workerName: string;
  serviceName: string;
  warrantyExpiryDate: string;
  eligible: boolean;
  issueCategory: string;
  description: string;
  evidenceLabel: string;
  status: WarrantyClaimStatus;
  remedyType?: 'free_rework' | 'replacement_worker' | 'partial_refund' | 'full_refund' | 'rejected';
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessage {
  id: string;
  senderRole: 'customer' | 'support_agent' | 'worker' | 'system';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  ticketRef: string;
  bookingId?: string;
  bookingReference?: string;
  customerId: string;
  customerName: string;
  workerId?: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'urgent_safety';
  status: SupportTicketStatus;
  assignedAgent: string;
  subject: string;
  resolutionDeadline: string;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface DisputeCase {
  id: string;
  disputeRef: string;
  bookingId: string;
  bookingReference: string;
  customerId: string;
  customerName: string;
  workerId: string;
  workerName: string;
  reason: string;
  disputedAmountPkr: number;
  requestedRefundPkr: number;
  approvedRefundPkr: number;
  status: 'open' | 'investigating' | 'awaiting_worker_response' | 'resolved_refund' | 'resolved_rejected' | 'escalated';
  workerStatement?: string;
  resolutionSummary?: string;
  createdAt: string;
}

export interface PromoCampaign {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'flat_pkr';
  discountValue: number;
  maxDiscountPkr: number;
  minBookingPkr: number;
  startDate: string;
  expiryDate: string;
  usageLimit: number;
  usedCount: number;
  applicableCategoryIds: string[];
  firstBookingOnly: boolean;
  status: 'active' | 'expired' | 'paused';
  seasonalTag?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  roleTarget: UserRole | 'all';
  category: 'booking' | 'otp' | 'payment' | 'warranty' | 'support' | 'verification' | 'promo';
  title: string;
  message: string;
  linkView: string;
  linkRef?: string;
  read: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'worker' | 'support';
  senderName: string;
  text: string;
  language: 'en' | 'ur' | 'roman';
  timestamp: string;
}

export interface MessageThread {
  id: string;
  bookingId: string;
  bookingReference: string;
  customerId: string;
  customerName: string;
  workerId: string;
  workerName: string;
  messages: ChatMessage[];
}

export interface BusinessAccount {
  id: string;
  companyName: string;
  businessType: 'Office' | 'Restaurant' | 'School' | 'Retail Store' | 'Housing Society' | 'Apartment Building' | 'Property Management';
  city: string;
  locations: { id: string; name: string; locality: string; address: string }[];
  contractPlan: string;
  monthlyRetainerPkr: number;
  contractRenewalDate: string;
  assignedLeadWorkerIds: string[];
  recurringSchedule: string;
  monthlyInvoices: { invoiceNumber: string; month: string; amountPkr: number; status: 'paid' | 'pending' }[];
  activeBookingsCount: number;
}

export interface MonthlyAnalyticsPoint {
  month: string;
  bookings: number;
  completedBookings: number;
  cancelledBookings: number;
  gmvPkr: number;
  platformRevenuePkr: number;
  workerPayoutsPkr: number;
  newCustomers: number;
  newWorkers: number;
  complaints: number;
  refundsPkr: number;
  repeatRatePct: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
}

export interface PlatformSettings {
  commissionRatePct: number;
  platformFeePkr: number;
  emergencySurchargePkr: number;
  defaultCurrency: 'PKR';
  demoMode: boolean;
  supportHours: string;
  supportPhoneDemo: string;
  whatsappDemoLabel: string;
}

export interface DemoScenario {
  id: string;
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J';
  title: string;
  subtitle: string;
  recommendedRole: UserRole;
  targetView: string;
  targetRef?: string;
  initialState: string;
  expectedOutcome: string;
  steps: string[];
}
