import type {
  AuditLogEntry,
  Booking,
  BusinessAccount,
  CityCoverage,
  CustomerProfile,
  DemoAccount,
  DemoScenario,
  DigitalInvoice,
  DisputeCase,
  MessageThread,
  MonthlyAnalyticsPoint,
  NotificationItem,
  PaymentTransaction,
  PlatformSettings,
  PromoCampaign,
  Review,
  ServiceCategory,
  ServiceItem,
  SupportTicket,
  VerificationApplication,
  WarrantyClaim,
  WorkerProfile,
} from '../types/homegrid.ts';
import { CATEGORIES_SEED } from './categories.ts';
import { BUSINESS_ACCOUNTS_SEED, CUSTOMERS_SEED, DEMO_ACCOUNTS_SEED } from './customers.ts';
import { CITY_COVERAGE_SEED } from './locations.ts';
import { generateOperationsData } from './operations.ts';
import { PROMOTIONS_SEED } from './promotions.ts';
import { DEMO_SCENARIOS_SEED } from './scenarios.ts';
import { SERVICES_SEED } from './services.ts';
import { VERIFICATION_APPLICATIONS_SEED } from './verifications.ts';
import { WORKERS_SEED } from './workers.ts';

export interface HomeGridDatabase {
  cities: CityCoverage[];
  categories: ServiceCategory[];
  services: ServiceItem[];
  workers: WorkerProfile[];
  verifications: VerificationApplication[];
  customers: CustomerProfile[];
  businessAccounts: BusinessAccount[];
  demoAccounts: DemoAccount[];
  promotions: PromoCampaign[];
  scenarios: DemoScenario[];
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

export function createInitialDemoDatabase(): HomeGridDatabase {
  const cities = structuredClone(CITY_COVERAGE_SEED);
  const categories = structuredClone(CATEGORIES_SEED);
  const services = structuredClone(SERVICES_SEED);
  const workers = structuredClone(WORKERS_SEED);
  const verifications = structuredClone(VERIFICATION_APPLICATIONS_SEED);
  const customers = structuredClone(CUSTOMERS_SEED);
  const businessAccounts = structuredClone(BUSINESS_ACCOUNTS_SEED);
  const demoAccounts = structuredClone(DEMO_ACCOUNTS_SEED);
  const promotions = structuredClone(PROMOTIONS_SEED);
  const scenarios = structuredClone(DEMO_SCENARIOS_SEED);

  const ops = generateOperationsData(services, workers);

  return {
    cities,
    categories,
    services,
    workers,
    verifications,
    customers,
    businessAccounts,
    demoAccounts,
    promotions,
    scenarios,
    ...ops,
  };
}
