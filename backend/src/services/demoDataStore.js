const crypto = require('node:crypto');
const { isDemoAuthEnabled } = require('../config/env');
const { hasConfiguredSupabase } = require('../config/supabase');
const { findDemoUserById } = require('../config/demoUsers');
const dispatchConfig = require('../config/dispatchConfig');
const { getGpsFreshness, haversineDistanceKm, estimateEtaMinutes } = require('../utils/haversine');
const HttpError = require('../utils/httpError');
const { emitRealtimeEvent } = require('./realtimeService');

const STANDARD_STOPS = [
  {
    id: 'stop-ksrtc-bus-stand',
    stop_name: 'KSRTC Bus Stand',
    location: 'Mandya Central, Main Gate',
    latitude: 12.5218,
    longitude: 76.8951,
  },
  {
    id: 'stop-park-court-stop',
    stop_name: 'Park / Court Stop',
    location: 'District Court Rd, East Avenue',
    latitude: 12.5262,
    longitude: 76.8998,
  },
];

const INITIAL_BASELINE_COUNTS = {
  'stop-ksrtc-bus-stand': 18,
  'stop-park-court-stop': 12,
};

function getOperatingDateKey(dateInput = new Date()) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function generateDemoTripCode(busNumber, operatingDateKey, tripsList = []) {
  const compactDate = operatingDateKey.replace(/-/g, '');
  const cleanBus = String(busNumber || 'BUS').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const prefix = `TRP-${compactDate}-${cleanBus}-`;
  const existingCount = tripsList.filter((t) =>
    String(t.trip_code || '').startsWith(prefix),
  ).length;
  let seq = existingCount + 1;
  let candidate = `${prefix}${String(seq).padStart(3, '0')}`;
  const used = new Set(tripsList.map((t) => t.trip_code));
  while (used.has(candidate)) {
    seq += 1;
    candidate = `${prefix}${String(seq).padStart(3, '0')}`;
  }
  return candidate;
}

