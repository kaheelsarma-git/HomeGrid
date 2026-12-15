import assert from 'node:assert/strict';
import { LocalDemoDataProvider } from '../src/data/localDemoDataProvider.ts';
import { createInitialDemoDatabase } from '../src/seed/index.ts';
import { shouldDisableHmr } from '../vite.config.ts';

const BASE_URL = (process.env.TEST_BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');

async function requestJson<T = Record<string, unknown>>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<{ status: number; headers: Headers; data: T; rawText: string }> {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`);
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const rawText = await res.text();
  let data = {} as T;
  if (rawText) {
    try {
      data = JSON.parse(rawText) as T;
    } catch {
      // Non-JSON payload
    }
  }
  return { status: res.status, headers: res.headers, data, rawText };
}

async function runSeedIntegrityChecks() {
  console.log('1. Verifying deterministic seed database integrity...');
  const db = createInitialDemoDatabase();
  assert.equal(db.categories.length, 22, 'Expected 22 categories');
  assert.equal(db.services.length, 177, 'Expected 177 services');
  assert.equal(db.workers.length, 105, 'Expected 105 workers');
  assert.equal(db.customers.length, 255, 'Expected 255 customers');
  assert.equal(db.bookings.length, 550, 'Expected 550 bookings');
  assert.equal(db.reviews.length, 365, 'Expected 365 reviews');
  assert.equal(db.payments.length, 470, 'Expected 470 payments');
  assert.equal(db.invoices.length, 420, 'Expected 420 invoices');
  assert.equal(db.verifications.length, 56, 'Expected 56 verification records');
  assert.equal(db.supportTickets.length, 65, 'Expected 65 support tickets');
  assert.equal(db.warrantyClaims.length, 44, 'Expected 44 warranty claims');
  assert.equal(db.disputes.length, 34, 'Expected 34 disputes');
  assert.equal(db.promotions.length, 32, 'Expected 32 promotions');
  assert.equal(db.notifications.length, 215, 'Expected 215 notifications');
  assert.equal(db.monthlyAnalytics.length, 12, 'Expected 12 monthly analytics points');
  assert.equal(db.scenarios.length, 10, 'Expected 10 demo scenarios');
  assert.equal(db.demoAccounts.length, 9, 'Expected 9 demo accounts');

  const prevAppUrl = process.env.APP_URL;
  const prevDisable = process.env.DISABLE_HMR;
  const prevEnable = process.env.HOMEGRID_ENABLE_HMR;
  try {
    process.env.APP_URL = 'https://ais-dev-example.asia-southeast1.run.app';
    delete process.env.DISABLE_HMR;
    delete process.env.HOMEGRID_ENABLE_HMR;
    assert.equal(shouldDisableHmr(), true, 'Preview APP_URL should auto-disable HMR');

    process.env.HOMEGRID_ENABLE_HMR = 'true';
    assert.equal(shouldDisableHmr(), false, 'HOMEGRID_ENABLE_HMR=true should force-enable HMR');
  } finally {
    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
    if (prevDisable === undefined) delete process.env.DISABLE_HMR;
    else process.env.DISABLE_HMR = prevDisable;
    if (prevEnable === undefined) delete process.env.HOMEGRID_ENABLE_HMR;
    else process.env.HOMEGRID_ENABLE_HMR = prevEnable;
  }
  console.log('   OK: All 17 seed dataset counts and Vite HMR guard checks passed.');
}

async function runLocalDemoProviderChecks() {
  console.log('2. Verifying self-contained LocalDemoDataProvider (Netlify static mode, zero HTTP)...');
  const provider = new LocalDemoDataProvider();
  await provider.initialize();

  const boot = await provider.request<{
    demoMode: boolean;
    categories: unknown[];
    services: Array<{ id: string }>;
    workers: Array<{ id: string }>;
    demoAccounts: Array<{ email: string }>;
    scenarios: unknown[];
  }>('/api/bootstrap');
  assert.equal(boot.status, 200);
  assert.equal(boot.data.demoMode, true);
  assert.equal(boot.data.categories.length, 22);
  assert.equal(boot.data.services.length, 177);
  assert.ok(boot.data.workers.length >= 105);
  assert.equal(boot.data.demoAccounts.length, 9);
  assert.equal(boot.data.scenarios.length, 10);

  // Service & Worker detail lookups
  const srvDetail = await provider.request<{ service: { id: string } }>(`/api/services/${boot.data.services[0].id}`);
  assert.equal(srvDetail.status, 200);
  assert.equal(srvDetail.data.service.id, boot.data.services[0].id);

  const wrkDetail = await provider.request<{ worker: { id: string } }>(`/api/workers/${boot.data.workers[0].id}`);
  assert.equal(wrkDetail.status, 200);
  assert.equal(wrkDetail.data.worker.id, boot.data.workers[0].id);

  // Login all 9 roles locally
  const tokens: Record<string, string> = {};
  for (const acc of boot.data.demoAccounts) {
    const login = await provider.request<{ token: string }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ email: acc.email }),
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
    tokens[acc.email] = login.data.token;
  }
  const customerToken = tokens['customer@homegrid.example'];
  const workerToken = tokens['worker@homegrid.example'];
  const adminToken = tokens['admin@homegrid.example'];
  const officerToken = tokens['verification@homegrid.example'];

  // RBAC checks
  const r1 = await provider.request('/api/verification/applications', undefined, customerToken);
  assert.equal(r1.status, 403);
  const r2 = await provider.request('/api/admin/overview', undefined, customerToken);
  assert.equal(r2.status, 403);

  // Dual-OTP checks (Scenario A)
  await provider.request('/api/demo/scenarios/A/init', { method: 'POST' }, customerToken);
  const custOtpView = await provider.request<{ booking: { demoStartOtp?: string } }>(
    '/api/bookings/HG-DEMO-OTP1',
    undefined,
    customerToken
  );
  assert.equal(custOtpView.data.booking.demoStartOtp, '4821');
  const wrkOtpView = await provider.request<{ booking: { demoStartOtp?: string } }>(
    '/api/bookings/HG-DEMO-OTP1',
    undefined,
    workerToken
  );
  assert.equal(wrkOtpView.data.booking.demoStartOtp, undefined, 'Worker must never receive customer OTP');

  const startVerify = await provider.request<{ ok: boolean; booking: { status: string } }>(
    '/api/bookings/HG-DEMO-OTP1/verify-otp',
    { method: 'POST', body: JSON.stringify({ kind: 'arrival', otp: '4821' }) },
    workerToken
  );
  assert.equal(startVerify.status, 200);
  assert.equal(startVerify.data.booking.status, 'work_in_progress');

  await provider.request(
    '/api/bookings/HG-DEMO-OTP1/transition',
    { method: 'POST', body: JSON.stringify({ nextStatus: 'completion_verification_pending' }) },
    workerToken
  );
  const compVerify = await provider.request<{ ok: boolean; booking: { status: string } }>(
    '/api/bookings/HG-DEMO-OTP1/verify-otp',
    { method: 'POST', body: JSON.stringify({ kind: 'completion', otp: '7396' }) },
    workerToken
  );
  assert.equal(compVerify.status, 200);
  assert.equal(compVerify.data.booking.status, 'completed');

  // Payment simulation + invoice generation
  const payOk = await provider.request<{ ok: boolean; invoice: { invoiceNumber: string }; booking: { paymentStatus: string } }>(
    '/api/payments/simulate',
    { method: 'POST', body: JSON.stringify({ bookingRef: 'HG-DEMO-OTP1', method: 'jazzcash', outcome: 'success' }) },
    customerToken
  );
  assert.equal(payOk.status, 200);
  assert.equal(payOk.data.booking.paymentStatus, 'paid');
  assert.ok(payOk.data.invoice.invoiceNumber);

  // Local booking creation + admin verification approval + warranty + ticket + local AI assist
  const created = await provider.request<{ booking: { reference: string } }>(
    '/api/bookings',
    {
      method: 'POST',
      body: JSON.stringify({
        serviceId: 'HG-AC-001',
        city: 'Multan',
        locality: 'DHA Multan',
        addressText: 'Sector K House 12',
      }),
    },
    customerToken
  );
  assert.equal(created.status, 201);

  const apps = await provider.request<{ applications: Array<{ id: string; status: string }> }>(
    '/api/verification/applications',
    undefined,
    officerToken
  );
  const pendingApp = apps.data.applications.find((a) => a.status !== 'approved');
  assert.ok(pendingApp);
  const approve = await provider.request<{ application: { status: string } }>(
    `/api/verification/${pendingApp.id}/decision`,
    { method: 'POST', body: JSON.stringify({ decision: 'approved', skillsScore: 92 }) },
    officerToken
  );
  assert.equal(approve.status, 200);
  assert.equal(approve.data.application.status, 'approved');

  const assist = await provider.request<{ recommendedServices: unknown[]; safetyAlert: string | null }>(
    '/api/ai/assist',
    { method: 'POST', body: JSON.stringify({ query: 'Main breaker baar baar trip ho raha hai, burning smell', language: 'roman' }) }
  );
  assert.equal(assist.status, 200);
  assert.ok(assist.data.recommendedServices.length > 0);
  assert.ok(assist.data.safetyAlert, 'Safety hazard prompt should trigger local safety alert');

  const reset = await provider.request<{ ok: boolean }>('/api/demo/reset', { method: 'POST' }, adminToken);
  assert.equal(reset.status, 200);
  assert.equal(reset.data.ok, true);

  console.log('   OK: Self-contained LocalDemoDataProvider passed all workflow tests.');
}

async function loginDemo(email: string): Promise<string> {
  const res = await requestJson<{ token: string; user: { email: string; role: string } }>('/api/auth/demo-login', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  assert.equal(res.status, 200, `Demo login failed for ${email}: HTTP ${res.status} ${res.rawText}`);
  assert.ok(res.data.token, `Missing JWT token for ${email}`);
  return res.data.token;
}

async function runLiveServerChecks() {
  console.log(`3. Verifying live HomeGrid server at ${BASE_URL}...`);

  const health = await requestJson<{ status: string; ok: boolean; application: string; hmrDisabled?: boolean; serviceCount: number }>(
    '/api/health'
  );
  assert.equal(health.status, 200, '/api/health should return 200');
  assert.equal(health.data.ok, true);
  assert.equal(health.data.application, 'HomeGrid');
  assert.ok(health.data.serviceCount >= 177, 'Service count should be >= 177');

  // Verify /@vite/client does NOT open WebSockets when hmrDisabled is true
  if (health.data.hmrDisabled) {
    const viteClientRes = await requestJson('/@vite/client');
    assert.equal(viteClientRes.status, 200);
    assert.equal(
      /new WebSocket\s*\(/.test(viteClientRes.rawText),
      false,
      '/@vite/client must not instantiate WebSocket when HMR is disabled'
    );
  }

  const ready = await requestJson<{ ready: boolean; counts: { categories: number; services: number; workers: number } }>('/api/ready');
  assert.equal(ready.status, 200, '/api/ready should return 200');
  assert.equal(ready.data.ready, true);
  assert.ok(ready.data.counts.categories >= 22);

  // Unknown API path must return JSON 404, not SPA HTML
  const missingApi = await requestJson<{ error: string }>('/api/does-not-exist-check');
  assert.equal(missingApi.status, 404, 'Unknown /api route must return 404');
  assert.ok(missingApi.headers.get('content-type')?.includes('application/json'), 'Unknown /api 404 must be JSON');
  assert.equal(missingApi.data.error, 'API endpoint not found.');

  // Frontend root & SPA fallback route
  const rootRes = await requestJson('/');
  assert.equal(rootRes.status, 200, 'GET / should return 200');
  assert.ok(rootRes.rawText.includes('<div id="root"></div>'), 'GET / should render index.html');
  assert.ok(rootRes.rawText.includes('HomeGrid'), 'GET / should include HomeGrid branding');

  const spaRes = await requestJson('/services');
  assert.equal(spaRes.status, 200, 'GET /services should return 200 SPA HTML');
  assert.ok(spaRes.rawText.includes('<div id="root"></div>'), 'SPA fallback should render index.html');

  const boot = await requestJson<{
    demoMode: boolean;
    categories: unknown[];
    services: unknown[];
    workers: unknown[];
    demoAccounts: Array<{ email: string }>;
    scenarios: unknown[];
  }>('/api/bootstrap');
  assert.equal(boot.status, 200);
  assert.equal(boot.data.categories.length, 22);
  assert.equal(boot.data.services.length, 177);
  assert.ok(boot.data.workers.length >= 105);
  assert.equal(boot.data.demoAccounts.length, 9);
  assert.equal(boot.data.scenarios.length, 10);

  const tokens: Record<string, string> = {};
  for (const acc of boot.data.demoAccounts) {
    tokens[acc.email] = await loginDemo(acc.email);
  }
  const customerToken = tokens['customer@homegrid.example'];
  const workerToken = tokens['worker@homegrid.example'];
  const adminToken = tokens['admin@homegrid.example'];
  const officerToken = tokens['verification@homegrid.example'];
  const supportToken = tokens['support@homegrid.example'];
  const businessToken = tokens['business@homegrid.example'];

  const forbiddenApps = await requestJson('/api/verification/applications', { token: customerToken });
  assert.equal(forbiddenApps.status, 403);
  const forbiddenAdmin = await requestJson('/api/admin/overview', { token: customerToken });
  assert.equal(forbiddenAdmin.status, 403);
  const forbiddenForeign = await requestJson('/api/bookings/HG-DEMO-0020', { token: customerToken });
  assert.ok([403, 404].includes(forbiddenForeign.status));

  await requestJson('/api/demo/scenarios/A/init', { method: 'POST' });
  const custView = await requestJson<{ booking: { demoStartOtp?: string } }>('/api/bookings/HG-DEMO-OTP1', { token: customerToken });
  assert.equal(custView.data.booking.demoStartOtp, '4821');
  const workerView = await requestJson<{ booking: { demoStartOtp?: string; demoCompletionOtp?: string } }>('/api/bookings/HG-DEMO-OTP1', {
    token: workerToken,
  });
  assert.equal(workerView.data.booking.demoStartOtp, undefined);
  assert.equal(workerView.data.booking.demoCompletionOtp, undefined);

  const goodStart = await requestJson<{ ok: boolean; booking: { status: string } }>('/api/bookings/HG-DEMO-OTP1/verify-otp', {
    method: 'POST',
    token: workerToken,
    body: JSON.stringify({ kind: 'arrival', otp: '4821' }),
  });
  assert.equal(goodStart.status, 200);
  assert.equal(goodStart.data.booking.status, 'work_in_progress');

  await requestJson('/api/bookings/HG-DEMO-OTP1/transition', {
    method: 'POST',
    token: workerToken,
    body: JSON.stringify({ nextStatus: 'completion_verification_pending', evidenceLabel: 'Automated test photo' }),
  });

  const goodComplete = await requestJson<{ ok: boolean; booking: { status: string } }>('/api/bookings/HG-DEMO-OTP1/verify-otp', {
    method: 'POST',
    token: workerToken,
    body: JSON.stringify({ kind: 'completion', otp: '7396' }),
  });
  assert.equal(goodComplete.status, 200);
  assert.equal(goodComplete.data.booking.status, 'completed');

  const verApps = await requestJson<{ applications: unknown[] }>('/api/verification/applications', { token: officerToken });
  assert.equal(verApps.status, 200);
  const adminView = await requestJson<{ kpis: { totalBookings: number } }>('/api/admin/overview', { token: supportToken });
  assert.equal(adminView.status, 200);
  const bizDash = await requestJson<{ account: { companyName: string } }>('/api/dashboard/business', { token: businessToken });
  assert.equal(bizDash.status, 200);

  const promoValid = await requestJson<{ valid: boolean }>('/api/promotions/validate', {
    method: 'POST',
    token: customerToken,
    body: JSON.stringify({ code: 'HOMECARE', subtotalPkr: 3500 }),
  });
  assert.equal(promoValid.status, 200);

  const outOfCoverage = await requestJson('/api/bookings', {
    method: 'POST',
    token: customerToken,
    body: JSON.stringify({ serviceId: 'HG-EL-001', city: 'Faisalabad', locality: 'D Ground', addressText: 'Test' }),
  });
  assert.equal(outOfCoverage.status, 400);

  const resetRes = await requestJson<{ ok: boolean }>('/api/demo/reset', { method: 'POST', token: adminToken });
  assert.equal(resetRes.status, 200);
  assert.equal(resetRes.data.ok, true);

  console.log('   OK: All live server API, Vite no-HMR, RBAC, OTP, payment, coverage & reset tests passed.');
}

async function main() {
  await runSeedIntegrityChecks();
  await runLocalDemoProviderChecks();
  if (process.env.SKIP_LIVE_SERVER !== 'true') {
    await runLiveServerChecks();
  }
  console.log('\nHOMEGRID VERIFICATION SUITE PASSED SUCCESSFULLY.');
}

main().catch((err) => {
  console.error('\nHOMEGRID VERIFICATION FAILED:', err);
  process.exit(1);
});
