const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

dotenv.config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('FATAL: JWT_SECRET must be set and at least 32 characters long.');
  process.exit(1);
}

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

connectDB();

const app = express();
app.set('trust proxy', 1);

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/+$/, '');

const envOrigins = [
  process.env.CLIENT_URL,
  process.env.CLIENT_ORIGIN,
  process.env.CORS_ORIGINS,
  process.env.ALLOWED_ORIGINS,
]
  .filter(Boolean)
  .flatMap((val) => val.split(',').map(normalizeOrigin).filter(Boolean));

const allowedOrigins = new Set([
  'https://market-watch-zeta-plum.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...envOrigins,
]);

let vercelPreviewRegex = null;
const previewPattern =
  process.env.VERCEL_PREVIEW_REGEX ||
  '^https://market-watch-zeta-plum-[a-z0-9-]+\\.vercel\\.app$';
if (previewPattern) {
  try {
    vercelPreviewRegex = new RegExp(previewPattern);
  } catch (err) {
    console.warn('Invalid VERCEL_PREVIEW_REGEX ignored:', err.message);
  }
}

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  return allowedOrigins.has(normalized) || Boolean(vercelPreviewRegex?.test(normalized));
};

const corsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  allowedHeaders: ['Content-Type', 'Authorization'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
  optionsSuccessStatus: 204,
};

app.use(helmet());
app.use(cors(corsOptions));
app.options('/{*path}', cors(corsOptions));

app.use(express.json({ limit: '512kb' }));

const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again later.' },
});

app.use('/api', generalApiLimiter);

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
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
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

    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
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