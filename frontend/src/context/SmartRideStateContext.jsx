import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isMockDataMode } from '../config/apiConfig.js';
import {
  ADMIN_PICKUP_STOPS,
  INITIAL_ADMIN_ALERTS,
  INITIAL_ADMIN_SETTINGS,
  INITIAL_BUSES,
  INITIAL_DISPATCH_REQUESTS,
  INITIAL_DRIVERS,
  INITIAL_STUDENTS,
  MOCK_ADMIN_ACCOUNTS,
} from '../data/adminMockData.js';
import { DRIVER_PROFILE, DRIVER_ROUTE_STOPS } from '../data/driverMockData.js';
import {
  DEFAULT_LECTURER_PROFILE,
  DEFAULT_STOP_STORAGE_KEY,
  DEFAULT_STUDENT_PROFILE,
  INITIAL_STUDENT_NOTIFICATIONS,
  MOCK_BUS_STATUS,
  MOCK_LECTURERS,
  PICKUP_STOPS,
} from '../data/studentMockData.js';
import {
  clearAuthSession,
  readAuthSession,
  writeAuthSession,
} from '../services/authService.js';
import { subscribeToRealtimeUpdates } from '../services/realtimeService.js';
import {
  approveAdminDispatch,
  createAdminBus,
  createAdminDriver,
  createAdminPassenger,
  loadAdminPortalSnapshot,
  rejectAdminDispatch,
  updateAdminBus,
  updateAdminBusStatus,
  updateAdminDriver,
  updateAdminDriverAvailability,
  updateAdminPassenger,
} from '../services/adminService.js';
import {
  endDriverTrip,
  loadDriverPortalSnapshot,
  sendDriverLocation,
  startDriverTrip,
  updateDriverTripCapacity,
} from '../services/driverService.js';
import {
  mapActivePickupCheckin,
  mapBackendAdminAlerts,
  mapBackendAdminBuses,
  mapBackendAdminDispatchRequests,
  mapBackendAdminDrivers,
  mapBackendAdminPassengers,
  mapBackendDriverPickupStops,
  mapBackendDriverProfile,
  mapBackendDriverTripLifecycle,
  mapBackendNotifications,
  mapBackendStopsAndDemand,
  mapBackendUserToPassenger,
  mapBusTrackingSummary,
  normalizeStopName,
} from '../services/mappers.js';
import {
  cancelPickupRequest,
  fetchMyPickupRequests,
  fetchPickupDemand,
  loadPassengerPortalSnapshot,
  saveDefaultPickupStop,
  submitPickupRequest,
} from '../services/passengerService.js';
import {
  ACTIVE_DRIVER_STORAGE_KEY,
  BUS_CAPACITY_STORAGE_KEY,
  TRIP_SESSIONS_STORAGE_KEY,
  deriveDriverTripLifecycle,
  endTripSession,
  getOperatingDateKey,
  startTripSession,
  syncFleetWithTripSessions,
} from '../utils/tripLifecycle.js';

const SmartRideStateContext = createContext(null);

const VALID_STOP_NAMES = PICKUP_STOPS.map((stop) => stop.name);

