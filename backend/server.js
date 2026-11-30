const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cron = require('node-cron');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const commodityRoutes = require('./routes/commodityRoutes');
const forecastRoutes = require('./routes/forecastRoutes');
const adminRoutes = require('./routes/adminRoutes');
const alertRoutes = require('./routes/alertRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const { evaluateAllActiveAlerts } = require('./services/alertEvaluator');

dotenv.config();
connectDB();

const app = express();

const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
app.use(helmet());
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '512kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'marketwatch-backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/commodities', commodityRoutes);
app.use('/api/forecasts', forecastRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/notifications', notificationRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error('Unhandled server error:', err);
  const status = err.status || err.statusCode || 500;
  const message = status >= 500 ? 'Internal server error' : err.message || 'Request failed';
  return res.status(status).json({ message });
});

cron.schedule('*/15 * * * *', () => {
  evaluateAllActiveAlerts();
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
