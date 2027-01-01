const express = require('express');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const { importPriceCsv } = require('../controllers/adminController');
const { getAdminOverview, getAdminUsers } = require('../controllers/adminOverviewController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
  fileFilter: (_req, file, cb) => {
    const isCsv =
      file.originalname.toLowerCase().endsWith('.csv') ||
      ['text/csv', 'application/csv', 'application/vnd.ms-excel'].includes(file.mimetype);
    if (!isCsv) {
      return cb(new Error('Only .csv files are allowed'));
    }
    cb(null, true);
  },
});

const handleCsvUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || 'Invalid file upload' });
    }
    next();
  });
};

const csvImportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many CSV import requests. Please try again in 15 minutes.' },
});

router.get('/overview', authMiddleware, adminMiddleware, getAdminOverview);
router.get('/users', authMiddleware, adminMiddleware, getAdminUsers);
router.post('/import-csv', authMiddleware, adminMiddleware, csvImportLimiter, handleCsvUpload, importPriceCsv);

module.exports = router;