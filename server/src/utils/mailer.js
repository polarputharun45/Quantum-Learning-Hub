const nodemailer = require('nodemailer');
const config = require('../config');

function getMissingSmtpEnvVars() {
  const missing = [];
  if (!config.SMTP_HOST) missing.push('SMTP_HOST');
  if (!config.SMTP_PORT) missing.push('SMTP_PORT');
  const isLocal = config.SMTP_HOST === '127.0.0.1' || config.SMTP_HOST === 'localhost';
  if (!isLocal && !config.SMTP_USER) missing.push('SMTP_USER');
  if (!isLocal && !config.SMTP_PASS) missing.push('SMTP_PASS');
  if (!config.SMTP_FROM) missing.push('SMTP_FROM');
  return missing;
}

function isSmtpConfigured() {
  return getMissingSmtpEnvVars().length === 0;
}

function createTransporter() {
  const isLocal = config.SMTP_HOST === '127.0.0.1' || config.SMTP_HOST === 'localhost';
  const opts = {
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_SECURE,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  };
  if (config.SMTP_USER && config.SMTP_PASS) {
    opts.auth = { user: config.SMTP_USER, pass: config.SMTP_PASS };
  }
  if (isLocal) {
    opts.tls = { rejectUnauthorized: false };
    opts.ignoreTLS = !config.SMTP_SECURE;
  } else {
    // Enforce encrypted transport (TLS / STARTTLS) for Brevo & all remote SMTP servers
    opts.requireTLS = !config.SMTP_SECURE;
    opts.tls = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
  }
  return nodemailer.createTransport(opts);
}

function classifySmtpError(err) {
  const code = String(err?.code || '').toUpperCase();
  const respCode = Number(err?.responseCode || 0);

  if (code === 'EAUTH' || respCode === 535 || respCode === 534) {
    return { category: 'auth_failed', message: 'SMTP authentication failed. Verify SMTP_USER and SMTP_PASS (Brevo SMTP key).' };
  }
  if (code === 'ESOCKET' || code === 'ECONNECTION' || code === 'ENOTFOUND' || code === 'ETIMEDOUT' || code === 'ECONNREFUSED') {
    return { category: 'connection_failed', message: 'Could not connect to the SMTP server. Verify SMTP_HOST, SMTP_PORT, and network access.' };
  }
  if (code === 'EENVELOPE' || respCode === 550 || respCode === 553 || respCode === 554) {
    return { category: 'delivery_rejected', message: 'SMTP server rejected the sender or recipient address. Confirm SMTP_FROM is a verified Brevo sender.' };
  }
  if (code === 'ETLS' || /tls|ssl|certificate/i.test(String(err?.message || ''))) {
    return { category: 'tls_failed', message: 'Secure TLS/STARTTLS handshake failed with the SMTP server.' };
  }
  return { category: 'unknown_error', message: 'Failed to deliver email via configured SMTP server.' };
}

async function verifySmtpConnection() {
  const missing = getMissingSmtpEnvVars();
  if (missing.length > 0) {
    return {
      configured: false,
      connected: false,
      missing_env_vars: missing,
      error: `Missing required SMTP environment variables: ${missing.join(', ')}.`,
    };
  }
  try {
    const transporter = createTransporter();
    await transporter.verify();
    return { configured: true, connected: true, missing_env_vars: [] };
  } catch (err) {
    const classified = classifySmtpError(err);
    console.error(`[Mailer] SMTP verification failed (${classified.category}): ${classified.message}`);
    return { configured: true, connected: false, missing_env_vars: [], category: classified.category, error: classified.message };
  }
}

async function sendMail({ to, subject, text, html }) {
  const missing = getMissingSmtpEnvVars();
  if (missing.length > 0) {
    return {
      configured: false,
      sent: false,
      missing_env_vars: missing,
      error: `SMTP is not configured on this server. Missing: ${missing.join(', ')}.`,
    };
  }
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: config.SMTP_FROM,
      to,
      subject,
      text,
      html,
    });
    return { configured: true, sent: true };
  } catch (err) {
    const classified = classifySmtpError(err);
    // Log only sanitized category/message — NEVER credentials, OTPs, tokens, or recipient addresses
    console.error(`[Mailer] Email delivery failed (${classified.category}): ${classified.message}`);
    return { configured: true, sent: false, category: classified.category, error: classified.message };
  }
}

