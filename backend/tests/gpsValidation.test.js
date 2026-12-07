const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const createApp = require('../src/app');
const { resetDemoDataStore, setDemoBusLocation } = require('../src/services/demoDataStore');
const { getGpsFreshness } = require('../src/utils/haversine');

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

test('Phase M GPS: rejects invalid coordinates, NaN, unauthorized bus, and completed-trip GPS', async () => {
  const prevEnv = process.env.NODE_ENV;
  const prevAllow = process.env.ALLOW_DEMO_AUTH;
  process.env.NODE_ENV = 'development';
  process.env.ALLOW_DEMO_AUTH = 'true';
  resetDemoDataStore();

  try {
    await withServer(async (baseUrl) => {
      const drv = await apiJson(`${baseUrl}/auth/demo-login`, {
        method: 'POST',
        body: { portalRole: 'driver', role: 'driver', identifier: 'DRV-1048', password: 'password123' },
      });
      const headers = { 'x-demo-user-id': drv.data.demoUserId };

      const startRes = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers,
        body: { operatingDate: '2026-12-07' },
      });
      assert.equal(startRes.status, 201);

      // Invalid latitude > 90
      const badLat = await apiJson(`${baseUrl}/locations`, {
        method: 'POST',
        headers,
        body: { busId: 'bus-104', latitude: 95, longitude: 76.89 },
      });
      assert.equal(badLat.status, 400);

      // Invalid longitude < -180
      const badLng = await apiJson(`${baseUrl}/locations`, {
        method: 'POST',
        headers,
        body: { busId: 'bus-104', latitude: 12.52, longitude: -190 },
      });
      assert.equal(badLng.status, 400);

      // NaN / non-numeric coordinates
      const nanCoord = await apiJson(`${baseUrl}/locations`, {
        method: 'POST',
        headers,
        body: { busId: 'bus-104', latitude: 'NaN', longitude: 76.89 },
      });
      assert.equal(nanCoord.status, 400);

      // Unauthorized bus
      const wrongBus = await apiJson(`${baseUrl}/locations`, {
        method: 'POST',
        headers,
        body: { busId: 'bus-107', latitude: 12.52, longitude: 76.89 },
      });
      assert.equal(wrongBus.status, 403);

      // Real vs simulated separation
      const realGps = await apiJson(`${baseUrl}/locations`, {
        method: 'POST',
        headers,
        body: { busId: 'bus-104', latitude: 12.5218, longitude: 76.8951, isSimulated: false },
      });
      assert.equal(realGps.status, 200);
      assert.equal(realGps.data.location.is_simulated, false);

      // End trip -> GPS rejected
      await apiJson(`${baseUrl}/trips/${startRes.data.trip.id}/end`, { method: 'PATCH', headers });
      const afterEnd = await apiJson(`${baseUrl}/locations`, {
        method: 'POST',
        headers,
        body: { busId: 'bus-104', latitude: 12.522, longitude: 76.895 },
      });
      assert.equal(afterEnd.status, 403);
      assert.equal(afterEnd.data.error.code, 'ACTIVE_TRIP_REQUIRED');
    });
  } finally {
    resetDemoDataStore();
    process.env.NODE_ENV = prevEnv;
    process.env.ALLOW_DEMO_AUTH = prevAllow;
  }
});

test('Phase M GPS: stale GPS detection flags old timestamps', () => {
  const staleIso = new Date(Date.now() - 120 * 1000).toISOString();
  const freshness = getGpsFreshness(staleIso, 60);
  assert.equal(freshness.isStale, true);

  setDemoBusLocation({
    busId: 'bus-104',
    latitude: 12.5218,
    longitude: 76.8951,
    isSimulated: false,
    updatedAt: staleIso,
  });
});
