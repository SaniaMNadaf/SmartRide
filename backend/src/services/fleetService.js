const { getSupabaseAdmin } = require('../config/supabase');
const { unwrap } = require('../utils/db');
const { getGpsFreshness } = require('../utils/haversine');
const dispatchConfig = require('../config/dispatchConfig');
const HttpError = require('../utils/httpError');
const {
  createDemoBus,
  createDemoDriver,
  createDemoPassenger,
  getDemoFleetOverview,
  getDemoStops,
  listDemoPassengers,
  shouldUseDemoDataStore,
  updateDemoBus,
  updateDemoBusStatus,
  updateDemoDriver,
  updateDemoDriverAvailability,
  updateDemoPassenger,
} = require('./demoDataStore');

async function getStops(userId = null) {
  if (shouldUseDemoDataStore(userId)) {
    return getDemoStops();
  }

  const supabase = getSupabaseAdmin();
  return unwrap(
    await supabase
      .from('stops')
      .select('id, stop_name, latitude, longitude')
      .order('stop_name', { ascending: true }),
    'Failed to load stops'
  );
}

async function getFleetOverview(userId = null) {
  if (shouldUseDemoDataStore(userId)) {
    return getDemoFleetOverview();
  }

  const supabase = getSupabaseAdmin();

  const [buses, locations, drivers, activeTrips] = await Promise.all([
    supabase.from('buses').select('*').order('bus_number', { ascending: true }),
    supabase.from('bus_locations').select('*'),
    supabase
      .from('profiles')
      .select('id, name, role, is_available')
      .eq('role', 'driver')
      .order('name', { ascending: true }),
    supabase
      .from('trips')
      .select('*, stops(id, stop_name), profiles!trips_driver_id_fkey(id, name)')
      .in('status', ['approved', 'active'])
      .order('created_at', { ascending: false })
  ]);

  const busRows = unwrap(buses, 'Failed to load buses');
  const locationRows = unwrap(locations, 'Failed to load bus locations');
  const driverRows = unwrap(drivers, 'Failed to load drivers');
  const tripRows = unwrap(activeTrips, 'Failed to load active trips');

  const locationMap = new Map(locationRows.map((loc) => [loc.bus_id, loc]));
  const busyDriverIds = new Set(tripRows.map((t) => t.driver_id));

  const enrichedBuses = busRows.map((bus) => {
    const loc = locationMap.get(bus.id) || null;
    const currentTrip = tripRows.find((t) => t.bus_id === bus.id) || null;
    const freshness = loc
      ? getGpsFreshness(loc.updated_at, dispatchConfig.staleGpsThresholdSeconds)
      : getGpsFreshness(null, dispatchConfig.staleGpsThresholdSeconds);

    const onboardCount = currentTrip ? currentTrip.onboard_count : 0;
    const remainingLegalCapacity = Math.max(0, bus.capacity - onboardCount);

    return {
      ...bus,
      remainingLegalCapacity,
      currentTrip,
      location: loc
        ? {
          ...loc,
          ...freshness
        }
        : null
    };
  });

  const enrichedDrivers = driverRows.map((driver) => ({
    ...driver,
    isBusyOnTrip: busyDriverIds.has(driver.id),
    isEligibleForDispatch: Boolean(driver.is_available) && !busyDriverIds.has(driver.id)
  }));

  return {
    buses: enrichedBuses,
    drivers: enrichedDrivers,
    activeTrips: tripRows
  };
}

async function updateBusStatus({ busId, status, userId = null }) {
  if (shouldUseDemoDataStore(userId)) {
    return updateDemoBusStatus(busId, status);
  }

  const allowed = ['available', 'assigned', 'on_trip', 'maintenance', 'unavailable'];
  if (!allowed.includes(status)) {
    throw new HttpError(400, `Invalid bus status "${status}"`, 'VALIDATION_ERROR');
  }

  const supabase = getSupabaseAdmin();
  return unwrap(
    await supabase
      .from('buses')
      .update({ status })
      .eq('id', busId)
      .select('*')
      .single(),
    'Failed to update bus status'
  );
}

async function updateDriverAvailability({ driverId, isAvailable, userId = null }) {
  if (shouldUseDemoDataStore(userId)) {
    return updateDemoDriverAvailability(driverId, isAvailable);
  }

  const supabase = getSupabaseAdmin();
  return unwrap(
    await supabase
      .from('profiles')
      .update({ is_available: Boolean(isAvailable) })
      .eq('id', driverId)
      .eq('role', 'driver')
      .select('id, name, role, is_available')
      .single(),
    'Failed to update driver availability'
  );
}

