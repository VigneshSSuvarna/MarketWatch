import api from './api';

export const adminService = {
  getOverview: () => api.get('/admin/overview').then((res) => res.data),
  getUsers: (params = {}) => api.get('/admin/users', { params }).then((res) => res.data),
  syncLiveFeed: () => api.post('/feeds/sync').then((res) => res.data),
  importCsv: (formData, { retrain = false } = {}) =>
    api
      .post('/admin/import-csv', formData, {
        params: retrain ? { retrain: 'true' } : {},
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data),
};