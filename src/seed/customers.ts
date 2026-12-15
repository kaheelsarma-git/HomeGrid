import type { BusinessAccount, CustomerProfile, DemoAccount, PaymentMethod } from '../types/homegrid.ts';

const FIRST_NAMES = [
  'Ayesha', 'Bilal', 'Saad', 'Fatima', 'Usman', 'Sana', 'Hamza', 'Zainab', 'Omar', 'Hira',
  'Tariq', 'Mariam', 'Fahad', 'Nadia', 'Kamran', 'Rabia', 'Asim', 'Amna', 'Waseem', 'Kiran',
  'Salman', 'Mahnoor', 'Junaid', 'Anum', 'Imran', 'Sadia', 'Hassan', 'Nimra', 'Faisal', 'Zoya',
];
const LAST_NAMES = [
  'Siddiqui', 'Qureshi', 'Malik', 'Gilani', 'Khan', 'Chaudhry', 'Hashmi', 'Raza', 'Bhatti', 'Sheikh',
  'Khakwani', 'Ansari', 'Mahmood', 'Awan', 'Abbasi', 'Mirza', 'Cheema', 'Butt', 'Rana', 'Kamboh',
];

const MULTAN_LOCALITIES = [
  { name: 'Bosan Road', landmark: 'Near Chase Up Bosan Road' },
  { name: 'DHA Multan', landmark: 'Near DHA Sector M Park' },
  { name: 'Cantt', landmark: 'Near Mall Plaza Cantt' },
  { name: 'Gulgasht Colony', landmark: 'Near Gol Bagh Park' },
  { name: 'Model Town', landmark: 'Near Block A Mosque' },
  { name: 'Shah Rukn-e-Alam Colony', landmark: 'Near Phase 2 Main Market' },
  { name: 'Wapda Town', landmark: 'Near Wapda Town Phase 1 Gate' },
  { name: 'Buch Executive Villas', landmark: 'Near Commercial Boulevard' },
  { name: 'Royal Orchard', landmark: 'Near Royal Orchard Main Gate' },
  { name: 'Nawan Shehr', landmark: 'Near Abdali Road Chowk' },
];

const PAYMENT_METHODS: PaymentMethod[] = ['cash_on_completion', 'jazzcash', 'easypaisa', 'raast', 'bank_transfer', 'card'];

export const CUSTOMERS_SEED: CustomerProfile[] = Array.from({ length: 255 }, (_, i) => {
  const id = `CUS-${String(i + 1).padStart(3, '0')}`;
  const isPrimaryDemo = i === 0;
  const isNewDemo = i === 1;
  const isBusinessDemo = i === 2;

  const first = FIRST_NAMES[i % FIRST_NAMES.length];
  const last = LAST_NAMES[(i * 3 + 5) % LAST_NAMES.length];
  const name = isPrimaryDemo
    ? 'Amina Tariq'
    : isNewDemo
    ? 'Bilal Mahmood'
    : isBusinessDemo
    ? 'Multan Horizon Group'
    : `${first} ${last}`;

  const loc = MULTAN_LOCALITIES[i % MULTAN_LOCALITIES.length];

  return {
    id,
    name,
    email: isPrimaryDemo
      ? 'customer@homegrid.example'
      : isNewDemo
      ? 'newcustomer@homegrid.example'
      : isBusinessDemo
      ? 'business@homegrid.example'
      : `demo.user.${i + 1}@homegrid.example`,
    maskedPhone: `+92 300-XXXX${String(100 + (i % 900)).slice(-3)}`,
    preferredLanguage: i % 5 === 0 ? 'ur' : i % 7 === 0 ? 'roman' : 'en',
    registeredAt: `2026-${String((i % 11) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
    addresses: [
      {
        id: `ADDR-${id}-1`,
        label: isBusinessDemo ? 'Main Office' : 'Home',
        city: 'Multan',
        locality: loc.name,
        streetDetails: `Demo House #${10 + (i % 180)}, Street ${(i % 14) + 1} (Fictional Address)`,
        landmark: loc.landmark,
        isDefault: true,
      },
    ],
    favoriteWorkerIds: isNewDemo ? [] : ['WRK-001', 'WRK-002'],
    savedServiceIds: isNewDemo ? [] : ['HG-AC-001', 'HG-EL-009', 'HG-PL-002'],
    preferredPayment: PAYMENT_METHODS[i % PAYMENT_METHODS.length],
    referralCode: `HG-REF-${1000 + i}`,
    loyaltyPoints: isNewDemo ? 0 : 120 + (i % 15) * 40,
    isBusiness: isBusinessDemo || i >= 245,
    companyName: isBusinessDemo ? 'Multan Horizon Group' : undefined,
  };
});

