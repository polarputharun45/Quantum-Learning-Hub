const express = require('express');
const { getDb } = require('../db/connection');
const {
  getTokenVersion,
  initNewUserAuthState,
  markEmailVerified,
  bumpTokenVersion,
  issueEmailVerificationToken,
  consumeEmailVerificationByToken,
  consumeEmailVerificationByOtp,
  issuePasswordResetToken,
  consumePasswordResetByToken,
  consumePasswordResetByOtp,
} = require('../db/authStore');
const {
  hashPassword,
  verifyPassword,
  signToken,
  isValidEmail,
  isValidCollegeEmail,
  isValidStudentId,
  buildFacultyId,
  validateStrongPassword,
  sanitizeText,
  logAudit,
  logActivity,
} = require('../utils/security');
const { isSmtpConfigured, getMissingSmtpEnvVars, sendVerificationEmail, sendPasswordResetEmail } = require('../utils/mailer');
const { requireAuth, optionalAuth, loadUser } = require('../middleware/auth');
const config = require('../config');

const router = express.Router();

function setSessionCookie(res, token) {
  res.cookie('qlh_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.NODE_ENV === 'production',
    path: '/',
    maxAge: config.JWT_EXPIRES_SEC * 1000,
  });
}

function clearSessionCookie(res) {
  res.clearCookie('qlh_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.NODE_ENV === 'production',
    path: '/',
  });
}

