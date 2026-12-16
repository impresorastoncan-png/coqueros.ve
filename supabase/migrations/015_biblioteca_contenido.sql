INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('contenido-crm', 'contenido-crm', false, 52428800,
  ARRAY['video/mp4', 'image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/wav'])
ON CONFLICT (id) DO UPDATE SET public = false,
  file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Equipo revisa contenido del CRM" ON storage.objects;
CREATE POLICY "Equipo revisa contenido del CRM" ON storage.objects
FOR SELECT TO authenticated USING (bucket_id = 'contenido-crm');

DROP POLICY IF EXISTS "Equipo sube sus archivos de contenido" ON storage.objects;
CREATE POLICY "Equipo sube sus archivos de contenido" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'contenido-crm' AND split_part(name, '--', 1) = (SELECT auth.uid())::text
);
