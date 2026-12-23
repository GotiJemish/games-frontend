import axios from 'axios';

export function getApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== 'undefined') {
    const pageHost = window.location.hostname;
    if (
      pageHost &&
      pageHost !== 'localhost' &&
      pageHost !== '127.0.0.1' &&
      (!envUrl || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(envUrl))
    ) {
      const proto = window.location.protocol === 'https:' ? 'https:' : 'http:';
      const defaultPort = process.env.NEXT_PUBLIC_BACKEND_PORT || '8000';
      let port = defaultPort;
      if (envUrl) {
        try {
          port = new URL(envUrl).port || defaultPort;
        } catch {
          port = defaultPort;
        }
      }
      return `${proto}//${pageHost}:${port}/`;
    }
  }
  const defaultPort = process.env.NEXT_PUBLIC_BACKEND_PORT || '8000';
  const fallback = envUrl || `http://127.0.0.1:${defaultPort}/`;
  return fallback.endsWith('/') ? fallback : `${fallback}/`;
}

export function getWsUrl(path: string): string {
  const base = getApiBaseUrl();
  const wsProto = base.startsWith('https') ? 'wss:' : 'ws:';
  const cleanHost = base.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${wsProto}//${cleanHost}${cleanPath}`;
}

// Create a configured axios instance
const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000, // 15s timeout to accommodate remote/serverless DB cold starts
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    config.baseURL = getApiBaseUrl();
    // Inject auth token from localStorage if it exists
    const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    // Handle request error
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Any status code within the range of 2xx triggers this function
    return response;
  },
  (error) => {
    // Any status codes outside the range of 2xx trigger this function
    // Globally handle 401 Unauthorized errors
    if (error.response?.status === 401) {
      // Clear token and auth state
      if (typeof window !== 'undefined') {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_auth');
        // A simple reload will push the user back to the login screen
        if (window.location.pathname.startsWith('/admin')) {
          window.location.reload();
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
