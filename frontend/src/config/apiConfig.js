const metaEnv =
  typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

export const API_CONFIG = {
  baseUrl: (metaEnv.VITE_API_BASE_URL || 'http://localhost:4000/api').replace(/\/+$/, ''),
  authMode: metaEnv.VITE_AUTH_MODE || 'demo',
  dataMode: metaEnv.VITE_DATA_MODE || 'api',
};

export function isDemoAuthMode() {
  return API_CONFIG.authMode === 'demo';
}

export function isMockDataMode() {
  return API_CONFIG.dataMode === 'mock';
}
