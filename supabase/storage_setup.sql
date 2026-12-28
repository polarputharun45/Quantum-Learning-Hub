-- Quantum Learning Hub — Private Supabase Storage Bucket Setup
-- Run manually in Supabase Dashboard -> SQL Editor when ready to enable file uploads.
--
-- Security model:
-- - `public = false` ensures NO unauthenticated or public URLs work.
-- - No permissive RLS policies are created for `anon` or `authenticated`.
-- - All uploads and downloads go through the Node.js backend using SUPABASE_SERVICE_ROLE_KEY
--   AFTER Express verifies the HttpOnly JWT cookie and RBAC (`isOwner || isStaff`).

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'submission-files',
  'submission-files',
  false,
  10485760, -- 10 MB per file
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Explicitly ensure direct client access to this bucket is denied.
-- (Supabase service_role bypasses RLS strictly on the backend server.)
DROP POLICY IF EXISTS "qlh_deny_public_submission_files" ON storage.objects;
CREATE POLICY "qlh_deny_public_submission_files"
  ON storage.objects
  FOR ALL
  TO anon, authenticated
  USING (bucket_id <> 'submission-files')
  WITH CHECK (bucket_id <> 'submission-files');
