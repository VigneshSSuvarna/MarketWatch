import api from './api';

export const notificationService = {
  getAll: (params = {}) => api.get('/notifications', { params }).then((res) => res.data),
  getUnreadCount: () => api.get('/notifications/unread-count').then((res) => res.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((res) => res.data),
  markAllRead: () => api.patch('/notifications/read-all').then((res) => res.data),
  remove: (id) => api.delete(`/notifications/${id}`).then((res) => res.data),
};
