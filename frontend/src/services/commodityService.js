import api from './api';

export const commodityService = {
  getAll: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v != null && v !== 'All')
    );
    const res = await api.get('/commodities', { params: cleanParams });
    return res.data;
  },
  getById: async (id, params = {}) => {
    const res = await api.get(`/commodities/${id}`, { params });
    return res.data;
  },
  remove: async (id) => {
    const res = await api.delete(`/commodities/${id}`);
    return res.data;
  },
};
