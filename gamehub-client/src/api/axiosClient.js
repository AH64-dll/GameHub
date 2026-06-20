import axios from 'axios';
import { STORAGE_KEYS } from '../lib/constants';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

// Module-level callback set by AuthProvider so the interceptor can
// trigger logout + redirect without being inside React tree.
let onUnauthorizedCallback = null;

export const setOnUnauthorized = (callback) => {
  onUnauthorizedCallback = callback;
};

axiosClient.interceptors.request.use(
  (config) => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (raw) {
        const { token } = JSON.parse(raw);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch {
      // Malformed entry — ignore
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only intercept 401 responses from non-auth endpoints.
    // Auth endpoints (`/auth/login`, `/auth/register`, `/auth/google`)
    // return 401 for *bad credentials*, not an invalid stored token.
    if (error.response?.status === 401 && onUnauthorizedCallback) {
      const url = error.config?.url || '';
      if (!url.startsWith('/auth/')) {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
