const { isDemoAuthEnabled } = require('../config/env');
const { getSupabaseAdmin } = require('../config/supabase');
const { unwrap } = require('../utils/db');
const HttpError = require('../utils/httpError');
const { createStatusMessage } = require('./messageService');
const {
  endDemoDriverTrip,
  getDemoDriverActiveState,
  listDemoTrips,
  shouldUseDemoDataStore,
  startDemoApprovedTrip,
  startDemoDriverDirectTrip,
  updateDemoBoardingCount,
  updateDemoTripCapacity,
} = require('./demoDataStore');

async function listTrips({ status = null, driverId = null, requesterId = null } = {}) {
  if (shouldUseDemoDataStore(requesterId || driverId)) {
    return listDemoTrips({ status, driverId });
  }

  const supabase = getSupabaseAdmin();
  let query = supabase
    .from('trips')
    .select('*, buses(id, bus_number, capacity, status), stops(id, stop_name, latitude, longitude), profiles!trips_driver_id_fkey(id, name)')
    .order('created_at', { ascending: false })
    .limit(50);

  if (status) query = query.eq('status', status);
  if (driverId) query = query.eq('driver_id', driverId);

  return unwrap(await query, 'Failed to list trips');
}

async function getDriverActiveTrip(driverId, { operatingDate = null } = {}) {
  const effectiveOperatingDate =
    isDemoAuthEnabled() && operatingDate ? operatingDate : null;

  if (shouldUseDemoDataStore(driverId)) {
    return getDemoDriverActiveState(driverId, effectiveOperatingDate);
  }

  const supabase = getSupabaseAdmin();
  const [tripsResult, busesResult] = await Promise.all([
    supabase
      .from('trips')
      .select('*, buses(id, bus_number, capacity, status), stops(id, stop_name, latitude, longitude)')
      .eq('driver_id', driverId)
      .in('status', ['approved', 'active'])
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('buses')
      .select('id, bus_number, capacity, status')
      .limit(1),
  ]);

  const trips = unwrap(tripsResult, 'Failed to load driver active trip');
  const activeOrApproved = trips[0] || null;
  const fallbackBuses = busesResult.data || [];

  const dateKey = (effectiveOperatingDate || new Date().toISOString().slice(0, 10));
  const completedResult = await supabase
    .from('trips')
    .select('*, buses(id, bus_number, capacity, status), stops(id, stop_name, latitude, longitude)')
    .eq('driver_id', driverId)
    .eq('status', 'completed')
    .order('end_time', { ascending: false })
    .limit(5);

  const completedRows = completedResult.data || [];
  const todayCompletedTrip =
    completedRows.find((t) => {
      const rowDate = (t.trip_date || t.end_time || t.created_at || '').slice(0, 10);
      return rowDate === dateKey;
    }) || null;

  return {
    trip: activeOrApproved,
    todayCompletedTrip,
    assignedBus: activeOrApproved?.buses || todayCompletedTrip?.buses || fallbackBuses[0] || null,
    operatingDateKey: dateKey,
  };
}

