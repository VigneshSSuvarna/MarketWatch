import api from './api';

export const profileService = {
  updateProfile: (payload) => api.patch('/auth/profile', payload).then((res) => res.data),
  updatePreferences: (payload) => api.patch('/auth/preferences', payload).then((res) => res.data),
  changePassword: (payload) => api.post('/auth/change-password', payload).then((res) => res.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((res) => res.data),
  resetPassword: (payload) => api.post('/auth/reset-password', payload).then((res) => res.data),
  logoutAll: () => api.post('/auth/logout-all').then((res) => res.data),
  deleteAccount: (password) =>
    api.delete('/auth/account', { data: { password } }).then((res) => res.data),
  exportData: () => api.get('/auth/export', { responseType: 'blob' }).then((res) => res.data),
  getStats: () => api.get('/auth/stats').then((res) => res.data),
};
