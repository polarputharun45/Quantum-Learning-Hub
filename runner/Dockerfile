# syntax=docker/dockerfile:1
# Isolated Code Execution Runner for Quantum Learning Hub (CSE218)
# Deploy as a SEPARATE, PRIVATE container with NO access to DATABASE_URL, JWT_SECRET,
# SMTP credentials, or SUPABASE_SERVICE_ROLE_KEY.
#
# Recommended runtime flags:
#   --read-only --tmpfs /tmp:rw,noexec,nosuid,size=128m \
#   --cap-drop=ALL --security-opt=no-new-privileges:true \
#   --memory=512m --cpus=1.0 --pids-limit=64 --network=none (or internal-only ingress)

FROM node:24-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      python3 \
      python3-numpy \
      python3-scipy \
      python3-matplotlib \
      openjdk-21-jdk-headless \
      ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Create dedicated unprivileged user with no home directory write access
RUN groupadd -g 10001 runner && \
    useradd -u 10001 -g runner -M -s /usr/sbin/nologin runner

WORKDIR /app
COPY server.js ./server.js
RUN chown -R root:root /app && chmod -R 555 /app

ENV NODE_ENV=production \
    PORT=5050 \
    PYTHON_BIN=python3 \
    MAX_CONCURRENT_RUNS=2 \
    MAX_TIMEOUT_MS=6000 \
    MAX_OUTPUT_BYTES=32768 \
    MPLBACKEND=Agg \
    MPLCONFIGDIR=/tmp/mpl

USER 10001:10001

EXPOSE 5050

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5050) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
