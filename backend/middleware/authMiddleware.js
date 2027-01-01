const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, token missing' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

    const user = await User.findById(decoded.id).select(
      '-password -passwordResetToken -passwordResetExpires'
    );
    if (!user) {
      return res.status(401).json({ message: 'User no longer exists' });
    }

    const userVersion = Number(user.tokenVersion || 0);
    const tokenVersion = decoded.tokenVersion !== undefined ? Number(decoded.tokenVersion) : 0;
    if (tokenVersion !== userVersion) {
      return res.status(401).json({ message: 'Session revoked, please sign in again' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized, invalid token' });
  }
};

module.exports = authMiddleware;
