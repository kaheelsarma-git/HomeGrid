import type { PortfolioEntry, VerificationStatus, WorkerProfile } from '../types/homegrid.ts';
import { CATEGORIES_SEED } from './categories.ts';
import { SERVICES_SEED } from './services.ts';

const IMG_HERO = '/src/assets/images/hero_pakistani_technician_1797292659738.jpg';
const IMG_AC = '/src/assets/images/service_ac_repair_1797292659722.jpg';
const IMG_ELEC = '/src/assets/images/service_electrical_1797292660449.jpg';
const IMG_PLUMB = '/src/assets/images/service_plumbing_1797292660602.jpg';
const IMG_CARP = '/src/assets/images/service_carpentry_1797292660893.jpg';
const IMG_SOLAR = '/src/assets/images/service_solar_cleaning_1797292661468.jpg';

const FEATURED_SEED_WORKERS: Array<{
  id: string;
  fullName: string;
  gender: 'male' | 'female';
  categoryId: string;
  tradeTitle: string;
  years: number;
  hub: string;
  zones: string[];
  languages: string[];
  bio: string;
}> = [
  {
    id: 'WRK-001',
    fullName: 'Muhammad Usman',
    gender: 'male',
    categoryId: 'cat-ac',
    tradeTitle: 'AC & Refrigeration Technician',
    years: 6,
    hub: 'Bosan Road, Multan',
    zones: ['Bosan Road', 'DHA Multan', 'Cantt', 'Gulgasht Colony'],
    languages: ['Urdu', 'Saraiki', 'Punjabi'],
    bio: 'Specialized in split & DC inverter AC servicing, vacuum-pumped installations, flare leak diagnostics, and cooling efficiency audits across Multan.',
  },
  {
    id: 'WRK-002',
    fullName: 'Ali Raza',
    gender: 'male',
    categoryId: 'cat-electrical',
    tradeTitle: 'Licensed Residential Electrician',
    years: 7,
    hub: 'Gulgasht Colony, Multan',
    zones: ['Gulgasht Colony', 'Model Town', 'Bosan Road', 'Cantt'],
    languages: ['Urdu', 'Saraiki', 'English'],
    bio: 'Focuses on distribution board balancing, RCCB earth-leakage troubleshooting, UPS changeover wiring, and safe switchboard repairs.',
  },
  {
    id: 'WRK-003',
    fullName: 'Ahmed Hassan',
    gender: 'male',
    categoryId: 'cat-plumbing',
    tradeTitle: 'Plumbing & Sanitary Specialist',
    years: 8,
    hub: 'Cantt, Multan',
    zones: ['Cantt', 'DHA Multan', 'Wapda Town', 'Model Town'],
    languages: ['Urdu', 'Punjabi'],
    bio: 'Expert in PPRC thermal pipe fusion, concealed bathroom leakage detection, water motor priming, and European sanitary fittings.',
  },
  {
    id: 'WRK-004',
    fullName: 'Abdul Rehman',
    gender: 'male',
    categoryId: 'cat-carpentry',
    tradeTitle: 'Master Carpenter & Woodworker',
    years: 9,
    hub: 'Model Town, Multan',
    zones: ['Model Town', 'Buch Executive Villas', 'Gulgasht Colony', 'Shah Rukn-e-Alam Colony'],
    languages: ['Urdu', 'Saraiki'],
    bio: 'Handles solid-wood door alignment, soft-close hydraulic kitchen cabinet hinges, sliding wardrobe tracks, and precision flat-pack assembly.',
  },
  {
    id: 'WRK-005',
    fullName: 'Muhammad Bilal',
    gender: 'male',
    categoryId: 'cat-solar',
    tradeTitle: 'Solar Systems & Inverter Technician',
    years: 5,
    hub: 'DHA Multan',
    zones: ['DHA Multan', 'Wapda Town', 'Bosan Road', 'Royal Orchard'],
    languages: ['Urdu', 'English', 'Saraiki'],
    bio: 'Certified solar maintenance technician for soft-brush panel washing, MC4 DC crimping, earthing verification, and hybrid inverter tuning.',
  },
  {
    id: 'WRK-006',
    fullName: 'Hamza Khan',
    gender: 'male',
    categoryId: 'cat-appliances',
    tradeTitle: 'Home Appliance Technician',
    years: 6,
    hub: 'Shah Rukn-e-Alam Colony, Multan',
    zones: ['Shah Rukn-e-Alam Colony', 'Mumtazabad', 'Gulgasht Colony', 'Cantt'],
    languages: ['Urdu', 'Saraiki'],
    bio: 'Diagnoses automatic washing machines, microwave ovens, water dispensers, and kitchen chimneys with honest repair-vs-replace estimates.',
  },
  {
    id: 'WRK-007',
    fullName: 'Imran Shah',
    gender: 'male',
    categoryId: 'cat-painting',
    tradeTitle: 'Wall Care & Painting Lead',
    years: 10,
    hub: 'Nawan Shehr, Multan',
    zones: ['Nawan Shehr', 'Cantt', 'Bosan Road', 'Model Town'],
    languages: ['Urdu', 'Saraiki', 'Punjabi'],
    bio: 'Specializes in moisture-meter damp wall assessments, crack putty finishing, neat emulsion repainting, and wallpaper hanging.',
  },
  {
    id: 'WRK-008',
    fullName: 'Asad Mahmood',
    gender: 'male',
    categoryId: 'cat-handyman',
    tradeTitle: 'Multi-Skill Home Handyman',
    years: 5,
    hub: 'Wapda Town, Multan',
    zones: ['Wapda Town', 'DHA Multan', 'Buch Executive Villas', 'Royal Orchard'],
    languages: ['Urdu', 'English'],
    bio: 'Laser-leveled LED TV wall mounting, curtain brackets, anti-fungal silicone sealing, and rapid household snag-list visits.',
  },
  {
    id: 'WRK-009',
    fullName: 'Ayesha Noor',
    gender: 'female',
    categoryId: 'cat-cleaning',
    tradeTitle: 'Senior Home Cleaning Specialist',
    years: 4,
    hub: 'Gulgasht Colony, Multan',
    zones: ['Gulgasht Colony', 'DHA Multan', 'Cantt', 'Model Town'],
    languages: ['Urdu', 'Saraiki', 'English'],
    bio: 'Leads women-preferred residential kitchen degreasing, bathroom descaling, and Eid/Ramadan family deep-cleaning visits.',
  },
  {
    id: 'WRK-010',
    fullName: 'Sana Malik',
    gender: 'female',
    categoryId: 'cat-cleaning',
    tradeTitle: 'Cleaning & Sanitization Supervisor',
    years: 5,
    hub: 'DHA Multan',
    zones: ['DHA Multan', 'Wapda Town', 'Bosan Road', 'Buch Executive Villas'],
    languages: ['Urdu', 'English'],
    bio: 'Supervises apartment move-in sanitization, sofa & mattress extraction, and female-only household cleaning teams.',
  },
  {
    id: 'WRK-011',
    fullName: 'Faisal Ahmed',
    gender: 'male',
    categoryId: 'cat-cctv',
    tradeTitle: 'CCTV & Smart Security Technician',
    years: 6,
    hub: 'Cantt, Multan',
    zones: ['Cantt', 'Bosan Road', 'DHA Multan', 'Saddar & Cantt Bazar'],
    languages: ['Urdu', 'English'],
    bio: 'Installs HD/IP surveillance cameras, DVR/NVR mobile playback, video intercoms, and smart digital door locks.',
  },
  {
    id: 'WRK-012',
    fullName: 'Zain Abbas',
    gender: 'male',
    categoryId: 'cat-ups',
    tradeTitle: 'UPS & Battery Systems Technician',
    years: 5,
    hub: 'Mumtazabad, Multan',
    zones: ['Mumtazabad', 'Shah Rukn-e-Alam Colony', 'Bahawalpur Road', 'Cantt'],
    languages: ['Urdu', 'Saraiki'],
    bio: 'Handles 12V/24V UPS wiring, tubular battery specific-gravity audits, lug crimping, and backup overload isolation.',
  },
];

