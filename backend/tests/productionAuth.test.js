const test = require('node:test');
const assert = require('node:assert/strict');
const { loginProductionUser } = require('../src/services/productionAuthService');

function createMockSupabaseClients(users) {
  const supabaseAdmin = {
    from() {
      let col = null;
      let val = null;
      return {
        select() {
          return this;
        },
        eq(c, v) {
          col = c;
          val = v;
          return this;
        },
        async maybeSingle() {
          const match = users.find((u) => u[col] === val) || null;
          return { data: match, error: null };
        },
      };
    },
    auth: {
      admin: {
        async getUserById(id) {
          const match = users.find((u) => u.id === id);
          if (!match) return { data: { user: null }, error: new Error('Not found') };
          return { data: { user: { id: match.id, email: match.email } }, error: null };
        },
      },
    },
  };

  const supabaseAnon = {
    auth: {
      async signInWithPassword({ email, password }) {
        const match = users.find((u) => u.email === email && u.password === password);
        if (!match) return { data: null, error: new Error('Invalid login credentials') };
        return {
          data: {
            session: {
              access_token: `jwt-${match.id}`,
              refresh_token: `ref-${match.id}`,
              expires_at: 9999999999,
            },
          },
          error: null,
        };
      },
    },
  };

  return { supabaseAdmin, supabaseAnon };
}

const MOCK_USERS = [
  { id: 'u-stu', role: 'student', usn: '4PS24CI040', name: 'Aarav', email: '4ps24ci040@pesce.ac.in', password: 'secret', is_active: true },
  { id: 'u-lec', role: 'lecturer', staff_id: 'PESCE-FAC-104', name: 'Dr. Kavitha', email: 'pesce-fac-104@pesce.ac.in', password: 'secret', is_active: true },
  { id: 'u-drv', role: 'driver', driver_code: 'DRV-1048', name: 'Manjunath', email: 'drv-1048@pesce.ac.in', password: 'secret', is_active: true },
  { id: 'u-adm', role: 'admin', admin_code: 'ADM-001', name: 'Admin', email: 'adm-001@pesce.ac.in', password: 'secret', is_active: true },
  { id: 'u-off', role: 'student', usn: '4PS24CI099', name: 'Inactive', email: 'inactive@pesce.ac.in', password: 'secret', is_active: false },
];

test('Phase H2: loginProductionUser authenticates Student USN, Lecturer Staff ID, Driver ID, and Admin ID', async () => {
  const clients = createMockSupabaseClients(MOCK_USERS);

  const stu = await loginProductionUser({ portalRole: 'passenger', role: 'student', identifier: '4PS24CI040', password: 'secret' }, clients);
  assert.equal(stu.authMode, 'supabase');
  assert.equal(stu.accessToken, 'jwt-u-stu');
  assert.equal(stu.redirectTo, '/student/dashboard');

  const lec = await loginProductionUser({ portalRole: 'passenger', role: 'lecturer', identifier: 'PESCE-FAC-104', password: 'secret' }, clients);
  assert.equal(lec.user.role, 'lecturer');
  assert.equal(lec.accessToken, 'jwt-u-lec');

  const drv = await loginProductionUser({ portalRole: 'driver', role: 'driver', identifier: 'DRV-1048', password: 'secret' }, clients);
  assert.equal(drv.redirectTo, '/driver/dashboard');
  assert.equal(drv.accessToken, 'jwt-u-drv');

  const adm = await loginProductionUser({ portalRole: 'admin', role: 'admin', identifier: 'ADM-001', password: 'secret' }, clients);
  assert.equal(adm.redirectTo, '/admin/dashboard');
  assert.equal(adm.accessToken, 'jwt-u-adm');
});

test('Phase H2: loginProductionUser rejects invalid password, inactive account, and wrong portal role', async () => {
  const clients = createMockSupabaseClients(MOCK_USERS);

  await assert.rejects(
    () => loginProductionUser({ portalRole: 'passenger', role: 'student', identifier: '4PS24CI040', password: 'wrong' }, clients),
    (err) => (err.statusCode || err.status) === 401 && err.code === 'INVALID_CREDENTIALS',
  );

  await assert.rejects(
    () => loginProductionUser({ portalRole: 'passenger', role: 'student', identifier: '4PS24CI099', password: 'secret' }, clients),
    (err) => (err.statusCode || err.status) === 403 && err.code === 'ACCOUNT_INACTIVE',
  );

  await assert.rejects(
    () => loginProductionUser({ portalRole: 'admin', role: 'admin', identifier: '4PS24CI040', password: 'secret' }, clients),
    (err) => (err.statusCode || err.status) === 401,
  );
});
