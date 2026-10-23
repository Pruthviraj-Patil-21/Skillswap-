/**
 * Frontend API Client with Dynamic Base URL, JWT Bearer Token Injection,
 * and Comprehensive Error Handling.
 */

const getApiBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (!envUrl) return '/api';

  // If envUrl is an absolute localhost URL, but the user is accessing via a LAN IP or hostname,
  // prefer relative '/api' so Vite dev proxy handles it cleanly across devices.
  if (
    typeof window !== 'undefined' &&
    envUrl.includes('localhost') &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return '/api';
  }
  return envUrl;
};

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('skillswap_token');
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const config = {
    ...options,
    headers,
  };

  if (config.body && typeof config.body === 'object' && !isFormData) {
    config.body = JSON.stringify(config.body);
  }

  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}`;

  let response;
  try {
    response = await fetch(url, config);
  } catch (networkError) {
    const error = new Error(
      'Unable to connect to the SkillSwap server. Please verify your network connection or ensure the backend server is running.'
    );
    error.status = 0;
    error.isNetworkError = true;
    error.originalError = networkError;
    throw error;
  }

  const contentType = response.headers.get('content-type') || '';
  let data = {};
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = {};
    }
  }

  if (!response.ok) {
    // Extract backend validation messages if present
    let detailMessage = data.message || data.error;
    if (!detailMessage && Array.isArray(data.errors) && data.errors.length > 0) {
      detailMessage = data.errors.map((e) => e.message || `${e.field}: invalid input`).join(', ');
    }

    // Meaningful HTTP status fallback explanations
    if (!detailMessage) {
      switch (response.status) {
        case 400:
          detailMessage = 'Invalid request. Please check your form fields and try again.';
          break;
        case 401:
          detailMessage = 'Invalid email or password. Please verify your credentials.';
          break;
        case 403:
          detailMessage = 'Access denied. You do not have permission to perform this action.';
          break;
        case 404:
          detailMessage = 'The requested resource or endpoint was not found.';
          break;
        case 409:
          detailMessage = 'A duplicate record already exists with the provided information.';
          break;
        case 429:
          detailMessage = 'Too many requests. Please wait a few seconds and try again.';
          break;
        case 500:
          detailMessage = 'Internal server error occurred. Please try again later.';
          break;
        case 502:
        case 503:
        case 504:
          detailMessage = 'SkillSwap backend service is temporarily unavailable. Please retry in a moment.';
          break;
        default:
          detailMessage = `Request failed (HTTP ${response.status}). Please try again.`;
          break;
      }
    }

    const error = new Error(detailMessage);
    error.status = response.status;
    error.errors = data.errors || null;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  get: (endpoint, options) => apiRequest(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options) => apiRequest(endpoint, { ...options, method: 'POST', body }),
  postFormData: (endpoint, formData, options) => apiRequest(endpoint, { ...options, method: 'POST', body: formData }),
  put: (endpoint, body, options) => apiRequest(endpoint, { ...options, method: 'PUT', body }),
  patch: (endpoint, body, options) => apiRequest(endpoint, { ...options, method: 'PATCH', body }),
  delete: (endpoint, options) => apiRequest(endpoint, { ...options, method: 'DELETE' }),
};