const MALE_FIRST = [
  'Usman', 'Bilal', 'Saad', 'Kamran', 'Tariq', 'Farhan', 'Noman', 'Salman', 'Waqas', 'Kashif',
  'Zeeshan', 'Junaid', 'Adnan', 'Rizwan', 'Shoaib', 'Sajid', 'Nadeem', 'Khalid', 'Arslan', 'Taimoor',
  'Mubashir', 'Hassan', 'Umair', 'Daniyal', 'Fahad', 'Ahsan', 'Yasir', 'Babar', 'Shahzad', 'Irfan',
];
const LAST_NAMES = [
  'Qureshi', 'Gilani', 'Makhdoom', 'Hashmi', 'Malik', 'Chaudhry', 'Bhatti', 'Sheikh', 'Siddiqui', 'Ansari',
  'Rana', 'Rajput', 'Khakwani', 'Boson', 'Lashari', 'Abbasi', 'Awan', 'Kamboh', 'Sial', 'Warraich',
];
const FEMALE_NAMES = [
  'Hira Fatima', 'Nadia Zahid', 'Rabia Bukhari', 'Sadia Tariq', 'Mehwish Iqbal', 'Amna Nawaz',
  'Kiran Aslam', 'Farah Jabeen', 'Zainab Gillani', 'Samina Kausar',
];

