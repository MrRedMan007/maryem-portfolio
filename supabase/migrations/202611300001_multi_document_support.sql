-- ============================================================================
-- Portfolio Maryem — Migration 003 : Support multi-formats de documents
-- ============================================================================
-- Étend le stockage privé academic-projects et la contrainte public.projects.file_path
-- afin d'accepter les documents académiques courants (PDF, Word, Excel, CSV,
-- PowerPoint, OpenDocument, Texte/Markdown/RTF, Images PNG/JPG/WebP)
-- tout en conservant le chiffrement d'accès privé (RLS strict) et les chemins UUID.

-- 1. Mettre à jour la contrainte CHECK sur public.projects.file_path
ALTER TABLE public.projects
  DROP CONSTRAINT IF EXISTS projects_file_path_check;

ALTER TABLE public.projects
  ADD CONSTRAINT projects_file_path_check CHECK (
    file_path ~ '^projects/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx|doc|xlsx|xls|csv|pptx|ppt|odt|ods|odp|txt|md|rtf|png|jpg|jpeg|webp)$'
  );

-- 2. Mettre à jour les types MIME autorisés sur le bucket privé academic-projects
UPDATE storage.buckets
SET
  public = false,
  file_size_limit = 20971520, -- 20 Mo
  allowed_mime_types = ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-powerpoint',
    'application/vnd.oasis.opendocument.text',
    'application/vnd.oasis.opendocument.spreadsheet',
    'application/vnd.oasis.opendocument.presentation',
    'text/plain',
    'text/markdown',
    'application/rtf',
    'text/rtf',
    'image/png',
    'image/jpeg',
    'image/webp'
  ]
WHERE id = 'academic-projects';

-- 3. Mettre à jour les politiques RLS INSERT/UPDATE sur storage.objects pour academic-projects
DROP POLICY IF EXISTS "academic_projects_insert_admin" ON storage.objects;
CREATE POLICY "academic_projects_insert_admin"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'academic-projects'
    AND public.is_admin()
    AND name ~ '^projects/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx|doc|xlsx|xls|csv|pptx|ppt|odt|ods|odp|txt|md|rtf|png|jpg|jpeg|webp)$'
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
    AND name ~ '^projects/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx|doc|xlsx|xls|csv|pptx|ppt|odt|ods|odp|txt|md|rtf|png|jpg|jpeg|webp)$'
  );