function findUserByIdentifier(rawIdentifier) {
  const clean = String(rawIdentifier || '').trim();
  if (!clean) return null;
  const db = getDb();
  return db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.register_number, u.password_hash, u.is_active, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE LOWER(u.email) = LOWER(?) OR UPPER(u.register_number) = UPPER(?)`
    )
    .get(clean, clean);
}

async function handleStudentRegistration(req, res) {
  try {
    const rawStudentId = typeof req.body.student_id === 'string'
      ? req.body.student_id
      : typeof req.body.register_number === 'string'
      ? req.body.register_number
      : '';
    const email = sanitizeText(req.body.email || '', 160).toLowerCase();
    const password = String(req.body.password || '');
    const confirmPassword = req.body.confirm_password !== undefined ? String(req.body.confirm_password) : password;
    const department = sanitizeText(req.body.department || 'Computer Science & Engineering', 100);

    // Strictly validate 11-digit numeric ID with allowed prefix (no spaces/special chars)
    if (!isValidStudentId(rawStudentId)) {
      return res.status(400).json({
        error: 'Student ID must be exactly 11 digits starting with 9923, 9924, 9925, or 9926 (numbers only, no spaces or special characters).',
      });
    }

    // Student MUST manually enter a valid @klu.ac.in college email address
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid college email address ending with @klu.ac.in.' });
    }
    if (!isValidCollegeEmail(email)) {
      return res.status(400).json({
        error: 'Students must use a college email ending strictly with @klu.ac.in. Personal domains (Gmail, Yahoo, Outlook, etc.) are not allowed.',
      });
    }

    // Password strength + confirmation
    const pwCheck = validateStrongPassword(password);
    if (!pwCheck.valid) {
      return res.status(400).json({ error: pwCheck.error });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const suppliedName = sanitizeText(req.body.full_name || '', 120);
    const fullName = suppliedName.length >= 2 ? suppliedName : `Student ${rawStudentId.slice(-4)}`;

    const db = getDb();
    const dupId = db.prepare(`SELECT id FROM users WHERE UPPER(register_number) = UPPER(?)`).get(rawStudentId);
    if (dupId) {
      return res.status(409).json({ error: 'An account with this Student ID already exists.' });
    }
    const dupEmail = db.prepare(`SELECT id FROM users WHERE LOWER(email) = LOWER(?)`).get(email);
    if (dupEmail) {
      return res.status(409).json({ error: 'An account with this college email already exists.' });
    }

    // Role is ALWAYS enforced server-side as 'student'
    const studentRole = db.prepare(`SELECT id FROM roles WHERE name = 'student'`).get();
    const result = db
      .prepare(
        `INSERT INTO users (full_name, email, password_hash, role_id, register_number, department, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
      )
      .run(fullName, email, hashPassword(password), studentRole.id, rawStudentId, department);

    const userId = result.lastInsertRowid;

    // Auto-enroll in CSE218
    const course = db.prepare(`SELECT id FROM courses WHERE code = 'CSE218'`).get();
    if (course) {
      db.prepare(`INSERT OR IGNORE INTO enrollments (user_id, course_id, status) VALUES (?, ?, 'active')`).run(
        userId,
        course.id
      );
    }

    // Initialize unverified auth state & issue single-use expiring verification token + OTP
    initNewUserAuthState(userId);
    const { rawToken, otp } = issueEmailVerificationToken(userId, email);
    const verifyUrl = `${config.APP_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;
    const mailRes = await sendVerificationEmail({
      to: email,
      fullName,
      verifyUrl,
      otp,
      ttlMinutes: config.EMAIL_TOKEN_TTL_MIN,
    });

    const user = loadUser(userId);
    const token = signToken({ sub: user.id, role: user.role, tv: getTokenVersion(user.id) });
    setSessionCookie(res, token);
    logAudit(user.id, 'REGISTER_STUDENT', 'user', user.id, { role: 'student', smtp_sent: mailRes.sent }, req);
    logActivity(user.id, 'register', 'Joined Quantum Learning Hub (CSE218)');

    res.status(201).json({
      user,
      email_verification: {
        required: true,
        verified: false,
        smtp_configured: mailRes.configured,
        email_sent: mailRes.sent,
        message: mailRes.sent
          ? `Verification link and 6-digit OTP sent to ${email}. It expires in ${config.EMAIL_TOKEN_TTL_MIN} minutes.`
          : mailRes.configured
          ? 'Account created, but sending the verification email failed. Please try resending later.'
          : 'Account created, but email verification delivery is unavailable because SMTP is not configured on this server.',
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Student registration failed.' });
  }
}

// Separate Student registration endpoints (/register kept as strict student-only alias)
router.post('/register', handleStudentRegistration);
router.post('/register/student', handleStudentRegistration);

// Separate Faculty registration endpoint (accepts ANY valid email domain)
router.post('/register/faculty', async (req, res) => {
  try {
    const rawFacultyName = typeof req.body.faculty_name === 'string'
      ? req.body.faculty_name
      : typeof req.body.full_name === 'string'
      ? req.body.full_name
      : '';
    const email = sanitizeText(req.body.email || '', 160).toLowerCase();
    const password = String(req.body.password || '');
    const confirmPassword = req.body.confirm_password !== undefined ? String(req.body.confirm_password) : password;
    const department = sanitizeText(req.body.department || 'Computer Science & Engineering', 100);

    const idCheck = buildFacultyId(rawFacultyName);
    if (!idCheck.valid) {
      return res.status(400).json({ error: idCheck.error });
    }
    const facultyId = idCheck.facultyId;

    // Faculty may use institutional OR personal email addresses (any valid domain)
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid institutional or personal email address.' });
    }

    // Password strength + confirmation
    const pwCheck = validateStrongPassword(password);
    if (!pwCheck.valid) {
      return res.status(400).json({ error: pwCheck.error });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const db = getDb();
    const dupId = db.prepare(`SELECT id FROM users WHERE UPPER(register_number) = UPPER(?)`).get(facultyId);
    if (dupId) {
      return res.status(409).json({
        error: `Faculty ID ${facultyId} is already registered. Please add a middle initial or alphabetic suffix (letters only, max 15 letters total) to create a unique ID.`,
      });
    }
    const dupEmail = db.prepare(`SELECT id FROM users WHERE LOWER(email) = LOWER(?)`).get(email);
    if (dupEmail) {
      return res.status(409).json({ error: 'An account with this email address already exists.' });
    }

    // Role is ALWAYS enforced server-side as 'faculty'
    const facultyRole = db.prepare(`SELECT id FROM roles WHERE name = 'faculty'`).get();
    const cleanDisplayName = sanitizeText(rawFacultyName.replace(/\s+/g, ' '), 120);
    const result = db
      .prepare(
        `INSERT INTO users (full_name, email, password_hash, role_id, register_number, department, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
      )
      .run(cleanDisplayName, email, hashPassword(password), facultyRole.id, facultyId, department);

    const userId = result.lastInsertRowid;

    // Auto-enroll in CSE218 course context
    const course = db.prepare(`SELECT id FROM courses WHERE code = 'CSE218'`).get();
    if (course) {
      db.prepare(`INSERT OR IGNORE INTO enrollments (user_id, course_id, status) VALUES (?, ?, 'active')`).run(
        userId,
        course.id
      );
    }

    initNewUserAuthState(userId);
    const { rawToken, otp } = issueEmailVerificationToken(userId, email);
    const verifyUrl = `${config.APP_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;
    const mailRes = await sendVerificationEmail({
      to: email,
      fullName: cleanDisplayName,
      verifyUrl,
      otp,
      ttlMinutes: config.EMAIL_TOKEN_TTL_MIN,
    });

    const user = loadUser(userId);
    const token = signToken({ sub: user.id, role: user.role, tv: getTokenVersion(user.id) });
    setSessionCookie(res, token);
    logAudit(user.id, 'REGISTER_FACULTY', 'user', user.id, { role: 'faculty', faculty_id: facultyId, smtp_sent: mailRes.sent }, req);
    logActivity(user.id, 'register', `Faculty account registered (${facultyId})`);

    res.status(201).json({
      user,
      email_verification: {
        required: true,
        verified: false,
        smtp_configured: mailRes.configured,
        email_sent: mailRes.sent,
        message: mailRes.sent
          ? `Verification link and 6-digit OTP sent to ${email}. It expires in ${config.EMAIL_TOKEN_TTL_MIN} minutes.`
          : mailRes.configured
          ? 'Account created, but sending the verification email failed. Please try resending later.'
          : 'Account created, but email verification delivery is unavailable because SMTP is not configured on this server.',
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Faculty registration failed.' });
  }
});

// Email Verification (supports link token OR email/identifier + 6-digit OTP)
router.post('/verify-email', (req, res) => {
  try {
    const rawToken = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    const otp = typeof req.body.otp === 'string' ? req.body.otp.trim() : '';
    const rawIdentifier = String(req.body.email ?? req.body.identifier ?? '').trim();

    let result;
    if (rawToken) {
      result = consumeEmailVerificationByToken(rawToken);
    } else if (otp && rawIdentifier) {
      if (!/^\d{6}$/.test(otp)) {
        return res.status(400).json({ error: 'Invalid verification code.' });
      }
      const userRec = findUserByIdentifier(rawIdentifier);
      if (!userRec) {
        return res.status(400).json({ error: 'Invalid verification code.' });
      }
      result = consumeEmailVerificationByOtp(userRec.id, otp);
    } else {
      return res.status(400).json({ error: 'Provide either a verification token or your registered email and 6-digit OTP.' });
    }

    if (!result.ok) {
      return res.status(400).json({ error: result.reason });
    }

    markEmailVerified(result.userId);
    logAudit(result.userId, 'EMAIL_VERIFIED', 'user', result.userId, {}, req);
    res.json({ ok: true, verified: true, message: 'Email verified successfully.' });
  } catch {
    res.status(500).json({ error: 'Email verification failed.' });
  }
});

// Resend Email Verification (generic response for unauthenticated requests to prevent enumeration)
router.post('/resend-verification', optionalAuth, async (req, res) => {
  try {
    if (!isSmtpConfigured()) {
      return res.status(503).json({
        smtp_configured: false,
        email_sent: false,
        error: 'Email verification cannot be sent because SMTP is not configured on this server.',
      });
    }

    const identifier = req.user ? req.user.email : String(req.body.identifier ?? req.body.email ?? '').trim();
    if (!identifier) {
      return res.status(400).json({ error: 'Please enter your registered ID or email address.' });
    }

    const record = findUserByIdentifier(identifier);
    if (record && record.is_active) {
      const { rawToken, otp } = issueEmailVerificationToken(record.id, record.email);
      const verifyUrl = `${config.APP_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;
      await sendVerificationEmail({
        to: record.email,
        fullName: record.full_name,
        verifyUrl,
        otp,
        ttlMinutes: config.EMAIL_TOKEN_TTL_MIN,
      });
      logAudit(record.id, 'RESEND_EMAIL_VERIFICATION', 'user', record.id, {}, req);
    }

    res.json({
      ok: true,
      smtp_configured: true,
      message: 'If a matching account exists, a fresh verification link and OTP have been sent to its registered email.',
    });
  } catch {
    res.status(500).json({ error: 'Could not process verification request.' });
  }
});