const MULTAN_ZONES = [
  'Bosan Road', 'DHA Multan', 'Cantt', 'Gulgasht Colony', 'Model Town',
  'Shah Rukn-e-Alam Colony', 'Wapda Town', 'Buch Executive Villas', 'Royal Orchard',
  'Nawan Shehr', 'Mumtazabad', 'Bahawalpur Road', 'Sher Shah Road', 'Saddar & Cantt Bazar',
];

function avatarForCategory(catId: string): string {
  switch (catId) {
    case 'cat-ac':
      return IMG_AC;
    case 'cat-electrical':
    case 'cat-cctv':
    case 'cat-ups':
    case 'cat-networking':
    case 'cat-smarthome':
    case 'cat-emergency':
      return IMG_ELEC;
    case 'cat-plumbing':
    case 'cat-geyser':
    case 'cat-waterproofing':
    case 'cat-filtration':
      return IMG_PLUMB;
    case 'cat-carpentry':
    case 'cat-handyman':
    case 'cat-painting':
    case 'cat-renovation':
    case 'cat-moving':
      return IMG_CARP;
    case 'cat-solar':
    case 'cat-gardening':
      return IMG_SOLAR;
    default:
      return IMG_HERO;
  }
}

const servicesByCat = new Map<string, string[]>();
for (const srv of SERVICES_SEED) {
  const arr = servicesByCat.get(srv.categoryId) ?? [];
  arr.push(srv.id);
  servicesByCat.set(srv.categoryId, arr);
}

const catById = new Map(CATEGORIES_SEED.map((c) => [c.id, c]));

