import type { ServiceFAQ, ServiceItem } from '../types/homegrid.ts';

export interface CompactServiceSpec {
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
  inspectionFeePkr?: number;
  estimatedMaterialPkr?: number;
  estimatedDurationMin: number;
  professionalsRequired?: number;
  includedLabor: string[];
  includedMaterials?: string[];
  excludedItems: string[];
  toolsRequired: string[];
  customerPreparation: string;
  safetyConsiderations: string;
  serviceLimitations: string;
  warrantyDays: number;
  popular?: boolean;
  imageUrl: string;
  faqs?: ServiceFAQ[];
}

const DEFAULT_SLOTS = ['09:00 AM', '11:00 AM', '01:00 PM', '03:00 PM', '05:00 PM'];

export function buildService(spec: CompactServiceSpec, allInCategoryIds: string[]): ServiceItem {
  const inspectionFeePkr = spec.inspectionFeePkr ?? 0;
  const estimatedMaterialPkr = spec.estimatedMaterialPkr ?? 0;
  const basePricePkr =
    spec.pricingMode === 'fixed'
      ? spec.laborPricePkr + inspectionFeePkr
      : inspectionFeePkr > 0
      ? inspectionFeePkr
      : spec.laborPricePkr;

  const durationLabel =
    spec.estimatedDurationMin >= 60
      ? `${Math.max(30, spec.estimatedDurationMin - 15)}–${spec.estimatedDurationMin} min`
      : `${spec.estimatedDurationMin} min`;

  const defaultFaqs: ServiceFAQ[] = [
    {
      question: `Are spare parts or materials included in ${spec.name}?`,
      answer:
        spec.includedMaterials && spec.includedMaterials.length > 0
          ? `Only basic consumables (${spec.includedMaterials.join(', ')}) are included. Major parts are quoted transparently before purchase.`
          : 'Labor and diagnostics are included. Any replacement spare parts are quoted separately for your digital approval before installation.',
    },
    {
      question: 'Can the technician add extra charges on-site?',
      answer:
        'No. Under HomeGrid Protect, any additional work or part beyond the booked scope requires an itemized in-app quotation approved by you first.',
    },
    {
      question: 'When and how do I pay?',
      answer:
        'You can choose Cash on Completion or demo digital methods (JazzCash, Easypaisa, Raast, Card). You confirm completion with your Completion OTP after inspecting the work.',
    },
    {
      question: 'What if the same issue returns after completion?',
      answer:
        spec.warrantyDays > 0
          ? `This service carries a ${spec.warrantyDays}-day demo workmanship warranty. You can lodge a claim with photos directly from your booking receipt.`
          : 'Inspection-only visits do not carry a repair warranty, though any follow-on repair approved through HomeGrid includes its own service warranty.',
    },
  ];

  return {
    id: spec.id,
    categoryId: spec.categoryId,
    subcategory: spec.subcategory,
    name: spec.name,
    urduName: spec.urduName,
    romanKeywords: spec.romanKeywords,
    shortDescription: spec.shortDescription,
    detailedExplanation: spec.detailedExplanation,
    pricingMode: spec.pricingMode,
    laborPricePkr: spec.laborPricePkr,
    inspectionFeePkr,
    estimatedMaterialPkr,
    basePricePkr,
    estimatedDurationMin: spec.estimatedDurationMin,
    durationLabel,
    professionalsRequired: spec.professionalsRequired ?? 1,
    includedLabor: spec.includedLabor,
    includedMaterials: spec.includedMaterials ?? [],
    excludedItems: spec.excludedItems,
    inspectionRequirements:
      spec.pricingMode === 'inspection_based'
        ? 'On-site technical assessment precedes itemized quotation; inspection fee adjusts into approved repair where applicable.'
        : 'Visual pre-check performed at arrival before starting work; any out-of-scope fault triggers a customer-approved change order.',
    additionalChargesPolicy:
      'Zero hidden fees. Additional labor or replacement parts require a documented change-order approved digitally by the customer prior to work.',
    toolsRequired: spec.toolsRequired,
    customerPreparation: spec.customerPreparation,
    safetyConsiderations: spec.safetyConsiderations,
    serviceLimitations: spec.serviceLimitations,
    warrantyDays: spec.warrantyDays,
    warrantyCoverage:
      spec.warrantyDays > 0
        ? `${spec.warrantyDays}-day demo workmanship warranty covering defects directly tied to labor performed, excluding customer-supplied defective parts or power-surge damage.`
        : 'Diagnostic assessment only; workmanship warranty applies once a repair service is booked.',
    cancellationPolicy:
      'Free cancellation or reschedule up to 2 hours before the slot. Late cancellations after technician dispatch may incur a nominal visit adjustment.',
    availableSlots: DEFAULT_SLOTS,
    rating: 4.7,
    reviewCount: 0,
    popular: Boolean(spec.popular),
    active: true,
    imageUrl: spec.imageUrl,
    faqs: spec.faqs && spec.faqs.length >= 3 ? spec.faqs : defaultFaqs,
    relatedServiceIds: allInCategoryIds.filter((id) => id !== spec.id).slice(0, 4),
  };
}
