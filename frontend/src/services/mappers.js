import {
  COLLEGE_NAME,
  COMMON_ROUTE_NAME,
  DEFAULT_LECTURER_PROFILE,
  DEFAULT_STUDENT_PROFILE,
} from '../data/studentMockData.js';

export function projectGpsToRouteSvg(latitude, longitude) {
  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return { x: 248, y: 240 };
  }
  // Route anchors: KSRTC (12.5218, 76.8951) -> (90, 290) to PESCE (12.5284, 76.8832) -> (410, 120)
  const latMin = 12.5218;
  const latMax = 12.5284;
  const tRaw = (latitude - latMin) / (latMax - latMin);
  const t = Math.max(0, Math.min(1, tRaw));
  const x = Math.round(90 + t * (410 - 90));
  const y = Math.round(290 + t * (120 - 290));
  return { x, y };
}

export function normalizeStopName(stopName) {
  const clean = String(stopName || '').trim();
  const lower = clean.toLowerCase();
  if (lower === 'bus stand' || lower === 'ksrtc bus stand') return 'KSRTC Bus Stand';
  if (lower === 'court stop' || lower === 'park / court stop') return 'Park / Court Stop';
  return clean;
}

const STOP_LOCATION_FALLBACK = {
  'KSRTC Bus Stand': 'Mandya Central, Main Gate',
  'Park / Court Stop': 'District Court Rd, East Avenue',
};

/**
 * Maps backend `/api/auth/me` or `/api/auth/demo-login` user profile into the
 * Passenger Portal identity object while keeping Student USN and Lecturer Staff ID separate.
 */
export function mapBackendUserToPassenger(apiUser) {
  if (!apiUser) return DEFAULT_STUDENT_PROFILE;

  const isLecturer = apiUser.role === 'lecturer';
  const name = apiUser.name || (isLecturer ? DEFAULT_LECTURER_PROFILE.name : DEFAULT_STUDENT_PROFILE.name);
  const initials =
    apiUser.initials ||
    name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  if (isLecturer) {
    const staffId = apiUser.staff_id || apiUser.identifier || DEFAULT_LECTURER_PROFILE.staffId;
    return {
      id: apiUser.id,
      role: 'lecturer',
      roleLabel: 'Lecturer',
      idType: 'staffId',
      idLabel: 'Staff ID',
      identifier: staffId,
      staffId,
      name,
      initials,
      email: apiUser.email || `${staffId.toLowerCase()}@pesce.ac.in`,
      college: apiUser.college || COLLEGE_NAME,
      department: apiUser.department || DEFAULT_LECTURER_PROFILE.department,
      designation: apiUser.designation || DEFAULT_LECTURER_PROFILE.designation,
      defaultStop: normalizeStopName(apiUser.default_pickup_stop || DEFAULT_LECTURER_PROFILE.defaultStop),
    };
  }

  const usn = apiUser.usn || apiUser.identifier || DEFAULT_STUDENT_PROFILE.usn;
  return {
    id: apiUser.id,
    role: 'student',
    roleLabel: 'Student',
    idType: 'usn',
    idLabel: 'USN',
    identifier: usn,
    usn,
    name,
    initials,
    email: apiUser.email || `${usn.toLowerCase()}@pesce.ac.in`,
    college: apiUser.college || COLLEGE_NAME,
    department: apiUser.department || DEFAULT_STUDENT_PROFILE.department,
    year: apiUser.academic_year || DEFAULT_STUDENT_PROFILE.year,
    defaultStop: normalizeStopName(apiUser.default_pickup_stop || DEFAULT_STUDENT_PROFILE.defaultStop),
  };
}

/**
 * Combines `/api/fleet/stops` metadata and `/api/demand` waiting counts into UI stops.
 */
export function mapBackendStopsAndDemand(stops = [], demandStops = [], etaEstimates = []) {
  const sourceList = stops.length > 0 ? stops : demandStops;
  return sourceList.map((stop) => {
    const canonicalName = normalizeStopName(stop.stop_name || stop.stopName);
    const matchingDemand = demandStops.find(
      (d) =>
        d.stopId === stop.id ||
        normalizeStopName(d.stopName) === canonicalName,
    );
    const matchingEta = etaEstimates.find(
      (e) =>
        !e.isStale &&
        (e.stopId === stop.id || normalizeStopName(e.stopName) === canonicalName),
    );

    return {
      id: stop.id || stop.stopId,
      name: canonicalName,
      location:
        stop.location ||
        matchingDemand?.location ||
        STOP_LOCATION_FALLBACK[canonicalName] ||
        'Mandya Transit Stop',
      latitude: stop.latitude ?? matchingDemand?.latitude ?? null,
      longitude: stop.longitude ?? matchingDemand?.longitude ?? null,
      eta: matchingEta ? `~${matchingEta.etaMinutes} min` : 'GPS unavailable',
      waitingCount: matchingDemand?.waitingCount ?? 0,
      oldestWaitMinutes: matchingDemand?.oldestWaitMinutes ?? 0,
    };
  });
}

