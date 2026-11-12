/**
 * LAYER 1 — PRESENTATION REST CLIENT
 * Purpose: Provides client-side REST communication to Layer 2 Express API.
 * Rule: Layer 1 talks ONLY via REST to Layer 2. No direct database access, no cryptographic secrets in client code.
 */

const API_BASE = '/api';

/**
 * Standard fetch wrapper with unified error handling
 * @param {string} endpoint 
 * @param {RequestInit} [options] 
 * @returns {Promise<any>}
 */
async function request(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `HTTP Error ${res.status}`);
    }
    return data;
  } catch (err) {
    // Fallback gracefully if network issue occurs
    throw err;
  }
}

export const apiClient = {
  // Authentication
  login: (email, role) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, role }),
  }),
  
  getMe: () => request('/auth/me'),

  // Documents
  getDocuments: () => request('/documents'),
  uploadDocument: (docData) => request('/documents', {
    method: 'POST',
    body: JSON.stringify(docData),
  }),

  // Alerts
  getAlerts: (filter) => request(`/alerts${filter ? `?filter=${filter}` : ''}`),
  handleAlertAction: (id, action) => request(`/alerts/${id}/action`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  }),

  // Audit Logs
  getAuditLogs: (search) => request(`/audit${search ? `?search=${encodeURIComponent(search)}` : ''}`),

  // Users & Roles
  getUsers: () => request('/users'),
  updateUser: (id, updates) => request(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  }),

  // Faculty Notices
  respondToNotice: (id, confirmed) => request(`/notices/${id}/respond`, {
    method: 'POST',
    body: JSON.stringify({ confirmed }),
  }),

  // Intelligence Evaluation
  evaluateAnomaly: (payload) => request('/intelligence/evaluate', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
};
