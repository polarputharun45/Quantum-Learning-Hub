const multer = require('multer');
const path = require('node:path');
const crypto = require('node:crypto');
const {
  UPLOAD_DIR,
  STORAGE_DRIVER,
  MAX_FILE_SIZE_BYTES,
  MAX_FILES_PER_SUBMISSION,
  ALLOWED_MIME_TYPES,
  ALLOWED_EXTENSIONS,
} = require('../config');

const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.bin';
    const name = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${safeExt}`;
    cb(null, name);
  },
});

const storage = STORAGE_DRIVER === 'supabase' ? multer.memoryStorage() : diskStorage;

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(new Error('Only JPG, PNG, and PDF files are allowed.'));
  }
  cb(null, true);
}

const uploadSubmissionFiles = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES_PER_SUBMISSION,
  },
});

module.exports = { uploadSubmissionFiles };
