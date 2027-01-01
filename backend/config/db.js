const dns = require('dns');
const mongoose = require('mongoose');

const configureSrvDns = (uri = '') => {
  if (!uri.startsWith('mongodb+srv://')) return;
  const rawServers = process.env.MONGODB_DNS_SERVERS || '';
  const servers = rawServers
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (!servers.length) return;

  try {
    if (typeof dns.setServers === 'function') {
      dns.setServers(servers);
    }
  } catch {
    // Fall back to system DNS resolver if overriding servers is restricted
  }
};


const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }

    configureSrvDns(uri);

    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;