/**
 * Extracts active pickup check-in (`waiting` | `assigned` | `boarded`) for today's passenger view.
 */
export function mapActivePickupCheckin(requests = [], defaultStop = 'KSRTC Bus Stand') {
  const active = requests.find((req) =>
    ['waiting', 'assigned', 'boarded'].includes(req.status),
  );
  if (!active) {
    return {
      id: null,
      confirmed: false,
      stopName: null,
      status: null,
      note: '',
    };
  }

  const stopName = normalizeStopName(
    active.today_pickup_stop || active.stops?.stop_name || defaultStop,
  );
  const note =
    defaultStop && stopName !== defaultStop
      ? `Today's journey only • Usual stop remains ${defaultStop}.`
      : `Using your saved usual pickup stop (${stopName}).`;

  return {
    id: active.id,
    confirmed: true,
    stopName,
    status: active.status,
    note,
  };
}

/**
 * Builds passenger bus tracking summary from real backend `/api/fleet`, `/api/locations`, `/api/eta`.
 * Never fabricates GPS coordinates or pretends mock coordinates are live.
 */
export function mapBusTrackingSummary({
  fleet = { buses: [] },
  locations = [],
  estimates = [],
  defaultStop = 'KSRTC Bus Stand',
} = {}) {
  const buses = Array.isArray(fleet?.buses) ? fleet.buses : [];
  const primaryBus =
    buses.find((b) => b.status === 'on_trip' || b.currentTrip?.status === 'active') ||
    buses.find((b) => b.status === 'assigned' || b.status === 'available') ||
    buses[0] ||
    null;

  if (!primaryBus) {
    return {
      busCode: 'Unavailable',
      registration: '',
      routeName: COMMON_ROUTE_NAME,
      routeSummary: `KSRTC Bus Stand → Park / Court Stop → ${COLLEGE_NAME}`,
      hasLiveGps: false,
      isGpsStale: false,
      gpsStatusLabel: 'Live GPS Unavailable',
      statusLabel: 'No Bus Assigned',
      statusTone: 'neutral',
      locationLabel: 'No active bus telemetry available',
      currentStop: 'Awaiting dispatch',
      eta: 'Unavailable',
      mapBuses: [],
      lastUpdatedAt: null,
    };
  }

  const busLocation =
    locations.find((loc) => loc.bus_id === primaryBus.id) || primaryBus.location || null;
  const hasCoordinates =
    busLocation &&
    typeof busLocation.latitude === 'number' &&
    typeof busLocation.longitude === 'number';
  const isStale = Boolean(busLocation?.isStale);
  const hasFreshGps = Boolean(hasCoordinates && !isStale);

  const normalizedDefault = normalizeStopName(defaultStop);
  const stopEta =
    estimates.find(
      (est) =>
        est.busId === primaryBus.id &&
        normalizeStopName(est.stopName) === normalizedDefault,
    ) ||
    estimates.find((est) => est.busId === primaryBus.id) ||
    null;

  const getBusDirection = (busNumber) =>
    busNumber === 'BUS-112'
      ? 'PES College of Engineering → Park / Court Stop → KSRTC Bus Stand'
      : 'KSRTC Bus Stand → Park / Court Stop → PES College of Engineering';

  const liveMapBuses = (fleet?.buses || [])
    .map((bus) => {
      const isActiveTrip = bus.status === 'on_trip' || bus.currentTrip?.status === 'active';
      if (!isActiveTrip) return null;
      const loc = locations.find((l) => l.bus_id === bus.id) || bus.location || null;
      const hasCoords =
        loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number';
      const fresh = Boolean(hasCoords && !loc?.isStale);
      if (!fresh) return null;
      const proj = projectGpsToRouteSvg(loc.latitude, loc.longitude);
      const isFull = Boolean(bus.currentTrip?.is_full);
      return {
        id: bus.bus_number,
        x: proj.x,
        y: proj.y,
        latitude: loc.latitude,
        longitude: loc.longitude,
        direction: getBusDirection(bus.bus_number),
        isFull,
        label: `${bus.bus_number} • ${isFull ? 'Full' : 'Live'}`,
        status: isFull ? 'full' : 'active',
        labelPlacement: 'bottom',
        labelWidth: 128,
      };
    })
    .filter(Boolean);

  if (!hasFreshGps) {
    return {
      busCode: primaryBus.bus_number,
      registration: primaryBus.registration || '',
      routeName: COMMON_ROUTE_NAME,
      routeSummary: getBusDirection(primaryBus.bus_number),
      hasLiveGps: liveMapBuses.length > 0,
      isGpsStale: isStale,
      gpsStatusLabel: isStale ? 'GPS Signal Stale' : 'Live GPS Unavailable',
      statusLabel: isStale
        ? 'GPS Stale'
        : primaryBus.status === 'on_trip'
          ? 'GPS Unavailable'
          : 'Standby',
      statusTone: isStale ? 'warning' : 'neutral',
      locationLabel: isStale
        ? busLocation?.warning || 'Last GPS signal is stale — live position unavailable.'
        : 'Live GPS coordinates unavailable',
      currentStop:
        primaryBus.currentTrip?.stops?.stop_name
          ? normalizeStopName(primaryBus.currentTrip.stops.stop_name)
          : 'Awaiting live GPS signal',
      eta: stopEta ? stopEta.etaLabel : 'Unavailable',
      mapBuses: liveMapBuses,
      lastUpdatedAt: busLocation?.updated_at || null,
    };
  }

  const coordText = `${busLocation.latitude.toFixed(4)}, ${busLocation.longitude.toFixed(4)}`;
  const projected = projectGpsToRouteSvg(busLocation.latitude, busLocation.longitude);
  return {
    busCode: primaryBus.bus_number,
    registration: primaryBus.registration || '',
    routeName: COMMON_ROUTE_NAME,
    routeSummary: getBusDirection(primaryBus.bus_number),
    hasLiveGps: true,
    isGpsStale: false,
    gpsStatusLabel: busLocation.is_simulated ? 'Simulated GPS Active' : 'Live GPS Active',
    statusLabel: primaryBus.status === 'on_trip' ? 'On Route' : 'Live GPS',
    statusTone: 'success',
    locationLabel: busLocation.is_simulated
      ? `Simulated (${coordText})`
      : `GPS (${coordText})`,
    currentStop: stopEta ? normalizeStopName(stopEta.stopName) : 'In Transit',
    eta: stopEta ? stopEta.etaLabel : 'Calculating...',
    mapBuses: liveMapBuses.length > 0 ? liveMapBuses : [
      {
        id: primaryBus.bus_number,
        x: projected.x,
        y: projected.y,
        latitude: busLocation.latitude,
        longitude: busLocation.longitude,
        direction: getBusDirection(primaryBus.bus_number),
        label: `${primaryBus.bus_number} • Live`,
        status: 'active',
        labelPlacement: 'bottom',
        labelWidth: 128,
      },
    ],
    lastUpdatedAt: busLocation.updated_at || null,
  };
}

