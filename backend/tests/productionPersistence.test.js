const test = require('node:test');
const assert = require('node:assert/strict');
const fleetService = require('../src/services/fleetService');
const dispatchService = require('../src/services/dispatchService');

function createMockFleetSupabase() {
  const state = {
    buses: [{ id: 'bus-1', bus_number: 'BUS-104', registration: 'KA-11-F-2048', capacity: 48, status: 'available', driver_id: 'drv-1' }],
    profiles: [{ id: 'drv-1', name: 'Manjunath', role: 'driver', driver_code: 'DRV-1048', is_active: true }],
  };
  let seq = 2;

  const supabaseAdmin = {
    auth: {
      admin: {
        async createUser({ email, user_metadata }) {
          const id = `user-${seq++}`;
          return { data: { user: { id, email, user_metadata } }, error: null };
        },
      },
    },
    from(table) {
      let filters = [];
      let neqFilters = [];
      let insertData = null;
      let updateData = null;
      let upsertData = null;

      const query = {
        select() { return query; },
        eq(col, val) { filters.push((r) => r[col] === val); return query; },
        neq(col, val) { neqFilters.push((r) => r[col] !== val); return query; },
        in(col, vals) { filters.push((r) => vals.includes(r[col])); return query; },
        order() { return query; },
        insert(payload) { insertData = payload; return query; },
        update(payload) { updateData = payload; return query; },
        upsert(payload) { upsertData = payload; return query; },
        async maybeSingle() {
          const rows = state[table].filter((r) => filters.every((f) => f(r)) && neqFilters.every((f) => f(r)));
          return { data: rows[0] || null, error: null };
        },
        async single() {
          if (insertData) {
            const row = { id: `${table}-${seq++}`, ...insertData };
            state[table].push(row);
            return { data: row, error: null };
          }
          if (upsertData) {
            const idx = state[table].findIndex((r) => r.id === upsertData.id);
            const row = { ...upsertData };
            if (idx >= 0) state[table][idx] = row;
            else state[table].push(row);
            return { data: row, error: null };
          }
          if (updateData) {
            const rows = state[table].filter((r) => filters.every((f) => f(r)) && neqFilters.every((f) => f(r)));
            if (!rows[0]) return { data: null, error: { message: 'Not found' } };
            Object.assign(rows[0], updateData);
            return { data: rows[0], error: null };
          }
          const rows = state[table].filter((r) => filters.every((f) => f(r)) && neqFilters.every((f) => f(r)));
          return { data: rows[0] || null, error: rows[0] ? null : { message: 'Not found' } };
        },
      };
      return query;
    },
  };

  return { supabaseAdmin, state };
}

test('Phase H3: fleetService persists buses, drivers, and passengers in Supabase mode and enforces 1-bus-per-driver', async () => {
  const { supabaseAdmin } = createMockFleetSupabase();

  const bus = await fleetService.createBus(
    { busCode: 'BUS-120', registration: 'KA-11-F-2099', capacity: 45, driverId: null },
    'real-admin-uuid',
    { supabaseAdmin },
  );
  assert.equal(bus.bus_number, 'BUS-120');

  await assert.rejects(
    () => fleetService.updateBus(bus.id, { driverId: 'drv-1' }, 'real-admin-uuid', { supabaseAdmin }),
    (err) => (err.statusCode || err.status) === 409 && err.code === 'DRIVER_ALREADY_ASSIGNED',
  );

  const driver = await fleetService.createDriver(
    { driverCode: 'DRV-1099', name: 'Harish N.', phone: '+91 98450 99999', assignedBusId: bus.id },
    'real-admin-uuid',
    { supabaseAdmin },
  );
  assert.equal(driver.driver_code, 'DRV-1099');

  const stu = await fleetService.createPassenger(
    { role: 'student', identifier: '4PS24CI099', name: 'Neha R.', defaultStop: 'KSRTC Bus Stand' },
    'real-admin-uuid',
    { supabaseAdmin },
  );
  assert.equal(stu.usn, '4PS24CI099');
  assert.equal(stu.default_pickup_stop, 'Bus Stand');

  const lec = await fleetService.createPassenger(
    { role: 'lecturer', identifier: 'PESCE-FAC-199', name: 'Prof. Vivek', defaultStop: 'Park / Court Stop' },
    'real-admin-uuid',
    { supabaseAdmin },
  );
  assert.equal(lec.staff_id, 'PESCE-FAC-199');
  assert.equal(lec.default_pickup_stop, 'Court Stop');
});

test('Phase H3: dispatchService.rejectDispatch records rejection message in Supabase mode', async () => {
  const messages = [];
  const res = await dispatchService.rejectDispatch(
    { adminId: 'real-admin-uuid', requestId: 'dsp-1', reason: 'Insufficient demand' },
    {
      messageService: {
        async createStatusMessage(msg) {
          messages.push(msg);
          return msg;
        },
      },
    },
  );
  assert.equal(res.status, 'rejected');
  assert.equal(messages.length, 1);
});
