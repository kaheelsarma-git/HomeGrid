import type { VerificationApplication, VerificationDocument, VerificationStatus } from '../types/homegrid.ts';
import { WORKERS_SEED } from './workers.ts';

const ALL_STATUSES: VerificationStatus[] = [
  'application_submitted',
  'cnic_review_pending',
  'identity_verified',
  'police_clearance_pending',
  'police_clearance_reviewed',
  'address_verification_pending',
  'address_verified',
  'skills_assessment_scheduled',
  'skills_assessment_passed',
  'additional_info_required',
  'approved',
  'rejected',
  'suspended',
  'verification_expired',
];

const OFFICERS = ['Tariq Gilani (VO-01)', 'Humaira Ansari (VO-02)', 'Farhan Qureshi (VO-03)'];

function buildDocuments(workerId: string, status: VerificationStatus): VerificationDocument[] {
  const isApproved = status === 'approved';
  const isRejected = status === 'rejected';
  const isInfoReq = status === 'additional_info_required';

  const docState = (stageIndex: number): VerificationDocument['status'] => {
    if (isApproved) return 'verified';
    if (isRejected && stageIndex === 3) return 'rejected';
    if (isInfoReq && stageIndex === 4) return 'resubmit_required';
    if (status === 'skills_assessment_passed' && stageIndex <= 6) return 'verified';
    if (status === 'address_verified' && stageIndex <= 4) return 'verified';
    if (status === 'police_clearance_reviewed' && stageIndex <= 3) return 'verified';
    if (status === 'identity_verified' && stageIndex <= 2) return 'verified';
    return stageIndex < 2 ? 'pending' : 'pending';
  };

  const docTypes: VerificationDocument['docType'][] = [
    'CNIC Front',
    'CNIC Back',
    'Profile Photograph',
    'Police Character Certificate',
    'Proof of Residence',
    'Training Certificate',
    'Skills Assessment Report',
    'Employment Reference',
  ];

  return docTypes.map((docType, idx) => ({
    id: `DOC-${workerId}-${idx + 1}`,
    docType,
    status: docState(idx),
    maskedRef: `DEMO-${workerId}-D${idx + 1}`,
    uploadedAt: '2026-11-10',
    watermark: 'DEMO DOCUMENT — NOT VALID FOR IDENTIFICATION',
    reviewerNote:
      isInfoReq && idx === 4
        ? 'Utility bill name does not match applicant; please upload clear proof of residence.'
        : isRejected && idx === 3
        ? 'Sample demo rejection test case: expired clearance document.'
        : undefined,
  }));
}

export const VERIFICATION_APPLICATIONS_SEED: VerificationApplication[] = WORKERS_SEED.slice(49, 105).map(
  (worker, idx) => {
    // Distribute across all 14 statuses cleanly, keeping WRK-083 (applicant@homegrid.example) in pending review!
    const status: VerificationStatus =
      worker.id === 'WRK-083'
        ? 'skills_assessment_scheduled'
        : idx < 22
        ? worker.verificationStatus
        : ALL_STATUSES[idx % ALL_STATUSES.length];

    return {
      id: `VER-${String(idx + 1).padStart(3, '0')}`,
      workerId: worker.id,
      workerName: worker.fullName,
      tradeTitle: worker.tradeTitle,
      city: worker.cityId.replace('city-', '').toUpperCase(),
      locality: worker.coverageZones[0] ?? 'Bosan Road',
      maskedCnic: `XXXXX-XXXX${String(100 + (idx % 900)).slice(-3)}-X`,
      maskedPhone: `+92 301-XXXX${String(200 + (idx % 799)).slice(-3)}`,
      maskedAddress: `House #XX, Street #X, ${worker.coverageZones[0] ?? 'Bosan Road'} (Demo Masked)`,
      submittedAt: `2026-11-${String((idx % 25) + 1).padStart(2, '0')}`,
      updatedAt: `2026-12-${String((idx % 12) + 1).padStart(2, '0')}`,
      status,
      assignedOfficer: OFFICERS[idx % OFFICERS.length],
      skillsScore: status === 'approved' || status === 'skills_assessment_passed' ? 84 + (idx % 15) : undefined,
      rejectionReason:
        status === 'rejected'
          ? 'Demo test record: Submitted background clearance date exceeded 6-month validity window.'
          : undefined,
      appealNote:
        status === 'rejected' && idx % 2 === 0
          ? 'Applicant submitted updated clearance receipt for secondary officer review.'
          : undefined,
      expiryDate: status === 'verification_expired' ? '2026-11-30' : '2027-11-30',
      documents: buildDocuments(worker.id, status),
    };
  }
);
