const axios = require('axios');

const ML_BASE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

const mlClient = axios.create({
  baseURL: ML_BASE_URL,
  timeout: 15000,
});

const fetchPrediction = async ({ commodity, market, horizon = 7, history = [] }) => {
  const response = await mlClient.post('/predict', {
    commodity,
    market: market || null,
    horizon: Number(horizon) || 7,
    history,
  });
  return response.data;
};

module.exports = { fetchPrediction };