function formatRelativeTime(isoString) {
  if (!isoString) return 'Recently';
  const diffMs = Date.now() - new Date(isoString).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60000) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  return new Date(isoString).toLocaleDateString();
}

export function mapBackendNotifications(messages = [], readIds = new Set()) {
  return messages.map((msg) => {
    const type =
      msg.level === 'success'
        ? 'dispatch'
        : msg.trip_id || msg.stop_id
          ? 'bus'
          : 'info';
    const title = msg.stops?.stop_name
      ? `${normalizeStopName(msg.stops.stop_name)} Update`
      : msg.level === 'warning'
        ? 'Transit Alert'
        : msg.level === 'success'
          ? 'Dispatch Update'
          : 'Transit Notice';

    return {
      id: msg.id,
      type,
      title,
      message: msg.message,
      time: formatRelativeTime(msg.created_at),
      read: readIds.has(msg.id),
    };
  });
}

/**
 * Maps backend `/api/auth/me` + `/api/trips/driver/active` assignedBus into Driver Profile.
 * Note: Drivers only ever receive their single assigned bus; no route customization exists.
 */
export function mapBackendDriverProfile(apiUser, assignedBus = null) {
  const name = apiUser?.name || 'SmartRide Driver';
  const initials =
    apiUser?.initials ||
    name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const busId = assignedBus?.id || apiUser?.bus_id || null;
  const busCode = assignedBus?.bus_number || apiUser?.bus_number || 'Unassigned';
  const busRegistration =
    assignedBus?.registration ||
    apiUser?.bus_registration ||
    (busCode === 'Unassigned' ? 'No bus currently assigned' : '');

  return {
    id: apiUser?.id || null,
    driverId: apiUser?.driver_code || apiUser?.identifier || 'DRV-UNKNOWN',
    name,
    initials,
    fleetLabel: 'PESCE Fleet Driver',
    mobile: apiUser?.phone || 'Not listed',
    busId,
    busCode,
    busRegistration,
    hasAssignedBus: Boolean(busId && busCode && busCode !== 'Unassigned'),
    isAvailable: apiUser?.is_available !== false,
  };
}

