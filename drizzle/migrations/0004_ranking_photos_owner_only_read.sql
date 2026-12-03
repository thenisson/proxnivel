DROP POLICY IF EXISTS "ranking photos read own or current" ON storage.objects;
CREATE POLICY "own ranking photo read" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'ranking-avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);