import axios from 'axios';

// ---------------------------------------------------------------
// Configuration
// VITE_API_URL           -> server root, no trailing /api (e.g. http://localhost:8000)
// VITE_REAL_SERVICES     -> comma list of services that use the real backend
//                           (e.g. "auth,products"), or "all". Empty = all mock.
// ---------------------------------------------------------------
var TOKEN_KEY = 'stocksync_token';

var RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export var BASE_URL = String(RAW_BASE_URL).replace(/\/+$/, '');

var REAL_SERVICES = String(import.meta.env.VITE_REAL_SERVICES || '')
  .split(',')
  .map(function (s) {
    return s.trim();
  })
  .filter(function (s) {
    return s.length > 0;
  });

export function isRealApi(serviceName) {
  return REAL_SERVICES.indexOf('all') !== -1 || REAL_SERVICES.indexOf(serviceName) !== -1;
}

// ---------------------------------------------------------------
// Token helpers
// ---------------------------------------------------------------
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (e) {
    return null;
  }
}

export function setToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch (e) {
    // storage unavailable
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (e) {
    // storage unavailable
  }
}

// ---------------------------------------------------------------
// Axios client
// ---------------------------------------------------------------
export var apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(function (config) {
  var token = getToken();
  if (token) {
    config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});

function extractMessage(error) {
  if (error.response && error.response.data) {
    var data = error.response.data;
    if (typeof data.message === 'string') return data.message;
    if (typeof data.detail === 'string') return data.detail;
  }
  if (error.code === 'ECONNABORTED') {
    return 'The request timed out. Please try again.';
  }
  if (!error.response) {
    return 'Unable to reach the server. Check your connection.';
  }
  return 'Something went wrong (status ' + error.response.status + ').';
}

apiClient.interceptors.response.use(
  function (response) {
    return response;
  },
  function (error) {
    var status = error.response ? error.response.status : 0;
    var url = error.config && error.config.url ? error.config.url : '';
    var isLoginCall = url.indexOf('/auth/login') !== -1;

    if (status === 401 && !isLoginCall && getToken()) {
      clearToken();
      window.dispatchEvent(new CustomEvent('stocksync:unauthorized'));
    }

    var normalized = new Error(extractMessage(error));
    normalized.status = status;
    normalized.data = error.response ? error.response.data : null;
    return Promise.reject(normalized);
  }
);

// ---------------------------------------------------------------
// Mock helpers (unchanged)
// ---------------------------------------------------------------
export function simulateRequest(data, delay) {
  var ms = delay || 500;
  return new Promise(function (resolve) {
    setTimeout(function () {
      resolve(data);
    }, ms);
  });
}

export function simulateError(error, delay) {
  var ms = delay || 500;
  return new Promise(function (resolve, reject) {
    setTimeout(function () {
      reject(error);
    }, ms);
  });
}
