const axios = require('axios');

const ML_BASE_URL = (process.env.ML_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');

const mlClient = axios.create({
  baseURL: ML_BASE_URL,
  timeout: 25000,
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchPrediction = async ({ commodity, market, horizon = 7, history = [] }) => {
  const payload = {
    commodity,
    market: market || null,
    horizon: Number(horizon) || 7,
    history,
  };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await mlClient.post('/predict', payload);
      return response.data;
    } catch (err) {
      const status = err.response?.status;
      const isTransient =
        status === 502 || status === 503 || status === 504 || err.code === 'ECONNABORTED';
      if (!isTransient || attempt === 1) {
        throw err;
      }
      await sleep(1500);
    }
  }
};

module.exports = { fetchPrediction };