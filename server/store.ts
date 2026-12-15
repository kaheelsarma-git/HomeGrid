import fs from 'node:fs';
import path from 'node:path';
import { createInitialDemoDatabase, type HomeGridDatabase } from '../src/seed/index.ts';
import type { Booking, BookingStatus, InvoiceLineItem, PaymentMethod, PaymentTransaction, UserRole } from '../src/types/homegrid.ts';
import type { RegisteredCredential } from './auth.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'homegrid-demo-state.json');

export interface PersistedState {
  db: HomeGridDatabase;
  credentials: RegisteredCredential[];
  usedIdempotencyKeys: string[];
}

export const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ['payment_authorization_pending', 'awaiting_worker_acceptance', 'worker_assigned', 'confirmed', 'cancelled', 'rescheduled'],
  payment_authorization_pending: ['awaiting_worker_acceptance', 'worker_assigned', 'confirmed', 'cancelled'],
  awaiting_worker_acceptance: ['worker_assigned', 'confirmed', 'cancelled', 'rescheduled', 'disputed'],
  worker_assigned: ['confirmed', 'worker_en_route', 'cancelled', 'rescheduled', 'disputed'],
  confirmed: ['worker_en_route', 'worker_arrived', 'arrival_verification_pending', 'cancelled', 'rescheduled', 'disputed'],
  worker_en_route: ['worker_arrived', 'arrival_verification_pending', 'cancelled', 'disputed'],
  worker_arrived: ['arrival_verification_pending', 'work_in_progress', 'disputed'],
  arrival_verification_pending: ['work_in_progress', 'inspection_in_progress', 'cancelled', 'disputed'],
  inspection_in_progress: ['quotation_awaiting_approval', 'work_in_progress', 'completion_verification_pending', 'disputed'],
  quotation_awaiting_approval: ['work_in_progress', 'completion_verification_pending', 'disputed', 'cancelled'],
  work_in_progress: ['quotation_awaiting_approval', 'completion_verification_pending', 'disputed'],
  completion_verification_pending: ['completed', 'disputed'],
  completed: ['payment_settled', 'warranty_active', 'disputed', 'refunded'],
  payment_settled: ['warranty_active', 'disputed', 'refunded'],
  warranty_active: ['disputed', 'refunded'],
  rescheduled: ['confirmed', 'worker_assigned', 'cancelled'],
  disputed: ['worker_assigned', 'confirmed', 'refunded', 'completed', 'resolved' as BookingStatus].filter(Boolean) as BookingStatus[],
  cancelled: ['refunded'],
  refunded: [],
};

class HomeGridStore {
  private state: PersistedState;

  constructor() {
    this.state = this.loadOrSeed();
  }

