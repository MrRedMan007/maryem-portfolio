-- ============================================================================
-- Maryem Portfolio — Migration 002 : Buckets privés Supabase Storage et RLS
-- ============================================================================
-- Bucket principal : academic-projects (PDF uniquement, 20 Mo max, privé)
-- Bucket secondaire : profile-avatars (images uniquement, 5 Mo max, privé)
-- Les expressions régulières de chemin correspondent exactement aux fonctions
-- buildPdfStoragePath() et buildAvatarStoragePath() du frontend.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'academic-projects',
  'academic-projects',
  false,
  20971520, -- 20 Mo (aligné avec public.projects.file_size et VITE_MAX_PDF_SIZE_MB)
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'profile-avatars',
  'profile-avatars',
  false,
  5242880, -- 5 Mo
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ----------------------------------------------------------------------------
-- Politiques RLS sur storage.objects pour academic-projects
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "academic_projects_select_authorized" ON storage.objects;
CREATE POLICY "academic_projects_select_authorized"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'academic-projects'
    AND public.is_authorized_user()
  );

DROP POLICY IF EXISTS "academic_projects_insert_admin" ON storage.objects;
CREATE POLICY "academic_projects_insert_admin"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'academic-projects'
    AND public.is_admin()
    AND name ~ '^projects/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$'
  );

DROP POLICY IF EXISTS "academic_projects_update_admin" ON storage.objects;
CREATE POLICY "academic_projects_update_admin"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'academic-projects'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'academic-projects'
    AND public.is_admin()
    AND name ~ '^projects/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$'
  );

DROP POLICY IF EXISTS "academic_projects_delete_admin" ON storage.objects;
CREATE POLICY "academic_projects_delete_admin"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'academic-projects'
    AND public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- Politiques RLS sur storage.objects pour profile-avatars
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profile_avatars_select_authorized" ON storage.objects;
CREATE POLICY "profile_avatars_select_authorized"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'profile-avatars'
    AND public.is_authorized_user()
  );

DROP POLICY IF EXISTS "profile_avatars_insert_admin" ON storage.objects;
CREATE POLICY "profile_avatars_insert_admin"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'profile-avatars'
    AND public.is_admin()
    AND name ~ '^avatars/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
  );

DROP POLICY IF EXISTS "profile_avatars_update_admin" ON storage.objects;
CREATE POLICY "profile_avatars_update_admin"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'profile-avatars'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'profile-avatars'
    AND public.is_admin()
    AND name ~ '^avatars/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
  );

DROP POLICY IF EXISTS "profile_avatars_delete_admin" ON storage.objects;
CREATE POLICY "profile_avatars_delete_admin"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'profile-avatars'
    AND public.is_admin()
  );
