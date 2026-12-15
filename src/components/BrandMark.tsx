import React, { useState } from 'react';
import { Wrench } from 'lucide-react';
import type { BookingStatus, PaymentMethod, VerificationStatus } from '../types/homegrid.ts';

export function HomeGridLogo({ compact = false, lightText = true }: { compact?: boolean; lightText?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="14" fill="#0F172A" stroke="#334155" strokeWidth="2" />
        <path
          d="M32 12L12 29v21h14V38h12v12h14V29L32 12z"
          stroke="#F59E0B"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <line x1="22" y1="30" x2="42" y2="30" stroke="#059669" strokeWidth="2.5" />
        <line x1="32" y1="20" x2="32" y2="38" stroke="#059669" strokeWidth="2.5" />
        <circle cx="32" cy="24" r="3.2" fill="#059669" />
        <circle cx="23" cy="30" r="2.6" fill="#F59E0B" />
        <circle cx="41" cy="30" r="2.6" fill="#F59E0B" />
      </svg>
      {!compact && (
        <span
          className={`font-display text-lg font-bold tracking-tight ${
            lightText ? 'text-white' : 'text-slate-900 dark:text-white'
          }`}
        >
          HomeGrid
        </span>
      )}
    </span>
  );
}

export function formatPkr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `PKR ${safe.toLocaleString('en-PK')}`;
}

export function formatBookingStatus(status: BookingStatus): string {
  const map: Record<BookingStatus, string> = {
    pending: 'Pending',
    payment_authorization_pending: 'Payment Auth Pending',
    awaiting_worker_acceptance: 'Awaiting Pro Acceptance',
    worker_assigned: 'Professional Assigned',
    confirmed: 'Confirmed',
    worker_en_route: 'Technician En Route',
    worker_arrived: 'Technician Arrived',
    arrival_verification_pending: 'Start OTP Pending',
    inspection_in_progress: 'Inspection In Progress',
    quotation_awaiting_approval: 'Quotation Awaiting Approval',
    work_in_progress: 'Work In Progress',
    completion_verification_pending: 'Completion OTP Pending',
    completed: 'Completed',
    payment_settled: 'Payment Settled',
    warranty_active: 'Warranty Active',
    rescheduled: 'Rescheduled',
    disputed: 'Disputed / Under Review',
    cancelled: 'Cancelled',
    refunded: 'Refunded',
  };
  return map[status] ?? status;
}

export function formatVerificationStatus(status: VerificationStatus): string {
  const map: Record<VerificationStatus, string> = {
    application_submitted: 'Application Submitted',
    cnic_review_pending: 'CNIC Review Pending',
    identity_verified: 'Identity Demo Checked',
    police_clearance_pending: 'Police Clearance Pending',
    police_clearance_reviewed: 'Police Check Reviewed',
    address_verification_pending: 'Address Check Pending',
    address_verified: 'Address Demo Checked',
    skills_assessment_scheduled: 'Skills Assessment Scheduled',
    skills_assessment_passed: 'Skills Assessment Passed',
    additional_info_required: 'Additional Info Required',
    approved: 'Demo Verified & Approved',
    rejected: 'Rejected',
    suspended: 'Suspended',
    verification_expired: 'Verification Expired',
  };
  return map[status] ?? status;
}

export function formatPaymentMethod(method: PaymentMethod): string {
  const map: Record<PaymentMethod, string> = {
    cash_on_completion: 'Cash on Completion',
    jazzcash: 'JazzCash (Sandbox)',
    easypaisa: 'Easypaisa (Sandbox)',
    raast: 'Raast Instant (Sandbox)',
    bank_transfer: 'Bank Transfer (Sandbox)',
    card: 'Debit / Credit Card (Sandbox)',
  };
  return map[method] ?? method;
}

export function SafeServiceImage({
  src,
  alt,
  className = 'h-44 w-full object-cover',
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 ${className}`}
      >
        <Wrench className="mb-1.5 h-7 w-7 text-emerald-600 dark:text-emerald-400" />
        <span className="px-3 text-center text-xs font-medium">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