function mapSingleBackendTrip(trip, driverProfile = null, assignedBus = null) {
  if (!trip) return null;
  const busCode =
    trip.bus_number ||
    assignedBus?.bus_number ||
    driverProfile?.busCode ||
    'Unassigned';
  return {
    id: trip.id,
    tripId: trip.trip_code || trip.id,
    driverId: driverProfile?.driverId || trip.driver_id,
    driverName: driverProfile?.name || 'Driver',
    busId: trip.bus_id || assignedBus?.id || driverProfile?.busId || null,
    busCode,
    tripDate: trip.trip_date || (trip.started_at ? trip.started_at.slice(0, 10) : ''),
    status: trip.status === 'active' ? 'active' : 'completed',
    isFull: Boolean(trip.is_full),
    startedAt: trip.started_at || null,
    endedAt: trip.ended_at || null,
  };
}

/**
 * Maps `/api/trips/driver/active` response into Driver Dashboard lifecycle state.
 */
export function mapBackendDriverTripLifecycle(activeState = {}, driverProfile = null) {
  const assignedBus = activeState.assignedBus || null;
  const activeTrip = activeState.trip?.status === 'active' ? activeState.trip : null;
  const completedTrip = activeState.todayCompletedTrip || null;

  if (activeTrip) {
    const mapped = mapSingleBackendTrip(activeTrip, driverProfile, assignedBus);
    return {
      tripState: 'active',
      currentTrip: mapped,
      lastCompletedTrip: completedTrip
        ? mapSingleBackendTrip(completedTrip, driverProfile, assignedBus)
        : null,
      isBusFull: Boolean(activeTrip.is_full),
      assignedBus,
    };
  }

  if (completedTrip) {
    const mapped = mapSingleBackendTrip(completedTrip, driverProfile, assignedBus);
    return {
      tripState: 'completed',
      currentTrip: mapped,
      lastCompletedTrip: mapped,
      isBusFull: false,
      assignedBus,
    };
  }

  return {
    tripState: 'not-started',
    currentTrip: null,
    lastCompletedTrip: null,
    isBusFull: false,
    assignedBus,
  };
}

/**
 * Maps backend `/api/demand` stops to Driver pickup counts + fixed PESCE college destination.
 */
export function mapBackendDriverPickupStops(demandStops = [], fallbackRouteStops = []) {
  const fallbackByName = new Map(
    fallbackRouteStops.map((stop) => [normalizeStopName(stop.name), stop]),
  );

  const pickupStops = demandStops.map((stop, index) => {
    const name = normalizeStopName(stop.stopName || stop.stop_name);
    const fallback = fallbackByName.get(name);
    return {
      id: stop.stopId || fallback?.id || `stop-${index + 1}`,
      order: fallback?.order || index + 1,
      name,
      shortLocation: stop.location || fallback?.shortLocation || '',
      scheduledTime: fallback?.scheduledTime || '08:00 AM',
      waitingCount: typeof stop.waitingCount === 'number' ? stop.waitingCount : 0,
    };
  });

  const destinationFallback = fallbackRouteStops.find((s) => s.waitingCount === null) || {
    id: 'pesce-campus',
    order: pickupStops.length + 1,
    name: COLLEGE_NAME,
    shortLocation: 'Final Destination',
    scheduledTime: '08:30 AM',
    waitingCount: null,
  };

  return pickupStops.length > 0
    ? [...pickupStops, destinationFallback]
    : fallbackRouteStops;
}

