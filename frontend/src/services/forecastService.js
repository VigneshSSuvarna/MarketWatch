    import api from './api';

export const forecastService = {
  getForecast: async (commodityId, { market = '', horizon = 7 } = {}) => {
    const params = { horizon };
    if (market) params.market = market;
    const res = await api.get(`/forecasts/${commodityId}`, { params });
    return res.data;
  },
};