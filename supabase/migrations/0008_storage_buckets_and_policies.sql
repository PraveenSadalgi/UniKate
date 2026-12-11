-- ============================================================================
-- Migration 0008: Supabase Storage Buckets & Object Security Policies
-- ============================================================================

-- Private buckets (never publicly accessible)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('academic-documents', 'academic-documents', false, 26214400, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  ('resumes', 'resumes', false, 15728640, ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('learning-inputs', 'learning-inputs', false, 31457280, ARRAY['application/pdf']),
  ('learning-videos', 'learning-videos', false, 262144000, ARRAY['video/mp4']),
  ('learning-thumbnails', 'learning-thumbnails', false, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('learning-subtitles', 'learning-subtitles', false, 2097152, ARRAY['text/vtt', 'application/x-subrip', 'text/plain'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public-read asset buckets (profile avatars and company logos only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('profile-images', 'profile-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('company-logos', 'company-logos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Helper expression convention:
-- User-scoped buckets store objects at: <user_uuid>/<resource_id>/<filename>
-- Company-logo bucket stores objects at: <company_uuid>/<filename>

-- Private student vault & learning buckets: owner-only direct access;
-- recruiters receive short-lived signed URLs via authorized server endpoints.
-- Wrapped in an insufficient_privilege handler so hosted Supabase SQL Editor
-- projects where supabase_storage_admin owns storage.objects still continue
-- through migrations 0009-0011 without aborting.
DO $storage_policies$
BEGIN
  DROP POLICY IF EXISTS "private_student_objects_select" ON storage.objects;
  CREATE POLICY "private_student_objects_select" ON storage.objects
    FOR SELECT TO authenticated
    USING (
      bucket_id IN (
        'academic-documents',
        'resumes',
        'learning-inputs',
        'learning-videos',
        'learning-thumbnails',
        'learning-subtitles'
      )
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "private_student_objects_insert" ON storage.objects;
  CREATE POLICY "private_student_objects_insert" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id IN ('academic-documents', 'resumes', 'learning-inputs')
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "private_student_objects_update" ON storage.objects;
  CREATE POLICY "private_student_objects_update" ON storage.objects
    FOR UPDATE TO authenticated
    USING (
      bucket_id IN ('academic-documents', 'resumes', 'learning-inputs')
      AND (storage.foldername(name))[1] = auth.uid()::text
    )
    WITH CHECK (
      bucket_id IN ('academic-documents', 'resumes', 'learning-inputs')
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "private_student_objects_delete" ON storage.objects;
  CREATE POLICY "private_student_objects_delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (
      bucket_id IN (
        'academic-documents',
        'resumes',
        'learning-inputs',
        'learning-videos',
        'learning-thumbnails',
        'learning-subtitles'
      )
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  -- Profile images: public read, owner write
  DROP POLICY IF EXISTS "profile_images_public_read" ON storage.objects;
  CREATE POLICY "profile_images_public_read" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id = 'profile-images');

  DROP POLICY IF EXISTS "profile_images_owner_write" ON storage.objects;
  CREATE POLICY "profile_images_owner_write" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id = 'profile-images'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "profile_images_owner_update" ON storage.objects;
  CREATE POLICY "profile_images_owner_update" ON storage.objects
    FOR UPDATE TO authenticated
    USING (
      bucket_id = 'profile-images'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "profile_images_owner_delete" ON storage.objects;
  CREATE POLICY "profile_images_owner_delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (
      bucket_id = 'profile-images'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  -- Company logos: public read, authorized company owner/hiring manager write
  DROP POLICY IF EXISTS "company_logos_public_read" ON storage.objects;
  CREATE POLICY "company_logos_public_read" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id = 'company-logos');

  DROP POLICY IF EXISTS "company_logos_member_write" ON storage.objects;
  CREATE POLICY "company_logos_member_write" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id = 'company-logos'
      AND EXISTS (
        SELECT 1 FROM public.company_members cm
        WHERE cm.company_id::text = (storage.foldername(name))[1]
          AND cm.user_id = auth.uid()
          AND cm.is_active = true
          AND cm.role IN ('company_owner', 'hiring_manager')
      )
    );

  DROP POLICY IF EXISTS "company_logos_member_delete" ON storage.objects;
  CREATE POLICY "company_logos_member_delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (
      bucket_id = 'company-logos'
      AND EXISTS (
        SELECT 1 FROM public.company_members cm
        WHERE cm.company_id::text = (storage.foldername(name))[1]
          AND cm.user_id = auth.uid()
          AND cm.is_active = true
          AND cm.role IN ('company_owner', 'hiring_manager')
      )
    );
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Skipping storage.objects policy setup: current SQL role is not owner of storage.objects. Configure Storage policies in Supabase Dashboard if needed.';
END
$storage_policies$;