export function mapBackendAdminBuses(fleetBuses = [], fleetDrivers = []) {
  return fleetBuses.map((bus) => {
    const loc = bus.location || null;
    const hasCoords =
      loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number';
    const isStale = Boolean(loc?.isStale);
    const hasLiveGps = Boolean(hasCoords && !isStale);
    const driver = fleetDrivers.find((d) => d.id === bus.driver_id);

    const gpsStatusLabel = hasLiveGps
      ? loc.is_simulated
        ? 'Simulated GPS Active'
        : 'Live GPS Active'
      : isStale
        ? 'GPS Signal Stale'
        : 'Live GPS Unavailable';

    const locationLabel = hasLiveGps
      ? `GPS (${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)})`
      : isStale
        ? 'Last GPS signal is stale'
        : 'Live GPS Unavailable';

    const isActiveBus = bus.status !== 'maintenance' && bus.status !== 'unavailable';
    const onActiveTrip = bus.status === 'on_trip' || bus.currentTrip?.status === 'active';

    return {
      id: bus.id,
      busCode: bus.bus_number,
      registration: bus.registration || '',
      capacity: bus.capacity || 48,
      status: onActiveTrip ? 'active' : isActiveBus ? 'available' : 'inactive',
      rawStatus: bus.status,
      active: isActiveBus,
      onActiveTrip,
      isFull: Boolean(bus.currentTrip?.is_full),
      driverId: driver?.driver_code || bus.driver_id || '',
      driverRecordId: bus.driver_id || '',
      driverName: driver?.name || bus.driver_name || 'Unassigned',
      hasLiveGps,
      isGpsStale: isStale,
      gpsStatusLabel,
      mockLocation: locationLabel,
      latitude: hasLiveGps ? loc.latitude : null,
      longitude: hasLiveGps ? loc.longitude : null,
      mapPos: hasLiveGps ? projectGpsToRouteSvg(loc.latitude, loc.longitude) : null,
    };
  });
}

export function mapBackendAdminDrivers(fleetDrivers = [], fleetBuses = []) {
  return fleetDrivers.map((driver) => {
    const assignedBus = fleetBuses.find((b) => b.driver_id === driver.id);
    return {
      id: driver.id,
      driverId: driver.driver_code || driver.id,
      name: driver.name,
      mobile: driver.phone || 'Not listed',
      assignedBusCode: assignedBus?.bus_number || '',
      assignedBusId: assignedBus?.id || '',
      status: driver.isBusyOnTrip ? 'ontrip' : 'available',
      active: driver.is_available !== false,
    };
  });
}

export function mapBackendAdminPassengers(passengers = []) {
  return passengers.map((p) => {
    const isLecturer = p.role === 'lecturer';
    return {
      id: p.id,
      role: isLecturer ? 'lecturer' : 'student',
      roleLabel: isLecturer ? 'Lecturer' : 'Student',
      idLabel: isLecturer ? 'Staff ID' : 'USN',
      identifier: p.identifier || p.usn || p.staff_id,
      usn: isLecturer ? p.staff_id || p.identifier : p.usn || p.identifier,
      staffId: isLecturer ? p.staff_id || p.identifier : undefined,
      name: p.name,
      department: p.department || 'CSE',
      year: isLecturer ? p.designation || 'Faculty' : p.academic_year || '3rd Year',
      designation: p.designation || '',
      defaultStop: normalizeStopName(p.default_pickup_stop || 'KSRTC Bus Stand'),
      confirmedToday: false,
      active: p.is_active !== false,
    };
  });
}

export function mapBackendAdminDispatchRequests(requests = []) {
  return requests.map((req) => ({
    id: req.id,
    busId: req.bus_id,
    busCode: req.bus_code || req.bus_id,
    driverId: req.driver_id,
    driverName: req.driver_name || 'Driver',
    stopId: req.stop_id,
    targetStop: normalizeStopName(req.stop_name || 'KSRTC Bus Stand'),
    waitingCount: req.waiting_count ?? 0,
    reason: req.reason || '',
    status: req.status || 'pending',
    time: formatRelativeTime(req.created_at),
  }));
}

export function mapBackendAdminAlerts(messages = [], readIds = new Set()) {
  return messages.map((msg) => ({
    id: msg.id,
    priority: msg.level === 'warning' ? 'high' : msg.level === 'success' ? 'medium' : 'low',
    category: msg.trip_id ? 'trip' : msg.stop_id ? 'demand' : 'dispatch',
    tag: msg.stops?.stop_name ? normalizeStopName(msg.stops.stop_name) : 'Fleet',
    time: formatRelativeTime(msg.created_at),
    title:
      msg.level === 'success'
        ? 'Dispatch / Trip Update'
        : msg.level === 'warning'
          ? 'Operational Warning'
          : 'Fleet Notice',
    message: msg.message,
    read: readIds.has(msg.id),
  }));
}