  private loadOrSeed(): PersistedState {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, 'utf8');
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed && parsed.db && Array.isArray(parsed.db.services) && parsed.db.services.length >= 150) {
          return parsed;
        }
      }
    } catch {
      // Fall back to fresh deterministic seed if state file is corrupted
    }
    const fresh: PersistedState = {
      db: createInitialDemoDatabase(),
      credentials: [],
      usedIdempotencyKeys: [],
    };
    this.save(fresh);
    return fresh;
  }

  public save(nextState: PersistedState = this.state): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(STATE_FILE, JSON.stringify(nextState), 'utf8');
    } catch {
      // Ignore write failure in read-only edge envs while keeping live in-memory state
    }
  }

  public get db(): HomeGridDatabase {
    return this.state.db;
  }

  public get credentials(): RegisteredCredential[] {
    return this.state.credentials;
  }

  public hasIdempotencyKey(key: string): boolean {
    return this.state.usedIdempotencyKeys.includes(key);
  }

  public recordIdempotencyKey(key: string): void {
    if (!this.state.usedIdempotencyKeys.includes(key)) {
      this.state.usedIdempotencyKeys.push(key);
    }
  }

  public resetDemoDatabase(actorName = 'Demo User', actorRole: UserRole = 'admin'): HomeGridDatabase {
    this.state = {
      db: createInitialDemoDatabase(),
      credentials: [],
      usedIdempotencyKeys: [],
    };
    this.appendAudit(actorName, actorRole, 'DEMO_DATA_RESET', 'platform', 'HOMEGRID-DEMO', 'Restored full deterministic demonstration dataset.');
    this.save();
    return this.state.db;
  }

  public appendAudit(
    actorName: string,
    actorRole: UserRole,
    action: string,
    targetType: string,
    targetId: string,
    details: string
  ): void {
    this.state.db.auditLogs.unshift({
      id: `AUD-${String(this.state.db.auditLogs.length + 1).padStart(4, '0')}`,
      timestamp: new Date().toISOString(),
      actorName,
      actorRole,
      action,
      targetType,
      targetId,
      details,
    });
  }

  public canTransition(from: BookingStatus, to: BookingStatus): boolean {
    if (from === to) return false;
    return (BOOKING_TRANSITIONS[from] ?? []).includes(to);
  }

  public recordBookingPayment(
    booking: Booking,
    method: PaymentMethod,
    outcome: 'success' | 'failure' | 'timeout' | 'refund',
    idempotencyKey: string
  ): { ok: boolean; transaction?: PaymentTransaction; message: string } {
    if (outcome === 'failure') {
      booking.paymentStatus = 'failed';
      booking.updatedAt = new Date().toISOString();
      const failedTxn: PaymentTransaction = {
        id: `TXN-${String(this.state.db.payments.length + 1).padStart(4, '0')}`,
        bookingId: booking.id,
        bookingReference: booking.reference,
        customerId: booking.customerId,
        workerId: booking.workerId,
        method,
        grossServicePkr: booking.pricing.laborPkr + booking.pricing.inspectionFeePkr + booking.pricing.areaSurchargePkr,
        materialCostPkr: booking.pricing.materialsPkr,
        discountPkr: booking.pricing.discountPkr,
        platformFeePkr: booking.pricing.platformFeePkr,
        commissionRate: this.state.db.settings.commissionRatePct / 100,
        platformCommissionPkr: 0,
        workerEarningsPkr: 0,
        refundAmountPkr: 0,
        finalAmountPkr: 0,
        status: 'failed',
        settlementStatus: 'not_applicable',
        gatewayMode: 'DEMO_SANDBOX',
        idempotencyKey,
        createdAt: new Date().toISOString(),
      };
      this.state.db.payments.unshift(failedTxn);
      this.save();
      return {
        ok: false,
        transaction: failedTxn,
        message: 'Simulated sandbox payment declined by gateway. No funds deducted; please retry or choose Cash on Completion.',
      };
    }

    if (outcome === 'timeout') {
      booking.paymentStatus = 'pending';
      booking.updatedAt = new Date().toISOString();
      this.save();
      return {
        ok: false,
        message: 'Simulated sandbox gateway timeout (504). Booking remains unpaid so you can retry safely without duplicate charges.',
      };
    }

    const commissionRate = this.state.db.settings.commissionRatePct / 100;
    const laborAndFeesBase =
      booking.pricing.laborPkr + booking.pricing.inspectionFeePkr + booking.pricing.areaSurchargePkr + booking.pricing.emergencyFeePkr;
    const additionalLabor =
      booking.quotation?.status === 'approved'
        ? booking.quotation.items.filter((i) => i.type === 'labor').reduce((s, i) => s + i.totalPkr, 0)
        : 0;
    const additionalMaterials =
      booking.quotation?.status === 'approved'
        ? booking.quotation.items.filter((i) => i.type === 'material').reduce((s, i) => s + i.totalPkr, 0)
        : 0;
    const totalCommissionable = laborAndFeesBase + additionalLabor;
    const platformCommissionPkr = Math.round(totalCommissionable * commissionRate);
    const totalMaterials = booking.pricing.materialsPkr + additionalMaterials;
    const workerEarningsPkr = totalCommissionable - platformCommissionPkr + totalMaterials;

    if (outcome === 'refund') {
      booking.paymentStatus = 'fully_refunded';
      booking.status = 'refunded';
      booking.timeline.push({
        status: 'refunded',
        label: 'Simulated Demo Refund Processed',
        timestamp: new Date().toISOString(),
        actor: 'Sandbox Gateway',
      });
      booking.updatedAt = new Date().toISOString();
      const refundTxn: PaymentTransaction = {
        id: `TXN-${String(this.state.db.payments.length + 1).padStart(4, '0')}`,
        bookingId: booking.id,
        bookingReference: booking.reference,
        customerId: booking.customerId,
        workerId: booking.workerId,
        method,
        grossServicePkr: totalCommissionable,
        materialCostPkr: totalMaterials,
        discountPkr: booking.pricing.discountPkr,
        platformFeePkr: booking.pricing.platformFeePkr,
        commissionRate,
        platformCommissionPkr: 0,
        workerEarningsPkr: 0,
        refundAmountPkr: booking.pricing.totalPayablePkr,
        finalAmountPkr: 0,
        status: 'fully_refunded',
        settlementStatus: 'not_applicable',
        gatewayMode: 'DEMO_SANDBOX',
        idempotencyKey,
        createdAt: new Date().toISOString(),
      };
      this.state.db.payments.unshift(refundTxn);
      this.save();
      return { ok: true, transaction: refundTxn, message: 'Demo refund processed and recorded.' };
    }

    // Success
    booking.paymentMethod = method;
    booking.paymentStatus = 'paid';
    if (booking.status === 'completed') {
      const srv = this.state.db.services.find((s) => s.id === booking.serviceId);
      if (srv && srv.warrantyDays > 0) {
        booking.status = 'warranty_active';
        booking.warrantyEligible = true;
        const exp = new Date(Date.now() + srv.warrantyDays * 86400000).toISOString().slice(0, 10);
        booking.warrantyExpiresAt = exp;
        booking.timeline.push({
          status: 'warranty_active',
          label: `Demo Payment Settled · ${srv.warrantyDays}-Day Warranty Active`,
          timestamp: new Date().toISOString(),
          actor: 'HomeGrid Protect',
        });
      } else {
        booking.status = 'payment_settled';
        booking.timeline.push({
          status: 'payment_settled',
          label: 'Demo Payment Recorded',
          timestamp: new Date().toISOString(),
          actor: 'Sandbox Gateway',
        });
      }
    }
    booking.updatedAt = new Date().toISOString();

    const txn: PaymentTransaction = {
      id: `TXN-${String(this.state.db.payments.length + 1).padStart(4, '0')}`,
      bookingId: booking.id,
      bookingReference: booking.reference,
      customerId: booking.customerId,
      workerId: booking.workerId,
      method,
      grossServicePkr: totalCommissionable,
      materialCostPkr: totalMaterials,
      discountPkr: booking.pricing.discountPkr,
      platformFeePkr: booking.pricing.platformFeePkr,
      commissionRate,
      platformCommissionPkr,
      workerEarningsPkr,
      refundAmountPkr: 0,
      finalAmountPkr: booking.pricing.totalPayablePkr,
      status: 'paid',
      settlementStatus: 'pending',
      gatewayMode: 'DEMO_SANDBOX',
      idempotencyKey,
      createdAt: new Date().toISOString(),
    };
    this.state.db.payments.unshift(txn);
    this.upsertInvoiceForBooking(booking);
    this.recordIdempotencyKey(idempotencyKey);
    this.save();
    return { ok: true, transaction: txn, message: 'Sandbox payment confirmed and invoice updated.' };
  }

  public upsertInvoiceForBooking(booking: Booking): void {
    const existing = this.state.db.invoices.find((inv) => inv.bookingId === booking.id);
    const items: InvoiceLineItem[] = [
      {
        description: `${booking.serviceName} (Labor)`,
        kind: 'labor',
        quantity: booking.quantity,
        unitPricePkr: Math.round(booking.pricing.laborPkr / Math.max(1, booking.quantity)),
        amountPkr: booking.pricing.laborPkr,
      },
    ];
    if (booking.pricing.inspectionFeePkr > 0) {
      items.push({
        description: 'Inspection / Diagnostic Fee',
        kind: 'inspection',
        quantity: 1,
        unitPricePkr: booking.pricing.inspectionFeePkr,
        amountPkr: booking.pricing.inspectionFeePkr,
      });
    }
    if (booking.pricing.materialsPkr > 0) {
      items.push({
        description: 'Consumables / Included Material Package',
        kind: 'material',
        quantity: 1,
        unitPricePkr: booking.pricing.materialsPkr,
        amountPkr: booking.pricing.materialsPkr,
      });
    }
    if (booking.quotation?.status === 'approved') {
      for (const qItem of booking.quotation.items) {
        items.push({
          description: `Approved Change-Order: ${qItem.description}`,
          kind: qItem.type,
          quantity: qItem.quantity,
          unitPricePkr: qItem.unitPricePkr,
          amountPkr: qItem.totalPkr,
        });
      }
    }
    if (booking.pricing.areaSurchargePkr > 0) {
      items.push({
        description: `${booking.locality} Coverage Surcharge`,
        kind: 'fee',
        quantity: 1,
        unitPricePkr: booking.pricing.areaSurchargePkr,
        amountPkr: booking.pricing.areaSurchargePkr,
      });
    }
    if (booking.pricing.emergencyFeePkr > 0) {
      items.push({
        description: 'Emergency Dispatch Premium',
        kind: 'fee',
        quantity: 1,
        unitPricePkr: booking.pricing.emergencyFeePkr,
        amountPkr: booking.pricing.emergencyFeePkr,
      });
    }
    items.push({
      description: 'HomeGrid Platform & Protection Fee',
      kind: 'fee',
      quantity: 1,
      unitPricePkr: booking.pricing.platformFeePkr,
      amountPkr: booking.pricing.platformFeePkr,
    });
    if (booking.pricing.discountPkr > 0) {
      items.push({
        description: `Promo Discount (${booking.pricing.promoCode ?? 'PROMO'})`,
        kind: 'discount',
        quantity: 1,
        unitPricePkr: -booking.pricing.discountPkr,
        amountPkr: -booking.pricing.discountPkr,
      });
    }

    const isPaid = ['paid', 'settled', 'settlement_pending'].includes(booking.paymentStatus);
    const paidAmt = isPaid ? booking.pricing.totalPayablePkr : 0;
    const srv = this.state.db.services.find((s) => s.id === booking.serviceId);

    if (existing) {
      existing.items = items;
      existing.laborTotalPkr = booking.pricing.laborPkr + booking.pricing.inspectionFeePkr;
      existing.materialTotalPkr = booking.pricing.materialsPkr + booking.pricing.approvedAdditionalPkr;
      existing.feesAndTaxesPkr = booking.pricing.platformFeePkr + booking.pricing.areaSurchargePkr + booking.pricing.emergencyFeePkr;
      existing.discountPkr = booking.pricing.discountPkr;
      existing.totalPayablePkr = booking.pricing.totalPayablePkr;
      existing.amountPaidPkr = paidAmt;
      existing.outstandingPkr = Math.max(0, booking.pricing.totalPayablePkr - paidAmt);
      existing.paymentMethod = booking.paymentMethod;
      existing.paymentStatus = booking.paymentStatus;
      existing.workerName = booking.workerName ?? 'Assigned Professional';
    } else {
      const invId = `INV-${String(this.state.db.invoices.length + 1).padStart(4, '0')}`;
      booking.invoiceId = invId;
      this.state.db.invoices.unshift({
        id: invId,
        invoiceNumber: `HG-INV-2026-${String(this.state.db.invoices.length + 1).padStart(4, '0')}`,
        bookingId: booking.id,
        bookingReference: booking.reference,
        customerId: booking.customerId,
        customerName: booking.customerName,
        customerAddress: `${booking.addressText}, ${booking.locality}, ${booking.city}`,
        workerName: booking.workerName ?? 'Assigned Professional',
        serviceDate: booking.scheduledDate,
        issuedAt: new Date().toISOString(),
        items,
        laborTotalPkr: booking.pricing.laborPkr + booking.pricing.inspectionFeePkr,
        materialTotalPkr: booking.pricing.materialsPkr + booking.pricing.approvedAdditionalPkr,
        feesAndTaxesPkr: booking.pricing.platformFeePkr + booking.pricing.areaSurchargePkr + booking.pricing.emergencyFeePkr,
        discountPkr: booking.pricing.discountPkr,
        totalPayablePkr: booking.pricing.totalPayablePkr,
        amountPaidPkr: paidAmt,
        outstandingPkr: Math.max(0, booking.pricing.totalPayablePkr - paidAmt),
        paymentMethod: booking.paymentMethod,
        paymentStatus: booking.paymentStatus,
        warrantyTerms:
          srv && srv.warrantyDays > 0
            ? `${srv.warrantyDays}-day HomeGrid Demo Workmanship Warranty.`
            : 'Diagnostic / non-warranty service.',
        supportInfo: 'HomeGrid Care Demo Support · Complaint Reference via Customer Dashboard',
        isDemo: true,
      });
    }
  }
}

export const store = new HomeGridStore();
