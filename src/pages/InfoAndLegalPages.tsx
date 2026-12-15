import React, { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  FileText,
  HelpCircle,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { useHomeGrid } from '../context/HomeGridContext.tsx';

export function HowItWorksPage() {
  const { navigate } = useHomeGrid();
  const steps = [
    {
      num: '01',
      title: 'Pick a Service or Ask HomeGrid Assist',
      body: 'Browse 172 fixed-rate & inspection services in English, Urdu, or Roman Urdu, or describe your problem to HomeGrid Assist.',
    },
    {
      num: '02',
      title: 'Check Coverage & Transparent PKR Estimate',
      body: 'Select your Multan or pilot-city locality, choose a slot, and review itemized labor, inspection, and area fees upfront.',
    },
    {
      num: '03',
      title: 'Verify Arrival with Your 4-Digit Start OTP',
      body: 'Receive your assigned Ustaad’s verified ID card. Share the Start OTP only when they arrive at your property.',
    },
    {
      num: '04',
      title: 'Approve Change-Orders & Verify Completion OTP',
      body: 'Any extra parts require your digital approval. Inspect finished work before sharing the Completion OTP and settling payment.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          How HomeGrid Works
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
          Simple, Accountable Home Care in 4 Steps
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {steps.map((s) => (
          <div key={s.num} className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <span className="font-mono text-sm font-bold text-amber-600">{s.num}</span>
            <h2 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">{s.title}</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{s.body}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => navigate('services')}
          className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          Browse 177 Services
        </button>
        <button
          type="button"
          onClick={() => navigate('demo-scenarios')}
          className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold dark:border-slate-700"
        >
          Try Interactive Scenarios (A–J)
        </button>
      </div>
    </div>
  );
}

export function TrustSafetyPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-6">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          HomeGrid Protect · Trust & Safety Center
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
          Built for Pakistani Household Safety & Accountability
        </h1>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[
          {
            title: '7-Step Demo Verification Pipeline',
            body: 'Professionals undergo CNIC identity checking, police clearance review, residential address check, and practical trade scoring before unlocking bookings. All exhibition documents are clearly marked DEMO.',
          },
          {
            title: 'Dual-OTP Arrival & Completion Guard',
            body: 'Start OTPs verify the dispatched professional actually reached your door; Completion OTPs ensure you inspect finished work before payment settlement.',
          },
          {
            title: 'Anti-Overcharge Quotation Rules',
            body: 'Technicians cannot demand arbitrary cash extras on site. Additional materials or labor must be itemized in PKR and digitally approved by you.',
          },
          {
            title: 'Masked Privacy & RBAC Security',
            body: 'Customer street numbers and worker CNIC documents are strictly isolated behind role-based backend authorization checks.',
          },
        ].map((card) => (
          <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">{card.title}</h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{card.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PricingPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-5">
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
        Transparent PKR Pricing & Commission Policy
      </h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <p>
          <strong>1. Fixed Labor & Clear Inspection Fees:</strong> Every standard service shows its fixed PKR labor rate upfront. Complex diagnostic visits display their inspection fee clearly and waive or adjust it where specified.
        </p>
        <p>
          <strong>2. Zero Commission on Spare Parts:</strong> HomeGrid applies a 15% platform service commission strictly on labor charges. Genuine spare parts and consumables carry 0% commission so technicians never inflate hardware receipts.
        </p>
        <p>
          <strong>3. Area & Urgent Surcharges:</strong> Distant suburbs (e.g., Bahawalpur Road outskirts) show any distance fee openly before checkout confirmation.
        </p>
      </div>
    </div>
  );
}

export function WarrantyInfoPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-5">
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
        HomeGrid Protect Workmanship Warranty
      </h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <p>
          Eligible repairs and installations carry a <strong>7-day to 30-day workmanship warranty</strong> covering the exact scope performed by your assigned HomeGrid Pro.
        </p>
        <p>
          If the repaired fault returns within the active window, submit a claim directly from your booking detail page or Customer Dashboard. Operations staff review claims and assign free rework or a replacement professional.
        </p>
        <p className="text-xs text-slate-500">
          Exclusions: Third-party electrical surges, customer-supplied defective hardware, or physical damage occurring after completion.
        </p>
      </div>
    </div>
  );
}

export function SupportCenterPage() {
  const { user, apiFetch, setAuthModalOpen, pushToast } = useHomeGrid();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Billing & Pricing');
  const [bookingRef, setBookingRef] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<'medium' | 'high' | 'urgent_safety'>('medium');
  const [createdRef, setCreatedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const res = await apiFetch<{ ticket?: { ticketRef: string }; error?: string }>('/api/tickets', {
      method: 'POST',
      body: JSON.stringify({
        bookingReference: bookingRef || undefined,
        category,
        subject,
        message,
        priority,
      }),
    });
    if (res.ok && res.data.ticket) {
      setCreatedRef(res.data.ticket.ticketRef);
      setSubject('');
      setMessage('');
      pushToast('success', `Ticket ${res.data.ticket.ticketRef} logged with HomeGrid Care!`);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          HomeGrid Care · Support & Complaints
        </p>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          We’re Here to Help Your Household
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Daily Support Hours: 8:00 AM – 10:00 PM PKT · English, Urdu, Roman Urdu & Multan Saraiki support.
        </p>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="flex items-center gap-2 font-semibold">
            <Phone className="h-4 w-4 text-emerald-600" />
            <span>Demo Support Helpline: +92-61-000-4474</span>
          </p>
          <p className="flex items-center gap-2 font-semibold">
            <Mail className="h-4 w-4 text-emerald-600" />
            <span>care@homegrid.example</span>
          </p>
          <p className="flex items-center gap-2 font-semibold">
            <MapPin className="h-4 w-4 text-emerald-600" />
            <span>Multan Operations Hub: Bosan Road, Multan</span>
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Submit a Support Ticket or Complaint
        </h2>
        {createdRef && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900">
            Ticket <strong className="font-mono">{createdRef}</strong> created! View updates in your Customer Dashboard or Admin Support Desk.
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Billing & Pricing</option>
              <option>Professional No-Show / Delay</option>
              <option>Workmanship Quality</option>
              <option>Safety / Urgent Escalation</option>
              <option>General Inquiry</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as typeof priority)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="medium">Standard (Medium)</option>
              <option value="high">High Priority</option>
              <option value="urgent_safety">Urgent Safety Escalation</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold">Booking Reference (Optional)</label>
            <input
              type="text"
              value={bookingRef}
              onChange={(e) => setBookingRef(e.target.value)}
              placeholder="e.g. HG-DEMO-QUO1"
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Short summary of your issue"
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold">Details</label>
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe what happened..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-emerald-600"
        >
          {user ? 'Submit Support Ticket' : 'Sign In & Submit Ticket'}
        </button>
      </form>
    </div>
  );
}

export function AboutContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-5">
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
        About HomeGrid Pakistan
      </h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <p>
          <strong>Har Ghar Ka Bharosa (ہر گھر کا بھروسہ)</strong> — HomeGrid was designed specifically for Pakistani households, starting with a deep operational launch across Multan’s neighborhoods and expanding to Lahore, Islamabad, Rawalpindi, and Karachi pilot zones.
        </p>
        <p>
          Unlike informal word-of-mouth referrals or opaque pricing, HomeGrid connects families and commercial facilities with verified local Ustaads through fixed PKR rate cards, Dual-OTP arrival & completion checks, and digital warranty tracking.
        </p>
        <p className="text-xs text-slate-500">
          Exhibition Note: All profiles, phone numbers, CNIC references, and wallet transactions in this workspace belong to an isolated demonstration dataset.
        </p>
      </div>
    </div>
  );
}

export function LegalDocumentPage({ docType }: { docType?: string }) {
  const titles: Record<string, string> = {
    terms: 'Terms & Conditions (Prototype Draft)',
    privacy: 'Privacy & Data Protection Policy (Prototype Draft)',
    refund: 'Refund & Cancellation Policy (Prototype Draft)',
    cookies: 'Cookie & Consent Settings (Prototype Draft)',
  };
  const key = docType && titles[docType] ? docType : 'terms';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-5">
      <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
        PROTOTYPE POLICY DRAFT — NOT LEGAL COUNSEL
      </span>
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">{titles[key]}</h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <p>
          This demonstration policy outlines HomeGrid’s planned governance for customer bookings, Dual-OTP verification, change-order transparency, masked identity handling, and free-rework warranty rules.
        </p>
        <p>
          • Cancellations are free before a technician marks En Route. • Unauthorized cash extras without a customer-approved digital Change-Order are not billable. • Demo mode stores state strictly inside a sandbox environment without processing real financial instruments or national IDs.
        </p>
      </div>
    </div>
  );
}

export function DemoScenariosPage() {
  const { scenarios, runScenario, apiFetch, user, loginDemoAccount } = useHomeGrid();
  const [probe, setProbe] = useState<Array<{ label: string; status: number; ok: boolean }>>([]);

  const runProbe = async () => {
    if (!user || user.role !== 'customer') {
      await loginDemoAccount('customer@homegrid.example');
    }
    const r1 = await apiFetch('/api/verification/applications');
    const r2 = await apiFetch('/api/bookings/HG-DEMO-0020');
    const r3 = await apiFetch('/api/admin/overview');
    setProbe([
      { label: 'GET /api/verification/applications (Customer blocked)', status: r1.status, ok: r1.status === 403 },
      { label: 'GET /api/bookings/HG-DEMO-0020 (Foreign booking blocked)', status: r2.status, ok: r2.status === 403 || r2.status === 404 },
      { label: 'GET /api/admin/overview (Admin stats blocked)', status: r3.status, ok: r3.status === 403 },
    ]);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
            Interactive Judge Walkthroughs (Scenarios A–J)
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
            HomeGrid Exhibition Test Scenarios
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void runProbe()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white dark:bg-emerald-600"
        >
          <Lock className="h-3.5 w-3.5" />
          <span>Run Live RBAC Security Check (Scenario I)</span>
        </button>
      </div>

      {probe.length > 0 && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 space-y-1.5 text-xs dark:border-emerald-800 dark:bg-emerald-950/30">
          {probe.map((p) => (
            <div key={p.label} className="flex justify-between">
              <span className="font-mono">{p.label}</span>
              <span className={`font-bold ${p.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                HTTP {p.status} {p.ok ? '✓ Blocked as required' : 'Unexpected'}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {scenarios.map((s) => (
          <div key={s.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-amber-700 dark:text-amber-400">SCENARIO {s.code}</span>
                <span className="font-mono text-slate-500">{s.recommendedRole}</span>
              </div>
              <h2 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">{s.title}</h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{s.initialState}</p>
              <ul className="mt-3 list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                {s.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => void runScenario(s.code)}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Launch Scenario {s.code}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { navigate } = useHomeGrid();
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Page Not Found</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        The requested HomeGrid page could not be found.
      </p>
      <button
        type="button"
        onClick={() => navigate('home')}
        className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950"
      >
        Return to HomeGrid Home
      </button>
    </div>
  );
}
