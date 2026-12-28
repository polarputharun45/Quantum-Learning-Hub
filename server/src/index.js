const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('node:path');
const fs = require('node:fs');

const config = require('./config');
const { seed } = require('./db/seed');

const authRoutes = require('./routes/auth');
const syllabusRoutes = require('./routes/syllabus');
const practiceRoutes = require('./routes/practice');
const gamesRoutes = require('./routes/games');
const submissionsRoutes = require('./routes/submissions');
const evaluationsRoutes = require('./routes/evaluations');
const analyticsRoutes = require('./routes/analytics');
const adminRoutes = require('./routes/admin');
const { router: platformRoutes } = require('./routes/platform');

// Ensure schema + official CSE218 syllabus are initialized on boot
seed();

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false, // Allows YouTube iframe embeds & KaTeX fonts cleanly
    crossOriginEmbedderPolicy: false,
  })
);
app.use(
  cors({
    origin: (origin, cb) => {
      const allowed = new Set([
        config.CLIENT_ORIGIN,
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:4000',
        'http://127.0.0.1:4000',
      ]);
      if (!origin || allowed.has(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Rate limiting on auth & code execution endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 80,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});
const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many verification or reset attempts. Please wait 15 minutes and try again.' },
});
const codeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Execution rate limit exceeded. Please wait before running again.' },
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Quantum Learning Hub (CSE218)', timestamp: new Date().toISOString() });
});

app.use('/api/auth/verify-email', verificationLimiter);
app.use('/api/auth/resend-verification', verificationLimiter);
app.use('/api/auth/forgot-password', verificationLimiter);
app.use('/api/auth/reset-password', verificationLimiter);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/syllabus', syllabusRoutes);
app.use('/api/practice', practiceRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/submissions/code', codeLimiter);
app.use('/api/submissions', submissionsRoutes);
app.use('/api/evaluations', evaluationsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/platform', platformRoutes);

// Serve built frontend in production / unified mode
if (fs.existsSync(config.CLIENT_DIST)) {
  app.use(express.static(config.CLIENT_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(config.CLIENT_DIST, 'index.html'));
  });
}

// Error handler
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error.' });
});

app.listen(config.PORT, () => {
  console.log(`Quantum Learning Hub API running at http://localhost:${config.PORT}`);
});