function createWorker(index: number): WorkerProfile {
  const feat = FEATURED_SEED_WORKERS[index];
  const workerId = `WRK-${String(index + 1).padStart(3, '0')}`;

  if (feat) {
    const offered = servicesByCat.get(feat.categoryId) ?? [];
    const portfolio: PortfolioEntry[] = [
      {
        id: `PF-${workerId}-1`,
        workerId,
        title: `${catById.get(feat.categoryId)?.name ?? 'Service'} Completed in ${feat.zones[0]}`,
        categoryId: feat.categoryId,
        locality: feat.zones[0],
        completedDate: '2026-11-18',
        summary: `Verified demo showcase job completed cleanly under fixed pricing in ${feat.zones[0]}.`,
        beforeCaption: 'Initial fault inspection documented on arrival.',
        afterCaption: 'Post-service safety test and customer OTP completion logged.',
        imageUrl: avatarForCategory(feat.categoryId),
      },
      {
        id: `PF-${workerId}-2`,
        workerId,
        title: `Preventive Home Visit in ${feat.zones[1] ?? feat.zones[0]}`,
        categoryId: feat.categoryId,
        locality: feat.zones[1] ?? feat.zones[0],
        completedDate: '2026-11-29',
        summary: 'Zero unauthorized extras; itemized digital invoice settled upon inspection.',
        beforeCaption: 'Pre-work diagnostic reading logged.',
        afterCaption: 'Clean workspace restoration verified.',
        imageUrl: avatarForCategory(feat.categoryId),
      },
    ];

    return {
      id: workerId,
      publicCode: `HG-PRO-${101 + index}`,
      fullName: feat.fullName,
      publicName: feat.fullName,
      gender: feat.gender,
      primaryCategoryId: feat.categoryId,
      tradeTitle: feat.tradeTitle,
      specializations: offered.slice(0, 4).map((sid) => SERVICES_SEED.find((s) => s.id === sid)?.name ?? sid),
      yearsExperience: feat.years,
      bio: feat.bio,
      certifications: ['HomeGrid Demo Safety Training', 'Trade Competency Assessment Passed'],
      languages: feat.languages,
      cityId: 'city-multan',
      coverageZones: feat.zones,
      operationalHub: feat.hub,
      availableToday: true,
      weeklySchedule: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      completedJobs: 0,
      cancelledJobs: 0,
      rating: 4.8,
      reviewCount: 0,
      onTimePct: 95 + (index % 4),
      acceptancePct: 91 + (index % 7),
      repeatCustomerPct: 38 + (index % 20),
      verificationStatus: 'approved',
      badges: {
        identityDemoVerified: true,
        policeCheckReviewed: true,
        addressDemoVerified: true,
        skillsAssessed: true,
      },
      accountStatus: 'active',
      joiningDate: `2025-0${(index % 8) + 1}-12`,
      avatarUrl: index === 0 ? IMG_HERO : avatarForCategory(feat.categoryId),
      serviceIdsOffered: offered,
      portfolio,
      isDemoFeatured: true,
    };
  }

  // Remaining 93 workers (total 105)
  const isFemale = index >= 85 && index < 95;
  const cat = isFemale
    ? catById.get(index % 2 === 0 ? 'cat-cleaning' : 'cat-pest')!
    : CATEGORIES_SEED[index % CATEGORIES_SEED.length];
  const fullName = isFemale
    ? FEMALE_NAMES[(index - 85) % FEMALE_NAMES.length]
    : `${MALE_FIRST[index % MALE_FIRST.length]} ${LAST_NAMES[(index * 3 + 7) % LAST_NAMES.length]}`;

  const zStart = index % MULTAN_ZONES.length;
  const zones = [
    MULTAN_ZONES[zStart],
    MULTAN_ZONES[(zStart + 1) % MULTAN_ZONES.length],
    MULTAN_ZONES[(zStart + 3) % MULTAN_ZONES.length],
  ];

  // City distribution: 85 in Multan, 20 across Lahore/Islamabad/Rawalpindi/Karachi pilots
  let cityId = 'city-multan';
  let hub = `${zones[0]}, Multan`;
  if (index >= 95 && index < 100) {
    cityId = 'city-lahore';
    hub = 'Gulberg III, Lahore';
  } else if (index >= 100 && index < 102) {
    cityId = 'city-islamabad';
    hub = 'Sector G-11, Islamabad';
  } else if (index >= 102 && index < 104) {
    cityId = 'city-rawalpindi';
    hub = 'Chaklala Scheme III, Rawalpindi';
  } else if (index >= 104) {
    cityId = 'city-karachi';
    hub = 'PECHS, Karachi';
  }

  // Verification status mix: 82 approved, 15 pending/review, 4 suspended, 4 expired/rejected
  let verificationStatus: VerificationStatus = 'approved';
  let accountStatus: WorkerProfile['accountStatus'] = 'active';
  if (index >= 82 && index < 97) {
    const pendingStatuses: VerificationStatus[] = [
      'application_submitted',
      'cnic_review_pending',
      'police_clearance_pending',
      'address_verification_pending',
      'skills_assessment_scheduled',
      'additional_info_required',
    ];
    verificationStatus = pendingStatuses[(index - 82) % pendingStatuses.length];
    accountStatus = 'pending';
  } else if (index >= 97 && index < 101) {
    verificationStatus = 'suspended';
    accountStatus = 'suspended';
  } else if (index >= 101) {
    verificationStatus = index % 2 === 0 ? 'verification_expired' : 'approved';
    accountStatus = verificationStatus === 'approved' ? 'active' : 'expired';
  }

  const isApproved = verificationStatus === 'approved';
  const offered = servicesByCat.get(cat.id) ?? [];
  const years = 2 + (index % 11);

  const portfolio: PortfolioEntry[] = isApproved
    ? [
        {
          id: `PF-${workerId}-1`,
          workerId,
          title: `${cat.name} Project in ${zones[0]}`,
          categoryId: cat.id,
          locality: zones[0],
          completedDate: `2026-10-${String((index % 20) + 10).padStart(2, '0')}`,
          summary: `Completed ${cat.name.toLowerCase()} assignment following HomeGrid safety checklist.`,
          beforeCaption: 'Arrival condition logged.',
          afterCaption: 'Verified clean completion.',
          imageUrl: avatarForCategory(cat.id),
        },
      ]
    : [];

  return {
    id: workerId,
    publicCode: `HG-PRO-${101 + index}`,
    fullName,
    publicName: fullName,
    gender: isFemale ? 'female' : 'male',
    primaryCategoryId: cat.id,
    tradeTitle: `${cat.name.replace(' Services', '')} Specialist`,
    specializations: offered.slice(0, 3).map((sid) => SERVICES_SEED.find((s) => s.id === sid)?.name ?? sid),
    yearsExperience: years,
    bio: `${years} years of field experience in ${cat.name.toLowerCase()} across ${hub}. Committed to transparent upfront estimates and neat workmanship.`,
    certifications: isApproved ? ['HomeGrid Demo Safety Orientation', 'Practical Trade Check'] : ['Application In Progress'],
    languages: index % 3 === 0 ? ['Urdu', 'Saraiki', 'Punjabi'] : ['Urdu', 'Saraiki'],
    cityId,
    coverageZones: cityId === 'city-multan' ? zones : [hub.split(',')[0]],
    operationalHub: hub,
    availableToday: isApproved && index % 5 !== 0,
    weeklySchedule: index % 4 === 0 ? ['Mon', 'Tue', 'Wed', 'Thu', 'Sat', 'Sun'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    completedJobs: 0,
    cancelledJobs: 0,
    rating: 4.5,
    reviewCount: 0,
    onTimePct: 86 + (index % 13),
    acceptancePct: 84 + (index % 15),
    repeatCustomerPct: 24 + (index % 35),
    verificationStatus,
    badges: {
      identityDemoVerified: isApproved || verificationStatus === 'skills_assessment_scheduled',
      policeCheckReviewed: isApproved,
      addressDemoVerified: isApproved,
      skillsAssessed: isApproved,
    },
    accountStatus,
    joiningDate: `2025-${String((index % 11) + 1).padStart(2, '0')}-${String((index % 25) + 1).padStart(2, '0')}`,
    avatarUrl: avatarForCategory(cat.id),
    serviceIdsOffered: offered,
    portfolio,
    isDemoFeatured: false,
  };
}

export const WORKERS_SEED: WorkerProfile[] = Array.from({ length: 105 }, (_, i) => createWorker(i));
