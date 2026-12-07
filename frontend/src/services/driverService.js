import { API_CONFIG } from '../config/apiConfig.js';
import { apiRequest } from './apiClient.js';

function getRequestAuth(session, options = {}) {
  return {
    demoUserId: session?.demoUserId || null,
    bearerToken: session?.accessToken || null,
    fetchImpl: options.fetchImpl || globalThis.fetch,
    baseUrl: options.baseUrl || API_CONFIG.baseUrl,
  };
}

export async function fetchDriverProfile(session, options = {}) {
  return apiRequest('/auth/me', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchDriverActiveState(
  session,
  { operatingDate } = {},
  options = {},
) {
  const query = operatingDate
    ? `?operatingDate=${encodeURIComponent(operatingDate)}`
    : '';
  return apiRequest(`/trips/driver/active${query}`, {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function startDriverTrip(
  session,
  { stopId = null, operatingDate = null } = {},
  options = {},
) {
  const body = {};
  if (stopId) body.stopId = stopId;
  if (operatingDate) body.operatingDate = operatingDate;

  return apiRequest('/trips/start', {
    method: 'POST',
    body,
    ...getRequestAuth(session, options),
  });
}

export async function updateDriverTripCapacity(
  session,
  tripId,
  isFull,
  options = {},
) {
  return apiRequest(`/trips/${tripId}/capacity`, {
    method: 'PATCH',
    body: { isFull: Boolean(isFull) },
    ...getRequestAuth(session, options),
  });
}

export async function endDriverTrip(session, tripId, options = {}) {
  return apiRequest(`/trips/${tripId}/end`, {
    method: 'PATCH',
    ...getRequestAuth(session, options),
  });
}

export async function fetchDriverDemand(session, options = {}) {
  return apiRequest('/demand', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchDriverMessages(session, options = {}) {
  return apiRequest('/messages', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchDriverWaitingRequests(session, options = {}) {
  return apiRequest('/requests/driver/waiting', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function confirmPassengerBoarding(session, requestId, options = {}) {
  return apiRequest(`/requests/${requestId}/board`, {
    method: 'PATCH',
    ...getRequestAuth(session, options),
  });
}

export async function sendDriverLocation(
  session,
  { busId, latitude, longitude, isSimulated = false },
  options = {},
) {
  return apiRequest('/locations', {
    method: 'POST',
    body: {
      busId,
      latitude,
      longitude,
      isSimulated: Boolean(isSimulated),
    },
    ...getRequestAuth(session, options),
  });
}

export async function loadDriverPortalSnapshot(
  session,
  { operatingDate } = {},
  options = {},
) {
  const [profileRes, activeStateRes, demandRes, messagesRes] = await Promise.all([
    fetchDriverProfile(session, options),
    fetchDriverActiveState(session, { operatingDate }, options),
    fetchDriverDemand(session, options),
    fetchDriverMessages(session, options).catch(() => ({ messages: [] })),
  ]);

  return {
    user: profileRes?.user || null,
    trip: activeStateRes?.trip || null,
    todayCompletedTrip: activeStateRes?.todayCompletedTrip || null,
    assignedBus: activeStateRes?.assignedBus || null,
    operatingDateKey: activeStateRes?.operatingDateKey || operatingDate || null,
    demandStops: demandRes?.stops || [],
    messages: messagesRes?.messages || [],
  };
}
