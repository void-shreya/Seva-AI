import axios from 'axios';

// Keep the browser pointed at the Node API. In particular, the Python ADK
// agent URL is not an API base: it does not expose /api/auth or /api/users.
const configuredApiBaseUrl = import.meta.env.VITE_BACKEND_API_URL || import.meta.env.VITE_API_BASE_URL;

// Use the Node API in production even if an old Vercel variable still points
// to the Python agent service (which does not provide /api/auth, /api/users,
// or the rest of this browser API).
export const API_BASE_URL = (
  import.meta.env.PROD
    ? 'https://seva-ai-d2ly.onrender.com/api'
    : configuredApiBaseUrl || 'http://localhost:5000/api'
).replace(/\/+$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('seva_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (!['/login', '/register', '/'].includes(currentPath)) {
        localStorage.removeItem('seva_token');
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  // Free hosted instances may need time to wake on the first request.
  register: (payload) => api.post('/auth/register', payload, { timeout: 120000 }).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload, { timeout: 120000 }).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
};

export const userApi = {
  getProfile: () => api.get('/users/profile').then((r) => r.data),
  updateProfile: (payload) => api.put('/users/profile', payload).then((r) => r.data),
};

export const schemeApi = {
  list: (params) => api.get('/schemes', { params }).then((r) => r.data),
  search: (params) => api.get('/schemes/search', { params }).then((r) => r.data),
  getById: (schemeId) => api.get(`/schemes/${schemeId}`).then((r) => r.data),
};

export const agentApi = {
  createSession: (payload) => api.post('/agent/sessions', payload).then((r) => r.data),
  executeSession: (sessionId, payload) =>
    api.post(`/agent/sessions/${sessionId}/execute`, payload, { timeout: 120000 }).then((r) => r.data),
  listSessions: () => api.get('/agent/sessions').then((r) => r.data),
  getSession: (sessionId) => api.get(`/agent/sessions/${sessionId}`).then((r) => r.data),
  getEvents: (sessionId) => api.get(`/agent/sessions/${sessionId}/events`).then((r) => r.data),
  updatePlan: (sessionId, payload) =>
    api.put(`/agent/sessions/${sessionId}/plan`, payload).then((r) => r.data),
};

export const documentApi = {
  upload: (formData, onUploadProgress) =>
    api
      .post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress,
      })
      .then((r) => r.data),
  list: () => api.get('/documents').then((r) => r.data),
  getById: (documentId) => api.get(`/documents/${documentId}`).then((r) => r.data),
  remove: (documentId) => api.delete(`/documents/${documentId}`).then((r) => r.data),
};

export const reportApi = {
  list: () => api.get('/reports').then((r) => r.data),
  getById: (reportId) => api.get(`/reports/${reportId}`).then((r) => r.data),
};

export const approvalApi = {
  list: () => api.get('/approvals').then((r) => r.data),
  approve: (approvalId, payload = {}) =>
    api.post(`/approvals/${approvalId}/approve`, payload).then((r) => r.data),
  reject: (approvalId, payload = {}) =>
    api.post(`/approvals/${approvalId}/reject`, payload).then((r) => r.data),
};

export const chatApi = {
  send: (payload) => api.post('/chat', payload, { timeout: 45000 }).then((r) => r.data),
};

export default api;