async function startDriverDirectTrip({
  driverId,
  busId = null,
  stopId = null,
  operatingDate = null,
  isAdmin = false,
}) {
  const effectiveOperatingDate =
    isDemoAuthEnabled() && operatingDate ? operatingDate : null;

  if (shouldUseDemoDataStore(driverId)) {
    return startDemoDriverDirectTrip({
      driverId,
      busId,
      stopId,
      operatingDate: effectiveOperatingDate,
      isAdmin,
    });
  }

  const supabase = getSupabaseAdmin();
  const existingActive = unwrap(
    await supabase
      .from('trips')
      .select('id, status, bus_id, driver_id')
      .eq('driver_id', driverId)
      .eq('status', 'active')
      .limit(1),
    'Failed to verify active trips',
  );

  if (existingActive.length > 0) {
    throw new HttpError(
      409,
      'An active trip is already running for this driver.',
      'ACTIVE_TRIP_EXISTS',
    );
  }

  const targetBusQuery = busId
    ? supabase.from('buses').select('*').eq('id', busId).single()
    : supabase.from('buses').select('*').eq('status', 'available').order('bus_number').limit(1).single();
  const targetBus = unwrap(await targetBusQuery, 'Assigned bus not found');

  if (!['available', 'assigned'].includes(targetBus.status)) {
    throw new HttpError(
      409,
      `Bus ${targetBus.bus_number} is not available (status: ${targetBus.status})`,
      'BUS_UNAVAILABLE',
    );
  }

  const activeForBus = unwrap(
    await supabase
      .from('trips')
      .select('id')
      .eq('bus_id', targetBus.id)
      .eq('status', 'active')
      .limit(1),
    'Failed to verify bus active trips',
  );
  if (activeForBus.length > 0) {
    throw new HttpError(
      409,
      `Bus ${targetBus.bus_number} already has an active trip.`,
      'ACTIVE_TRIP_EXISTS',
    );
  }

  const stop = stopId
    ? unwrap(await supabase.from('stops').select('*').eq('id', stopId).single(), 'Stop not found')
    : unwrap(await supabase.from('stops').select('*').order('stop_name').limit(1).single(), 'Stop not found');

  const created = unwrap(
    await supabase
      .from('trips')
      .insert({
        bus_id: targetBus.id,
        driver_id: driverId,
        stop_id: stop.id,
        status: 'active',
        assigned_count: 0,
        onboard_count: 0,
        dispatch_reason: 'Driver started daily route',
        start_time: new Date().toISOString(),
      })
      .select('*, buses(id, bus_number, capacity), stops(id, stop_name)')
      .single(),
    'Failed to start direct trip',
  );

  unwrap(
    await supabase.from('buses').update({ status: 'on_trip' }).eq('id', targetBus.id),
    'Failed to mark bus on_trip',
  );

  await createStatusMessage({
    stopId: stop.id,
    tripId: created.id,
    targetRole: 'all',
    level: 'info',
    message: `${targetBus.bus_number} has started its trip from ${stop.stop_name}. Live GPS tracking is active.`,
  });

  return created;
}

