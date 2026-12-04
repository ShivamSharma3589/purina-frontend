import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE ?? '',
  withCredentials: true,
  // Django's CSRF names; axios defaults to XSRF-TOKEN / X-XSRF-TOKEN.
  // The token cookie is set by GET /api/me, which the app calls on load.
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
  withXSRFToken: true,
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      window.dispatchEvent(new CustomEvent('auth:unauthenticated'));
    }
    return Promise.reject(err);
  },
);
