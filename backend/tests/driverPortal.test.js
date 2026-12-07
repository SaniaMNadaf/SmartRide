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

test('Driver Portal APIs enforce assigned-bus isolation, full trip lifecycle, next-day reset, Full/Not Full, and GPS guard', async () => {
  const prevAllow = process.env.ALLOW_DEMO_AUTH;
  const prevEnv = process.env.NODE_ENV;
  process.env.ALLOW_DEMO_AUTH = 'true';
  process.env.NODE_ENV = 'development';
  resetDemoDataStore();

  try {
    await withServer(async (baseUrl) => {
      const DAY_1 = '2026-12-06';
      const DAY_2 = '2026-12-07';

      // 1. Login Driver DRV-1048
      const drvLogin = await apiJson(`${baseUrl}/auth/demo-login`, {
        method: 'POST',
        body: { portalRole: 'driver', role: 'driver', identifier: 'DRV-1048', password: 'password123' },
      });
      assert.equal(drvLogin.status, 200);
      assert.equal(drvLogin.data.redirectTo, '/driver/dashboard');
      assert.equal(drvLogin.data.user.driver_code, 'DRV-1048');
      assert.equal(drvLogin.data.user.bus_number, 'BUS-104');
      assert.equal(drvLogin.data.user.bus_registration, 'KA-11-F-2048');
      const drvHeaders = { 'x-demo-user-id': drvLogin.data.demoUserId };

      // Before Trip: returns only BUS-104, no active/completed trip
      const beforeRes = await apiJson(`${baseUrl}/trips/driver/active?operatingDate=${DAY_1}`, {
        headers: drvHeaders,
      });
      assert.equal(beforeRes.status, 200);
      assert.equal(beforeRes.data.assignedBus.bus_number, 'BUS-104');
      assert.equal(beforeRes.data.assignedBus.registration, 'KA-11-F-2048');
      assert.equal(beforeRes.data.trip, null);
      assert.equal(beforeRes.data.todayCompletedTrip, null);

      // Isolation: DRV-1048 cannot start, modify, end, or post GPS for BUS-107
      const startOtherBus = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers: drvHeaders,
        body: { busId: 'bus-107', operatingDate: DAY_1 },
      });
      assert.equal(startOtherBus.status, 403);

      const capOtherTrip = await apiJson(`${baseUrl}/trips/trip-demo-bus-107/capacity`, {
        method: 'PATCH',
        headers: drvHeaders,
        body: { isFull: true },
      });
      assert.equal(capOtherTrip.status, 403);

      const endOtherTrip = await apiJson(`${baseUrl}/trips/trip-demo-bus-107/end`, {
        method: 'PATCH',
        headers: drvHeaders,
      });
      assert.equal(endOtherTrip.status, 403);

      const gpsOtherBus = await apiJson(`${baseUrl}/locations`, {
        method: 'POST',
        headers: drvHeaders,
        body: { busId: 'bus-107', latitude: 12.52, longitude: 76.89 },
      });
      assert.equal(gpsOtherBus.status, 403);

      // GPS rejected while BUS-104 has no active trip
      const gpsBeforeStart = await apiJson(`${baseUrl}/locations`, {
        method: 'POST',
        headers: drvHeaders,
        body: { busId: 'bus-104', latitude: 12.52, longitude: 76.89 },
      });
      assert.equal(gpsBeforeStart.status, 403);
      assert.equal(gpsBeforeStart.data.error.code, 'ACTIVE_TRIP_REQUIRED');

      // 2. Start Trip directly from Driver Dashboard
      const startRes = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers: drvHeaders,
        body: { operatingDate: DAY_1 },
      });
      assert.equal(startRes.status, 201);
      const trip1 = startRes.data.trip;
      assert.equal(trip1.status, 'active');
      assert.equal(trip1.trip_date, DAY_1);
      assert.equal(trip1.buses.bus_number, 'BUS-104');

      // Duplicate active trip prevented
      const dupStart = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers: drvHeaders,
        body: { operatingDate: DAY_1 },
      });
      assert.equal(dupStart.status, 409);
      assert.equal(dupStart.data.error.code, 'ACTIVE_TRIP_EXISTS');

      // 3. Full / Not Full update + Admin alert
      const fullRes = await apiJson(`${baseUrl}/trips/${trip1.id}/capacity`, {
        method: 'PATCH',
        headers: drvHeaders,
        body: { isFull: true },
      });
      assert.equal(fullRes.status, 200);
      assert.equal(fullRes.data.trip.is_full, true);

      const notFullRes = await apiJson(`${baseUrl}/trips/${trip1.id}/capacity`, {
        method: 'PATCH',
        headers: drvHeaders,
        body: { isFull: false },
      });
      assert.equal(notFullRes.status, 200);
      assert.equal(notFullRes.data.trip.is_full, false);

      // 4. Real GPS transmission during active trip succeeds
      const gpsActive = await apiJson(`${baseUrl}/locations`, {
        method: 'POST',
        headers: drvHeaders,
        body: { busId: 'bus-104', latitude: 12.5225, longitude: 76.8962, isSimulated: false },
      });
      assert.equal(gpsActive.status, 200);
      assert.equal(gpsActive.data.location.latitude, 12.5225);

      // 5. End Trip -> Completed
      const endRes = await apiJson(`${baseUrl}/trips/${trip1.id}/end`, {
        method: 'PATCH',
        headers: drvHeaders,
      });
      assert.equal(endRes.status, 200);
      assert.equal(endRes.data.trip.status, 'completed');
      assert.equal(endRes.data.trip.is_full, false);

      // Reload same day -> Trip Completed persisted, cannot restart same day
      const reloadDay1 = await apiJson(`${baseUrl}/trips/driver/active?operatingDate=${DAY_1}`, {
        headers: drvHeaders,
      });
      assert.equal(reloadDay1.data.trip, null);
      assert.equal(reloadDay1.data.todayCompletedTrip.id, trip1.id);
      assert.equal(reloadDay1.data.todayCompletedTrip.status, 'completed');

      const restartSameDay = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers: drvHeaders,
        body: { operatingDate: DAY_1 },
      });
      assert.equal(restartSameDay.status, 409);
      assert.equal(restartSameDay.data.error.code, 'TRIP_COMPLETED_TODAY');

      // 6. Next operating day -> Before Trip again & brand-new trip ID; DAY_1 stays completed
      const nextDayBefore = await apiJson(`${baseUrl}/trips/driver/active?operatingDate=${DAY_2}`, {
        headers: drvHeaders,
      });
      assert.equal(nextDayBefore.data.trip, null);
      assert.equal(nextDayBefore.data.todayCompletedTrip, null);

      const startDay2 = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers: drvHeaders,
        body: { operatingDate: DAY_2 },
      });
      assert.equal(startDay2.status, 201);
      assert.notEqual(startDay2.data.trip.id, trip1.id);
      assert.notEqual(startDay2.data.trip.trip_code, trip1.trip_code);
      assert.equal(startDay2.data.trip.trip_date, DAY_2);

      // Driver trip history preserves yesterday's completed trip untouched and excludes other drivers' trips
      const drvTrips = await apiJson(`${baseUrl}/trips`, { headers: drvHeaders });
      assert.equal(drvTrips.status, 200);
      assert.ok(drvTrips.data.trips.every((t) => t.driver_id === drvLogin.data.demoUserId));
      const preservedDay1 = drvTrips.data.trips.find((t) => t.id === trip1.id);
      assert.equal(preservedDay1.status, 'completed');
      assert.equal(preservedDay1.trip_date, DAY_1);

      // 7. Unassigned driver (DRV-1061) cannot start a trip
      const unassignedLogin = await apiJson(`${baseUrl}/auth/demo-login`, {
        method: 'POST',
        body: { portalRole: 'driver', role: 'driver', identifier: 'DRV-1061', password: 'password123' },
      });
      const unassignedStart = await apiJson(`${baseUrl}/trips/start`, {
        method: 'POST',
        headers: { 'x-demo-user-id': unassignedLogin.data.demoUserId },
        body: { operatingDate: DAY_1 },
      });
      assert.equal(unassignedStart.status, 400);
      assert.equal(unassignedStart.data.error.code, 'NO_ASSIGNED_BUS');
    });
  } finally {
    resetDemoDataStore();
    process.env.ALLOW_DEMO_AUTH = prevAllow;
    process.env.NODE_ENV = prevEnv;
  }
});
