const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const createApp = require('../src/app');
const { resetDemoDataStore, setDemoBusLocation } = require('../src/services/demoDataStore');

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

test('Passenger Portal APIs work cleanly for Student & Lecturer with distinct identities, demand sync, and GPS unavailable/live states', async () => {
  const prevAllow = process.env.ALLOW_DEMO_AUTH;
  const prevEnv = process.env.NODE_ENV;
  process.env.ALLOW_DEMO_AUTH = 'true';
  process.env.NODE_ENV = 'development';
  resetDemoDataStore();

  try {
    await withServer(async (baseUrl) => {
      // 1. Login as Student & Lecturer separately
      const studentLogin = await apiJson(`${baseUrl}/auth/demo-login`, {
        method: 'POST',
        body: { portalRole: 'passenger', role: 'student', identifier: '4PS24CI040', password: 'password123' },
      });
      const lecturerLogin = await apiJson(`${baseUrl}/auth/demo-login`, {
        method: 'POST',
        body: { portalRole: 'passenger', role: 'lecturer', identifier: 'PESCE-FAC-104', password: 'password123' },
      });

      assert.equal(studentLogin.status, 200);
      assert.equal(lecturerLogin.status, 200);
      const studentHeaders = { 'x-demo-user-id': studentLogin.data.demoUserId };
      const lecturerHeaders = { 'x-demo-user-id': lecturerLogin.data.demoUserId };

      // Verify distinct profile identities via GET /api/auth/me
      const studentMe = await apiJson(`${baseUrl}/auth/me`, { headers: studentHeaders });
      const lecturerMe = await apiJson(`${baseUrl}/auth/me`, { headers: lecturerHeaders });
      assert.equal(studentMe.data.user.role, 'student');
      assert.equal(studentMe.data.user.usn, '4PS24CI040');
      assert.equal(studentMe.data.user.staff_id, null);
      assert.equal(lecturerMe.data.user.role, 'lecturer');
      assert.equal(lecturerMe.data.user.staff_id, 'PESCE-FAC-104');
      assert.equal(lecturerMe.data.user.usn, null);
      assert.equal(lecturerMe.data.user.designation, 'Associate Professor');

      // 2. Stops & initial demand
      const stopsRes = await apiJson(`${baseUrl}/fleet/stops`, { headers: studentHeaders });
      assert.equal(stopsRes.status, 200);
      assert.deepEqual(
        stopsRes.data.stops.map((s) => s.stop_name),
        ['KSRTC Bus Stand', 'Park / Court Stop'],
      );

      const initialDemand = await apiJson(`${baseUrl}/demand`, { headers: studentHeaders });
      const initialKsrtc = initialDemand.data.stops.find((s) => s.stopName === 'KSRTC Bus Stand').waitingCount;
      const initialPark = initialDemand.data.stops.find((s) => s.stopName === 'Park / Court Stop').waitingCount;

      // 3. Temporary stop check-in must NOT overwrite saved default stop
      const studentDefaultBefore = await apiJson(`${baseUrl}/requests/default-stop`, { headers: studentHeaders });
      assert.equal(studentDefaultBefore.data.default_pickup_stop, 'KSRTC Bus Stand');

      const tempCheckin = await apiJson(`${baseUrl}/requests`, {
        method: 'POST',
        headers: studentHeaders,
        body: { stopName: 'Park / Court Stop', todayPickupStop: 'Park / Court Stop' },
      });
      assert.equal(tempCheckin.status, 201);
      assert.equal(tempCheckin.data.request.today_pickup_stop, 'Park / Court Stop');

      const studentDefaultAfterTemp = await apiJson(`${baseUrl}/requests/default-stop`, { headers: studentHeaders });
      assert.equal(studentDefaultAfterTemp.data.default_pickup_stop, 'KSRTC Bus Stand');

      // 4. Lecturer confirms at KSRTC Bus Stand & explicitly saves new default stop
      const lecturerCheckin = await apiJson(`${baseUrl}/requests`, {
        method: 'POST',
        headers: lecturerHeaders,
        body: { stopName: 'KSRTC Bus Stand', todayPickupStop: 'KSRTC Bus Stand' },
      });
      assert.equal(lecturerCheckin.status, 201);

      const saveLecturerDefault = await apiJson(`${baseUrl}/requests/default-stop`, {
        method: 'PATCH',
        headers: lecturerHeaders,
        body: { default_pickup_stop: 'KSRTC Bus Stand' },
      });
      assert.equal(saveLecturerDefault.status, 200);
      assert.equal(saveLecturerDefault.data.profile.default_pickup_stop, 'KSRTC Bus Stand');

      // Verify Student default stop remained independent
      const studentDefaultCheck = await apiJson(`${baseUrl}/requests/default-stop`, { headers: studentHeaders });
      assert.equal(studentDefaultCheck.data.default_pickup_stop, 'KSRTC Bus Stand');

      // Verify Live Demand updated for BOTH stops
      const updatedDemand = await apiJson(`${baseUrl}/demand`, { headers: studentHeaders });
      assert.equal(
        updatedDemand.data.stops.find((s) => s.stopName === 'KSRTC Bus Stand').waitingCount,
        initialKsrtc + 1,
      );
      assert.equal(
        updatedDemand.data.stops.find((s) => s.stopName === 'Park / Court Stop').waitingCount,
        initialPark + 1,
      );

      // Duplicate active check-in rejected
      const dupCheckin = await apiJson(`${baseUrl}/requests`, {
        method: 'POST',
        headers: studentHeaders,
        body: { stopName: 'KSRTC Bus Stand' },
      });
      assert.equal(dupCheckin.status, 409);

      // Cancel student check-in decrements demand
      const cancelRes = await apiJson(
        `${baseUrl}/requests/${tempCheckin.data.request.id}/cancel`,
        { method: 'PATCH', headers: studentHeaders },
      );
      assert.equal(cancelRes.status, 200);
      assert.equal(cancelRes.data.request.status, 'cancelled');

      const afterCancelDemand = await apiJson(`${baseUrl}/demand`, { headers: studentHeaders });
      assert.equal(
        afterCancelDemand.data.stops.find((s) => s.stopName === 'Park / Court Stop').waitingCount,
        initialPark,
      );

      // 5. GPS unavailable by default -> no fabricated locations or ETAs
      const noLocs = await apiJson(`${baseUrl}/locations`, { headers: studentHeaders });
      const noEta = await apiJson(`${baseUrl}/eta`, { headers: studentHeaders });
      assert.equal(noLocs.data.locations.length, 0);
      assert.equal(noEta.data.estimates.length, 0);

      // When GPS is explicitly present, ETA computes cleanly
      setDemoBusLocation({ busId: 'bus-107', latitude: 12.52, longitude: 76.893 });
      const withLocs = await apiJson(`${baseUrl}/locations`, { headers: studentHeaders });
      const withEta = await apiJson(`${baseUrl}/eta`, { headers: studentHeaders });
      assert.equal(withLocs.data.locations.length, 1);
      assert.equal(withEta.data.estimates.length, 2);

      // 6. Notifications loaded cleanly per passenger role
      const studentNotifs = await apiJson(`${baseUrl}/messages`, { headers: studentHeaders });
      const lecturerNotifs = await apiJson(`${baseUrl}/messages`, { headers: lecturerHeaders });
      assert.ok(studentNotifs.data.messages.length >= 2);
      assert.ok(lecturerNotifs.data.messages.some((m) => m.target_role === 'lecturer'));
    });
  } finally {
    resetDemoDataStore();
    process.env.ALLOW_DEMO_AUTH = prevAllow;
    process.env.NODE_ENV = prevEnv;
  }
});
