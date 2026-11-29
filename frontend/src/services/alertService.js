import api from './api';

export const alertService = {
  getAll: () => api.get('/alerts').then((res) => res.data),
  create: (payload) => api.post('/alerts', payload).then((res) => res.data),
  update: (id, payload) => api.patch(`/alerts/${id}`, payload).then((res) => res.data),
  remove: (id) => api.delete(`/alerts/${id}`).then((res) => res.data),
};