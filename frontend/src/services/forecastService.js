import api from './api';

export const forecastService = {
  getForecast: async (commodityId, { market = '', horizon = 7 } = {}) => {
    if (!commodityId || commodityId === 'undefined') {
      throw new Error('Missing commodity ID');
    }
    const params = { horizon };
    if (market) params.market = market;
    const res = await api.get(`/forecasts/${commodityId}`, { params });
    return res.data;
  },
};