function createInitialState() {
  const todayKey = getOperatingDateKey();
  return {
    defaultStopByUserId: new Map(),
    pickupRequests: [],
    buses: [
      {
        id: 'bus-104',
        bus_number: 'BUS-104',
        registration: 'KA-11-F-2048',
        capacity: 52,
        status: 'available',
        driver_id: 'demo-driver-drv-1048',
        driver_name: 'Manjunath K.',
      },
      {
        id: 'bus-107',
        bus_number: 'BUS-107',
        registration: 'KA-11-F-2051',
        capacity: 48,
        status: 'on_trip',
        driver_id: 'demo-driver-drv-1050',
        driver_name: 'Raghavendra S.',
      },
      {
        id: 'bus-112',
        bus_number: 'BUS-112',
        registration: 'KA-11-F-2060',
        capacity: 52,
        status: 'available',
        driver_id: 'demo-driver-drv-1051',
        driver_name: 'Suresh Babu M.',
      },
      {
        id: 'bus-115',
        bus_number: 'BUS-115',
        registration: 'KA-11-F-2064',
        capacity: 48,
        status: 'available',
        driver_id: 'demo-driver-drv-1052',
        driver_name: 'Prakash R.',
      },
    ],
    trips: [
      {
        id: 'trip-demo-bus-107',
        trip_code: `TRP-${todayKey.replace(/-/g, '')}-BUS107-001`,
        trip_date: todayKey,
        bus_id: 'bus-107',
        driver_id: 'demo-driver-drv-1050',
        stop_id: 'stop-ksrtc-bus-stand',
        status: 'active',
        assigned_count: 14,
        onboard_count: 14,
        is_full: false,
        dispatch_reason: 'Morning scheduled trip',
        is_override: false,
        start_time: new Date().toISOString(),
        end_time: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
    drivers: [
      { id: 'demo-driver-drv-1048', role: 'driver', driver_code: 'DRV-1048', identifier: 'DRV-1048', name: 'Manjunath K.', phone: '+91 98450 11223', is_available: true },
      { id: 'demo-driver-drv-1050', role: 'driver', driver_code: 'DRV-1050', identifier: 'DRV-1050', name: 'Raghavendra S.', phone: '+91 98450 22334', is_available: true },
      { id: 'demo-driver-drv-1051', role: 'driver', driver_code: 'DRV-1051', identifier: 'DRV-1051', name: 'Suresh Babu M.', phone: '+91 98450 33445', is_available: true },
      { id: 'demo-driver-drv-1052', role: 'driver', driver_code: 'DRV-1052', identifier: 'DRV-1052', name: 'Prakash R.', phone: '+91 98450 44556', is_available: true },
      { id: 'demo-driver-drv-1061', role: 'driver', driver_code: 'DRV-1061', identifier: 'DRV-1061', name: 'Kiran Gowda', phone: '+91 98450 55667', is_available: true },
    ],
    passengers: [
      { id: 'demo-student-4ps24ci040', role: 'student', identifier: '4PS24CI040', usn: '4PS24CI040', name: 'Aarav Sharma', department: 'CSE', academic_year: '3rd Year', default_pickup_stop: 'KSRTC Bus Stand', is_active: true },
      { id: 'demo-student-4ps24ci041', role: 'student', identifier: '4PS24CI041', usn: '4PS24CI041', name: 'Sneha Gowda', department: 'ISE', academic_year: '2nd Year', default_pickup_stop: 'Park / Court Stop', is_active: true },
      { id: 'demo-lecturer-pesce-fac-104', role: 'lecturer', identifier: 'PESCE-FAC-104', staff_id: 'PESCE-FAC-104', name: 'Dr. Kavitha Rao', department: 'CSE', designation: 'Associate Professor', default_pickup_stop: 'Park / Court Stop', is_active: true },
    ],
    dispatchRequests: [
      {
        id: 'dsp-demo-1',
        stop_id: 'stop-ksrtc-bus-stand',
        stop_name: 'KSRTC Bus Stand',
        bus_id: 'bus-112',
        bus_code: 'BUS-112',
        driver_id: 'demo-driver-drv-1051',
        driver_name: 'Suresh Babu M.',
        waiting_count: 14,
        reason: 'Morning peak demand at KSRTC Bus Stand',
        status: 'pending',
        created_at: new Date(Date.now() - 10 * 60000).toISOString(),
      },
    ],
    busLocations: new Map(), // Empty by default so GPS is unavailable until real/test coordinates exist
    statusMessages: [
      {
        id: 'msg-demo-1',
        stop_id: 'stop-ksrtc-bus-stand',
        trip_id: null,
        target_role: 'all',
        level: 'info',
        message: 'Common Route shuttle (BUS-104) is scheduled for PES College of Engineering, Mandya.',
        created_at: new Date(Date.now() - 2 * 60000).toISOString(),
        stops: { stop_name: 'KSRTC Bus Stand' },
      },
      {
        id: 'msg-demo-2',
        stop_id: 'stop-park-court-stop',
        trip_id: null,
        target_role: 'student',
        level: 'success',
        message: 'Morning dispatch updates for KSRTC Bus Stand and Park / Court Stop are active.',
        created_at: new Date(Date.now() - 14 * 60000).toISOString(),
        stops: { stop_name: 'Park / Court Stop' },
      },
      {
        id: 'msg-demo-3',
        stop_id: null,
        trip_id: null,
        target_role: 'lecturer',
        level: 'info',
        message: 'Faculty & Student pickup confirmations help coordinate morning campus bus dispatch.',
        created_at: new Date(Date.now() - 28 * 60000).toISOString(),
        stops: null,
      },
    ],
  };
}

let store = createInitialState();

function resetDemoDataStore() {
  store = createInitialState();
}

function isLocalDemoUserId(userId) {
  return typeof userId === 'string' && userId.startsWith('demo-');
}

function shouldUseDemoDataStore(userId = null) {
  if (!isDemoAuthEnabled()) return false;
  if (!hasConfiguredSupabase()) return true;
  return Boolean(userId && isLocalDemoUserId(userId));
}

function normalizeStopNameAlias(name) {
  const clean = String(name || '').trim().toLowerCase();
  if (clean === 'ksrtc bus stand' || clean === 'bus stand') return 'KSRTC Bus Stand';
  if (clean === 'park / court stop' || clean === 'court stop') return 'Park / Court Stop';
  return null;
}

function resolveDemoStop({ stopId, stopName }) {
  if (stopId) {
    const byId = STANDARD_STOPS.find((s) => s.id === stopId);
    if (!byId) {
      throw new HttpError(404, 'Selected pickup stop not found', 'STOP_NOT_FOUND');
    }
    return byId;
  }

  if (stopName) {
    const canonical = normalizeStopNameAlias(stopName);
    const byName = STANDARD_STOPS.find((s) => s.stop_name === canonical);
    if (!byName) {
      throw new HttpError(404, `Pickup stop "${stopName}" not found`, 'STOP_NOT_FOUND');
    }
    return byName;
  }

  throw new HttpError(400, 'Either stopId or stopName is required', 'VALIDATION_ERROR');
}

function getDemoStops() {
  return STANDARD_STOPS.map((stop) => ({ ...stop }));
}

function getDemoDefaultStop(userId, fallbackStop = null) {
  if (store.defaultStopByUserId.has(userId)) {
    return store.defaultStopByUserId.get(userId);
  }
  const registered = findDemoUserById(userId);
  return registered?.default_pickup_stop || fallbackStop || null;
}

function updateDemoDefaultStop({ studentId, defaultPickupStop }) {
  const stop = resolveDemoStop({ stopName: defaultPickupStop });
  store.defaultStopByUserId.set(studentId, stop.stop_name);
  const registered = findDemoUserById(studentId);
  return {
    id: studentId,
    name: registered?.name || 'SmartRide Passenger',
    role: registered?.role || (String(studentId).startsWith('demo-lecturer-') ? 'lecturer' : 'student'),
    default_pickup_stop: stop.stop_name,
  };
}

function createDemoPickupRequest({ studentId, stopId, stopName, todayPickupStop }) {
  let requestedName = todayPickupStop || stopName;
  if (!stopId && !requestedName) {
    requestedName = getDemoDefaultStop(studentId);
  }

  const stop = resolveDemoStop({ stopId, stopName: requestedName });

  const existing = store.pickupRequests.find(
    (r) =>
      r.student_id === studentId &&
      ['waiting', 'assigned', 'boarded'].includes(r.status),
  );
  if (existing) {
    throw new HttpError(
      409,
      'You already have an active pickup request. Cancel it before checking in again.',
      'DUPLICATE_ACTIVE_REQUEST',
      { existingRequest: existing },
    );
  }

  const nowIso = new Date().toISOString();
  const created = {
    id: `req-${crypto.randomUUID()}`,
    student_id: studentId,
    stop_id: stop.id,
    today_pickup_stop: stop.stop_name,
    trip_id: null,
    status: 'waiting',
    created_at: nowIso,
    updated_at: nowIso,
    stops: { ...stop },
  };
  store.pickupRequests.unshift(created);
  return created;
}

function cancelDemoPickupRequest({ requestId, studentId, isAdmin = false }) {
  const target = store.pickupRequests.find((r) => r.id === requestId);
  if (!target) {
    throw new HttpError(404, 'Pickup request not found', 'NOT_FOUND');
  }
  if (!isAdmin && target.student_id !== studentId) {
    throw new HttpError(403, 'You can only cancel your own pickup request', 'FORBIDDEN');
  }
  if (!['waiting', 'assigned'].includes(target.status)) {
    throw new HttpError(
      400,
      `Cannot cancel request with status "${target.status}"`,
      'INVALID_STATUS_TRANSITION',
    );
  }
  target.status = 'cancelled';
  target.trip_id = null;
  target.updated_at = new Date().toISOString();
  return { ...target };
}

function getDemoStudentRequests(studentId) {
  return store.pickupRequests
    .filter((r) => r.student_id === studentId)
    .slice(0, 20)
    .map((r) => ({ ...r }));
}

function getDemoWaitingDemand() {
  return STANDARD_STOPS.map((stop) => {
    const activeRequests = store.pickupRequests.filter(
      (r) => r.stop_id === stop.id && r.status === 'waiting',
    );
    const baseline = INITIAL_BASELINE_COUNTS[stop.id] || 0;
    const oldest = activeRequests[activeRequests.length - 1] || null;
    return {
      stopId: stop.id,
      stopName: stop.stop_name,
      location: stop.location,
      latitude: stop.latitude,
      longitude: stop.longitude,
      waitingCount: baseline + activeRequests.length,
      oldestWaitingAt: oldest ? oldest.created_at : null,
      oldestWaitMinutes: 0,
      waitingRequestIds: activeRequests.map((r) => r.id),
    };
  });
}

function enrichDemoTrip(trip) {
  if (!trip) return null;
  const bus = store.buses.find((b) => b.id === trip.bus_id) || null;
  const stop = STANDARD_STOPS.find((s) => s.id === trip.stop_id) || null;
  const driver = findDemoUserById(trip.driver_id);
  return {
    ...trip,
    buses: bus
      ? {
        id: bus.id,
        bus_number: bus.bus_number,
        registration: bus.registration,
        capacity: bus.capacity,
        status: bus.status,
      }
      : null,
    stops: stop ? { ...stop } : null,
    profiles: driver ? { id: driver.id, name: driver.name } : null,
  };
}

function getDemoFleetOverview(now = new Date()) {
  const buses = store.buses.map((bus) => {
    const loc = store.busLocations.get(bus.id) || null;
    const activeTrip =
      store.trips.find(
        (t) => t.bus_id === bus.id && ['approved', 'active'].includes(t.status),
      ) || null;
    const freshness = loc
      ? getGpsFreshness(loc.updated_at, dispatchConfig.staleGpsThresholdSeconds, now)
      : getGpsFreshness(null, dispatchConfig.staleGpsThresholdSeconds, now);

    return {
      ...bus,
      remainingLegalCapacity: activeTrip
        ? activeTrip.is_full
          ? 0
          : Math.max(0, bus.capacity - (activeTrip.onboard_count || 0))
        : bus.capacity,
      currentTrip: activeTrip ? { ...activeTrip } : null,
      location: loc
        ? {
          ...loc,
          ...freshness,
        }
        : null,
    };
  });

  const busyDriverIds = new Set(
    store.trips
      .filter((t) => ['approved', 'active'].includes(t.status))
      .map((t) => t.driver_id),
  );
  const drivers = (store.drivers || []).map((driver) => ({
    ...driver,
    isBusyOnTrip: busyDriverIds.has(driver.id),
    isEligibleForDispatch: Boolean(driver.is_available) && !busyDriverIds.has(driver.id),
  }));

  return {
    buses,
    drivers,
    activeTrips: store.trips
      .filter((t) => ['approved', 'active'].includes(t.status))
      .map(enrichDemoTrip),
  };
}

function getDemoDriverAssignedBus(driverId) {
  const bus = store.buses.find((b) => b.driver_id === driverId) || null;
  return bus ? { ...bus } : null;
}

function listDemoTrips({ status = null, driverId = null } = {}) {
  return store.trips
    .filter((t) => (!status || t.status === status) && (!driverId || t.driver_id === driverId))
    .slice()
    .reverse()
    .map(enrichDemoTrip);
}

function getDemoDriverActiveState(driverId, operatingDate = null) {
  const operatingDateKey = getOperatingDateKey(operatingDate || new Date());
  const assignedBus = getDemoDriverAssignedBus(driverId);

  const activeTrip =
    store.trips.find(
      (t) => t.driver_id === driverId && ['approved', 'active'].includes(t.status),
    ) || null;

  const completedTodayMatches = store.trips.filter(
    (t) =>
      t.driver_id === driverId &&
      t.status === 'completed' &&
      t.trip_date === operatingDateKey,
  );
  const todayCompletedTrip =
    completedTodayMatches.length > 0
      ? completedTodayMatches[completedTodayMatches.length - 1]
      : null;

  return {
    trip: enrichDemoTrip(activeTrip),
    todayCompletedTrip: enrichDemoTrip(todayCompletedTrip),
    assignedBus,
    operatingDateKey,
  };
}

function startDemoDriverDirectTrip({
  driverId,
  busId = null,
  stopId = null,
  operatingDate = null,
  isAdmin = false,
} = {}) {
  const operatingDateKey = getOperatingDateKey(operatingDate || new Date());
  const assignedBus = getDemoDriverAssignedBus(driverId);

  if (!isAdmin) {
    if (!assignedBus) {
      throw new HttpError(400, 'No bus is assigned to this driver account.', 'NO_ASSIGNED_BUS');
    }
    if (busId && busId !== assignedBus.id && busId !== assignedBus.bus_number) {
      throw new HttpError(
        403,
        'Drivers can only start trips for their own assigned bus.',
        'FORBIDDEN',
      );
    }
  }

  const targetBus = isAdmin && busId
    ? store.buses.find((b) => b.id === busId || b.bus_number === busId)
    : assignedBus;

  if (!targetBus) {
    throw new HttpError(404, 'Assigned bus not found.', 'BUS_NOT_FOUND');
  }

  if (['maintenance', 'unavailable'].includes(targetBus.status)) {
    throw new HttpError(
      409,
      `Bus ${targetBus.bus_number} is currently ${targetBus.status}.`,
      'BUS_UNAVAILABLE',
    );
  }

  const existingActive = store.trips.find(
    (t) =>
      t.status === 'active' &&
      (t.driver_id === driverId || t.bus_id === targetBus.id),
  );
  if (existingActive) {
    throw new HttpError(
      409,
      `An active trip (${existingActive.trip_code}) is already running for ${targetBus.bus_number}.`,
      'ACTIVE_TRIP_EXISTS',
      { existingTrip: enrichDemoTrip(existingActive) },
    );
  }

  const completedToday = store.trips.find(
    (t) =>
      t.status === 'completed' &&
      t.driver_id === driverId &&
      t.bus_id === targetBus.id &&
      t.trip_date === operatingDateKey,
  );
  if (completedToday) {
    throw new HttpError(
      409,
      `Today's trip (${completedToday.trip_code}) is already completed. Start a new trip on the next operating day.`,
      'TRIP_COMPLETED_TODAY',
      { completedTrip: enrichDemoTrip(completedToday) },
    );
  }

  const resolvedStop = stopId
    ? STANDARD_STOPS.find((s) => s.id === stopId) || STANDARD_STOPS[0]
    : STANDARD_STOPS[0];
  const nowIso = new Date().toISOString();

  const newTrip = {
    id: `trip-${crypto.randomUUID()}`,
    trip_code: generateDemoTripCode(targetBus.bus_number, operatingDateKey, store.trips),
    trip_date: operatingDateKey,
    bus_id: targetBus.id,
    driver_id: driverId,
    stop_id: resolvedStop.id,
    status: 'active',
    assigned_count: 0,
    onboard_count: 0,
    is_full: false,
    dispatch_reason: 'Driver started daily route',
    is_override: false,
    start_time: nowIso,
    end_time: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  store.trips.push(newTrip);
  targetBus.status = 'on_trip';

  const driver = findDemoUserById(driverId);
  store.statusMessages.unshift({
    id: `msg-${crypto.randomUUID()}`,
    stop_id: resolvedStop.id,
    trip_id: newTrip.id,
    target_role: 'all',
    level: 'info',
    message: `${targetBus.bus_number} (${driver?.name || 'Driver'}) started trip ${newTrip.trip_code} from ${resolvedStop.stop_name}.`,
    created_at: nowIso,
    stops: { stop_name: resolvedStop.stop_name },
  });

  return enrichDemoTrip(newTrip);
}

function startDemoApprovedTrip({ tripId, driverId, isAdmin = false }) {
  const trip = store.trips.find((t) => t.id === tripId || t.trip_code === tripId);
  if (!trip) {
    throw new HttpError(404, 'Trip not found', 'NOT_FOUND');
  }
  if (!isAdmin && trip.driver_id !== driverId) {
    throw new HttpError(403, 'You are not assigned to this trip', 'FORBIDDEN');
  }
  if (trip.status !== 'approved') {
    throw new HttpError(
      400,
      `Only approved trips can be started (current status: ${trip.status})`,
      'INVALID_STATUS_TRANSITION',
    );
  }
  const existingActive = store.trips.find(
    (t) =>
      t.status === 'active' &&
      (t.driver_id === trip.driver_id || t.bus_id === trip.bus_id),
  );
  if (existingActive) {
    throw new HttpError(409, 'An active trip is already running for this driver or bus.', 'ACTIVE_TRIP_EXISTS');
  }

  const nowIso = new Date().toISOString();
  trip.status = 'active';
  trip.start_time = nowIso;
  trip.updated_at = nowIso;

  const bus = store.buses.find((b) => b.id === trip.bus_id);
  if (bus) bus.status = 'on_trip';

  return enrichDemoTrip(trip);
}

function updateDemoTripCapacity({ tripId, driverId, isFull, isAdmin = false }) {
  if (typeof isFull !== 'boolean') {
    throw new HttpError(400, 'isFull boolean is required', 'VALIDATION_ERROR');
  }
  const trip = store.trips.find((t) => t.id === tripId || t.trip_code === tripId);
  if (!trip) {
    throw new HttpError(404, 'Trip not found', 'NOT_FOUND');
  }
  if (!isAdmin && trip.driver_id !== driverId) {
    throw new HttpError(403, 'You are not assigned to this trip', 'FORBIDDEN');
  }
  if (trip.status !== 'active') {
    throw new HttpError(400, 'Capacity can only be updated during an active trip', 'INVALID_STATUS');
  }

  const bus = store.buses.find((b) => b.id === trip.bus_id);
  trip.is_full = isFull;
  trip.onboard_count = isFull ? (bus?.capacity ?? 52) : 0;
  trip.updated_at = new Date().toISOString();

  if (isFull) {
    store.statusMessages.unshift({
      id: `msg-${crypto.randomUUID()}`,
      stop_id: trip.stop_id,
      trip_id: trip.id,
      target_role: 'admin',
      level: 'warning',
      message: `${bus?.bus_number || 'Bus'} was marked Full by driver.`,
      created_at: trip.updated_at,
      stops: null,
    });
  }

  return enrichDemoTrip(trip);
}

function updateDemoBoardingCount({ tripId, driverId, onboardCount, isAdmin = false }) {
  const count = Number.parseInt(onboardCount, 10);
  if (!Number.isFinite(count) || count < 0) {
    throw new HttpError(400, 'onboardCount must be a non-negative integer', 'VALIDATION_ERROR');
  }
  const trip = store.trips.find((t) => t.id === tripId || t.trip_code === tripId);
  if (!trip) {
    throw new HttpError(404, 'Trip not found', 'NOT_FOUND');
  }
  if (!isAdmin && trip.driver_id !== driverId) {
    throw new HttpError(403, 'You are not assigned to this trip', 'FORBIDDEN');
  }
  if (!['approved', 'active'].includes(trip.status)) {
    throw new HttpError(400, 'Can only update boarding on approved or active trips', 'INVALID_STATUS');
  }
  const bus = store.buses.find((b) => b.id === trip.bus_id);
  if (bus && count > bus.capacity) {
    throw new HttpError(
      400,
      `Onboard count (${count}) exceeds legal capacity (${bus.capacity}) of ${bus.bus_number}`,
      'CAPACITY_EXCEEDED',
    );
  }
  trip.onboard_count = count;
  trip.is_full = bus ? count >= bus.capacity : false;
  trip.updated_at = new Date().toISOString();
  return enrichDemoTrip(trip);
}

function endDemoDriverTrip({ tripId, driverId, isAdmin = false }) {
  const trip = store.trips.find((t) => t.id === tripId || t.trip_code === tripId);
  if (!trip) {
    throw new HttpError(404, 'Trip not found', 'NOT_FOUND');
  }
  if (!isAdmin && trip.driver_id !== driverId) {
    throw new HttpError(403, 'You are not assigned to this trip', 'FORBIDDEN');
  }
  if (trip.status !== 'active') {
    throw new HttpError(
      400,
      `Only active trips can be ended (current status: ${trip.status})`,
      'INVALID_STATUS_TRANSITION',
    );
  }

  const nowIso = new Date().toISOString();
  trip.status = 'completed';
  trip.end_time = nowIso;
  trip.is_full = false;
  trip.updated_at = nowIso;

  const bus = store.buses.find((b) => b.id === trip.bus_id);
  if (bus) bus.status = 'available';

  store.pickupRequests.forEach((req) => {
    if (req.trip_id === trip.id && ['assigned', 'boarded'].includes(req.status)) {
      req.status = 'completed';
      req.updated_at = nowIso;
    }
  });

  store.statusMessages.unshift({
    id: `msg-${crypto.randomUUID()}`,
    stop_id: trip.stop_id,
    trip_id: trip.id,
    target_role: 'all',
    level: 'success',
    message: `${bus?.bus_number || 'Bus'} completed trip ${trip.trip_code}.`,
    created_at: nowIso,
    stops: null,
  });

  return enrichDemoTrip(trip);
}

function updateDemoDriverLocation({
  busId,
  driverId,
  latitude,
  longitude,
  isSimulated = false,
  isAdmin = false,
}) {
  const bus = store.buses.find((b) => b.id === busId || b.bus_number === busId);
  if (!bus) {
    throw new HttpError(404, 'Bus not found', 'BUS_NOT_FOUND');
  }
  if (!isAdmin) {
    if (bus.driver_id !== driverId) {
      throw new HttpError(
        403,
        'Drivers can only transmit GPS for their own assigned bus.',
        'FORBIDDEN',
      );
    }
    const activeTrip = store.trips.find(
      (t) => t.bus_id === bus.id && t.driver_id === driverId && t.status === 'active',
    );
    if (!activeTrip) {
      throw new HttpError(
        403,
        'GPS location sharing is permitted only during an active trip assigned to you.',
        'ACTIVE_TRIP_REQUIRED',
      );
    }
  }

  const nowIso = new Date().toISOString();
  const saved = {
    bus_id: bus.id,
    latitude,
    longitude,
    is_simulated: Boolean(isSimulated),
    updated_at: nowIso,
  };
  store.busLocations.set(bus.id, saved);

  const freshness = getGpsFreshness(nowIso, dispatchConfig.staleGpsThresholdSeconds);
  return {
    ...saved,
    buses: {
      id: bus.id,
      bus_number: bus.bus_number,
      capacity: bus.capacity,
      status: bus.status,
    },
    ...freshness,
  };
}

function getDemoBusLocations(now = new Date()) {
  const rows = [];
  for (const bus of store.buses) {
    const loc = store.busLocations.get(bus.id);
    if (!loc) continue;
    rows.push({
      ...loc,
      buses: {
        id: bus.id,
        bus_number: bus.bus_number,
        capacity: bus.capacity,
        status: bus.status,
      },
      ...getGpsFreshness(loc.updated_at, dispatchConfig.staleGpsThresholdSeconds, now),
    });
  }
  return rows;
}

function setDemoBusLocation({ busId, latitude, longitude, isSimulated = false, updatedAt = null }) {
  store.busLocations.set(busId, {
    bus_id: busId,
    latitude,
    longitude,
    is_simulated: Boolean(isSimulated),
    updated_at: updatedAt || new Date().toISOString(),
  });
  emitRealtimeEvent('location_updated', { busId, latitude, longitude });
}

function getDemoApproximateEtas({ busId = null, stopId = null, now = new Date() } = {}) {
  const locations = getDemoBusLocations(now).filter((l) => !busId || l.bus_id === busId);
  const stops = STANDARD_STOPS.filter((s) => !stopId || s.id === stopId);
  const estimates = [];

  for (const loc of locations) {
    for (const stop of stops) {
      const distanceKm = haversineDistanceKm(
        loc.latitude,
        loc.longitude,
        stop.latitude,
        stop.longitude,
      );
      const etaMinutes = estimateEtaMinutes(distanceKm, dispatchConfig.estimatedSpeedKmh);
      estimates.push({
        busId: loc.bus_id,
        busNumber: loc.buses?.bus_number || null,
        busStatus: loc.buses?.status || null,
        stopId: stop.id,
        stopName: stop.stop_name,
        distanceKm,
        estimatedSpeedKmh: dispatchConfig.estimatedSpeedKmh,
        etaMinutes,
        isApproximate: true,
        etaLabel: loc.isStale
          ? `~${etaMinutes} min (approx., stale GPS)`
          : `~${etaMinutes} min (approx.)`,
        isSimulated: loc.is_simulated,
        lastUpdatedAt: loc.updated_at,
        isStale: loc.isStale,
        secondsSinceUpdate: loc.secondsSinceUpdate,
        warning: loc.warning,
      });
    }
  }

  return estimates;
}

function getDemoMessages({ role = null, limit = 20 } = {}) {
  let list = store.statusMessages;
  if (role && role !== 'admin') {
    const allowedTargets =
      role === 'lecturer'
        ? ['all', 'student', 'lecturer']
        : ['all', role];
    list = list.filter((m) => allowedTargets.includes(m.target_role));
  }
  return list.slice(0, limit).map((m) => ({ ...m }));
}

function createDemoBus({ busCode, registration, capacity, driverId = null }) {
  const cleanCode = String(busCode || '').trim().toUpperCase();
  const cleanReg = String(registration || '').trim().toUpperCase();
  const cap = Number(capacity);
  if (!cleanCode || !cleanReg || !Number.isFinite(cap) || cap <= 0) {
    throw new HttpError(400, 'Valid bus number, registration, and capacity are required', 'VALIDATION_ERROR');
  }
  if (store.buses.some((b) => b.bus_number === cleanCode)) {
    throw new HttpError(409, `Bus ${cleanCode} already exists`, 'BUS_EXISTS');
  }
  if (driverId) {
    const conflict = store.buses.find((b) => b.driver_id === driverId);
    if (conflict) {
      throw new HttpError(409, `Driver is already assigned to ${conflict.bus_number}`, 'DRIVER_ALREADY_ASSIGNED');
    }
  }
  const bus = {
    id: `bus-${Date.now()}`,
    bus_number: cleanCode,
    registration: cleanReg,
    capacity: cap,
    status: 'available',
    driver_id: driverId || null,
  };
  store.buses.push(bus);
  return { ...bus };
}

function updateDemoBus(busId, { busCode, registration, capacity, driverId = null }) {
  const bus = store.buses.find((b) => b.id === busId || b.bus_number === busId);
  if (!bus) throw new HttpError(404, 'Bus not found', 'BUS_NOT_FOUND');

  const cleanCode = busCode ? String(busCode).trim().toUpperCase() : bus.bus_number;
  const cleanReg = registration ? String(registration).trim().toUpperCase() : bus.registration;
  const cap = capacity !== undefined ? Number(capacity) : bus.capacity;
  if (!cleanCode || !cleanReg || !Number.isFinite(cap) || cap <= 0) {
    throw new HttpError(400, 'Valid bus number, registration, and capacity are required', 'VALIDATION_ERROR');
  }
  if (store.buses.some((b) => b.id !== bus.id && b.bus_number === cleanCode)) {
    throw new HttpError(409, `Bus ${cleanCode} already exists`, 'BUS_EXISTS');
  }
  if (driverId) {
    const conflict = store.buses.find((b) => b.id !== bus.id && b.driver_id === driverId);
    if (conflict) {
      throw new HttpError(409, `Driver is already assigned to ${conflict.bus_number}`, 'DRIVER_ALREADY_ASSIGNED');
    }
  }
  bus.bus_number = cleanCode;
  bus.registration = cleanReg;
  bus.capacity = cap;
  if (driverId !== undefined) bus.driver_id = driverId || null;
  return { ...bus };
}

function updateDemoBusStatus(busId, status) {
  const allowed = ['available', 'assigned', 'on_trip', 'maintenance', 'unavailable'];
  if (!allowed.includes(status)) {
    throw new HttpError(400, `Invalid bus status "${status}"`, 'VALIDATION_ERROR');
  }
  const bus = store.buses.find((b) => b.id === busId || b.bus_number === busId);
  if (!bus) throw new HttpError(404, 'Bus not found', 'BUS_NOT_FOUND');
  bus.status = status;
  return { ...bus };
}

function createDemoDriver({ driverCode, name, phone, assignedBusId = null }) {
  const cleanCode = String(driverCode || '').trim().toUpperCase();
  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').trim();
  if (!cleanCode || !cleanName || !cleanPhone) {
    throw new HttpError(400, 'Driver ID, name, and phone are required', 'VALIDATION_ERROR');
  }
  if (store.drivers.some((d) => d.driver_code === cleanCode)) {
    throw new HttpError(409, `Driver ${cleanCode} already exists`, 'DRIVER_EXISTS');
  }
  const driver = {
    id: `demo-drv-${Date.now()}`,
    role: 'driver',
    driver_code: cleanCode,
    identifier: cleanCode,
    name: cleanName,
    phone: cleanPhone,
    is_available: true,
  };
  if (assignedBusId) {
    const bus = store.buses.find((b) => b.id === assignedBusId || b.bus_number === assignedBusId);
    if (!bus) throw new HttpError(404, 'Assigned bus not found', 'BUS_NOT_FOUND');
    if (bus.driver_id) {
      throw new HttpError(409, `Bus ${bus.bus_number} already has an assigned driver`, 'BUS_ALREADY_ASSIGNED');
    }
    bus.driver_id = driver.id;
  }
  store.drivers.push(driver);
  return { ...driver };
}

function updateDemoDriver(driverId, { driverCode, name, phone, assignedBusId }) {
  const driver = store.drivers.find((d) => d.id === driverId || d.driver_code === driverId);
  if (!driver) throw new HttpError(404, 'Driver not found', 'DRIVER_NOT_FOUND');

  if (driverCode) {
    const cleanCode = String(driverCode).trim().toUpperCase();
    if (store.drivers.some((d) => d.id !== driver.id && d.driver_code === cleanCode)) {
      throw new HttpError(409, `Driver ${cleanCode} already exists`, 'DRIVER_EXISTS');
    }
    driver.driver_code = cleanCode;
    driver.identifier = cleanCode;
  }
  if (name) driver.name = String(name).trim();
  if (phone) driver.phone = String(phone).trim();

  if (assignedBusId !== undefined) {
    if (assignedBusId) {
      const targetBus = store.buses.find((b) => b.id === assignedBusId || b.bus_number === assignedBusId);
      if (!targetBus) throw new HttpError(404, 'Assigned bus not found', 'BUS_NOT_FOUND');
      if (targetBus.driver_id && targetBus.driver_id !== driver.id) {
        throw new HttpError(409, `Bus ${targetBus.bus_number} already has an assigned driver`, 'BUS_ALREADY_ASSIGNED');
      }
      store.buses.forEach((b) => {
        if (b.driver_id === driver.id && b.id !== targetBus.id) b.driver_id = null;
      });
      targetBus.driver_id = driver.id;
    } else {
      store.buses.forEach((b) => {
        if (b.driver_id === driver.id) b.driver_id = null;
      });
    }
  }
  return { ...driver };
}

function updateDemoDriverAvailability(driverId, isAvailable) {
  const driver = store.drivers.find((d) => d.id === driverId || d.driver_code === driverId);
  if (!driver) throw new HttpError(404, 'Driver not found', 'DRIVER_NOT_FOUND');
  driver.is_available = Boolean(isAvailable);
  return { ...driver };
}

function listDemoPassengers() {
  return store.passengers.map((p) => ({ ...p }));
}

function createDemoPassenger({ role = 'student', identifier, name, department, year, designation, defaultStop }) {
  const cleanRole = role === 'lecturer' ? 'lecturer' : 'student';
  const cleanId = String(identifier || '').trim().toUpperCase();
  const cleanName = String(name || '').trim();
  if (!cleanId || !cleanName) {
    throw new HttpError(400, 'Identifier and name are required', 'VALIDATION_ERROR');
  }
  if (store.passengers.some((p) => p.identifier === cleanId)) {
    throw new HttpError(409, `${cleanId} already exists`, 'PASSENGER_EXISTS');
  }
  const passenger = {
    id: `demo-${cleanRole === 'lecturer' ? 'lec' : 'stu'}-${Date.now()}`,
    role: cleanRole,
    identifier: cleanId,
    usn: cleanRole === 'student' ? cleanId : undefined,
    staff_id: cleanRole === 'lecturer' ? cleanId : undefined,
    name: cleanName,
    department: department || 'CSE',
    academic_year: cleanRole === 'student' ? year || '3rd Year' : undefined,
    designation: cleanRole === 'lecturer' ? designation || 'Assistant Professor' : undefined,
    default_pickup_stop: normalizeStopNameAlias(defaultStop || 'KSRTC Bus Stand'),
    is_active: true,
  };
  store.passengers.push(passenger);
  return { ...passenger };
}

function updateDemoPassenger(passengerId, updates = {}) {
  const passenger = store.passengers.find((p) => p.id === passengerId || p.identifier === passengerId);
  if (!passenger) throw new HttpError(404, 'Passenger not found', 'PASSENGER_NOT_FOUND');
  if (updates.name) passenger.name = String(updates.name).trim();
  if (updates.department) passenger.department = String(updates.department).trim();
  if (updates.year && passenger.role === 'student') passenger.academic_year = updates.year;
  if (updates.designation && passenger.role === 'lecturer') passenger.designation = updates.designation;
  if (updates.defaultStop) passenger.default_pickup_stop = normalizeStopNameAlias(updates.defaultStop);
  if (updates.is_active !== undefined) passenger.is_active = Boolean(updates.is_active);
  return { ...passenger };
}

function listDemoDispatchRequests() {
  return store.dispatchRequests.map((r) => ({ ...r }));
}

function approveDemoDispatch({ adminId, requestId = null, busId, driverId, stopId, reason = 'Admin approved dispatch', isOverride = false }) {
  const bus = store.buses.find((b) => b.id === busId || b.bus_number === busId);
  const driver = store.drivers.find((d) => d.id === driverId || d.driver_code === driverId);
  const stop = STANDARD_STOPS.find((s) => s.id === stopId) || STANDARD_STOPS[0];
  if (!bus) throw new HttpError(404, 'Bus not found', 'BUS_NOT_FOUND');
  if (!driver) throw new HttpError(404, 'Driver not found', 'DRIVER_NOT_FOUND');

  const activeTripOnBus = store.trips.find((t) => t.bus_id === bus.id && ['approved', 'active'].includes(t.status));
  if (activeTripOnBus || bus.status !== 'available') {
    throw new HttpError(409, `Bus ${bus.bus_number} is not available`, 'BUS_UNAVAILABLE');
  }
  const activeTripOnDriver = store.trips.find((t) => t.driver_id === driver.id && ['approved', 'active'].includes(t.status));
  if (!driver.is_available || activeTripOnDriver) {
    throw new HttpError(409, `Driver ${driver.name} is not available`, 'DRIVER_UNAVAILABLE');
  }
  const otherBusForDriver = store.buses.find((b) => b.id !== bus.id && b.driver_id === driver.id);
  if (otherBusForDriver) {
    throw new HttpError(409, `Driver ${driver.name} is already assigned to ${otherBusForDriver.bus_number}`, 'DRIVER_ALREADY_ASSIGNED');
  }

  bus.status = 'assigned';
  bus.driver_id = driver.id;
  const operatingDateKey = getOperatingDateKey();
  const trip = {
    id: `trip-demo-${Date.now()}`,
    trip_code: generateDemoTripCode(bus.bus_number, operatingDateKey),
    trip_date: operatingDateKey,
    bus_id: bus.id,
    bus_number: bus.bus_number,
    driver_id: driver.id,
    stop_id: stop.id,
    status: 'approved',
    is_full: false,
    assigned_count: 0,
    onboard_count: 0,
    dispatch_reason: reason,
    is_override: Boolean(isOverride),
    approved_by: adminId,
    started_at: null,
    ended_at: null,
    created_at: new Date().toISOString(),
  };
  store.trips.unshift(trip);

  if (requestId) {
    const reqItem = store.dispatchRequests.find((r) => r.id === requestId);
    if (reqItem) reqItem.status = 'approved';
  }
  store.statusMessages.unshift({
    id: `msg-dsp-${Date.now()}`,
    stop_id: stop.id,
    trip_id: trip.id,
    target_role: 'all',
    level: 'success',
    message: `${bus.bus_number} (${driver.name}) dispatched to ${stop.stop_name}.`,
    created_at: new Date().toISOString(),
    stops: { stop_name: stop.stop_name },
  });
  emitRealtimeEvent('dispatch_updated', { tripId: trip.id, busId: bus.id, status: 'approved' });
  return { ...trip };
}

function rejectDemoDispatch({ requestId, reason = 'Rejected by admin' }) {
  const reqItem = store.dispatchRequests.find((r) => r.id === requestId);
  if (!reqItem) throw new HttpError(404, 'Dispatch request not found', 'REQUEST_NOT_FOUND');
  reqItem.status = 'rejected';
  reqItem.rejection_reason = reason;
  emitRealtimeEvent('dispatch_updated', { requestId, status: 'rejected' });
  return { ...reqItem };
}

module.exports = {
  resetDemoDataStore,
  isLocalDemoUserId,
  shouldUseDemoDataStore,
  normalizeStopNameAlias,
  getDemoStops,
  getDemoDefaultStop,
  updateDemoDefaultStop,
  createDemoPickupRequest,
  cancelDemoPickupRequest,
  getDemoStudentRequests,
  getDemoWaitingDemand,
  getDemoFleetOverview,
  getDemoDriverAssignedBus,
  listDemoTrips,
  getDemoDriverActiveState,
  startDemoDriverDirectTrip,
  startDemoApprovedTrip,
  updateDemoTripCapacity,
  updateDemoBoardingCount,
  endDemoDriverTrip,
  updateDemoDriverLocation,
  getDemoBusLocations,
  setDemoBusLocation,
  getDemoApproximateEtas,
  getDemoMessages,
  createDemoBus,
  updateDemoBus,
  updateDemoBusStatus,
  createDemoDriver,
  updateDemoDriver,
  updateDemoDriverAvailability,
  listDemoPassengers,
  createDemoPassenger,
  updateDemoPassenger,
  listDemoDispatchRequests,
  approveDemoDispatch,
  rejectDemoDispatch,
};
