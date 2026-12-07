import { API_CONFIG, isDemoAuthMode } from '../config/apiConfig.js';

export class ApiClientError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', details = null, isNetworkError = false } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.isNetworkError = isNetworkError;
  }
}

/**
 * Sends an HTTP JSON request to the SmartRide Express backend.
 * Attaches `x-demo-user-id` only in demo auth mode when a session demoUserId is provided.
 */
export async function apiRequest(
  path,
  {
    method = 'GET',
    body,
    headers = {},
    demoUserId = null,
    bearerToken = null,
    fetchImpl = globalThis.fetch,
    baseUrl = API_CONFIG.baseUrl,
  } = {},
) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl.replace(/\/+$/, '')}${normalizedPath}`;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (bearerToken) {
    requestHeaders.Authorization = `Bearer ${bearerToken}`;
  } else if (isDemoAuthMode() && demoUserId) {
    requestHeaders['x-demo-user-id'] = demoUserId;
  }

  let response;
  try {
    response = await fetchImpl(url, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new ApiClientError('Unable to reach SmartRide backend server.', {
      status: 0,
      code: 'NETWORK_ERROR',
      details: err?.message || null,
      isNetworkError: true,
    });
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorMessage =
      payload?.error?.message || `Request failed with status ${response.status}.`;
    const errorCode = payload?.error?.code || 'HTTP_ERROR';
    throw new ApiClientError(errorMessage, {
      status: response.status,
      code: errorCode,
      details: payload?.error?.details || null,
    });
  }

  return payload;
}
