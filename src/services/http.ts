import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import Constants from 'expo-constants';
import { cacheRead, cachedRead, forgetReads } from './readCache';

const baseURL = (Constants.expoConfig?.extra?.apiUrl as string | undefined)
  ?? 'https://amruni-api-production.up.railway.app/api';

export const api = axios.create({ baseURL, timeout: 15000 });

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

/** The store owns the token; the client only needs a synchronous copy. */
export const setAuthToken = (t: string | null) => { token = t; };
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** The store keeps its own copy of these, with changes not sent yet. An older one from here must never replace it. */
const OWN = ['/me', '/me/profile'];
const isGet = (c?: InternalAxiosRequestConfig) => (c?.method ?? 'get').toLowerCase() === 'get';

api.interceptors.response.use(
  (res) => {
    if (isGet(res.config)) cacheRead(api.getUri(res.config), res.data);
    else {
      const path = res.config.url ?? '';
      if (path === '/insurance' || path.startsWith('/appointments/')) forgetReads('/insurance/receipt/', '/insurance');
      if (path.startsWith('/community/posts/') && res.config.method === 'delete') forgetReads('/journal', path);
      if (path.startsWith('/journal/') && res.config.method === 'delete') forgetReads('/mood', '/journal');
    }
    return res;
  },
  (err: AxiosError) => {
    // An expired or revoked session sends her back through OTP. Sign-in
    // endpoints handle their own 401s (a wrong code is not a dead session).
    if (err.response?.status === 401 && !err.config?.url?.startsWith('/auth/')) {
      onUnauthorized?.();
    }
    // The network is gone, not the server saying no: hand back what she saw last.
    if (!err.response && err.config && isGet(err.config) && !OWN.includes(err.config.url ?? '')) {
      const hit = cachedRead(api.getUri(err.config));
      if (hit) {
        return Promise.resolve({
          data: hit.data, status: 200, statusText: 'OK (cached)', headers: {}, config: err.config,
          fromCache: true, cachedAt: hit.at,
        });
      }
    }
    return Promise.reject(err);
  },
);

/** Human-readable message for snackbars and inline errors. */
export function apiError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const e = err as AxiosError<{ error?: string; detail?: string | { msg: string }[] }>;
  const body = e.response?.data;
  if (body?.error) return body.error;
  if (typeof body?.detail === 'string' && e.response!.status < 500 && body.detail !== 'Not Found' && body.detail !== 'Method Not Allowed') return body.detail;
  if (e.response?.status === 404 || e.response?.status === 405) return 'This is not switched on yet. Please try again later.';
  if (e.code === 'ERR_NETWORK' || (!e.response && e.request)) return 'Cannot reach the server. Check your connection.';
  return fallback;
}

export const statusOf = (err: unknown) => (err as AxiosError).response?.status;