// Forgot Password (always returns generic response — prevents email/ID enumeration; honest when SMTP missing)
router.post('/forgot-password', async (req, res) => {
  try {
    if (!isSmtpConfigured()) {
      return res.status(503).json({
        smtp_configured: false,
        email_sent: false,
        error: 'Password reset emails are unavailable because SMTP is not configured on this server.',
      });
    }

    const rawIdentifier = String(req.body.identifier ?? req.body.email ?? '').trim();
    if (!rawIdentifier) {
      return res.status(400).json({ error: 'Please enter your Student ID, Faculty ID, or registered email.' });
    }

    const record = findUserByIdentifier(rawIdentifier);
    if (record && record.is_active) {
      const { rawToken, otp } = issuePasswordResetToken(record.id, record.email);
      const resetUrl = `${config.APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
      await sendPasswordResetEmail({
        to: record.email,
        fullName: record.full_name,
        resetUrl,
        otp,
        ttlMinutes: config.RESET_TOKEN_TTL_MIN,
      });
      logAudit(record.id, 'PASSWORD_RESET_REQUESTED', 'user', record.id, {}, req);
    }

    // Generic response regardless of whether the account exists
    res.json({
      ok: true,
      smtp_configured: true,
      message: 'If a matching account exists, a password reset link and 6-digit OTP have been sent to the registered email.',
    });
  } catch {
    res.status(500).json({ error: 'Could not process password reset request.' });
  }
});

// Reset Password (requires valid unexpired single-use token OR identifier + 6-digit OTP)
router.post('/reset-password', (req, res) => {
  try {
    const rawToken = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    const otp = typeof req.body.otp === 'string' ? req.body.otp.trim() : '';
    const rawIdentifier = String(req.body.identifier ?? req.body.email ?? '').trim();
    const newPassword = String(req.body.new_password ?? req.body.password ?? '');
    const confirmPassword = req.body.confirm_password !== undefined ? String(req.body.confirm_password) : newPassword;

    const pwCheck = validateStrongPassword(newPassword);
    if (!pwCheck.valid) {
      return res.status(400).json({ error: pwCheck.error });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    let result;
    if (rawToken) {
      result = consumePasswordResetByToken(rawToken);
    } else if (otp && rawIdentifier) {
      if (!/^\d{6}$/.test(otp)) {
        return res.status(400).json({ error: 'Invalid or expired reset code.' });
      }
      const userRec = findUserByIdentifier(rawIdentifier);
      if (!userRec) {
        return res.status(400).json({ error: 'Invalid or expired reset code.' });
      }
      result = consumePasswordResetByOtp(userRec.id, otp);
    } else {
      return res.status(400).json({ error: 'Provide either a valid reset token or your registered ID/email and 6-digit OTP.' });
    }

    if (!result.ok) {
      return res.status(400).json({ error: result.reason });
    }

    const db = getDb();
    db.prepare(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`).run(
      hashPassword(newPassword),
      result.userId
    );

    // Invalidate ALL existing JWT cookie sessions immediately
    bumpTokenVersion(result.userId);
    clearSessionCookie(res);
    logAudit(result.userId, 'PASSWORD_RESET_COMPLETED', 'user', result.userId, {}, req);

    res.json({ ok: true, message: 'Password updated successfully. All previous sessions have been signed out. Please sign in with your new password.' });
  } catch {
    res.status(500).json({ error: 'Password reset failed.' });
  }
});

