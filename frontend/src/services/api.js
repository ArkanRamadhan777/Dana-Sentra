const BASE_URL = '/api';

/**
 * Custom wrapper for standard fetch requests
 * @param {string} endpoint Target URL path
 * @param {object} options Request configuration
 */
async function request(endpoint, options = {}) {
  const token = localStorage.getItem('dana_sentra_jwt');
  
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;

  try {
    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      // Handle session expiration
      if (response.status === 401 || response.status === 403) {
        if (token) {
          localStorage.removeItem('dana_sentra_jwt');
          localStorage.removeItem('dana_sentra_user');
          window.dispatchEvent(new Event('auth-expired'));
        }
      }
      
      const errorMsg = data.message || 'Terjadi kesalahan sistem';
      const error = new Error(errorMsg);
      error.status = response.status;
      error.details = data.errors || null;
      throw error;
    }

    return data;
  } catch (error) {
    if (!error.status) {
      error.message = 'Gagal terhubung ke server (Network Error)';
    }
    throw error;
  }
}

export const api = {
  get: (endpoint, params = {}) => {
    let url = endpoint;
    const query = Object.entries(params)
      .filter(([_, val]) => val !== undefined && val !== null && val !== '')
      .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(val)}`)
      .join('&');
      
    if (query) {
      url += `${endpoint.includes('?') ? '&' : '?'}${query}`;
    }
    return request(url, { method: 'GET' });
  },
  post: (endpoint, body) => request(endpoint, { method: 'POST', body }),
  put: (endpoint, body) => request(endpoint, { method: 'PUT', body }),
  patch: (endpoint, body) => request(endpoint, { method: 'PATCH', body }),
  delete: (endpoint) => request(endpoint, { method: 'DELETE' })
};
