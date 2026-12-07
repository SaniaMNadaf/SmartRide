const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const createApp = require('../src/app');
const { resetDemoDataStore } = require('../src/services/demoDataStore');

function withServer(fn) {
  const app = createApp();
  const server = http.createServer(app);
  return new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', async () => {
      const { port } = server.address();
      const baseUrl = `http://127.0.0.1:${port}/api`;
      try {
        await fn(baseUrl);
        server.close(() => resolve());
      } catch (err) {
        server.close(() => reject(err));
      }
    });
  });
}

async function apiJson(url, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Phase L Security: Unauthenticated, invalid JWT, and production demo-auth rejection', async () => {
  const prevEnv = process.env.NODE_ENV;
  const prevAllow = process.env.ALLOW_DEMO_AUTH;
  process.env.NODE_ENV = 'production';
  process.env.ALLOW_DEMO_AUTH = 'true'; // Must still be ignored in production

  try {
    await withServer(async (baseUrl) => {
      const unauth = await apiJson(`${baseUrl}/auth/me`);
      assert.equal(unauth.status, 401);

      const demoHeader = await apiJson(`${baseUrl}/auth/me`, {
        headers: { 'x-demo-user-id': 'demo-admin-adm-001' },
      });
      assert.equal(demoHeader.status, 403);
      assert.equal(demoHeader.data.error.code, 'DEMO_AUTH_DISABLED');

      const demoLogin = await apiJson(`${baseUrl}/auth/demo-login`, {
        method: 'POST',
        body: { portalRole: 'admin', role: 'admin', identifier: 'ADM-001', password: 'password123' },
      });
      assert.equal(demoLogin.status, 403);
      assert.equal(demoLogin.data.error.code, 'DEMO_AUTH_DISABLED');
    });
  } finally {
    process.env.NODE_ENV = prevEnv;
    process.env.ALLOW_DEMO_AUTH = prevAllow;
  }
});

test('Phase L Security: Role-based authorization, cross-driver isolation, and business rule enforcement', async () => {
  const prevEnv = process.env.NODE_ENV;
  const prevAllow = process.env.ALLOW_DEMO_AUTH;
  process.env.NODE_ENV = 'development';
  process.env.ALLOW_DEMO_AUTH = 'true';
  resetDemoDataStore();

  try {
    await withServer(async (baseUrl) => {
      const [stu, lec, drv] = await Promise.all([
        apiJson(`${baseUrl}/auth/demo-login`, {
          method: 'POST',
          body: { portalRole: 'passenger', role: 'student', identifier: '4PS24CI040', password: 'password123' },
        }),
        apiJson(`${baseUrl}/auth/demo-login`, {
          method: 'POST',
          body: { portalRole: 'passenger', role: 'lecturer', identifier: 'PESCE-FAC-104', password: 'password123' },
        }),
        apiJson(`${baseUrl}/auth/demo-login`, {
          method: 'POST',
          body: { portalRole: 'driver', role: 'driver', identifier: 'DRV-1048', password: 'password123' },
        }),
      ]);

      // Student, Lecturer, and Driver cannot access Admin endpoints
      for (const session of [stu, lec, drv]) {
        const res = await apiJson(`${baseUrl}/fleet/buses`, {
          method: 'POST',
          headers: { 'x-demo-user-id': session.data.demoUserId },
          body: { busCode: 'BUS-999', registration: 'KA-11-Z-9999', capacity: 40 },
        });
        assert.equal(res.status, 403);
      }

      // Cross-driver trip & GPS isolation
      const drvHeaders = { 'x-demo-user-id': drv.data.demoUserId };
      const otherBusTrip = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers: drvHeaders,
        body: { busId: 'bus-107', operatingDate: '2026-12-07' },
      });
      assert.equal(otherBusTrip.status, 403);

      const otherBusGps = await apiJson(`${baseUrl}/locations`, {
        method: 'POST',
        headers: drvHeaders,
        body: { busId: 'bus-107', latitude: 12.52, longitude: 76.89 },
      });
      assert.equal(otherBusGps.status, 403);

      // Duplicate active trip & same-day restart prevention
      const start1 = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers: drvHeaders,
        body: { operatingDate: '2026-12-07' },
      });
      assert.equal(start1.status, 201);

      const startDup = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers: drvHeaders,
        body: { operatingDate: '2026-12-07' },
      });
      assert.equal(startDup.status, 409);

      const end1 = await apiJson(`${baseUrl}/trips/${start1.data.trip.id}/end`, {
        method: 'PATCH',
        headers: drvHeaders,
      });
      assert.equal(end1.status, 200);

      const sameDayRestart = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers: drvHeaders,
        body: { operatingDate: '2026-12-07' },
      });
      assert.equal(sameDayRestart.status, 409);
    });
  } finally {
    resetDemoDataStore();
    process.env.NODE_ENV = prevEnv;
    process.env.ALLOW_DEMO_AUTH = prevAllow;
  }
});
