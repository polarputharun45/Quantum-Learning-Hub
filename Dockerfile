# syntax=docker/dockerfile:1
# Production Dockerfile for Quantum Learning Hub Backend (Render Web Service)
# Uses Node.js 24 LTS (matches local development runtime v24.19.0)
# IMPORTANT: Does NOT install Python/JDK or execute untrusted student code in this container.

FROM node:24-slim AS base

# Security & runtime defaults
ENV NODE_ENV=production \
    PORT=4000 \
    CODE_EXECUTION_MODE=disabled \
    DB_ENGINE=postgres \
    PG_SSL=true \
    PG_SSL_REJECT_UNAUTHORIZED=true

WORKDIR /app/server

# Install production dependencies reproducibly before copying source code
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy only backend source code (never .env, DBs, backups, certs, uploads, or client)
COPY server/src ./src

# Prepare empty writable directories owned by non-root `node` user (UID/GID 1000)
# Note: in production, persistent uploads use Supabase Storage (STORAGE_DRIVER=supabase)
# and data uses Supabase PostgreSQL (DB_ENGINE=postgres).
RUN mkdir -p /app/server/data /app/server/uploads && \
    chown -R node:node /app

USER node

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Use exec form so SIGTERM is delivered directly to Node.js for graceful shutdown
CMD ["node", "src/index.js"]