async function sendVerificationEmail({ to, fullName, verifyUrl, otp, ttlMinutes }) {
  const subject = 'Verify your email — Quantum Learning Hub (CSE218)';
  const text = [
    `Hello ${fullName || 'Learner'},`,
    '',
    'Please verify your email address for Quantum Learning Hub (CSE218).',
    '',
    `One-Time Verification Code (OTP): ${otp}`,
    `Verification Link: ${verifyUrl}`,
    '',
    `This link and code expire in ${ttlMinutes} minutes and can only be used once.`,
    'If you did not create this account, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#fffdf0;border:2px solid #facc15;border-radius:14px;color:#111827;">
      <h2 style="margin:0 0 8px;color:#111827;">Verify Your Email</h2>
      <p style="font-size:14px;color:#374151;margin:0 0 16px;">Hello ${escapeHtml(fullName || 'Learner')}, confirm your email address for <strong>Quantum Learning Hub (CSE218)</strong>.</p>
      <div style="background:#fef9c3;border:1px solid #eab308;border-radius:10px;padding:14px;text-align:center;margin-bottom:16px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#854d0e;">One-Time Code (OTP)</div>
        <div style="font-size:28px;font-weight:800;letter-spacing:6px;font-family:monospace;color:#111827;margin-top:4px;">${escapeHtml(otp)}</div>
      </div>
      <p style="text-align:center;margin:0 0 16px;">
        <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;background:#facc15;color:#111827;text-decoration:none;font-weight:700;padding:10px 22px;border-radius:10px;">Verify Email Address</a>
      </p>
      <p style="font-size:12px;color:#6b7280;margin:0;">Expires in ${ttlMinutes} minutes • Single use only. Ignore if you did not register.</p>
    </div>`;

  return sendMail({ to, subject, text, html });
}

async function sendPasswordResetEmail({ to, fullName, resetUrl, otp, ttlMinutes }) {
  const subject = 'Reset your password — Quantum Learning Hub (CSE218)';
  const text = [
    `Hello ${fullName || 'User'},`,
    '',
    'We received a request to reset your password for Quantum Learning Hub (CSE218).',
    '',
    `One-Time Reset Code (OTP): ${otp}`,
    `Password Reset Link: ${resetUrl}`,
    '',
    `This link and code expire in ${ttlMinutes} minutes and can only be used once.`,
    'If you did not request a password reset, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#fffdf0;border:2px solid #facc15;border-radius:14px;color:#111827;">
      <h2 style="margin:0 0 8px;color:#111827;">Password Reset Request</h2>
      <p style="font-size:14px;color:#374151;margin:0 0 16px;">Hello ${escapeHtml(fullName || 'User')}, use the code or button below to reset your password.</p>
      <div style="background:#fef9c3;border:1px solid #eab308;border-radius:10px;padding:14px;text-align:center;margin-bottom:16px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#854d0e;">One-Time Reset Code (OTP)</div>
        <div style="font-size:28px;font-weight:800;letter-spacing:6px;font-family:monospace;color:#111827;margin-top:4px;">${escapeHtml(otp)}</div>
      </div>
      <p style="text-align:center;margin:0 0 16px;">
        <a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#facc15;color:#111827;text-decoration:none;font-weight:700;padding:10px 22px;border-radius:10px;">Reset Password</a>
      </p>
      <p style="font-size:12px;color:#6b7280;margin:0;">Expires in ${ttlMinutes} minutes • Single use only. Ignore if you did not request this.</p>
    </div>`;

  return sendMail({ to, subject, text, html });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

module.exports = {
  isSmtpConfigured,
  getMissingSmtpEnvVars,
  verifySmtpConnection,
  classifySmtpError,
  sendVerificationEmail,
  sendPasswordResetEmail,
};
