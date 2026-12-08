const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cron = require('node-cron');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const User = require('./models/User');
const authRoutes = require('./routes/authRoutes');
const commodityRoutes = require('./routes/commodityRoutes');
const forecastRoutes = require('./routes/forecastRoutes');
const adminRoutes = require('./routes/adminRoutes');
const alertRoutes = require('./routes/alertRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const feedRoutes = require('./routes/feedRoutes');
const { evaluateAllActiveAlerts } = require('./services/alertEvaluator');
const { startLiveFeedScheduler } = require('./services/liveFeedService');
const adminRoutes = require('./routes/adminRoutes');

dotenv.config();
connectDB();

const app = express();
app.set('trust proxy', 1);

const envOrigins = [process.env.CLIENT_URL, process.env.CLIENT_ORIGIN]
  .filter(Boolean)
  .flatMap((val) => val.split(',').map((s) => s.trim()).filter(Boolean));

const allowedOrigins = [
  'https://market-watch-zeta-plum.vercel.app',
  'http://localhost:5173',
  ...envOrigins,
];

const corsOriginHandler = (origin, callback) => {
  if (!origin || allowedOrigins.includes(origin)) {
    return callback(null, true);
  }
  return callback(new Error('Not allowed by CORS'));
};

app.use(helmet());
app.use(
  cors({
    origin: corsOriginHandler,
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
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
app.use('/api/feeds', feedRoutes);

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

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: corsOriginHandler,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Not authorized, token missing'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('_id tokenVersion');
    if (!user) {
      return next(new Error('User no longer exists'));
    }

    const userVersion = Number(user.tokenVersion || 0);
    const tokenVersion = decoded.tokenVersion !== undefined ? Number(decoded.tokenVersion) : 0;
    if (tokenVersion !== userVersion) {
      return next(new Error('Session revoked'));
    }

    socket.userId = String(user._id);
    return next();
  } catch {
    return next(new Error('Not authorized, invalid token'));
  }
});

io.on('connection', (socket) => {
  socket.join('prices');
  if (socket.userId) {
    socket.join(`user:${socket.userId}`);
  }
});

app.set('io', io);

cron.schedule('*/15 * * * *', () => {
  evaluateAllActiveAlerts();
});

startLiveFeedScheduler(io);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => console.log(`Backend running on port ${PORT}`));

app.use('/api/admin', adminRoutes);
