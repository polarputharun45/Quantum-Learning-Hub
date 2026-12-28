/**
 * Unified File Storage Adapter (Supabase Storage private bucket OR local disk fallback).
 *
 * Security invariants:
 * - Supabase service-role key is used ONLY server-side and NEVER returned or logged.
 * - Uploaded files are placed in a PRIVATE bucket and streamed only after Express
 *   authentication + RBAC verification (`isOwner || isStaff`).
 * - Object keys stored in `submission_files.stored_name` use prefix `sb:` for Supabase
 *   so legacy local filenames remain readable without altering database schema or deleting files.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const config = require('../config');

const SUPABASE_PREFIX = 'sb:';

function isSupabaseConfigured() {
  return Boolean(config.SUPABASE_URL && config.SUPABASE_SERVICE_ROLE_KEY && config.SUPABASE_STORAGE_BUCKET);
}

function getStorageDriver() {
  return config.STORAGE_DRIVER === 'supabase' ? 'supabase' : 'local';
}

function buildSafeFilename(originalName) {
  const ext = path.extname(originalName || '').toLowerCase();
  const safeExt = config.ALLOWED_EXTENSIONS.has(ext) ? ext : '.bin';
  return `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${safeExt}`;
}

function sanitizeObjectPath(rawPath) {
  const clean = String(rawPath || '').replace(/^\/+/, '');
  if (!clean || clean.includes('..') || clean.includes('\\')) {
    throw new Error('Invalid storage object path.');
  }
  return clean;
}

function encodeObjectPath(objectPath) {
  return sanitizeObjectPath(objectPath)
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function assertSupabaseReady() {
  if (!isSupabaseConfigured()) {
    const err = new Error('Supabase Storage is not configured. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_STORAGE_BUCKET.');
    err.status = 503;
    throw err;
  }
}

async function uploadToSupabase({ buffer, objectPath, mimeType }) {
  assertSupabaseReady();
  const url = `${config.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(config.SUPABASE_STORAGE_BUCKET)}/${encodeObjectPath(objectPath)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.SUPABASE_SERVICE_ROLE_KEY}`,
      apikey: config.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': mimeType || 'application/octet-stream',
      'x-upsert': 'false',
    },
    body: buffer,
  });
  if (!res.ok) {
    // Do NOT echo response headers, keys, or signed URLs in error messages.
    const err = new Error(`Failed to upload file to private storage (HTTP ${res.status}).`);
    err.status = 502;
    throw err;
  }
  return `${SUPABASE_PREFIX}${objectPath}`;
}

async function downloadFromSupabase(objectPath) {
  assertSupabaseReady();
  const url = `${config.SUPABASE_URL}/storage/v1/object/authenticated/${encodeURIComponent(config.SUPABASE_STORAGE_BUCKET)}/${encodeObjectPath(objectPath)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${config.SUPABASE_SERVICE_ROLE_KEY}`,
      apikey: config.SUPABASE_SERVICE_ROLE_KEY,
    },
  });
  if (res.status === 404) {
    return { notFound: true };
  }
  if (!res.ok) {
    const err = new Error(`Failed to retrieve file from private storage (HTTP ${res.status}).`);
    err.status = 502;
    throw err;
  }
  const ab = await res.arrayBuffer();
  return { notFound: false, buffer: Buffer.from(ab) };
}

async function deleteFromSupabase(objectPath) {
  if (!isSupabaseConfigured()) return;
  const url = `${config.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(config.SUPABASE_STORAGE_BUCKET)}/${encodeObjectPath(objectPath)}`;
  await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${config.SUPABASE_SERVICE_ROLE_KEY}`,
      apikey: config.SUPABASE_SERVICE_ROLE_KEY,
    },
  }).catch(() => {});
}

/**
 * Persist an uploaded multer file object according to STORAGE_DRIVER.
 * - For `supabase`: uploads `file.buffer` into `submissions/<userId>/<safeName>` inside private bucket.
 * - For `local`: `multer.diskStorage` already saved `file.filename` into `UPLOAD_DIR`.
 */
async function saveUploadedFile(file, { userId }) {
  if (getStorageDriver() === 'supabase') {
    const safeName = buildSafeFilename(file.originalname);
    const objectPath = `submissions/${Number(userId)}/${safeName}`;
    const storedName = await uploadToSupabase({
      buffer: file.buffer,
      objectPath,
      mimeType: file.mimetype,
    });
    return storedName;
  }
  return path.basename(file.filename);
}

/**
 * Read a stored submission file (`sb:<key>` from Supabase or legacy filename from local disk).
 */
async function readStoredFile(storedName) {
  const raw = String(storedName || '');
  if (raw.startsWith(SUPABASE_PREFIX)) {
    const objectPath = raw.slice(SUPABASE_PREFIX.length);
    const result = await downloadFromSupabase(objectPath);
    if (result.notFound) return { notFound: true };
    return { notFound: false, buffer: result.buffer };
  }

  const safePath = path.join(config.UPLOAD_DIR, path.basename(raw));
  if (!fs.existsSync(safePath)) return { notFound: true };
  return { notFound: false, stream: fs.createReadStream(safePath) };
}

async function cleanupStoredFile(storedName) {
  const raw = String(storedName || '');
  if (!raw) return;
  if (raw.startsWith(SUPABASE_PREFIX)) {
    await deleteFromSupabase(raw.slice(SUPABASE_PREFIX.length));
    return;
  }
  try {
    fs.rmSync(path.join(config.UPLOAD_DIR, path.basename(raw)), { force: true });
  } catch {
    // Ignore cleanup errors
  }
}

module.exports = {
  SUPABASE_PREFIX,
  isSupabaseConfigured,
  getStorageDriver,
  saveUploadedFile,
  readStoredFile,
  cleanupStoredFile,
  buildSafeFilename,
};