function readInitialDefaultStop() {
  try {
    const stored = window.localStorage.getItem(DEFAULT_STOP_STORAGE_KEY);
    if (stored && VALID_STOP_NAMES.includes(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return DEFAULT_STUDENT_PROFILE.defaultStop;
}

function persistDefaultStop(stopName) {
  try {
    window.localStorage.setItem(DEFAULT_STOP_STORAGE_KEY, stopName);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function createSeededFleetTrips(operatingDateKey) {
  return INITIAL_BUSES.filter((bus) => bus.onActiveTrip && bus.driverId).map((bus) => {
    const driver = INITIAL_DRIVERS.find((d) => d.driverId === bus.driverId);
    const compactDate = operatingDateKey.replace(/-/g, '');
    const cleanBus = bus.busCode.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    return {
      tripId: `TRP-${compactDate}-${cleanBus}-001`,
      driverId: bus.driverId,
      driverName: driver?.name || 'Driver',
      busCode: bus.busCode,
      tripDate: operatingDateKey,
      status: 'active',
      startedAt: `${operatingDateKey}T07:55:00.000Z`,
      endedAt: null,
    };
  });
}

function readPersistedTripSessions(operatingDateKey, initialDriverTripState) {
  try {
    const raw = window.localStorage.getItem(TRIP_SESSIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors in restricted environments
  }

  const seeded = createSeededFleetTrips(operatingDateKey);
  if (initialDriverTripState === 'active') {
    const { trips } = startTripSession(seeded, {
      driverId: DRIVER_PROFILE.driverId,
      driverName: DRIVER_PROFILE.name,
      busCode: DRIVER_PROFILE.busCode,
      operatingDateKey,
    });
    return trips;
  }
  return seeded;
}

function persistTripSessions(trips) {
  try {
    window.localStorage.setItem(TRIP_SESSIONS_STORAGE_KEY, JSON.stringify(trips));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function readPersistedActiveDriverProfile() {
  try {
    const storedId = window.localStorage.getItem(ACTIVE_DRIVER_STORAGE_KEY);
    if (storedId) {
      const matched = INITIAL_DRIVERS.find((d) => d.driverId === storedId);
      if (matched) {
        const bus = matched.assignedBusCode
          ? INITIAL_BUSES.find((b) => b.busCode === matched.assignedBusCode)
          : null;
        const initials = matched.name
          .split(' ')
          .map((part) => part[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();
        return {
          ...DRIVER_PROFILE,
          name: matched.name,
          initials,
          driverId: matched.driverId,
          mobile: matched.mobile,
          busCode: bus?.busCode || matched.assignedBusCode || 'Unassigned',
          busRegistration: bus?.registration || 'Pending Bus Assignment',
        };
      }
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return DRIVER_PROFILE;
}

function persistActiveDriverId(driverId) {
  try {
    window.localStorage.setItem(ACTIVE_DRIVER_STORAGE_KEY, driverId);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function readPersistedBusCapacityMap() {
  try {
    const raw = window.localStorage.getItem(BUS_CAPACITY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return {};
}

function persistBusCapacityMap(capacityMap) {
  try {
    window.localStorage.setItem(BUS_CAPACITY_STORAGE_KEY, JSON.stringify(capacityMap));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function readReadMessageIds(userId) {
  if (!userId) return new Set();
  try {
    const raw = window.localStorage.getItem(`smartride_read_notif_ids_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return new Set();
}

function persistReadMessageIds(userId, idsSet) {
  if (!userId) return;
  try {
    window.localStorage.setItem(
      `smartride_read_notif_ids_${userId}`,
      JSON.stringify(Array.from(idsSet)),
    );
  } catch {
    // Ignore storage errors in restricted environments
  }
}

const DEFAULT_MOCK_BUS_TRACKING = {
  busCode: MOCK_BUS_STATUS.busCode,
  registration: MOCK_BUS_STATUS.registration,
  routeName: MOCK_BUS_STATUS.routeName,
  routeSummary: MOCK_BUS_STATUS.routeSummary,
  hasLiveGps: true,
  isGpsStale: false,
  gpsStatusLabel: 'Mock Schedule',
  statusLabel: MOCK_BUS_STATUS.statusLabel,
  statusTone: 'success',
  locationLabel: MOCK_BUS_STATUS.locationLabel,
  currentStop: MOCK_BUS_STATUS.currentStop,
  eta: MOCK_BUS_STATUS.eta,
  mapBuses: [
    {
      id: MOCK_BUS_STATUS.busCode,
      x: 248,
      y: 240,
      label: `${MOCK_BUS_STATUS.busCode} • On Route`,
      status: 'active',
      labelPlacement: 'bottom',
      labelWidth: 128,
    },
  ],
  lastUpdatedAt: null,
};

export function SmartRideStateProvider({
  children,
  initialDriverTripState = 'not-started',
  operatingDate = null,
}) {
  const operatingDateKey = getOperatingDateKey(operatingDate || new Date());

  // --- Auth & Active Role State ---
  const [authSession, setAuthSession] = useState(readAuthSession);
  const [authRole, setAuthRole] = useState(() => readAuthSession()?.user?.role || 'student');

  // --- Student / Passenger State ---
  const [student, setStudent] = useState(() =>
    authSession?.user && ['student', 'lecturer'].includes(authSession.user.role)
      ? mapBackendUserToPassenger(authSession.user)
      : DEFAULT_STUDENT_PROFILE,
  );
  const [defaultStop, setDefaultStopState] = useState(readInitialDefaultStop);
  const [todayCheckin, setTodayCheckin] = useState({
    id: null,
    confirmed: false,
    stopName: null,
    status: null,
    note: '',
  });
  const [apiPassengerStops, setApiPassengerStops] = useState(null);
  const [apiBusTracking, setApiBusTracking] = useState(null);
  const [passengerLoading, setPassengerLoading] = useState(false);
  const [passengerActionLoading, setPassengerActionLoading] = useState(false);
  const [passengerError, setPassengerError] = useState('');
  const [studentNotifications, setStudentNotifications] = useState(
    INITIAL_STUDENT_NOTIFICATIONS,
  );
  const [arrivalReminders, setArrivalReminders] = useState(true);

  // --- Driver & Persisted Trip Session State ---
  const [driverProfile, setDriverProfile] = useState(() =>
    authSession?.user?.role === 'driver'
      ? mapBackendDriverProfile(authSession.user)
      : readPersistedActiveDriverProfile(),
  );
  const [tripSessions, setTripSessions] = useState(() =>
    readPersistedTripSessions(operatingDateKey, initialDriverTripState),
  );
  const [busCapacityMap, setBusCapacityMap] = useState(readPersistedBusCapacityMap);
  const [apiDriverLifecycle, setApiDriverLifecycle] = useState(null);
  const [apiDriverStops, setApiDriverStops] = useState(null);
  const [driverNotifications, setDriverNotifications] = useState([]);
  const [driverLoading, setDriverLoading] = useState(false);
  const [driverActionLoading, setDriverActionLoading] = useState(false);
  const [driverGps, setDriverGps] = useState({
    hasLiveGps: false,
    latitude: null,
    longitude: null,
    statusLabel: 'GPS Standby',
    locationText: 'Live GPS starts once an active trip begins.',
    lastUpdatedAt: null,
  });
  const [tripError, setTripError] = useState('');
  const [dispatchAlerts, setDispatchAlerts] = useState(true);

  // --- Admin / Fleet State ---
  const [{ buses: hydratedBuses, drivers: hydratedDrivers }] = useState(() =>
    syncFleetWithTripSessions(
      INITIAL_BUSES,
      INITIAL_DRIVERS,
      readPersistedTripSessions(operatingDateKey, initialDriverTripState),
      readPersistedBusCapacityMap(),
      operatingDateKey,
    ),
  );
  const [buses, setBuses] = useState(hydratedBuses);
  const [drivers, setDrivers] = useState(hydratedDrivers);
  const [students, setStudents] = useState(() =>
    INITIAL_STUDENTS.map((s) =>
      s.usn === DEFAULT_STUDENT_PROFILE.usn
        ? { ...s, confirmedToday: false, defaultStop: readInitialDefaultStop() }
        : s,
    ),
  );
  const [dispatchRequests, setDispatchRequests] = useState(INITIAL_DISPATCH_REQUESTS);
  const [adminAlerts, setAdminAlerts] = useState(INITIAL_ADMIN_ALERTS);
  const [adminSettings, setAdminSettings] = useState(INITIAL_ADMIN_SETTINGS);
  const [apiAdminStopDemand, setApiAdminStopDemand] = useState(null);
  const [adminRecommendations, setAdminRecommendations] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminActionLoading, setAdminActionLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [realtimeStatus, setRealtimeStatus] = useState('disconnected');

  const isPassengerApiActive = Boolean(
    !isMockDataMode() &&
      authSession?.authMode === 'demo' &&
      authSession?.demoUserId &&
      ['student', 'lecturer'].includes(authSession?.user?.role),
  );

  const isDriverApiActive = Boolean(
    !isMockDataMode() &&
      authSession?.authMode === 'demo' &&
      authSession?.demoUserId &&
      authSession?.user?.role === 'driver',
  );

  const isAdminApiActive = Boolean(
    !isMockDataMode() &&
      authSession?.authMode === 'demo' &&
      authSession?.demoUserId &&
      authSession?.user?.role === 'admin',
  );

  const refreshAdminPortal = useCallback(
    async (sessionOverride = null) => {
      const activeSession = sessionOverride || authSession;
      if (
        isMockDataMode() ||
        activeSession?.authMode !== 'demo' ||
        !activeSession?.demoUserId ||
        activeSession?.user?.role !== 'admin'
      ) {
        return null;
      }

      setAdminLoading(true);
      setAdminError('');
      try {
        const snapshot = await loadAdminPortalSnapshot(activeSession);
        setBuses(mapBackendAdminBuses(snapshot.buses, snapshot.drivers));
        setDrivers(mapBackendAdminDrivers(snapshot.drivers, snapshot.buses));
        setStudents(mapBackendAdminPassengers(snapshot.passengers));
        setDispatchRequests(
          mapBackendAdminDispatchRequests(snapshot.dispatchRequests),
        );
        setAdminRecommendations(snapshot.recommendations || []);
        setApiAdminStopDemand(
          (snapshot.demandStops || []).map((s, idx) => ({
            id: s.stopId || `stop-${idx + 1}`,
            name: normalizeStopName(s.stopName || s.stop_name),
            location: s.location || '',
            waitingCount: typeof s.waitingCount === 'number' ? s.waitingCount : 0,
          })),
        );
        const readIds = readReadMessageIds(activeSession.user?.id);
        setAdminAlerts(mapBackendAdminAlerts(snapshot.messages, readIds));
        return snapshot;
      } catch (err) {
        setAdminError(err?.message || 'Unable to load admin portal data.');
        return null;
      } finally {
        setAdminLoading(false);
      }
    },
    [authSession],
  );

  useEffect(() => {
    if (isAdminApiActive) {
      refreshAdminPortal(authSession);
    }
  }, [isAdminApiActive, authSession?.demoUserId, refreshAdminPortal]);

  // Compute live stop counts reflecting student check-in (used in Mock Mode)
  const activeCheckinStop = todayCheckin.confirmed ? todayCheckin.stopName : null;

  const mockStudentStopsWithDemand = PICKUP_STOPS.map((stop) => ({
    ...stop,
    waitingCount: stop.waitingCount + (activeCheckinStop === stop.name ? 1 : 0),
  }));

  const studentStopsWithDemand =
    isPassengerApiActive && Array.isArray(apiPassengerStops)
      ? apiPassengerStops
      : isPassengerApiActive
        ? []
        : mockStudentStopsWithDemand;

  const busTracking =
    isPassengerApiActive && apiBusTracking
      ? apiBusTracking
      : isPassengerApiActive
        ? {
            busCode: 'Loading...',
            registration: '',
            routeName: MOCK_BUS_STATUS.routeName,
            routeSummary: MOCK_BUS_STATUS.routeSummary,
            hasLiveGps: false,
            isGpsStale: false,
            gpsStatusLabel: 'Loading...',
            statusLabel: 'Loading...',
            statusTone: 'neutral',
            locationLabel: 'Fetching live telemetry...',
            currentStop: 'Loading...',
            eta: 'Loading...',
            mapBuses: [],
            lastUpdatedAt: null,
          }
        : DEFAULT_MOCK_BUS_TRACKING;

  const mockDriverStopsWithDemand = DRIVER_ROUTE_STOPS.map((stop) =>
    stop.waitingCount === null
      ? stop
      : {
          ...stop,
          waitingCount: stop.waitingCount + (activeCheckinStop === stop.name ? 1 : 0),
        },
  );

  const driverStopsWithDemand =
    isDriverApiActive && Array.isArray(apiDriverStops)
      ? apiDriverStops
      : isDriverApiActive
        ? []
        : mockDriverStopsWithDemand;

  const mockAdminStopDemand = ADMIN_PICKUP_STOPS.map((stop) => ({
    ...stop,
    waitingCount: stop.waitingCount + (activeCheckinStop === stop.name ? 1 : 0),
  }));

  const adminStopDemand =
    isAdminApiActive && Array.isArray(apiAdminStopDemand)
      ? apiAdminStopDemand
      : isAdminApiActive
        ? []
        : mockAdminStopDemand;

  const refreshPassengerPortal = useCallback(
    async (sessionOverride = null) => {
      const activeSession = sessionOverride || authSession;
      if (
        isMockDataMode() ||
        activeSession?.authMode !== 'demo' ||
        !activeSession?.demoUserId ||
        !['student', 'lecturer'].includes(activeSession?.user?.role)
      ) {
        return null;
      }

      setPassengerLoading(true);
      setPassengerError('');
      try {
        const snapshot = await loadPassengerPortalSnapshot(activeSession);
        const mappedUser = mapBackendUserToPassenger(snapshot.user);
        const resolvedDefault = normalizeStopName(
          snapshot.defaultPickupStop || mappedUser.defaultStop || 'KSRTC Bus Stand',
        );

        setStudent(mappedUser);
        setDefaultStopState(resolvedDefault);
        setApiPassengerStops(
          mapBackendStopsAndDemand(
            snapshot.stops,
            snapshot.demandStops,
            snapshot.estimates,
          ),
        );
        setTodayCheckin(mapActivePickupCheckin(snapshot.requests, resolvedDefault));
        setApiBusTracking(
          mapBusTrackingSummary({
            fleet: snapshot.fleet,
            locations: snapshot.locations,
            estimates: snapshot.estimates,
            defaultStop: resolvedDefault,
          }),
        );
        const readIds = readReadMessageIds(mappedUser.id);
        setStudentNotifications(mapBackendNotifications(snapshot.messages, readIds));
        return snapshot;
      } catch (err) {
        setPassengerError(err?.message || 'Unable to load passenger portal data.');
        return null;
      } finally {
        setPassengerLoading(false);
      }
    },
    [authSession],
  );

  useEffect(() => {
    if (isPassengerApiActive) {
      refreshPassengerPortal(authSession);
    }
  }, [isPassengerApiActive, authSession?.demoUserId, refreshPassengerPortal]);

  // --- Student & Lecturer Passenger Actions ---
  const clearPassengerError = () => setPassengerError('');

  const updateDefaultStop = async (stopName) => {
    const normalizedStop = normalizeStopName(stopName);
    if (!VALID_STOP_NAMES.includes(normalizedStop)) {
      return { ok: false, error: 'Please select a valid pickup stop.' };
    }

    if (isPassengerApiActive) {
      setPassengerActionLoading(true);
      setPassengerError('');
      try {
        await saveDefaultPickupStop(authSession, normalizedStop);
        setDefaultStopState(normalizedStop);
        setStudent((prev) => ({ ...prev, defaultStop: normalizedStop }));
        setTodayCheckin((prev) =>
          prev.confirmed
            ? {
                ...prev,
                note:
                  prev.stopName === normalizedStop
                    ? `Using your saved usual pickup stop (${normalizedStop}).`
                    : `Today's journey only • Usual stop remains ${normalizedStop}.`,
              }
            : prev,
        );
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Failed to update default pickup stop.';
        setPassengerError(message);
        return { ok: false, error: message };
      } finally {
        setPassengerActionLoading(false);
      }
    }

    setDefaultStopState(normalizedStop);
    persistDefaultStop(normalizedStop);
    setStudent((prev) => ({ ...prev, defaultStop: normalizedStop }));
    if (student.idType === 'usn' && student.usn) {
      setStudents((prev) =>
        prev.map((s) =>
          s.usn === student.usn ? { ...s, defaultStop: normalizedStop } : s,
        ),
      );
    }
    return { ok: true };
  };

  const confirmPickup = async ({
    stopId = null,
    stopName,
    saveAsDefault = false,
    arrivalWindow = null,
  }) => {
    const normalizedStop = normalizeStopName(stopName);

    if (isPassengerApiActive) {
      setPassengerActionLoading(true);
      setPassengerError('');
      try {
        const targetStopMeta = (apiPassengerStops || []).find(
          (s) => s.name === normalizedStop || (stopId && s.id === stopId),
        );
        const created = await submitPickupRequest(authSession, {
          stopId: stopId || targetStopMeta?.id,
          stopName: normalizedStop,
          todayPickupStop: normalizedStop,
          arrivalWindow,
        });

        let nextDefault = defaultStop;
        if (saveAsDefault && normalizedStop !== defaultStop) {
          await saveDefaultPickupStop(authSession, normalizedStop);
          nextDefault = normalizedStop;
          setDefaultStopState(normalizedStop);
          setStudent((prev) => ({ ...prev, defaultStop: normalizedStop }));
        }

        const [demandRes, reqRes] = await Promise.all([
          fetchPickupDemand(authSession),
          fetchMyPickupRequests(authSession),
        ]);

        setApiPassengerStops((prev) =>
          mapBackendStopsAndDemand(prev || [], demandRes.stops || []),
        );
        const mappedCheckin = mapActivePickupCheckin(
          reqRes.requests || [created.request],
          nextDefault,
        );
        setTodayCheckin({
          ...mappedCheckin,
          driverNotified: Boolean(created?.request?.driverNotified || arrivalWindow),
          note: created?.request?.driverNotified || arrivalWindow
            ? `Driver D1 has been notified ("I'll board in ${arrivalWindow || '1–2 minutes'}").`
            : saveAsDefault && normalizedStop !== defaultStop
              ? `Saved ${normalizedStop} as your usual pickup stop.`
              : mappedCheckin.note,
        });
        return { ok: true, request: created.request };
      } catch (err) {
        const message = err?.message || 'Failed to confirm pickup check-in.';
        setPassengerError(message);
        return { ok: false, error: message };
      } finally {
        setPassengerActionLoading(false);
      }
    }

    let note = `Using your saved usual pickup stop (${defaultStop}).`;

    if (saveAsDefault && normalizedStop !== defaultStop) {
      await updateDefaultStop(normalizedStop);
      note = `Saved ${normalizedStop} as your usual pickup stop.`;
    } else if (normalizedStop !== defaultStop) {
      note = `Today's journey only • Usual stop remains ${defaultStop}.`;
    }

    setTodayCheckin({
      id: null,
      confirmed: true,
      stopName: normalizedStop,
      status: 'waiting',
      note,
    });

    if (student.idType === 'usn' && student.usn) {
      setStudents((prev) =>
        prev.map((s) =>
          s.usn === student.usn
            ? {
                ...s,
                confirmedToday: true,
                defaultStop: saveAsDefault ? normalizedStop : s.defaultStop,
              }
            : s,
        ),
      );
    }
    return { ok: true };
  };

  const cancelCheckin = async () => {
    if (isPassengerApiActive) {
      if (!todayCheckin?.id) {
        setTodayCheckin({ id: null, confirmed: false, stopName: null, status: null, note: '' });
        return { ok: true };
      }
      setPassengerActionLoading(true);
      setPassengerError('');
      try {
        await cancelPickupRequest(authSession, todayCheckin.id);
        const [demandRes, reqRes] = await Promise.all([
          fetchPickupDemand(authSession),
          fetchMyPickupRequests(authSession),
        ]);
        setApiPassengerStops((prev) =>
          mapBackendStopsAndDemand(prev || [], demandRes.stops || []),
        );
        setTodayCheckin(mapActivePickupCheckin(reqRes.requests || [], defaultStop));
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Failed to cancel pickup check-in.';
        setPassengerError(message);
        return { ok: false, error: message };
      } finally {
        setPassengerActionLoading(false);
      }
    }

    setTodayCheckin({ id: null, confirmed: false, stopName: null, status: null, note: '' });
    if (student.idType === 'usn' && student.usn) {
      setStudents((prev) =>
        prev.map((s) =>
          s.usn === student.usn ? { ...s, confirmedToday: false } : s,
        ),
      );
    }
    return { ok: true };
  };

  const markStudentNotificationRead = (id) => {
    if (isPassengerApiActive && student?.id) {
      const readIds = readReadMessageIds(student.id);
      readIds.add(id);
      persistReadMessageIds(student.id, readIds);
    }
    setStudentNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
  };

  const markAllStudentNotificationsRead = () => {
    if (isPassengerApiActive && student?.id) {
      const readIds = readReadMessageIds(student.id);
      studentNotifications.forEach((item) => readIds.add(item.id));
      persistReadMessageIds(student.id, readIds);
    }
    setStudentNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  const loginMockStudent = (usnInput) => {
    const normalizedUsn = usnInput.trim().toUpperCase();
    setAuthRole('student');
    if (normalizedUsn !== student.identifier) {
      setTodayCheckin({ confirmed: false, stopName: null, note: '' });
    }

    const existing = students.find((s) => s.usn === normalizedUsn);
    if (existing) {
      const initials = existing.name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      setStudent({
        ...DEFAULT_STUDENT_PROFILE,
        role: 'student',
        roleLabel: 'Student',
        idType: 'usn',
        idLabel: 'USN',
        identifier: existing.usn,
        name: existing.name,
        initials,
        usn: existing.usn,
        email: existing.email,
        department: existing.department,
        year: existing.year,
        defaultStop: existing.defaultStop,
      });
      setDefaultStopState(existing.defaultStop);
      return;
    }

    setStudent({
      ...DEFAULT_STUDENT_PROFILE,
      role: 'student',
      roleLabel: 'Student',
      idType: 'usn',
      idLabel: 'USN',
      identifier: normalizedUsn,
      usn: normalizedUsn,
      email: `${normalizedUsn.toLowerCase()}@pesce.ac.in`,
    });
  };

  const loginMockLecturer = (staffIdInput) => {
    const normalizedStaffId = staffIdInput.trim().toUpperCase();
    setAuthRole('lecturer');
    if (normalizedStaffId !== student.identifier) {
      setTodayCheckin({ confirmed: false, stopName: null, note: '' });
    }

    const existing = MOCK_LECTURERS.find(
      (lecturer) => lecturer.staffId === normalizedStaffId,
    );
    if (existing) {
      setStudent({
        ...DEFAULT_LECTURER_PROFILE,
        role: 'lecturer',
        roleLabel: 'Lecturer',
        idType: 'staffId',
        idLabel: 'Staff ID',
        identifier: existing.staffId,
        staffId: existing.staffId,
        name: existing.name,
        initials: existing.initials,
        department: existing.department,
        designation: existing.designation,
        email: existing.email,
        defaultStop: existing.defaultStop,
      });
      setDefaultStopState(existing.defaultStop);
      return;
    }

    setStudent({
      ...DEFAULT_LECTURER_PROFILE,
      role: 'lecturer',
      roleLabel: 'Lecturer',
      idType: 'staffId',
      idLabel: 'Staff ID',
      identifier: normalizedStaffId,
      staffId: normalizedStaffId,
      name: 'PESCE Faculty Member',
      initials: 'PF',
      email: `${normalizedStaffId.toLowerCase()}@pesce.ac.in`,
    });
  };

  const logoutMockStudent = () => {
    clearAuthSession();
    setAuthSession(null);
    setApiPassengerStops(null);
    setApiBusTracking(null);
    setPassengerError('');
    setTodayCheckin({ id: null, confirmed: false, stopName: null, status: null, note: '' });
    setStudentNotifications(INITIAL_STUDENT_NOTIFICATIONS);
    if (student.idType === 'usn' && student.usn) {
      setStudents((prev) =>
        prev.map((s) =>
          s.usn === student.usn ? { ...s, confirmedToday: false } : s,
        ),
      );
    }
  };

  // Compute active driver trip lifecycle from backend API (when active) or mock trip sessions
  const driverLifecycle = deriveDriverTripLifecycle(
    tripSessions,
    driverProfile.driverId,
    driverProfile.busCode,
    operatingDateKey,
  );
  const tripState = isDriverApiActive
    ? apiDriverLifecycle?.tripState || 'not-started'
    : driverLifecycle.tripState;
  const currentTrip = isDriverApiActive
    ? apiDriverLifecycle?.currentTrip || null
    : driverLifecycle.currentTrip;
  const lastCompletedTrip = isDriverApiActive
    ? apiDriverLifecycle?.lastCompletedTrip || null
    : driverLifecycle.lastCompletedTrip;

  const assignedDriverBus = buses.find((b) => b.busCode === driverProfile.busCode);
  const isBusFull = isDriverApiActive
    ? Boolean(apiDriverLifecycle?.tripState === 'active' && apiDriverLifecycle?.isBusFull)
    : tripState === 'active'
      ? Boolean(busCapacityMap[driverProfile.busCode] ?? assignedDriverBus?.isFull)
      : false;

  const driverGpsStatus = !isDriverApiActive
    ? {
        isMock: true,
        hasLiveGps: tripState === 'active',
        latitude: null,
        longitude: null,
        statusLabel: tripState === 'active' ? 'Mock GPS Active' : 'GPS Standby',
        locationText: 'Near KSRTC Bus Stand',
        lastUpdatedAt: null,
      }
    : tripState !== 'active'
      ? {
          isMock: false,
          hasLiveGps: false,
          latitude: null,
          longitude: null,
          statusLabel:
            tripState === 'completed' ? 'GPS Tracking Stopped' : 'GPS Standby',
          locationText:
            tripState === 'completed'
              ? 'Trip completed — GPS transmission stopped.'
              : 'Live GPS starts once an active trip begins.',
          lastUpdatedAt: null,
        }
      : {
          isMock: false,
          ...driverGps,
        };

  const syncLocalFleetForDriver = useCallback(
    (profile, lifecycle) => {
      if (!profile?.busCode || profile.busCode === 'Unassigned') return;
      const onTrip = lifecycle?.tripState === 'active';
      const isFull = Boolean(onTrip && lifecycle?.isBusFull);

      setBuses((prev) =>
        prev.map((bus) =>
          bus.busCode === profile.busCode
            ? {
                ...bus,
                status: onTrip ? 'active' : 'inactive',
                onActiveTrip: onTrip,
                isFull,
              }
            : bus,
        ),
      );
      setDrivers((prev) =>
        prev.map((driver) =>
          driver.driverId === profile.driverId
            ? { ...driver, status: onTrip ? 'ontrip' : 'available' }
            : driver,
        ),
      );
    },
    [],
  );

  const refreshDriverPortal = useCallback(
    async (sessionOverride = null) => {
      const activeSession = sessionOverride || authSession;
      if (
        isMockDataMode() ||
        activeSession?.authMode !== 'demo' ||
        !activeSession?.demoUserId ||
        activeSession?.user?.role !== 'driver'
      ) {
        return null;
      }

      setDriverLoading(true);
      try {
        const snapshot = await loadDriverPortalSnapshot(activeSession, {
          operatingDate: operatingDateKey,
        });
        const mappedProfile = mapBackendDriverProfile(
          snapshot.user,
          snapshot.assignedBus,
        );
        const mappedLifecycle = mapBackendDriverTripLifecycle(snapshot, mappedProfile);

        setDriverProfile(mappedProfile);
        setApiDriverLifecycle(mappedLifecycle);
        setApiDriverStops(
          mapBackendDriverPickupStops(snapshot.demandStops, DRIVER_ROUTE_STOPS),
        );
        const rawMsgs = (snapshot.messages || []).filter((m) => {
          if (m.message?.includes('[D2-DISPATCH:BUS-112]')) {
            return mappedProfile.busCode === 'BUS-112';
          }
          return true;
        });
        setDriverNotifications(
          mapBackendNotifications(rawMsgs, readReadMessageIds(mappedProfile.id)),
        );
        syncLocalFleetForDriver(mappedProfile, mappedLifecycle);
        return snapshot;
      } catch (err) {
        setTripError(err?.message || 'Unable to load driver portal data.');
        return null;
      } finally {
        setDriverLoading(false);
      }
    },
    [authSession, operatingDateKey, syncLocalFleetForDriver],
  );

  useEffect(() => {
    if (!isDriverApiActive) return undefined;
    refreshDriverPortal(authSession);
    const pollTimer = setInterval(() => {
      refreshDriverPortal(authSession);
    }, 5000);
    return () => clearInterval(pollTimer);
  }, [isDriverApiActive, authSession?.demoUserId, refreshDriverPortal]);

  // Real browser GPS watch during an active API trip (never fabricates coordinates)
  useEffect(() => {
    if (!isDriverApiActive || tripState !== 'active') {
      return undefined;
    }

    if (!driverProfile?.busId) {
      setDriverGps({
        hasLiveGps: false,
        latitude: null,
        longitude: null,
        statusLabel: 'GPS Unavailable',
        locationText: 'No assigned bus for live GPS transmission.',
        lastUpdatedAt: null,
      });
      return undefined;
    }

    const geolocation =
      typeof navigator !== 'undefined' ? navigator.geolocation : null;
    if (!geolocation || typeof geolocation.watchPosition !== 'function') {
      setDriverGps({
        hasLiveGps: false,
        latitude: null,
        longitude: null,
        statusLabel: 'Live GPS Unavailable',
        locationText: 'Browser geolocation is unavailable on this device.',
        lastUpdatedAt: null,
      });
      return undefined;
    }

    let cancelled = false;
    let lastSentAt = 0;

    setDriverGps({
      hasLiveGps: false,
      latitude: null,
      longitude: null,
      statusLabel: 'Acquiring GPS Signal...',
      locationText: 'Waiting for browser location fix...',
      lastUpdatedAt: null,
    });

    const handlePosition = async (position) => {
      if (cancelled) return;
      const latitude = position?.coords?.latitude;
      const longitude = position?.coords?.longitude;
      if (typeof latitude !== 'number' || typeof longitude !== 'number') return;

      const coordText = `GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
      const now = Date.now();
      setDriverGps({
        hasLiveGps: true,
        latitude,
        longitude,
        statusLabel: 'Live GPS Active',
        locationText: coordText,
        lastUpdatedAt: new Date(now).toISOString(),
      });

      if (now - lastSentAt >= 5000) {
        lastSentAt = now;
        try {
          await sendDriverLocation(authSession, {
            busId: driverProfile.busId,
            latitude,
            longitude,
            isSimulated: false,
          });
        } catch {
          // Keep non-blocking; next fix retries
        }
      }
    };

    const handleError = (geoErr) => {
      if (cancelled) return;
      const denied = geoErr?.code === 1;
      setDriverGps({
        hasLiveGps: false,
        latitude: null,
        longitude: null,
        statusLabel: 'Live GPS Unavailable',
        locationText: denied
          ? 'Location access denied — live GPS unavailable.'
          : 'Live GPS fix unavailable.',
        lastUpdatedAt: null,
      });
    };

    const watchId = geolocation.watchPosition(handlePosition, handleError, {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 10000,
    });

    return () => {
      cancelled = true;
      if (typeof geolocation.clearWatch === 'function' && watchId !== undefined) {
        geolocation.clearWatch(watchId);
      }
    };
  }, [isDriverApiActive, tripState, driverProfile?.busId, authSession]);

  // --- Driver Actions (Synced with Admin Fleet & Alerts) ---
  const loginMockDriver = (driverIdInput) => {
    const normalizedDriverId = driverIdInput.trim().toUpperCase();
    const matchedDriver = drivers.find((d) => d.driverId === normalizedDriverId);
    const assignedBus = matchedDriver?.assignedBusCode
      ? buses.find((b) => b.busCode === matchedDriver.assignedBusCode)
      : null;

    if (matchedDriver) {
      const initials = matchedDriver.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      setDriverProfile({
        ...DRIVER_PROFILE,
        name: matchedDriver.name,
        initials,
        driverId: matchedDriver.driverId,
        mobile: matchedDriver.mobile,
        busCode: assignedBus?.busCode || matchedDriver.assignedBusCode || 'Unassigned',
        busRegistration: assignedBus?.registration || 'Pending Bus Assignment',
      });
      persistActiveDriverId(matchedDriver.driverId);
    } else {
      setDriverProfile({
        ...DRIVER_PROFILE,
        driverId: normalizedDriverId,
      });
      persistActiveDriverId(normalizedDriverId);
    }
    setTripError('');
    setAuthRole('driver');
  };

  const startTrip = async () => {
    if (isDriverApiActive) {
      setDriverActionLoading(true);
      setTripError('');
      try {
        const res = await startDriverTrip(authSession, {
          operatingDate: operatingDateKey,
        });
        const startedTrip = res?.trip;
        const lifecycle = mapBackendDriverTripLifecycle(
          {
            trip: startedTrip,
            todayCompletedTrip: lastCompletedTrip,
            assignedBus: apiDriverLifecycle?.assignedBus || null,
          },
          driverProfile,
        );
        setApiDriverLifecycle(lifecycle);
        syncLocalFleetForDriver(driverProfile, lifecycle);
        setAdminAlerts((prev) => [
          {
            id: `alert-start-${Date.now()}`,
            priority: 'low',
            category: 'trip',
            tag: driverProfile.busCode,
            time: 'Just now',
            title: 'Driver Started Trip',
            message: `Driver ${driverProfile.name} started trip ${lifecycle.currentTrip?.tripId || ''} for ${driverProfile.busCode} from KSRTC Bus Stand.`,
            read: false,
          },
          ...prev,
        ]);
        refreshDriverPortal(authSession);
        return { ok: true, trip: lifecycle.currentTrip };
      } catch (err) {
        const message = err?.message || 'Unable to start trip.';
        setTripError(message);
        return { ok: false, error: message };
      } finally {
        setDriverActionLoading(false);
      }
    }

    const result = startTripSession(tripSessions, {
      driverId: driverProfile.driverId,
      driverName: driverProfile.name,
      busCode: driverProfile.busCode,
      operatingDateKey,
    });

    if (!result.ok) {
      setTripError(result.error);
      return result;
    }

    setTripError('');
    setTripSessions(result.trips);
    persistTripSessions(result.trips);

    const nextCapacityMap = { ...busCapacityMap, [driverProfile.busCode]: false };
    setBusCapacityMap(nextCapacityMap);
    persistBusCapacityMap(nextCapacityMap);

    setBuses((prev) =>
      prev.map((bus) =>
        bus.busCode === driverProfile.busCode
          ? {
              ...bus,
              status: 'active',
              onActiveTrip: true,
              isFull: false,
              mockLocation: 'Departed KSRTC Bus Stand',
            }
          : bus,
      ),
    );
    setDrivers((prev) =>
      prev.map((driver) =>
        driver.driverId === driverProfile.driverId
          ? { ...driver, status: 'ontrip' }
          : driver,
      ),
    );
    setAdminAlerts((prev) => [
      {
        id: `alert-start-${Date.now()}`,
        priority: 'low',
        category: 'trip',
        tag: driverProfile.busCode,
        time: 'Just now',
        title: 'Driver Started Trip',
        message: `Driver ${driverProfile.name} started trip ${result.trip.tripId} for ${driverProfile.busCode} from KSRTC Bus Stand.`,
        read: false,
      },
      ...prev,
    ]);
    return result;
  };

  const endTrip = async () => {
    if (isDriverApiActive) {
      if (!currentTrip?.id) {
        return { ok: false, error: 'No active trip found to end.' };
      }
      setDriverActionLoading(true);
      setTripError('');
      try {
        const res = await endDriverTrip(authSession, currentTrip.id);
        const completed = res?.trip;
        const lifecycle = mapBackendDriverTripLifecycle(
          {
            trip: null,
            todayCompletedTrip: completed,
            assignedBus: apiDriverLifecycle?.assignedBus || null,
          },
          driverProfile,
        );
        setApiDriverLifecycle(lifecycle);
        setDriverGps({
          hasLiveGps: false,
          latitude: null,
          longitude: null,
          statusLabel: 'GPS Tracking Stopped',
          locationText: 'Trip completed — GPS transmission stopped.',
          lastUpdatedAt: null,
        });
        syncLocalFleetForDriver(driverProfile, lifecycle);
        setAdminAlerts((prev) => [
          {
            id: `alert-end-${Date.now()}`,
            priority: 'low',
            category: 'trip',
            tag: driverProfile.busCode,
            time: 'Just now',
            title: 'Driver Ended Trip',
            message: `Driver ${driverProfile.name} completed trip ${lifecycle.lastCompletedTrip?.tripId || ''} for ${driverProfile.busCode}.`,
            read: false,
          },
          ...prev,
        ]);
        refreshDriverPortal(authSession);
        return { ok: true, completedTrip: lifecycle.lastCompletedTrip };
      } catch (err) {
        const message = err?.message || 'Unable to end trip.';
        setTripError(message);
        return { ok: false, error: message };
      } finally {
        setDriverActionLoading(false);
      }
    }

    const result = endTripSession(tripSessions, {
      driverId: driverProfile.driverId,
      busCode: driverProfile.busCode,
    });

    if (!result.ok) {
      return result;
    }

    setTripError('');
    setTripSessions(result.trips);
    persistTripSessions(result.trips);

    const nextCapacityMap = { ...busCapacityMap, [driverProfile.busCode]: false };
    setBusCapacityMap(nextCapacityMap);
    persistBusCapacityMap(nextCapacityMap);

    setBuses((prev) =>
      prev.map((bus) =>
        bus.busCode === driverProfile.busCode
          ? {
              ...bus,
              status: 'inactive',
              onActiveTrip: false,
              isFull: false,
              mockLocation: 'Trip Completed — PESCE Campus',
            }
          : bus,
      ),
    );
    setDrivers((prev) =>
      prev.map((driver) =>
        driver.driverId === driverProfile.driverId
          ? { ...driver, status: 'available' }
          : driver,
      ),
    );
    setAdminAlerts((prev) => [
      {
        id: `alert-end-${Date.now()}`,
        priority: 'low',
        category: 'trip',
        tag: driverProfile.busCode,
        time: 'Just now',
        title: 'Driver Ended Trip',
        message: `Driver ${driverProfile.name} completed trip ${result.completedTrip.tripId} for ${driverProfile.busCode}.`,
        read: false,
      },
      ...prev,
    ]);
    return result;
  };

  const setBusFull = async (nextFull) => {
    if (isDriverApiActive) {
      if (tripState !== 'active' || !currentTrip?.id) {
        setTripError('Start an active trip before updating bus capacity.');
        return { ok: false, error: 'Start an active trip before updating bus capacity.' };
      }
      setDriverActionLoading(true);
      setTripError('');
      try {
        const res = await updateDriverTripCapacity(
          authSession,
          currentTrip.id,
          Boolean(nextFull),
        );
        const updatedTrip = res?.trip;
        const nextLifecycle = {
          ...(apiDriverLifecycle || {}),
          tripState: 'active',
          isBusFull: Boolean(updatedTrip?.is_full ?? nextFull),
          currentTrip: currentTrip
            ? { ...currentTrip, isFull: Boolean(updatedTrip?.is_full ?? nextFull) }
            : null,
        };
        setApiDriverLifecycle(nextLifecycle);
        syncLocalFleetForDriver(driverProfile, nextLifecycle);
        if (nextLifecycle.isBusFull) {
          setAdminAlerts((prev) => [
            {
              id: `alert-full-${Date.now()}`,
              priority: 'high',
              category: 'capacity',
              tag: driverProfile.busCode,
              time: 'Just now',
              title: 'Bus Marked Full',
              message: `Driver ${driverProfile.name} marked ${driverProfile.busCode} as Full.`,
              read: false,
            },
            ...prev,
          ]);
        }
        return { ok: true, isFull: nextLifecycle.isBusFull };
      } catch (err) {
        const message = err?.message || 'Unable to update bus capacity.';
        setTripError(message);
        return { ok: false, error: message };
      } finally {
        setDriverActionLoading(false);
      }
    }

    const nextCapacityMap = { ...busCapacityMap, [driverProfile.busCode]: Boolean(nextFull) };
    setBusCapacityMap(nextCapacityMap);
    persistBusCapacityMap(nextCapacityMap);

    setBuses((prev) =>
      prev.map((bus) =>
        bus.busCode === driverProfile.busCode
          ? { ...bus, isFull: nextFull }
          : bus,
      ),
    );
    if (nextFull) {
      setAdminAlerts((prev) => [
        {
          id: `alert-full-${Date.now()}`,
          priority: 'high',
          category: 'capacity',
          tag: driverProfile.busCode,
          time: 'Just now',
          title: 'Bus Marked Full',
          message: `Driver ${driverProfile.name} marked ${driverProfile.busCode} as Full.`,
          read: false,
        },
        ...prev,
      ]);
    }
  };

  const logoutMockDriver = () => {
    clearAuthSession();
    setAuthSession(null);
    setApiDriverLifecycle(null);
    setApiDriverStops(null);
    setDriverGps({
      hasLiveGps: false,
      latitude: null,
      longitude: null,
      statusLabel: 'GPS Standby',
      locationText: 'Live GPS starts once an active trip begins.',
      lastUpdatedAt: null,
    });
    setTripError('');
  };

  const loginMockAdmin = (adminIdInput) => {
    const normalizedAdminId = adminIdInput.trim().toUpperCase();
    const matchedAdmin = MOCK_ADMIN_ACCOUNTS.find(
      (admin) => admin.adminId === normalizedAdminId,
    );
    setAdminSettings((prev) => ({
      ...prev,
      profile: matchedAdmin
        ? { ...matchedAdmin }
        : {
            ...prev.profile,
            adminId: normalizedAdminId,
          },
    }));
    setAuthRole('admin');
  };

  const applyAuthenticatedSession = (session) => {
    if (!session?.user) return;
    writeAuthSession(session);
    setAuthSession(session);

    const apiUser = session.user;
    if (apiUser.role === 'driver') {
      setTripError('');
      setAuthRole('driver');
      setDriverProfile(mapBackendDriverProfile(apiUser));
      return;
    }

    if (apiUser.role === 'admin') {
      loginMockAdmin(apiUser.admin_code || apiUser.identifier || 'ADM-001');
      setAdminSettings((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          id: apiUser.id,
          adminId: apiUser.admin_code || apiUser.identifier || prev.profile.adminId,
          name: apiUser.name || prev.profile.name,
          email: apiUser.email || prev.profile.email,
          role: apiUser.designation || prev.profile.role,
        },
      }));
      return;
    }

    if (apiUser.role === 'lecturer') {
      const staffId = apiUser.staff_id || apiUser.identifier;
      loginMockLecturer(staffId);
      setStudent((prev) => ({
        ...prev,
        id: apiUser.id,
        name: apiUser.name || prev.name,
        initials: apiUser.initials || prev.initials,
        email: apiUser.email || prev.email,
        department: apiUser.department || prev.department,
        designation: apiUser.designation || prev.designation,
        defaultStop: apiUser.default_pickup_stop || prev.defaultStop,
      }));
      return;
    }

    const usn = apiUser.usn || apiUser.identifier;
    loginMockStudent(usn);
    setStudent((prev) => ({
      ...prev,
      id: apiUser.id,
      name: apiUser.name || prev.name,
      initials: apiUser.initials || prev.initials,
      email: apiUser.email || prev.email,
      department: apiUser.department || prev.department,
      year: apiUser.academic_year || prev.year,
      defaultStop: apiUser.default_pickup_stop || prev.defaultStop,
    }));
  };

  // --- Admin Helpers & Actions ---
  const getDriverById = (driverId) =>
    drivers.find((driver) => driver.driverId === driverId) || null;

  const findDriverConflict = (driverId, targetBusCode) => {
    if (!driverId) return null;
    return (
      buses.find(
        (bus) => bus.driverId === driverId && bus.busCode !== targetBusCode,
      ) || null
    );
  };

  const assignDriverToBus = (busCode, nextDriverId) => {
    const conflict = findDriverConflict(nextDriverId, busCode);
    if (conflict) {
      const driver = getDriverById(nextDriverId);
      const driverName = driver ? driver.name : nextDriverId;
      return {
        ok: false,
        error: `${driverName} (${nextDriverId}) is already assigned to ${conflict.busCode}. Unassign them first before reassigning.`,
      };
    }

    setBuses((prev) =>
      prev.map((bus) =>
        bus.busCode === busCode ? { ...bus, driverId: nextDriverId } : bus,
      ),
    );

    setDrivers((prev) =>
      prev.map((driver) => {
        if (driver.driverId === nextDriverId) {
          return { ...driver, assignedBusCode: busCode };
        }
        if (driver.assignedBusCode === busCode && driver.driverId !== nextDriverId) {
          return { ...driver, assignedBusCode: '' };
        }
        return driver;
      }),
    );

    return { ok: true };
  };

  const saveBus = async (payload, editingBusCode = null) => {
    if (isAdminApiActive) {
      setAdminActionLoading(true);
      setAdminError('');
      try {
        const matchedDriver = payload.driverId
          ? drivers.find(
              (d) => d.driverId === payload.driverId || d.id === payload.driverId,
            )
          : null;
        const apiPayload = {
          busCode: payload.busCode,
          registration: payload.registration,
          capacity: Number(payload.capacity),
          driverId: matchedDriver ? matchedDriver.id : null,
        };
        if (editingBusCode) {
          const target = buses.find((b) => b.busCode === editingBusCode);
          await updateAdminBus(authSession, target?.id || editingBusCode, apiPayload);
        } else {
          await createAdminBus(authSession, apiPayload);
        }
        await refreshAdminPortal(authSession);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to save bus.';
        setAdminError(message);
        return { ok: false, error: message };
      } finally {
        setAdminActionLoading(false);
      }
    }

    const busCode = payload.busCode.trim().toUpperCase();
    const registration = payload.registration.trim().toUpperCase();
    const capacity = Number(payload.capacity);
    const driverId = payload.driverId || '';

    if (!busCode || !registration || !Number.isFinite(capacity) || capacity <= 0) {
      return {
        ok: false,
        error: 'Please provide valid bus number, registration, and capacity.',
      };
    }

    const duplicateBus = buses.find(
      (bus) => bus.busCode === busCode && bus.busCode !== editingBusCode,
    );
    if (duplicateBus) {
      return {
        ok: false,
        error: `Bus ${busCode} already exists in the fleet registry.`,
      };
    }

    const conflict = findDriverConflict(driverId, editingBusCode || busCode);
    if (conflict) {
      const driver = getDriverById(driverId);
      return {
        ok: false,
        error: `${driver?.name || driverId} is already assigned to ${conflict.busCode}. One driver cannot be assigned to multiple buses simultaneously.`,
      };
    }

    if (editingBusCode) {
      setBuses((prev) =>
        prev.map((bus) =>
          bus.busCode === editingBusCode
            ? { ...bus, busCode, registration, capacity, driverId }
            : bus,
        ),
      );
      setDrivers((prev) =>
        prev.map((driver) => {
          if (driver.driverId === driverId) {
            return { ...driver, assignedBusCode: busCode };
          }
          if (driver.assignedBusCode === editingBusCode && driver.driverId !== driverId) {
            return { ...driver, assignedBusCode: '' };
          }
          return driver;
        }),
      );
    } else {
      const newBus = {
        busCode,
        registration,
        capacity,
        status: 'inactive',
        onActiveTrip: false,
        isFull: false,
        driverId,
        mockLocation: 'Mandya Depot (Standby)',
        mapPos: { x: 490, y: 292, labelPlacement: 'bottom', labelWidth: 96 },
      };
      setBuses((prev) => [...prev, newBus]);
      if (driverId) {
        setDrivers((prev) =>
          prev.map((driver) =>
            driver.driverId === driverId
              ? { ...driver, assignedBusCode: busCode }
              : driver,
          ),
        );
      }
    }

    return { ok: true };
  };

  const toggleBusActive = async (busCode) => {
    if (isAdminApiActive) {
      const target = buses.find((b) => b.busCode === busCode);
      if (!target) return { ok: false, error: 'Bus not found.' };
      setAdminActionLoading(true);
      setAdminError('');
      try {
        await updateAdminBusStatus(
          authSession,
          target.id,
          target.active ? 'maintenance' : 'available',
        );
        await refreshAdminPortal(authSession);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to update bus status.';
        setAdminError(message);
        return { ok: false, error: message };
      } finally {
        setAdminActionLoading(false);
      }
    }
    setBuses((prev) =>
      prev.map((bus) => {
        if (bus.busCode !== busCode) return bus;
        const nextActive = bus.status !== 'active';
        return {
          ...bus,
          status: nextActive ? 'active' : 'inactive',
          onActiveTrip: nextActive ? bus.onActiveTrip : false,
          isFull: nextActive ? bus.isFull : false,
          mockLocation: nextActive
            ? 'Departed KSRTC Bus Stand'
            : 'Mandya Depot (Deactivated)',
        };
      }),
    );
  };

  const saveDriver = async (payload, editingDriverId = null) => {
    if (isAdminApiActive) {
      setAdminActionLoading(true);
      setAdminError('');
      try {
        const assignedBus = payload.assignedBusCode
          ? buses.find((b) => b.busCode === payload.assignedBusCode)
          : null;
        const apiPayload = {
          driverCode: payload.driverId,
          name: payload.name,
          phone: payload.mobile,
          assignedBusId: assignedBus ? assignedBus.id : null,
        };
        if (editingDriverId) {
          const target = drivers.find((d) => d.driverId === editingDriverId);
          await updateAdminDriver(authSession, target?.id || editingDriverId, apiPayload);
        } else {
          await createAdminDriver(authSession, apiPayload);
        }
        await refreshAdminPortal(authSession);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to save driver.';
        setAdminError(message);
        return { ok: false, error: message };
      } finally {
        setAdminActionLoading(false);
      }
    }
    const name = payload.name.trim();
    const driverId = payload.driverId.trim().toUpperCase();
    const mobile = payload.mobile.trim();
    const assignedBusCode = payload.assignedBusCode || '';

    if (!name || !driverId || !mobile) {
      return {
        ok: false,
        error: 'Driver name, Driver ID, and mobile number are required.',
      };
    }

    const duplicateDriver = drivers.find(
      (d) => d.driverId === driverId && d.driverId !== editingDriverId,
    );
    if (duplicateDriver) {
      return { ok: false, error: `Driver ID ${driverId} is already registered.` };
    }

    if (assignedBusCode) {
      const targetBus = buses.find((b) => b.busCode === assignedBusCode);
      if (
        targetBus &&
        targetBus.driverId &&
        targetBus.driverId !== (editingDriverId || driverId)
      ) {
        const currentHolder = getDriverById(targetBus.driverId);
        return {
          ok: false,
          error: `${assignedBusCode} is currently assigned to ${currentHolder?.name || targetBus.driverId}. Unassign that bus first.`,
        };
      }
    }

    if (editingDriverId) {
      setDrivers((prev) =>
        prev.map((driver) =>
          driver.driverId === editingDriverId
            ? { ...driver, name, driverId, mobile, assignedBusCode }
            : driver,
        ),
      );
      setBuses((prev) =>
        prev.map((bus) => {
          if (bus.busCode === assignedBusCode) {
            return { ...bus, driverId };
          }
          if (bus.driverId === editingDriverId && bus.busCode !== assignedBusCode) {
            return { ...bus, driverId: '' };
          }
          return bus;
        }),
      );
    } else {
      const newDriver = {
        driverId,
        name,
        mobile,
        status: 'available',
        assignedBusCode,
      };
      setDrivers((prev) => [...prev, newDriver]);
      if (assignedBusCode) {
        setBuses((prev) =>
          prev.map((bus) =>
            bus.busCode === assignedBusCode ? { ...bus, driverId } : bus,
          ),
        );
      }
    }

    return { ok: true };
  };

  const toggleDriverActive = async (driverId) => {
    if (isAdminApiActive) {
      const target = drivers.find((d) => d.driverId === driverId);
      if (!target) return { ok: false, error: 'Driver not found.' };
      setAdminActionLoading(true);
      setAdminError('');
      try {
        await updateAdminDriverAvailability(authSession, target.id, !target.active);
        await refreshAdminPortal(authSession);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to update driver availability.';
        setAdminError(message);
        return { ok: false, error: message };
      } finally {
        setAdminActionLoading(false);
      }
    }
    setDrivers((prev) =>
      prev.map((driver) => {
        if (driver.driverId !== driverId) return driver;
        return {
          ...driver,
          status: driver.status === 'inactive' ? 'available' : 'inactive',
        };
      }),
    );
  };

  const saveStudent = async (payload, editingUsn = null) => {
    if (isAdminApiActive) {
      setAdminActionLoading(true);
      setAdminError('');
      try {
        const apiPayload = {
          role: payload.role || 'student',
          identifier: payload.usn || payload.identifier,
          name: payload.name,
          department: payload.department,
          year: payload.year,
          designation: payload.designation,
          defaultStop: payload.defaultStop,
        };
        if (editingUsn) {
          const target = students.find((s) => s.usn === editingUsn || s.identifier === editingUsn);
          await updateAdminPassenger(authSession, target?.id || editingUsn, apiPayload);
        } else {
          await createAdminPassenger(authSession, apiPayload);
        }
        await refreshAdminPortal(authSession);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to save passenger.';
        setAdminError(message);
        return { ok: false, error: message };
      } finally {
        setAdminActionLoading(false);
      }
    }
    const name = payload.name.trim();
    const usn = payload.usn.trim().toUpperCase();
    const department = payload.department.trim();
    const year = payload.year;
    const email = payload.email.trim();
    const targetDefaultStop = payload.defaultStop;

    if (!name || !usn || !department || !email) {
      return {
        ok: false,
        error: 'Name, USN, department, and college email are required.',
      };
    }

    const duplicateUsn = students.find(
      (s) => s.usn === usn && s.usn !== editingUsn,
    );
    if (duplicateUsn) {
      return {
        ok: false,
        error: `USN ${usn} is already registered. Each student must have a unique USN.`,
      };
    }

    if (editingUsn) {
      setStudents((prev) =>
        prev.map((s) =>
          s.usn === editingUsn
            ? { ...s, name, usn, department, year, email, defaultStop: targetDefaultStop }
            : s,
        ),
      );
    } else {
      setStudents((prev) => [
        ...prev,
        {
          usn,
          name,
          department,
          year,
          email,
          defaultStop: targetDefaultStop,
          confirmedToday: false,
          active: true,
        },
      ]);
    }

    return { ok: true };
  };

  const toggleStudentActive = async (usn) => {
    if (isAdminApiActive) {
      const target = students.find((s) => s.usn === usn || s.identifier === usn);
      if (!target) return { ok: false, error: 'Passenger not found.' };
      setAdminActionLoading(true);
      setAdminError('');
      try {
        await updateAdminPassenger(authSession, target.id, { is_active: !target.active });
        await refreshAdminPortal(authSession);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to update passenger status.';
        setAdminError(message);
        return { ok: false, error: message };
      } finally {
        setAdminActionLoading(false);
      }
    }
    setStudents((prev) =>
      prev.map((s) => (s.usn === usn ? { ...s, active: !s.active } : s)),
    );
  };

  const decideDispatchRequest = async (requestId, decision) => {
    const targetRequest = dispatchRequests.find((req) => req.id === requestId);
    if (!targetRequest || targetRequest.status !== 'pending') return { ok: false };

    if (isAdminApiActive) {
      setAdminActionLoading(true);
      setAdminError('');
      try {
        if (decision === 'approved') {
          await approveAdminDispatch(authSession, {
            requestId,
            busId: targetRequest.busId || targetRequest.busCode,
            driverId: targetRequest.driverId,
            stopId: targetRequest.stopId,
            reason: targetRequest.reason || 'Admin approved dispatch',
          });
        } else {
          await rejectAdminDispatch(authSession, {
            requestId,
            reason: 'Rejected by admin',
          });
        }
        await refreshAdminPortal(authSession);
        return { ok: true };
      } catch (err) {
        const message = err?.message || 'Unable to process dispatch decision.';
        setAdminError(message);
        return { ok: false, error: message };
      } finally {
        setAdminActionLoading(false);
      }
    }

    setDispatchRequests((prev) =>
      prev.map((req) =>
        req.id === requestId ? { ...req, status: decision } : req,
      ),
    );

    if (decision === 'approved') {
      setBuses((prev) =>
        prev.map((bus) =>
          bus.busCode === targetRequest.busCode
            ? {
                ...bus,
                status: 'active',
                onActiveTrip: true,
                mockLocation: `Dispatched to ${targetRequest.targetStop}`,
              }
            : bus,
        ),
      );
      setDrivers((prev) =>
        prev.map((driver) =>
          driver.driverId === targetRequest.driverId
            ? { ...driver, status: 'ontrip' }
            : driver,
        ),
      );
      setAdminAlerts((prev) => [
        {
          id: `alert-dsp-${Date.now()}`,
          priority: 'medium',
          category: 'dispatch',
          tag: `${targetRequest.busCode} • ${targetRequest.targetStop}`,
          time: 'Just now',
          title: 'Dispatch Approved by Admin',
          message: `${targetRequest.busCode} with driver ${targetRequest.driverName} was approved for ${targetRequest.targetStop}.`,
          read: false,
        },
        ...prev,
      ]);
    }
  };

  const markAlertRead = (alertId) => {
    if (isAdminApiActive && authSession?.user?.id) {
      const readIds = readReadMessageIds(authSession.user.id);
      readIds.add(alertId);
      persistReadMessageIds(authSession.user.id, readIds);
    }
    setAdminAlerts((prev) =>
      prev.map((alert) => (alert.id === alertId ? { ...alert, read: true } : alert)),
    );
  };

  const markAllAlertsRead = () => {
    if (isAdminApiActive && authSession?.user?.id) {
      const readIds = readReadMessageIds(authSession.user.id);
      adminAlerts.forEach((a) => readIds.add(a.id));
      persistReadMessageIds(authSession.user.id, readIds);
    }
    setAdminAlerts((prev) => prev.map((alert) => ({ ...alert, read: true })));
  };

  const updateAdminProfile = (profile) => {
    setAdminSettings((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...profile },
    }));
  };

  const toggleNotificationPref = (key) => {
    setAdminSettings((prev) => ({
      ...prev,
      notificationPrefs: {
        ...prev.notificationPrefs,
        [key]: !prev.notificationPrefs[key],
      },
    }));
  };

  const toggleSystemPref = (key) => {
    setAdminSettings((prev) => ({
      ...prev,
      systemPrefs: {
        ...prev.systemPrefs,
        [key]: !prev.systemPrefs[key],
      },
    }));
  };

  // Realtime subscription across Passenger, Driver, and Admin portals (SSE in demo, Supabase Realtime in production)
  useEffect(() => {
    const isDemo = authSession?.authMode === 'demo' && Boolean(authSession?.demoUserId);
    const isSupabase = authSession?.authMode === 'supabase' && Boolean(authSession?.accessToken);
    if (isMockDataMode() || (!isDemo && !isSupabase)) {
      setRealtimeStatus('disconnected');
      return undefined;
    }

    let refreshTimer = null;
    const triggerActivePortalRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        if (isPassengerApiActive) refreshPassengerPortal(authSession);
        if (isDriverApiActive) refreshDriverPortal(authSession);
        if (isAdminApiActive) refreshAdminPortal(authSession);
      }, 150);
    };

    const subscription = subscribeToRealtimeUpdates(authSession, {
      onStatusChange: setRealtimeStatus,
      onEvent: () => {
        triggerActivePortalRefresh();
      },
    });

    const handleOnline = () => {
      triggerActivePortalRefresh();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      window.removeEventListener('online', handleOnline);
      subscription.close();
    };
  }, [
    authSession,
    isPassengerApiActive,
    isDriverApiActive,
    isAdminApiActive,
    refreshPassengerPortal,
    refreshDriverPortal,
    refreshAdminPortal,
  ]);

  const unreadCount = studentNotifications.filter((item) => !item.read).length;
  const unreadAlertsCount = adminAlerts.filter((a) => !a.read).length;
  const pendingDispatchCount = dispatchRequests.filter(
    (r) => r.status === 'pending',
  ).length;

  return (
    <SmartRideStateContext.Provider
      value={{
        authSession,
        authRole,
        realtimeStatus,
        applyAuthenticatedSession,

        // Student & Lecturer (shared passenger portal)
        student,
        defaultStop,
        todayCheckin,
        stopsWithDemand: studentStopsWithDemand,
        studentStopsWithDemand,
        busTracking,
        passengerLoading,
        passengerActionLoading,
        passengerError,
        isPassengerApiActive,
        clearPassengerError,
        refreshPassengerPortal,
        notifications: studentNotifications,
        unreadCount,
        arrivalReminders,
        setArrivalReminders,
        updateDefaultStop,
        confirmPickup,
        cancelCheckin,
        markNotificationRead: markStudentNotificationRead,
        markAllNotificationsRead: markAllStudentNotificationsRead,
        loginMockStudent,
        loginMockLecturer,
        logoutMockStudent,

        // Driver
        driverProfile,
        tripState,
        currentTrip,
        lastCompletedTrip,
        tripSessions,
        tripError,
        clearTripError: () => setTripError(''),
        operatingDateKey,
        isBusFull,
        driverLoading,
        driverActionLoading,
        isDriverApiActive,
        driverGps: driverGpsStatus,
        refreshDriverPortal,
        dispatchAlerts,
        setDispatchAlerts,
        driverNotifications,
        driverStopsWithDemand,
        loginMockDriver,
        startTrip,
        endTrip,
        setBusFull,
        logoutMockDriver,

        // Admin
        buses,
        drivers,
        students,
        stopDemand: adminStopDemand,
        dispatchRequests,
        adminRecommendations,
        alerts: adminAlerts,
        settings: adminSettings,
        unreadAlertsCount,
        pendingDispatchCount,
        adminLoading,
        adminActionLoading,
        adminError,
        isAdminApiActive,
        refreshAdminPortal,
        loginMockAdmin,
        getDriverById,
        assignDriverToBus,
        saveBus,
        toggleBusActive,
        saveDriver,
        toggleDriverActive,
        saveStudent,
        toggleStudentActive,
        decideDispatchRequest,
        markAlertRead,
        markAllAlertsRead,
        updateAdminProfile,
        toggleNotificationPref,
        toggleSystemPref,
      }}
    >
      {children}
    </SmartRideStateContext.Provider>
  );
}

export function useSmartRideState() {
  const ctx = useContext(SmartRideStateContext);
  if (!ctx) {
    throw new Error('useSmartRideState must be used within a SmartRideStateProvider');
  }
  return ctx;
}
