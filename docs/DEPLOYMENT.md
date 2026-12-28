# Quantum Learning Hub (CSE218) — Production Deployment Guide

Architecture: **Vercel (React/Vite SPA)** → **Render (Node.js 24 Docker API)** → **Supabase PostgreSQL (strict TLS)** + **Supabase Storage (private bucket)** + **Brevo SMTP** + **Separate Isolated Code Runner** (optional, disabled by default).

> Do NOT commit `.env`, database files, certificates (`prod-ca-2021.crt`), or API keys.

---

## 1. Render Backend Setup

1. Create a **Docker Web Service** from `render.yaml` (or point Render to `Dockerfile` with Docker context `.`).
2. Health check path: `/api/health`.
3. Configure these environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `DB_ENGINE=postgres`
   - `DATABASE_URL` — Supabase Session Pooler connection string (rotate password if previously shared!)
   - `PG_SSL=true`
   - `PG_SSL_REJECT_UNAUTHORIZED=true`
   - `PG_SSL_CA` — full PEM contents of `prod-ca-2021.crt` (newlines allowed as literal `\n`; do **not** use `PG_SSL_CA_PATH`)
   - `PG_POOL_MAX=10`
   - `JWT_SECRET` — strong random secret (64+ characters)
   - `CLIENT_ORIGIN` — production Vercel URL (comma-separated if multiple domains, e.g. `https://your-app.vercel.app`)
   - `APP_URL` — production frontend HTTPS URL used in email verification & password-reset links
   - `COOKIE_SAME_SITE=lax` (use with Vercel `/api` rewrite proxy; switch to `none` **only** if calling Render directly cross-origin over HTTPS)
   - `STORAGE_DRIVER=supabase`
   - `SUPABASE_URL` — `https://<project-ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` — backend-only secret (never expose to Vercel!)
   - `SUPABASE_STORAGE_BUCKET=submission-files`
   - `CODE_EXECUTION_MODE=disabled` (keep `disabled` until the isolated runner service is deployed!)
   - `SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORT=587`, `SMTP_SECURE=false`
   - `SMTP_USER`, `SMTP_PASS` (Brevo SMTP key), `SMTP_FROM` (verified Brevo sender email)
   - `EMAIL_TOKEN_TTL_MIN=15`, `RESET_TOKEN_TTL_MIN=15`

*(Optional when runner is deployed: `CODE_EXECUTION_MODE=remote`, `CODE_RUNNER_URL`, `CODE_RUNNER_TOKEN`.)*

---

## 2. Vercel Frontend Setup

1. Import the GitHub repository into Vercel; root `vercel.json` handles build (`npm --prefix client ci && npm --prefix client run build`), output (`client/dist`), security headers, and SPA refresh fallback.
2. **Recommended First-Party Cookie Architecture (avoids third-party cookie blocking):**
   Add a rewrite **before** the SPA fallback in `vercel.json` once your Render URL exists:
   ```json
   { "source": "/api/:path*", "destination": "https://<your-render-service>.onrender.com/api/:path*" }
   ```
   Keep `VITE_API_BASE_URL=/api` and backend `COOKIE_SAME_SITE=lax`.
3. **Alternative Direct Cross-Origin Setup:**
   Set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api` in Vercel, and set `COOKIE_SAME_SITE=none` on Render (HTTPS required; may be affected by strict third-party cookie blockers in Safari/Firefox).
4. **Never** put database URLs, JWT secrets, SMTP credentials, or `SUPABASE_SERVICE_ROLE_KEY` into Vercel environment variables.

---

## 3. Supabase Private Storage Setup

1. Run `supabase/storage_setup.sql` in **Supabase Dashboard → SQL Editor**.
2. Confirm the bucket `submission-files` exists with `public = false`.
3. All uploads and previews flow through `/api/submissions/handwritten` and `/api/submissions/files/:fileId` behind Express authentication + RBAC (`isOwner || isStaff`).

---

## 4. Isolated Code Runner Service (`runner/`)

Untrusted student Python/Java code is **never** executed inside the main Render backend container (`Dockerfile` has no Python/JDK and defaults to `CODE_EXECUTION_MODE=disabled`).

To enable Code Arena / SciPy Lab execution safely in production:
1. Deploy `runner/Dockerfile` as a **separate, isolated container** with:
   - **No** database, JWT, SMTP, or Supabase secrets.
   - `RUNNER_TOKEN` (≥ 32 random bytes, matching Render's `CODE_RUNNER_TOKEN`).
   - Orchestrator flags: read-only rootfs, size-limited `tmpfs /tmp`, `--cap-drop=ALL`, `no-new-privileges`, CPU/memory/PID limits (`--cpus=1 --memory=512m --pids-limit=64`), and egress firewall / `--network=none` where supported.
2. Note: Render's managed Docker services do not expose full `seccomp`/`--network=none` sandbox controls; for public multi-tenant execution, consider Fly Machines, Firecracker/gVisor-backed containers, or a dedicated Judge0/sandboxed host.
3. Only after the runner is verified, set `CODE_EXECUTION_MODE=remote`, `CODE_RUNNER_URL`, and `CODE_RUNNER_TOKEN` on Render.
