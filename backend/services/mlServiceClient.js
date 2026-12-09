const axios = require('axios');

const ML_BASE_URL = (process.env.ML_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2000;

const mlClient = axios.create({
  baseURL: ML_BASE_URL,
  timeout: 45000,
});

const TRANSIENT_CODES = new Set([
  'ECONNABORTED',
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENETUNREACH',
  'EHOSTUNREACH',
  'EAI_AGAIN',
]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isTransientError = (err) => {
  const status = err?.response?.status;
  const code = err?.code || err?.cause?.code || '';
  return [502, 503, 504].includes(status) || TRANSIENT_CODES.has(code);
};

const fetchPrediction = async ({ commodity, market, horizon = 7, history = [] }) => {
  const payload = {
    commodity,
    market: market || null,
    horizon: Number(horizon) || 7,
    history,
  };

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await mlClient.post('/predict', payload);
      return response.data;
    } catch (err) {
      const isLastAttempt = attempt === MAX_ATTEMPTS - 1;
      if (!isTransientError(err) || isLastAttempt) {
        throw err;
      }
      await sleep(RETRY_DELAY_MS * (attempt + 1));
    }
  }
};

module.exports = { fetchPrediction };