export const BUSINESS_ACCOUNTS_SEED: BusinessAccount[] = [
  {
    id: 'BIZ-001',
    companyName: 'Multan Horizon Group (Demo)',
    businessType: 'Office',
    city: 'Multan',
    locations: [
      { id: 'LOC-1', name: 'Head Office — Bosan Road', locality: 'Bosan Road', address: 'Plot 14-B Commercial Block, Bosan Road (Demo)' },
      { id: 'LOC-2', name: 'Annex Branch — Cantt', locality: 'Cantt', address: 'Suite 4, Abdali Link Plaza, Cantt (Demo)' },
    ],
    contractPlan: 'Corporate Multi-Site Maintenance Plan',
    monthlyRetainerPkr: 45000,
    contractRenewalDate: '2027-06-01',
    assignedLeadWorkerIds: ['WRK-001', 'WRK-002', 'WRK-003'],
    recurringSchedule: '1st & 15th of every month (9:00 AM)',
    monthlyInvoices: [
      { invoiceNumber: 'INV-BIZ-2026-10', month: 'October 2026', amountPkr: 45000, status: 'paid' },
      { invoiceNumber: 'INV-BIZ-2026-11', month: 'November 2026', amountPkr: 45000, status: 'paid' },
      { invoiceNumber: 'INV-BIZ-2026-12', month: 'December 2026', amountPkr: 45000, status: 'pending' },
    ],
    activeBookingsCount: 3,
  },
  {
    id: 'BIZ-002',
    companyName: 'Chenab Grill & Kitchen (Demo)',
    businessType: 'Restaurant',
    city: 'Multan',
    locations: [{ id: 'LOC-3', name: 'Main Dining Hall', locality: 'Gulgasht Colony', address: 'Brand Road Commercial, Gulgasht (Demo)' }],
    contractPlan: 'Kitchen HVAC & Grease-Trap Monthly',
    monthlyRetainerPkr: 28000,
    contractRenewalDate: '2027-04-15',
    assignedLeadWorkerIds: ['WRK-001', 'WRK-003'],
    recurringSchedule: 'Every 2nd Monday (7:00 AM pre-open)',
    monthlyInvoices: [
      { invoiceNumber: 'INV-BIZ-2026-11-CG', month: 'November 2026', amountPkr: 28000, status: 'paid' },
      { invoiceNumber: 'INV-BIZ-2026-12-CG', month: 'December 2026', amountPkr: 28000, status: 'pending' },
    ],
    activeBookingsCount: 2,
  },
  {
    id: 'BIZ-003',
    companyName: 'Beacon Crest Academy (Demo)',
    businessType: 'School',
    city: 'Multan',
    locations: [
      { id: 'LOC-4', name: 'Senior Campus', locality: 'Model Town', address: 'Block C Education Lane, Model Town (Demo)' },
      { id: 'LOC-5', name: 'Junior Campus', locality: 'Shah Rukn-e-Alam Colony', address: 'Phase 2 Road (Demo)' },
    ],
    contractPlan: 'Campus Electrical, RO & Plumbing SLA',
    monthlyRetainerPkr: 52000,
    contractRenewalDate: '2027-08-01',
    assignedLeadWorkerIds: ['WRK-002', 'WRK-003', 'WRK-008'],
    recurringSchedule: 'Every Saturday (8:30 AM)',
    monthlyInvoices: [{ invoiceNumber: 'INV-BIZ-2026-11-BC', month: 'November 2026', amountPkr: 52000, status: 'paid' }],
    activeBookingsCount: 2,
  },
  {
    id: 'BIZ-004',
    companyName: 'Saddar Textile Emporium (Demo)',
    businessType: 'Retail Store',
    city: 'Multan',
    locations: [{ id: 'LOC-6', name: 'Flagship Showroom', locality: 'Cantt', address: 'Cantt Bazar Main Wing (Demo)' }],
    contractPlan: 'Retail Lighting & Chiller AC Care',
    monthlyRetainerPkr: 22000,
    contractRenewalDate: '2027-05-10',
    assignedLeadWorkerIds: ['WRK-001', 'WRK-002'],
    recurringSchedule: 'Monthly 5th (10:00 AM)',
    monthlyInvoices: [{ invoiceNumber: 'INV-BIZ-2026-11-ST', month: 'November 2026', amountPkr: 22000, status: 'paid' }],
    activeBookingsCount: 1,
  },
  {
    id: 'BIZ-005',
    companyName: 'Palm Grove Housing Society Office (Demo)',
    businessType: 'Housing Society',
    city: 'Multan',
    locations: [{ id: 'LOC-7', name: 'Community Club & Security Gate', locality: 'DHA Multan', address: 'Sector K Boulevard (Demo)' }],
    contractPlan: 'Society Streetlight, CCTV & Pump AMC',
    monthlyRetainerPkr: 65000,
    contractRenewalDate: '2027-09-01',
    assignedLeadWorkerIds: ['WRK-002', 'WRK-005', 'WRK-011'],
    recurringSchedule: 'Weekly Wednesday Facility Check',
    monthlyInvoices: [{ invoiceNumber: 'INV-BIZ-2026-11-PG', month: 'November 2026', amountPkr: 65000, status: 'paid' }],
    activeBookingsCount: 4,
  },
  {
    id: 'BIZ-006',
    companyName: 'Gulgasht Residency Heights (Demo)',
    businessType: 'Apartment Building',
    city: 'Multan',
    locations: [{ id: 'LOC-8', name: 'Tower A & B Common Areas', locality: 'Gulgasht Colony', address: 'Zakariya Link Road (Demo)' }],
    contractPlan: 'Common Area Tank, Pump & Generator Care',
    monthlyRetainerPkr: 36000,
    contractRenewalDate: '2027-03-20',
    assignedLeadWorkerIds: ['WRK-003', 'WRK-012'],
    recurringSchedule: 'Bi-weekly Thursday',
    monthlyInvoices: [{ invoiceNumber: 'INV-BIZ-2026-11-GR', month: 'November 2026', amountPkr: 36000, status: 'paid' }],
    activeBookingsCount: 2,
  },
  {
    id: 'BIZ-007',
    companyName: 'Indus Property Managers (Demo)',
    businessType: 'Property Management',
    city: 'Multan',
    locations: [
      { id: 'LOC-9', name: 'Managed Villa Cluster 1', locality: 'Buch Executive Villas', address: 'Phase 1 Villas (Demo)' },
      { id: 'LOC-10', name: 'Managed Villa Cluster 2', locality: 'Wapda Town', address: 'Phase 2 Block E (Demo)' },
    ],
    contractPlan: 'Landlord Turnkey Handover & Snag Plan',
    monthlyRetainerPkr: 48000,
    contractRenewalDate: '2027-07-01',
    assignedLeadWorkerIds: ['WRK-004', 'WRK-007', 'WRK-009'],
    recurringSchedule: 'On-demand SLA (4-hour dispatch)',
    monthlyInvoices: [{ invoiceNumber: 'INV-BIZ-2026-11-IP', month: 'November 2026', amountPkr: 48000, status: 'paid' }],
    activeBookingsCount: 3,
  },
  {
    id: 'BIZ-008',
    companyName: 'Nishtar Diagnostic Clinic (Demo)',
    businessType: 'Office',
    city: 'Multan',
    locations: [{ id: 'LOC-11', name: 'Diagnostic Wing', locality: 'Nawan Shehr', address: 'Nishtar Link Road (Demo)' }],
    contractPlan: 'Clinic HVAC, RO & UPS Priority SLA',
    monthlyRetainerPkr: 32000,
    contractRenewalDate: '2027-05-01',
    assignedLeadWorkerIds: ['WRK-001', 'WRK-012'],
    recurringSchedule: 'Every 1st Sunday (7:30 AM)',
    monthlyInvoices: [{ invoiceNumber: 'INV-BIZ-2026-11-ND', month: 'November 2026', amountPkr: 32000, status: 'paid' }],
    activeBookingsCount: 1,
  },
];

