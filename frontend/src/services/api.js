import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rn_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('rn_token');
      localStorage.removeItem('rn_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login:      (data) => api.post('/auth/login', data),
  getMe:      ()     => api.get('/auth/me'),
};

export const bookingAPI = {
  create:         ()                         => api.post('/bookings'),
  createMultiple: (inventoryIds, slotNumber) => api.post('/bookings/multiple', { inventoryIds, slotNumber }),
  getMine:        ()                         => api.get('/bookings/mine'),
  getAll:         (params)                   => api.get('/bookings', { params }),
  updateStatus:   (id, data)                 => api.patch(`/bookings/${id}/status`, data),
  getStats:       ()                         => api.get('/bookings/stats'),
  getSlotOptions: ()                         => api.get('/bookings/slots'),
};

export const inventoryAPI = {
  getCurrent: ()         => api.get('/inventory/current'),
  getAll:     (params)   => api.get('/inventory', { params }),
  create:     (data)     => api.post('/inventory', data),
  update:     (id, data) => api.patch(`/inventory/${id}`, data),
  delete:     (id)       => api.delete(`/inventory/${id}`),
};

export const userAPI = {
  getAll:       (params) => api.get('/users', { params }),
  toggleStatus: (id)     => api.patch(`/users/${id}/status`),
  updateMe:     (data)   => api.patch('/users/me', data),
  createUser:   (data)   => api.post('/auth/create-user', data),
};

export default api;
