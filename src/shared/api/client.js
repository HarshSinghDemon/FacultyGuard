/**
 * LAYER 1 — REST API CLIENT (AXIOS + INTERCEPTORS)
 * Sends verified Bearer tokens only (no unverified identity headers).
 */

import axios from 'axios';
import { useAuthStore } from '../store/authStore.js';
import { auth } from '../firebase/config.js';

export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

apiClient.interceptors.request.use(
  (config) => {
    const { accessToken } = useAuthStore.getState();
    if (accessToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const { isAuthenticated, user, accessToken } = useAuthStore.getState();

    if (
      error.response?.status === 401 &&
      isAuthenticated &&
      user &&
      !originalRequest._retry &&
      !originalRequest.url.includes('/auth/login') &&
      !originalRequest.url.includes('/auth/refresh') &&
      !originalRequest.url.includes('/auth/signup')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        let bearerForRefresh = accessToken;
        if (auth?.currentUser) {
          try {
            bearerForRefresh = await auth.currentUser.getIdToken(true);
          } catch {
            // Fall back to existing signed session token
          }
        }

        const { data } = await axios.post(
          '/api/auth/refresh',
          {},
          {
            withCredentials: true,
            headers: bearerForRefresh ? { Authorization: `Bearer ${bearerForRefresh}` } : {},
          }
        );
        const newToken = data.accessToken;
        if (data.user) {
          useAuthStore.getState().setAuth(data.user, newToken);
        } else {
          useAuthStore.getState().refreshToken(newToken);
        }
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        await useAuthStore.getState().clearAuth();
        if (typeof window !== 'undefined') {
          window.location.replace('/login');
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