async function createBus(payload, userId = null, { supabaseAdmin = null } = {}) {
  if (shouldUseDemoDataStore(userId)) {
    return createDemoBus(payload);
  }

  const supabase = supabaseAdmin || getSupabaseAdmin();
  const cleanCode = String(payload?.busCode || '').trim().toUpperCase();
  const cleanReg = String(payload?.registration || '').trim().toUpperCase();
  const capacity = Number(payload?.capacity);
  const driverId = payload?.driverId || null;

  if (!cleanCode || !cleanReg || !Number.isFinite(capacity) || capacity <= 0) {
    throw new HttpError(400, 'Valid bus number, registration, and capacity are required', 'VALIDATION_ERROR');
  }

  if (driverId) {
    const { data: conflict } = await supabase
      .from('buses')
      .select('id, bus_number')
      .eq('driver_id', driverId)
      .maybeSingle();
    if (conflict) {
      throw new HttpError(409, `Driver is already assigned to ${conflict.bus_number}`, 'DRIVER_ALREADY_ASSIGNED');
    }
  }

  return unwrap(
    await supabase
      .from('buses')
      .insert({
        bus_number: cleanCode,
        registration: cleanReg,
        capacity,
        status: 'available',
        driver_id: driverId,
      })
      .select('*')
      .single(),
    'Failed to create bus'
  );
}

async function updateBus(busId, payload, userId = null, { supabaseAdmin = null } = {}) {
  if (shouldUseDemoDataStore(userId)) {
    return updateDemoBus(busId, payload);
  }

  const supabase = supabaseAdmin || getSupabaseAdmin();
  const updates = {};
  if (payload?.busCode) updates.bus_number = String(payload.busCode).trim().toUpperCase();
  if (payload?.registration) updates.registration = String(payload.registration).trim().toUpperCase();
  if (payload?.capacity !== undefined) {
    const cap = Number(payload.capacity);
    if (!Number.isFinite(cap) || cap <= 0) {
      throw new HttpError(400, 'Valid capacity is required', 'VALIDATION_ERROR');
    }
    updates.capacity = cap;
  }
  if (payload?.driverId !== undefined) {
    if (payload.driverId) {
      const { data: conflict } = await supabase
        .from('buses')
        .select('id, bus_number')
        .eq('driver_id', payload.driverId)
        .neq('id', busId)
        .maybeSingle();
      if (conflict) {
        throw new HttpError(409, `Driver is already assigned to ${conflict.bus_number}`, 'DRIVER_ALREADY_ASSIGNED');
      }
    }
    updates.driver_id = payload.driverId || null;
  }

  return unwrap(
    await supabase
      .from('buses')
      .update(updates)
      .eq('id', busId)
      .select('*')
      .single(),
    'Failed to update bus'
  );
}

async function createDriver(payload, userId = null, { supabaseAdmin = null } = {}) {
  if (shouldUseDemoDataStore(userId)) {
    return createDemoDriver(payload);
  }

  const supabase = supabaseAdmin || getSupabaseAdmin();
  const cleanCode = String(payload?.driverCode || '').trim().toUpperCase();
  const cleanName = String(payload?.name || '').trim();
  const cleanPhone = String(payload?.phone || '').trim();
  const assignedBusId = payload?.assignedBusId || null;

  if (!cleanCode || !cleanName || !cleanPhone) {
    throw new HttpError(400, 'Driver ID, name, and phone are required', 'VALIDATION_ERROR');
  }

  if (assignedBusId) {
    const { data: busRow } = await supabase
      .from('buses')
      .select('id, bus_number, driver_id')
      .eq('id', assignedBusId)
      .maybeSingle();
    if (!busRow) throw new HttpError(404, 'Assigned bus not found', 'BUS_NOT_FOUND');
    if (busRow.driver_id) {
      throw new HttpError(409, `Bus ${busRow.bus_number} already has an assigned driver`, 'BUS_ALREADY_ASSIGNED');
    }
  }

  const email = `${cleanCode.toLowerCase()}@smartride.pesce.ac.in`;
  const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
    email,
    password: payload?.password || 'SmartRide@123',
    email_confirm: true,
    user_metadata: { name: cleanName, role: 'driver' },
  });
  if (authErr || !authData?.user?.id) {
    throw new HttpError(400, authErr?.message || 'Failed to create driver auth account', 'AUTH_CREATE_FAILED');
  }

  const profile = unwrap(
    await supabase
      .from('profiles')
      .upsert({
        id: authData.user.id,
        name: cleanName,
        role: 'driver',
        driver_code: cleanCode,
        phone: cleanPhone,
        is_available: true,
        is_active: true,
      })
      .select('*')
      .single(),
    'Failed to create driver profile'
  );

  if (assignedBusId) {
    unwrap(
      await supabase.from('buses').update({ driver_id: profile.id }).eq('id', assignedBusId),
      'Failed to assign bus to driver'
    );
  }

  return profile;
}

