const nodemailer = require('nodemailer');

const isSmtpConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let cachedTransporter = null;

function getTransporter() {
  if (!isSmtpConfigured()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
}

async function sendMail({ to, subject, text, html }) {
  const transporter = getTransporter();
  if (!transporter) {
    if (process.env.NODE_ENV === 'production') {
      console.warn(`[MAILER] SMTP not configured; email "${subject}" suppressed in production`);
    } else {
      console.log(`[MAILER DEV FALLBACK] To: ${to} | Subject: ${subject}\n${text}`);
    }
    return { sent: false, fallback: true };
  }

  const from = process.env.SMTP_FROM || `MarketWatch <${process.env.SMTP_USER}>`;
  await transporter.sendMail({ from, to, subject, text, html });
  return { sent: true, fallback: false };
}

module.exports = { sendMail, isSmtpConfigured };
