import api from './api';

export const authService = {
  register: (payload) => api.post('/auth/register', payload).then((res) => res.data),
  login: (payload) => api.post('/auth/login', payload).then((res) => res.data),
  getMe: () => api.get('/auth/me').then((res) => res.data),
  hideCommodity: (commodityId) =>
    api.post('/auth/hidden-commodities', { commodityId }).then((res) => res.data),
  restoreCommodity: (commodityId) =>
    api.delete(`/auth/hidden-commodities/${commodityId}`).then((res) => res.data),
};