async function updateDriver(driverId, payload, userId = null, { supabaseAdmin = null } = {}) {
  if (shouldUseDemoDataStore(userId)) {
    return updateDemoDriver(driverId, payload);
  }

  const supabase = supabaseAdmin || getSupabaseAdmin();
  const updates = {};
  if (payload?.driverCode) updates.driver_code = String(payload.driverCode).trim().toUpperCase();
  if (payload?.name) updates.name = String(payload.name).trim();
  if (payload?.phone) updates.phone = String(payload.phone).trim();

  if (payload?.assignedBusId !== undefined) {
    if (payload.assignedBusId) {
      const { data: targetBus } = await supabase
        .from('buses')
        .select('id, bus_number, driver_id')
        .eq('id', payload.assignedBusId)
        .maybeSingle();
      if (!targetBus) throw new HttpError(404, 'Assigned bus not found', 'BUS_NOT_FOUND');
      if (targetBus.driver_id && targetBus.driver_id !== driverId) {
        throw new HttpError(409, `Bus ${targetBus.bus_number} already has an assigned driver`, 'BUS_ALREADY_ASSIGNED');
      }
      await supabase.from('buses').update({ driver_id: null }).eq('driver_id', driverId).neq('id', targetBus.id);
      await supabase.from('buses').update({ driver_id: driverId }).eq('id', targetBus.id);
    } else {
      await supabase.from('buses').update({ driver_id: null }).eq('driver_id', driverId);
    }
  }

  if (Object.keys(updates).length === 0) {
    return unwrap(
      await supabase.from('profiles').select('*').eq('id', driverId).eq('role', 'driver').single(),
      'Driver not found'
    );
  }

  return unwrap(
    await supabase
      .from('profiles')
      .update(updates)
      .eq('id', driverId)
      .eq('role', 'driver')
      .select('*')
      .single(),
    'Failed to update driver'
  );
}

async function listPassengers(userId = null, { supabaseAdmin = null } = {}) {
  if (shouldUseDemoDataStore(userId)) {
    return listDemoPassengers();
  }
  const supabase = supabaseAdmin || getSupabaseAdmin();
  return unwrap(
    await supabase
      .from('profiles')
      .select('id, name, role, usn, staff_id, department, academic_year, designation, default_pickup_stop, is_active')
      .in('role', ['student', 'lecturer'])
      .order('name', { ascending: true }),
    'Failed to load passengers'
  );
}

async function createPassenger(payload, userId = null, { supabaseAdmin = null } = {}) {
  if (shouldUseDemoDataStore(userId)) {
    return createDemoPassenger(payload);
  }

  const supabase = supabaseAdmin || getSupabaseAdmin();
  const cleanRole = payload?.role === 'lecturer' ? 'lecturer' : 'student';
  const cleanId = String(payload?.identifier || '').trim().toUpperCase();
  const cleanName = String(payload?.name || '').trim();
  if (!cleanId || !cleanName) {
    throw new HttpError(400, 'Identifier and name are required', 'VALIDATION_ERROR');
  }

  const email = `${cleanId.toLowerCase()}@smartride.pesce.ac.in`;
  const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
    email,
    password: payload?.password || 'SmartRide@123',
    email_confirm: true,
    user_metadata: { name: cleanName, role: cleanRole },
  });
  if (authErr || !authData?.user?.id) {
    throw new HttpError(400, authErr?.message || 'Failed to create passenger auth account', 'AUTH_CREATE_FAILED');
  }

  return unwrap(
    await supabase
      .from('profiles')
      .upsert({
        id: authData.user.id,
        name: cleanName,
        role: cleanRole,
        usn: cleanRole === 'student' ? cleanId : null,
        staff_id: cleanRole === 'lecturer' ? cleanId : null,
        department: payload?.department || 'CSE',
        academic_year: cleanRole === 'student' ? payload?.year || '3rd Year' : null,
        designation: cleanRole === 'lecturer' ? payload?.designation || 'Assistant Professor' : null,
        default_pickup_stop: payload?.defaultStop === 'Park / Court Stop' ? 'Court Stop' : 'Bus Stand',
        is_active: true,
      })
      .select('*')
      .single(),
    'Failed to create passenger profile'
  );
}

async function updatePassenger(passengerId, payload, userId = null, { supabaseAdmin = null } = {}) {
  if (shouldUseDemoDataStore(userId)) {
    return updateDemoPassenger(passengerId, payload);
  }

  const supabase = supabaseAdmin || getSupabaseAdmin();
  const updates = {};
  if (payload?.name) updates.name = String(payload.name).trim();
  if (payload?.department) updates.department = String(payload.department).trim();
  if (payload?.year) updates.academic_year = payload.year;
  if (payload?.designation) updates.designation = payload.designation;
  if (payload?.defaultStop) {
    updates.default_pickup_stop = payload.defaultStop === 'Park / Court Stop' ? 'Court Stop' : 'Bus Stand';
  }
  if (payload?.is_active !== undefined) updates.is_active = Boolean(payload.is_active);

  return unwrap(
    await supabase
      .from('profiles')
      .update(updates)
      .eq('id', passengerId)
      .in('role', ['student', 'lecturer'])
      .select('*')
      .single(),
    'Failed to update passenger'
  );
}

module.exports = {
  getStops,
  getFleetOverview,
  updateBusStatus,
  updateDriverAvailability,
  createBus,
  updateBus,
  createDriver,
  updateDriver,
  listPassengers,
  createPassenger,
  updatePassenger,
};