// Unified login supporting Student ID / college email, Faculty ID / email, and bootstrap accounts
router.post('/login', (req, res) => {
  try {
    const rawIdentifier = String(req.body.identifier ?? req.body.email ?? '').trim();
    const password = String(req.body.password || '');

    if (!rawIdentifier || !password) {
      return res.status(400).json({ error: 'ID/email and password are required.' });
    }

    const record = findUserByIdentifier(rawIdentifier);

    // Do NOT reveal whether the account exists or password is wrong
    if (!record || !record.is_active || !verifyPassword(password, record.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const db = getDb();
    db.prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`).run(record.id);
    const user = loadUser(record.id);
    const token = signToken({ sub: user.id, role: user.role, tv: getTokenVersion(user.id) });
    setSessionCookie(res, token);
    logAudit(user.id, 'LOGIN', 'user', user.id, { role: user.role }, req);

    res.json({ user });
  } catch {
    res.status(500).json({ error: 'Login failed.' });
  }
});

router.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.get('/smtp-status', (_req, res) => {
  const missing = getMissingSmtpEnvVars();
  res.json({
    smtp_configured: missing.length === 0,
    missing_env_vars: missing,
  });
});

router.patch('/preferences', requireAuth, (req, res) => {
  const theme = req.body.theme_preference;
  if (theme !== 'light' && theme !== 'dark') {
    return res.status(400).json({ error: 'theme_preference must be light or dark.' });
  }
  const db = getDb();
  db.prepare(`UPDATE users SET theme_preference = ?, updated_at = datetime('now') WHERE id = ?`).run(theme, req.user.id);
  res.json({ user: loadUser(req.user.id) });
});

module.exports = router;
