const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('node:path');
const fs = require('node:fs');

const config = require('./config');
const { isPostgres, ping, closeDb } = require('./db/connection');
const { wrapRouter } = require('./utils/expressAsync');

const authRoutes = require('./routes/auth');
const syllabusRoutes = require('./routes/syllabus');
const practiceRoutes = require('./routes/practice');
const gamesRoutes = require('./routes/games');
const submissionsRoutes = require('./routes/submissions');
const evaluationsRoutes = require('./routes/evaluations');
const analyticsRoutes = require('./routes/analytics');
const adminRoutes = require('./routes/admin');
const { router: platformRoutes } = require('./routes/platform');

const app = express();

if (config.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    contentSecurityPolicy: false,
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

app.get('/api/health', async (_req, res) => {
  try {
    const dbOk = await ping();
    res.json({
      status: dbOk ? 'ok' : 'degraded',
      service: 'Quantum Learning Hub (CSE218)',
      db_engine: isPostgres() ? 'postgres' : 'sqlite',
      db_ok: dbOk,
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'error',
      service: 'Quantum Learning Hub (CSE218)',
      db_engine: isPostgres() ? 'postgres' : 'sqlite',
      db_ok: false,
      timestamp: new Date().toISOString(),
    });
  }
});

app.use('/api/auth/verify-email', verificationLimiter);
app.use('/api/auth/resend-verification', verificationLimiter);
app.use('/api/auth/forgot-password', verificationLimiter);
app.use('/api/auth/reset-password', verificationLimiter);
app.use('/api/auth', authLimiter, wrapRouter(authRoutes));
app.use('/api/syllabus', wrapRouter(syllabusRoutes));
app.use('/api/practice', wrapRouter(practiceRoutes));
app.use('/api/games', wrapRouter(gamesRoutes));
app.use('/api/submissions/code', codeLimiter);
app.use('/api/submissions', wrapRouter(submissionsRoutes));
app.use('/api/evaluations', wrapRouter(evaluationsRoutes));
app.use('/api/analytics', wrapRouter(analyticsRoutes));
app.use('/api/admin', wrapRouter(adminRoutes));
app.use('/api/platform', wrapRouter(platformRoutes));

if (fs.existsSync(config.CLIENT_DIST)) {
  app.use(express.static(config.CLIENT_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(config.CLIENT_DIST, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err?.message || err);
  res.status(err?.status || 500).json({ error: err?.message || 'Internal server error.' });
});

async function bootstrap() {
  if (isPostgres()) {
    await ping();
    console.log('Connected to Supabase PostgreSQL (strict TLS enabled). Skipping SQLite seed.');
  } else {
    const { seed } = require('./db/seed');
    seed();
  }

  const server = app.listen(config.PORT, () => {
    console.log(`Quantum Learning Hub API running at http://localhost:${config.PORT} [${isPostgres() ? 'postgres' : 'sqlite'}]`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await closeDb().catch(() => {});
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Error]', err?.message || err);
  process.exit(1);
});
