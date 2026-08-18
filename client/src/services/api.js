import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '';

export const api = axios.create({
  baseURL: `${baseURL}/api`,
  withCredentials: true,
  timeout: 30000,
});

let accessToken = null;
let onSessionExpired = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const setSessionExpiredHandler = (fn) => {
  onSessionExpired = fn;
};

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    // Attempt silent refresh once on 401 (skip for auth endpoints themselves)
    if (
      status === 401 &&
      original &&
      !original._retried &&
      !original.url.includes('/auth/login') &&
      !original.url.includes('/auth/refresh') &&
      !original.url.includes('/auth/register')
    ) {
      original._retried = true;
      try {
        refreshPromise =
          refreshPromise ||
          axios.post(`${baseURL}/api/auth/refresh`, {}, { withCredentials: true });
        const { data } = await refreshPromise;
        refreshPromise = null;
        setAccessToken(data.data.accessToken);
        original.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return api(original);
      } catch {
        refreshPromise = null;
        setAccessToken(null);
        if (onSessionExpired) onSessionExpired();
      }
    }
    return Promise.reject(error);
  }
);

/** Extract a human-friendly message from an API error. */
export const errorMessage = (err) =>
  err?.response?.data?.error?.message ||
  (err?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Please check your connection.' : null) ||
  err?.message ||
  'Something went wrong';

export const errorDetails = (err) => err?.response?.data?.error?.details || [];