async function startTrip({ tripId, driverId, isAdmin = false }) {
  if (shouldUseDemoDataStore(driverId)) {
    return startDemoApprovedTrip({ tripId, driverId, isAdmin });
  }

  const supabase = getSupabaseAdmin();

  const trip = unwrap(
    await supabase
      .from('trips')
      .select('*, buses(id, bus_number, capacity), stops(id, stop_name)')
      .eq('id', tripId)
      .single(),
    'Trip not found'
  );

  if (!isAdmin && trip.driver_id !== driverId) {
    throw new HttpError(403, 'You are not assigned to this trip', 'FORBIDDEN');
  }

  if (trip.status !== 'approved') {
    throw new HttpError(
      400,
      `Only approved trips can be started (current status: ${trip.status})`,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const updated = unwrap(
    await supabase
      .from('trips')
      .update({
        status: 'active',
        start_time: new Date().toISOString()
      })
      .eq('id', tripId)
      .select('*, buses(id, bus_number, capacity), stops(id, stop_name)')
      .single(),
    'Failed to start trip'
  );

  unwrap(
    await supabase.from('buses').update({ status: 'on_trip' }).eq('id', trip.bus_id),
    'Failed to mark bus on_trip'
  );

  await createStatusMessage({
    stopId: trip.stop_id,
    tripId: trip.id,
    targetRole: 'all',
    level: 'info',
    message: `${trip.buses.bus_number} has started its trip to ${trip.stops?.stop_name || 'pickup stop'}. Live GPS tracking is active.`
  });

  return updated;
}

async function updateTripCapacity({ tripId, driverId, isFull, isAdmin = false }) {
  if (shouldUseDemoDataStore(driverId)) {
    return updateDemoTripCapacity({ tripId, driverId, isFull, isAdmin });
  }

  if (typeof isFull !== 'boolean') {
    throw new HttpError(400, 'isFull boolean is required', 'VALIDATION_ERROR');
  }

  const supabase = getSupabaseAdmin();
  const trip = unwrap(
    await supabase
      .from('trips')
      .select('*, buses(id, bus_number, capacity)')
      .eq('id', tripId)
      .single(),
    'Trip not found',
  );

  if (!isAdmin && trip.driver_id !== driverId) {
    throw new HttpError(403, 'You are not assigned to this trip', 'FORBIDDEN');
  }

  if (trip.status !== 'active') {
    throw new HttpError(400, 'Capacity can only be updated during an active trip', 'INVALID_STATUS');
  }

  const nextCount = isFull ? trip.buses.capacity : 0;
  const updated = unwrap(
    await supabase
      .from('trips')
      .update({ is_full: isFull, onboard_count: nextCount })
      .eq('id', tripId)
      .select('*, buses(id, bus_number, capacity), stops(id, stop_name)')
      .single(),
    'Failed to update capacity status',
  );

  if (isFull) {
    await createStatusMessage({
      stopId: trip.stop_id,
      tripId: trip.id,
      targetRole: 'admin',
      level: 'warning',
      message: `${trip.buses.bus_number} was marked Full by driver.`,
    });
  }

  return {
    ...updated,
    is_full: isFull,
  };
}

async function updateBoardingCount({ tripId, driverId, onboardCount, isAdmin = false }) {
  if (shouldUseDemoDataStore(driverId)) {
    return updateDemoBoardingCount({ tripId, driverId, onboardCount, isAdmin });
  }

  const count = Number.parseInt(onboardCount, 10);
  if (!Number.isFinite(count) || count < 0) {
    throw new HttpError(400, 'onboardCount must be a non-negative integer', 'VALIDATION_ERROR');
  }

  const supabase = getSupabaseAdmin();
  const trip = unwrap(
    await supabase
      .from('trips')
      .select('*, buses(id, bus_number, capacity)')
      .eq('id', tripId)
      .single(),
    'Trip not found'
  );

  if (!isAdmin && trip.driver_id !== driverId) {
    throw new HttpError(403, 'You are not assigned to this trip', 'FORBIDDEN');
  }

  if (!['approved', 'active'].includes(trip.status)) {
    throw new HttpError(400, 'Can only update boarding on approved or active trips', 'INVALID_STATUS');
  }

  if (count > trip.buses.capacity) {
    throw new HttpError(
      400,
      `Onboard count (${count}) exceeds legal capacity (${trip.buses.capacity}) of ${trip.buses.bus_number}`,
      'CAPACITY_EXCEEDED'
    );
  }

  return unwrap(
    await supabase
      .from('trips')
      .update({ onboard_count: count })
      .eq('id', tripId)
      .select('*')
      .single(),
    'Failed to update onboard count'
  );
}

async function endTrip({ tripId, driverId, isAdmin = false }) {
  if (shouldUseDemoDataStore(driverId)) {
    return endDemoDriverTrip({ tripId, driverId, isAdmin });
  }

  const supabase = getSupabaseAdmin();

  const trip = unwrap(
    await supabase
      .from('trips')
      .select('*, buses(id, bus_number), stops(id, stop_name)')
      .eq('id', tripId)
      .single(),
    'Trip not found'
  );

  if (!isAdmin && trip.driver_id !== driverId) {
    throw new HttpError(403, 'You are not assigned to this trip', 'FORBIDDEN');
  }

  if (trip.status !== 'active') {
    throw new HttpError(
      400,
      `Only active trips can be ended (current status: ${trip.status})`,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const updated = unwrap(
    await supabase
      .from('trips')
      .update({
        status: 'completed',
        end_time: new Date().toISOString()
      })
      .eq('id', tripId)
      .select('*, buses(id, bus_number), stops(id, stop_name)')
      .single(),
    'Failed to complete trip'
  );

  unwrap(
    await supabase.from('buses').update({ status: 'available' }).eq('id', trip.bus_id),
    'Failed to mark bus available'
  );

  unwrap(
    await supabase
      .from('pickup_requests')
      .update({ status: 'completed' })
      .eq('trip_id', trip.id)
      .in('status', ['assigned', 'boarded']),
    'Failed to complete assigned pickup requests'
  );

  await createStatusMessage({
    stopId: trip.stop_id,
    tripId: trip.id,
    targetRole: 'all',
    level: 'success',
    message: `${trip.buses.bus_number} completed its trip${trip.stops?.stop_name ? ` for ${trip.stops.stop_name}` : ''}.`
  });

  return updated;
}

module.exports = {
  listTrips,
  getDriverActiveTrip,
  startDriverDirectTrip,
  startTrip,
  updateTripCapacity,
  updateBoardingCount,
  endTrip
};
