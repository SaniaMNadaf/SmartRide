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

export async function fetchPassengerProfile(session, options = {}) {
  return apiRequest('/auth/me', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchPassengerStops(session, options = {}) {
  return apiRequest('/fleet/stops', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchPickupDemand(session, options = {}) {
  return apiRequest('/demand', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchMyPickupRequests(session, options = {}) {
  return apiRequest('/requests/me', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchDefaultPickupStop(session, options = {}) {
  return apiRequest('/requests/default-stop', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function saveDefaultPickupStop(session, defaultPickupStop, options = {}) {
  return apiRequest('/requests/default-stop', {
    method: 'PATCH',
    body: { default_pickup_stop: defaultPickupStop },
    ...getRequestAuth(session, options),
  });
}

export async function submitPickupRequest(
  session,
  { stopId, stopName, todayPickupStop, arrivalWindow = null },
  options = {},
) {
  return apiRequest('/requests', {
    method: 'POST',
    body: {
      stopId,
      stopName,
      today_pickup_stop: todayPickupStop ?? stopName,
      ...(arrivalWindow ? { arrivalWindow } : {}),
    },
    ...getRequestAuth(session, options),
  });
}

export async function cancelPickupRequest(session, requestId, options = {}) {
  return apiRequest(`/requests/${requestId}/cancel`, {
    method: 'PATCH',
    ...getRequestAuth(session, options),
  });
}

export async function fetchFleetOverview(session, options = {}) {
  return apiRequest('/fleet', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchBusLocations(session, options = {}) {
  return apiRequest('/locations', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchBusEtas(session, options = {}) {
  return apiRequest('/eta', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchPassengerMessages(session, limit = 20, options = {}) {
  return apiRequest(`/messages?limit=${limit}`, {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function loadPassengerPortalSnapshot(session, options = {}) {
  const [
    meRes,
    stopsRes,
    demandRes,
    requestsRes,
    defaultStopRes,
    fleetRes,
    locationsRes,
    etaRes,
    messagesRes,
  ] = await Promise.all([
    fetchPassengerProfile(session, options),
    fetchPassengerStops(session, options),
    fetchPickupDemand(session, options),
    fetchMyPickupRequests(session, options),
    fetchDefaultPickupStop(session, options),
    fetchFleetOverview(session, options),
    fetchBusLocations(session, options),
    fetchBusEtas(session, options),
    fetchPassengerMessages(session, 20, options),
  ]);

  return {
    user: meRes.user,
    stops: stopsRes.stops || [],
    demandStops: demandRes.stops || [],
    requests: requestsRes.requests || [],
    defaultPickupStop:
      defaultStopRes.default_pickup_stop ?? meRes.user?.default_pickup_stop ?? null,
    fleet: fleetRes,
    locations: locationsRes.locations || [],
    estimates: etaRes.estimates || [],
    messages: messagesRes.messages || [],
  };
}
