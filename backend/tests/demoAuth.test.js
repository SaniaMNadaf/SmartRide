const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const createApp = require('../src/app');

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

async function postJson(url, body, headers = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('POST /api/auth/demo-login succeeds for Student, Lecturer, Driver, and Admin when ALLOW_DEMO_AUTH=true', async () => {
  const prevAllow = process.env.ALLOW_DEMO_AUTH;
  const prevEnv = process.env.NODE_ENV;
  process.env.ALLOW_DEMO_AUTH = 'true';
  process.env.NODE_ENV = 'development';

  try {
    await withServer(async (baseUrl) => {
      // 1. Student
      const studentRes = await postJson(`${baseUrl}/auth/demo-login`, {
        portalRole: 'passenger',
        role: 'student',
        identifier: '4PS24CI040',
        password: 'password123',
      });
      assert.equal(studentRes.status, 200);
      assert.equal(studentRes.data.authMode, 'demo');
      assert.equal(studentRes.data.portal, 'passenger');
      assert.equal(studentRes.data.redirectTo, '/student/dashboard');
      assert.equal(studentRes.data.user.role, 'student');
      assert.equal(studentRes.data.user.usn, '4PS24CI040');
      assert.equal(studentRes.data.user.staff_id, null);

      // Verify x-demo-user-id resolves /api/auth/me
      const meRes = await fetch(`${baseUrl}/auth/me`, {
        headers: { 'x-demo-user-id': studentRes.data.demoUserId },
      });
      assert.equal(meRes.status, 200);
      const meJson = await meRes.json();
      assert.equal(meJson.authMode, 'demo');
      assert.equal(meJson.user.usn, '4PS24CI040');

      // 2. Lecturer
      const lecturerRes = await postJson(`${baseUrl}/auth/demo-login`, {
        portalRole: 'passenger',
        role: 'lecturer',
        identifier: 'PESCE-FAC-104',
        password: 'password123',
      });
      assert.equal(lecturerRes.status, 200);
      assert.equal(lecturerRes.data.portal, 'passenger');
      assert.equal(lecturerRes.data.redirectTo, '/student/dashboard');
      assert.equal(lecturerRes.data.user.role, 'lecturer');
      assert.equal(lecturerRes.data.user.staff_id, 'PESCE-FAC-104');
      assert.equal(lecturerRes.data.user.usn, null);

      // 3. Driver
      const driverRes = await postJson(`${baseUrl}/auth/demo-login`, {
        portalRole: 'driver',
        role: 'driver',
        identifier: 'DRV-1048',
        password: 'password123',
      });
      assert.equal(driverRes.status, 200);
      assert.equal(driverRes.data.portal, 'driver');
      assert.equal(driverRes.data.redirectTo, '/driver/dashboard');
      assert.equal(driverRes.data.user.role, 'driver');
      assert.equal(driverRes.data.user.driver_code, 'DRV-1048');

      // 4. Admin
      const adminRes = await postJson(`${baseUrl}/auth/demo-login`, {
        portalRole: 'admin',
        role: 'admin',
        identifier: 'ADM-001',
        password: 'password123',
      });
      assert.equal(adminRes.status, 200);
      assert.equal(adminRes.data.portal, 'admin');
      assert.equal(adminRes.data.redirectTo, '/admin/dashboard');
      assert.equal(adminRes.data.user.role, 'admin');
      assert.equal(adminRes.data.user.admin_code, 'ADM-001');
    });
  } finally {
    process.env.ALLOW_DEMO_AUTH = prevAllow;
    process.env.NODE_ENV = prevEnv;
  }
});

test('POST /api/auth/demo-login rejects invalid credentials, invalid roles, and missing fields', async () => {
  const prevAllow = process.env.ALLOW_DEMO_AUTH;
  const prevEnv = process.env.NODE_ENV;
  process.env.ALLOW_DEMO_AUTH = 'true';
  process.env.NODE_ENV = 'development';

  try {
    await withServer(async (baseUrl) => {
      const missingId = await postJson(`${baseUrl}/auth/demo-login`, {
        role: 'student',
        identifier: '',
        password: 'password123',
      });
      assert.equal(missingId.status, 400);
      assert.equal(missingId.data.error.code, 'VALIDATION_ERROR');

      const missingPassword = await postJson(`${baseUrl}/auth/demo-login`, {
        role: 'lecturer',
        identifier: 'PESCE-FAC-104',
        password: '',
      });
      assert.equal(missingPassword.status, 400);
      assert.equal(missingPassword.data.error.code, 'VALIDATION_ERROR');

      const invalidRole = await postJson(`${baseUrl}/auth/demo-login`, {
        role: 'superadmin',
        identifier: 'ADM-001',
        password: 'password123',
      });
      assert.equal(invalidRole.status, 400);
      assert.equal(invalidRole.data.error.code, 'INVALID_ROLE');

      const mismatchedPortal = await postJson(`${baseUrl}/auth/demo-login`, {
        portalRole: 'driver',
        role: 'student',
        identifier: '4PS24CI040',
        password: 'password123',
      });
      assert.equal(mismatchedPortal.status, 400);
      assert.equal(mismatchedPortal.data.error.code, 'INVALID_ROLE');

      const wrongPass = await postJson(`${baseUrl}/auth/demo-login`, {
        role: 'student',
        identifier: '4PS24CI040',
        password: 'wrong123',
      });
      assert.equal(wrongPass.status, 401);
      assert.equal(wrongPass.data.error.code, 'INVALID_CREDENTIALS');

      const unknownDriver = await postJson(`${baseUrl}/auth/demo-login`, {
        role: 'driver',
        identifier: 'DRV-9999',
        password: 'password123',
      });
      assert.equal(unknownDriver.status, 401);
      assert.equal(unknownDriver.data.error.code, 'INVALID_CREDENTIALS');

      const forgedHeader = await fetch(`${baseUrl}/auth/me`, {
        headers: { 'x-demo-user-id': 'forged-user-999' },
      });
      assert.equal(forgedHeader.status, 401);
    });
  } finally {
    process.env.ALLOW_DEMO_AUTH = prevAllow;
    process.env.NODE_ENV = prevEnv;
  }
});

test('Demo authentication is strictly rejected when ALLOW_DEMO_AUTH=false or NODE_ENV=production', async () => {
  const prevAllow = process.env.ALLOW_DEMO_AUTH;
  const prevEnv = process.env.NODE_ENV;

  try {
    await withServer(async (baseUrl) => {
      // Disabled via ALLOW_DEMO_AUTH=false
      process.env.NODE_ENV = 'development';
      process.env.ALLOW_DEMO_AUTH = 'false';

      const disabledLogin = await postJson(`${baseUrl}/auth/demo-login`, {
        role: 'student',
        identifier: '4PS24CI040',
        password: 'password123',
      });
      assert.equal(disabledLogin.status, 403);
      assert.equal(disabledLogin.data.error.code, 'DEMO_AUTH_DISABLED');

      const disabledHeader = await fetch(`${baseUrl}/auth/me`, {
        headers: { 'x-demo-user-id': 'demo-student-4ps24ci040' },
      });
      assert.equal(disabledHeader.status, 403);

      // Disabled automatically in production even if ALLOW_DEMO_AUTH=true
      process.env.NODE_ENV = 'production';
      process.env.ALLOW_DEMO_AUTH = 'true';

      const prodLogin = await postJson(`${baseUrl}/auth/demo-login`, {
        role: 'admin',
        identifier: 'ADM-001',
        password: 'password123',
      });
      assert.equal(prodLogin.status, 403);
      assert.equal(prodLogin.data.error.code, 'DEMO_AUTH_DISABLED');

      const prodNoHeader = await fetch(`${baseUrl}/auth/me`);
      assert.equal(prodNoHeader.status, 401);
    });
  } finally {
    process.env.ALLOW_DEMO_AUTH = prevAllow;
    process.env.NODE_ENV = prevEnv;
  }
});
