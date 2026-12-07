export const TRIP_SESSIONS_STORAGE_KEY = 'smartride_pesce_trip_sessions_v1';
export const ACTIVE_DRIVER_STORAGE_KEY = 'smartride_pesce_active_driver_id_v1';
export const BUS_CAPACITY_STORAGE_KEY = 'smartride_pesce_bus_capacity_v1';

/**
 * Formats a Date (or YYYY-MM-DD string) as a local operating calendar date key (YYYY-MM-DD).
 */
export function getOperatingDateKey(dateInput = new Date()) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Generates a unique, human-readable trip ID scoped to the operating date and bus code.
 */
export function generateTripId(busCode, operatingDateKey, existingTrips = []) {
  const compactDate = operatingDateKey.replace(/-/g, '');
  const cleanBus = String(busCode || 'BUS').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const prefix = `TRP-${compactDate}-${cleanBus}-`;
  const matchingCount = existingTrips.filter((t) =>
    String(t.tripId || '').startsWith(prefix),
  ).length;
  let seq = matchingCount + 1;
  let candidate = `${prefix}${String(seq).padStart(3, '0')}`;
  const existingIds = new Set(existingTrips.map((t) => t.tripId));
  while (existingIds.has(candidate)) {
    seq += 1;
    candidate = `${prefix}${String(seq).padStart(3, '0')}`;
  }
  return candidate;
}

/**
 * Finds the active trip for a given driver or bus, preventing duplicate active sessions.
 */
export function findActiveTrip(trips = [], driverId, busCode) {
  return (
    trips.find(
      (trip) =>
        trip.status === 'active' &&
        (trip.driverId === driverId || (busCode && trip.busCode === busCode)),
    ) || null
  );
}

/**
 * Derives the current UI lifecycle state ('not-started' | 'active' | 'completed')
 * for a driver/bus pair on a specific operating date.
 * - Any active trip keeps the dashboard in 'active' until ended.
 * - A completed trip only keeps the dashboard in 'completed' on the SAME operating date.
 * - On a new operating date, yesterday's completed trips remain preserved untouched and the
 *   dashboard returns 'not-started' so a brand-new trip can be started.
 */
export function deriveDriverTripLifecycle(
  trips = [],
  driverId,
  busCode,
  operatingDateKey = getOperatingDateKey(),
) {
  const activeTrip = findActiveTrip(trips, driverId, busCode);
  if (activeTrip) {
    return {
      tripState: 'active',
      currentTrip: activeTrip,
      lastCompletedTrip: findLatestCompletedTrip(trips, driverId, busCode),
    };
  }

  const todaysCompletedTrip = findLatestCompletedTrip(
    trips,
    driverId,
    busCode,
    operatingDateKey,
  );
  if (todaysCompletedTrip) {
    return {
      tripState: 'completed',
      currentTrip: todaysCompletedTrip,
      lastCompletedTrip: todaysCompletedTrip,
    };
  }

  return {
    tripState: 'not-started',
    currentTrip: null,
    lastCompletedTrip: findLatestCompletedTrip(trips, driverId, busCode),
  };
}

function findLatestCompletedTrip(trips, driverId, busCode, targetDateKey = null) {
  const matches = trips.filter(
    (trip) =>
      trip.status === 'completed' &&
      trip.driverId === driverId &&
      (!busCode || trip.busCode === busCode) &&
      (!targetDateKey || trip.tripDate === targetDateKey),
  );
  if (matches.length === 0) return null;
  return matches[matches.length - 1];
}

/**
 * Creates a brand-new active trip session while blocking duplicate active trips
 * and never mutating or reactivating previously completed trips.
 */
export function startTripSession(
  trips = [],
  { driverId, driverName, busCode, operatingDateKey = getOperatingDateKey(), nowIso },
) {
  const existingActive = findActiveTrip(trips, driverId, busCode);
  if (existingActive) {
    return {
      ok: false,
      error: `An active trip (${existingActive.tripId}) is already in progress for ${existingActive.busCode}. End it before starting a new trip.`,
      trips,
      trip: existingActive,
    };
  }

  const newTrip = {
    tripId: generateTripId(busCode, operatingDateKey, trips),
    driverId,
    driverName,
    busCode,
    tripDate: operatingDateKey,
    status: 'active',
    startedAt: nowIso || new Date().toISOString(),
    endedAt: null,
  };

  return {
    ok: true,
    trip: newTrip,
    trips: [...trips, newTrip],
  };
}

/**
 * Completes the currently active trip session for the given driver/bus.
 */
export function endTripSession(trips = [], { driverId, busCode, nowIso }) {
  const activeTrip = findActiveTrip(trips, driverId, busCode);
  if (!activeTrip) {
    return { ok: false, trips, completedTrip: null };
  }

  const completedTrip = {
    ...activeTrip,
    status: 'completed',
    endedAt: nowIso || new Date().toISOString(),
  };

  return {
    ok: true,
    completedTrip,
    trips: trips.map((trip) =>
      trip.tripId === activeTrip.tripId ? completedTrip : trip,
    ),
  };
}

/**
 * Synchronizes initial mock buses and drivers with persisted trip sessions on hydration.
 */
export function syncFleetWithTripSessions(
  initialBuses = [],
  initialDrivers = [],
  trips = [],
  busCapacityOverrides = {},
  operatingDateKey = getOperatingDateKey(),
) {
  const syncedBuses = initialBuses.map((bus) => {
    const activeTrip = trips.find(
      (t) => t.status === 'active' && t.busCode === bus.busCode,
    );
    if (activeTrip) {
      const overrideFull = busCapacityOverrides[bus.busCode];
      return {
        ...bus,
        status: 'active',
        onActiveTrip: true,
        isFull: typeof overrideFull === 'boolean' ? overrideFull : Boolean(bus.isFull),
        mockLocation:
          bus.status === 'active' ? bus.mockLocation : 'Departed KSRTC Bus Stand',
      };
    }

    const completedToday = trips.some(
      (t) =>
        t.status === 'completed' &&
        t.busCode === bus.busCode &&
        t.tripDate === operatingDateKey,
    );
    if (completedToday) {
      return {
        ...bus,
        status: 'inactive',
        onActiveTrip: false,
        isFull: false,
        mockLocation: 'Trip Completed — PESCE Campus',
      };
    }

    return bus;
  });

  const syncedDrivers = initialDrivers.map((driver) => {
    const activeTrip = trips.find(
      (t) => t.status === 'active' && t.driverId === driver.driverId,
    );
    if (activeTrip) {
      return { ...driver, status: 'ontrip' };
    }

    const completedToday = trips.some(
      (t) =>
        t.status === 'completed' &&
        t.driverId === driver.driverId &&
        t.tripDate === operatingDateKey,
    );
    if (completedToday) {
      return { ...driver, status: 'available' };
    }

    return driver;
  });

  return { buses: syncedBuses, drivers: syncedDrivers };
}
