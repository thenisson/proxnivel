DROP POLICY IF EXISTS "authenticated ranking photos read" ON storage.objects;
CREATE POLICY "ranking photos read own or current" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'ranking-avatars' AND (
    (storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.avatar_url = storage.objects.name
        AND p.id::text = (storage.foldername(storage.objects.name))[1]
    )
  )
);