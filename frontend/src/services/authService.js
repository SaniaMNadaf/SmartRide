import { API_CONFIG, isMockDataMode } from '../config/apiConfig.js';
import { ApiClientError, apiRequest } from './apiClient.js';

export const DEMO_SESSION_STORAGE_KEY = 'smartride_demo_auth_session_v1';

export function readAuthSession() {
  try {
    const raw = window.sessionStorage.getItem(DEMO_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.user) {
      return parsed;
    }
  } catch {
    // Ignore storage errors in restricted/SSR environments
  }
  return null;
}

export function writeAuthSession(session) {
  try {
    window.sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors in restricted/SSR environments
  }
}

export function clearAuthSession() {
  try {
    window.sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted/SSR environments
  }
}

/**
 * Authenticates via POST /api/auth/demo-login when VITE_AUTH_MODE=demo.
 * - Explicit backend HTTP rejections (400/401/403, e.g. invalid credentials or disabled demo auth)
 *   are returned as errors and never silently bypassed.
 * - Preserves existing mock login as a fallback when VITE_AUTH_MODE=mock or when the local
 *   backend is unreachable and VITE_DATA_MODE=mock.
 */
export async function loginDemoSession({
  portalRole,
  role,
  identifier,
  password,
  authMode = API_CONFIG.authMode,
  allowMockFallback = isMockDataMode(),
  fetchImpl = globalThis.fetch,
  baseUrl = API_CONFIG.baseUrl,
}) {
  if (authMode === 'mock') {
    return {
      ok: true,
      useMockFallback: true,
      fallbackReason: 'mock-mode-configured',
    };
  }

  try {
    const endpoint = authMode === 'supabase' ? '/auth/login' : '/auth/demo-login';
    const session = await apiRequest(endpoint, {
      method: 'POST',
      body: { portalRole, role, identifier, password },
      fetchImpl,
      baseUrl,
    });

    writeAuthSession(session);
    return {
      ok: true,
      useMockFallback: false,
      session,
    };
  } catch (err) {
    if (
      authMode !== 'supabase' &&
      err instanceof ApiClientError &&
      err.isNetworkError &&
      allowMockFallback
    ) {
      return {
        ok: true,
        useMockFallback: true,
        fallbackReason: 'backend-unreachable',
      };
    }

    return {
      ok: false,
      status: err?.status || 0,
      code: err?.code || 'AUTH_ERROR',
      message: err?.message || 'Sign in failed. Please try again.',
    };
  }
}

export async function fetchCurrentDemoSession({
  demoUserId,
  fetchImpl = globalThis.fetch,
  baseUrl = API_CONFIG.baseUrl,
} = {}) {
  return apiRequest('/auth/me', {
    method: 'GET',
    demoUserId,
    fetchImpl,
    baseUrl,
  });
}
