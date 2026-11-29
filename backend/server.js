const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const commodityRoutes = require('./routes/commodityRoutes');
const forecastRoutes = require('./routes/forecastRoutes');
const adminRoutes = require('./routes/adminRoutes');
const alertRoutes = require('./routes/alertRoutes');

dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'marketwatch-backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/commodities', commodityRoutes);
app.use('/api/forecasts', forecastRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/alerts', alertRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));