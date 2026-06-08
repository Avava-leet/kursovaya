// Паттерн: Observer (наблюдатель) — axios interceptors реагируют на события запросов
import axios from 'axios';

const BASE_URL = '/api';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Интерцептор запросов: добавляет JWT токен
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Интерцептор ответов: обрабатывает 401 глобально
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// ===== AUTH =====
export const authApi = {
  login: (login: string, password: string) =>
    api.post('/auth/login', { login, password }),
  me: () => api.get('/auth/me'),
};

// ===== VESSELS =====
export const vesselApi = {
  getAll: () => api.get('/vessels'),
  getById: (id: number) => api.get(`/vessels/${id}`),
  create: (data: object) => api.post('/vessels', data),
  update: (id: number, data: object) => api.put(`/vessels/${id}`, data),
  delete: (id: number) => api.delete(`/vessels/${id}`),
};

// ===== VOYAGES =====
export const voyageApi = {
  getAll: () => api.get('/voyages'),
  getById: (id: number) => api.get(`/voyages/${id}`),
  create: (data: object) => api.post('/voyages', data),
  update: (id: number, data: object) => api.put(`/voyages/${id}`, data),
  delete: (id: number) => api.delete(`/voyages/${id}`),
  getLocations: (id: number) => api.get(`/voyages/${id}/locations`),
  addLocation: (id: number, data: object) => api.post(`/voyages/${id}/locations`, data),
  deleteLocation: (locId: number) => api.delete(`/voyages/locations/${locId}`),
  getCatches: (id: number) => api.get(`/voyages/${id}/catches`),
  addCatch: (id: number, data: object) => api.post(`/voyages/${id}/catches`, data),
  deleteCatch: (catchId: number) => api.delete(`/voyages/catches/${catchId}`),
};

// ===== LOCATIONS =====
export const locationApi = {
  getAll: () => api.get('/locations'),
  create: (data: object) => api.post('/locations', data),
  update: (id: number, data: object) => api.put(`/locations/${id}`, data),
  delete: (id: number) => api.delete(`/locations/${id}`),
};

// ===== SPECIES =====
export const speciesApi = {
  getAll: () => api.get('/species'),
  create: (name: string) => api.post('/species', { name }),
  delete: (id: number) => api.delete(`/species/${id}`),
};

// ===== CAPTAINS =====
export const captainApi = {
  getAll: () => api.get('/captains'),
  create: (data: object) => api.post('/captains', data),
  delete: (id: number) => api.delete(`/captains/${id}`),
};

// ===== REPORTS =====
export const reportApi = {
  vesselSummary: () => api.get('/reports/vessel-summary'),
  topPollockVessel: () => api.get('/reports/top-pollock-vessel'),
  bestLocation: () => api.get('/reports/best-location'),
  topVessel: () => api.get('/reports/top-vessel'),
  bestLocationDate: () => api.get('/reports/best-location-date'),
  busiestDay: (locationId: number) => api.get(`/reports/busiest-day/${locationId}`),
  auditLog: () => api.get('/reports/audit-log'),
};