export const DEMO_ACCOUNTS_SEED: DemoAccount[] = [
  {
    id: 'DEMO-ACC-CUSTOMER',
    name: 'Amina Tariq',
    email: 'customer@homegrid.example',
    role: 'customer',
    roleLabel: 'Customer (Active)',
    subtitle: 'Has active bookings, Start/Completion OTP demo, invoices & claims',
    linkedCustomerId: 'CUS-001',
    demoPassword: 'HomeGridDemo!2026',
  },
  {
    id: 'DEMO-ACC-NEW-CUSTOMER',
    name: 'Bilal Mahmood',
    email: 'newcustomer@homegrid.example',
    role: 'customer',
    roleLabel: 'New Customer',
    subtitle: 'Eligible for HOMEGRID10 / FIRSTFIX first-booking promos',
    linkedCustomerId: 'CUS-002',
    demoPassword: 'HomeGridDemo!2026',
  },
  {
    id: 'DEMO-ACC-WORKER',
    name: 'Muhammad Usman',
    email: 'worker@homegrid.example',
    role: 'worker',
    roleLabel: 'Verified Professional',
    subtitle: 'AC Technician — receives bookings, enters customer OTPs, views 85% earnings',
    linkedWorkerId: 'WRK-001',
    demoPassword: 'HomeGridDemo!2026',
  },
  {
    id: 'DEMO-ACC-APPLICANT',
    name: 'Kamran Bhatti',
    email: 'applicant@homegrid.example',
    role: 'worker',
    roleLabel: 'Pending Applicant',
    subtitle: 'In verification queue — cannot receive customer bookings until approved',
    linkedWorkerId: 'WRK-083',
    demoPassword: 'HomeGridDemo!2026',
  },
  {
    id: 'DEMO-ACC-ADMIN',
    name: 'Zara Qureshi',
    email: 'admin@homegrid.example',
    role: 'admin',
    roleLabel: 'Administrator',
    subtitle: 'Full operations, catalog pricing, cities, promos, vetting & audit logs',
    demoPassword: 'HomeGridDemo!2026',
  },
  {
    id: 'DEMO-ACC-VERIFICATION',
    name: 'Tariq Gilani',
    email: 'verification@homegrid.example',
    role: 'verification_officer',
    roleLabel: 'Verification Officer',
    subtitle: 'Reviews demo CNIC, police certificates, address & skills assessments',
    demoPassword: 'HomeGridDemo!2026',
  },
  {
    id: 'DEMO-ACC-SUPPORT',
    name: 'Sanaullah Khan',
    email: 'support@homegrid.example',
    role: 'support_agent',
    roleLabel: 'Support Agent (HomeGrid Care)',
    subtitle: 'Handles customer complaints, no-show reassignments & safety escalations',
    demoPassword: 'HomeGridDemo!2026',
  },
  {
    id: 'DEMO-ACC-FINANCE',
    name: 'Nadia Sheikh',
    email: 'finance@homegrid.example',
    role: 'finance_manager',
    roleLabel: 'Finance Manager',
    subtitle: 'Reconciles transactions, 15% commission, worker settlements & refunds',
    demoPassword: 'HomeGridDemo!2026',
  },
  {
    id: 'DEMO-ACC-BUSINESS',
    name: 'Multan Horizon Group',
    email: 'business@homegrid.example',
    role: 'business',
    roleLabel: 'Business Customer',
    subtitle: 'Commercial multi-location maintenance contracts & monthly invoices',
    linkedCustomerId: 'CUS-003',
    linkedBusinessId: 'BIZ-001',
    demoPassword: 'HomeGridDemo!2026',
  },
];
