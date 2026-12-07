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

export async function fetchAdminFleet(session, options = {}) {
  return apiRequest('/fleet', { method: 'GET', ...getRequestAuth(session, options) });
}

export async function fetchAdminDemand(session, options = {}) {
  return apiRequest('/demand', { method: 'GET', ...getRequestAuth(session, options) });
}

export async function fetchAdminMessages(session, options = {}) {
  return apiRequest('/messages', { method: 'GET', ...getRequestAuth(session, options) });
}

export async function fetchAdminDispatchRecommendations(session, options = {}) {
  return apiRequest('/dispatch/recommendations', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function fetchAdminDispatchRequests(session, options = {}) {
  return apiRequest('/dispatch/requests', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function approveAdminDispatch(session, payload, options = {}) {
  return apiRequest('/dispatch/approve', {
    method: 'POST',
    body: payload,
    ...getRequestAuth(session, options),
  });
}

export async function rejectAdminDispatch(session, payload, options = {}) {
  return apiRequest('/dispatch/reject', {
    method: 'POST',
    body: payload,
    ...getRequestAuth(session, options),
  });
}

export async function createAdminBus(session, payload, options = {}) {
  return apiRequest('/fleet/buses', {
    method: 'POST',
    body: payload,
    ...getRequestAuth(session, options),
  });
}

export async function updateAdminBus(session, busId, payload, options = {}) {
  return apiRequest(`/fleet/buses/${busId}`, {
    method: 'PATCH',
    body: payload,
    ...getRequestAuth(session, options),
  });
}

export async function updateAdminBusStatus(session, busId, status, options = {}) {
  return apiRequest(`/fleet/buses/${busId}/status`, {
    method: 'PATCH',
    body: { status },
    ...getRequestAuth(session, options),
  });
}

export async function createAdminDriver(session, payload, options = {}) {
  return apiRequest('/fleet/drivers', {
    method: 'POST',
    body: payload,
    ...getRequestAuth(session, options),
  });
}

export async function updateAdminDriver(session, driverId, payload, options = {}) {
  return apiRequest(`/fleet/drivers/${driverId}`, {
    method: 'PATCH',
    body: payload,
    ...getRequestAuth(session, options),
  });
}

export async function updateAdminDriverAvailability(session, driverId, isAvailable, options = {}) {
  return apiRequest(`/fleet/drivers/${driverId}/availability`, {
    method: 'PATCH',
    body: { isAvailable: Boolean(isAvailable) },
    ...getRequestAuth(session, options),
  });
}

export async function fetchAdminPassengers(session, options = {}) {
  return apiRequest('/fleet/passengers', {
    method: 'GET',
    ...getRequestAuth(session, options),
  });
}

export async function createAdminPassenger(session, payload, options = {}) {
  return apiRequest('/fleet/passengers', {
    method: 'POST',
    body: payload,
    ...getRequestAuth(session, options),
  });
}

export async function updateAdminPassenger(session, passengerId, payload, options = {}) {
  return apiRequest(`/fleet/passengers/${passengerId}`, {
    method: 'PATCH',
    body: payload,
    ...getRequestAuth(session, options),
  });
}

export async function loadAdminPortalSnapshot(session, options = {}) {
  const [fleetRes, demandRes, messagesRes, requestsRes, recRes, passengersRes] =
    await Promise.all([
      fetchAdminFleet(session, options),
      fetchAdminDemand(session, options),
      fetchAdminMessages(session, options),
      fetchAdminDispatchRequests(session, options),
      fetchAdminDispatchRecommendations(session, options),
      fetchAdminPassengers(session, options),
    ]);

  return {
    buses: fleetRes?.buses || [],
    drivers: fleetRes?.drivers || [],
    demandStops: demandRes?.stops || [],
    messages: messagesRes?.messages || [],
    dispatchRequests: requestsRes?.requests || [],
    recommendations: recRes?.recommendations || [],
    passengers: passengersRes?.passengers || [],
  };
}
