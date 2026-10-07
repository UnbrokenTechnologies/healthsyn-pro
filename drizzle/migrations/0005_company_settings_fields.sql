ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS cin_number text,
  ADD COLUMN IF NOT EXISTS pan_number text,
  ADD COLUMN IF NOT EXISTS tagline text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS state text,
  ADD COLUMN IF NOT EXISTS pincode text,
  ADD COLUMN IF NOT EXISTS country text DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS alternate_phone text,
  ADD COLUMN IF NOT EXISTS bank_details text;

CREATE POLICY "company assets public read" ON storage.objects FOR SELECT USING (bucket_id = 'company-assets');
CREATE POLICY "company assets manage insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'company-assets' AND public.has_perm('settings.manage'));
CREATE POLICY "company assets manage update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'company-assets' AND public.has_perm('settings.manage'));
CREATE POLICY "company assets manage delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'company-assets' AND public.has_perm('settings.manage'));