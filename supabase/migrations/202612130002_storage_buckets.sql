-- ============================================================================
-- UK-BD IMPORTS — Supabase Storage Buckets & Access Policies
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('category-images', 'category-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('brand-assets', 'brand-assets', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('homepage-banners', 'homepage-banners', TRUE, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('customer-avatars', 'customer-avatars', TRUE, 3145728, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('payment-proofs', 'payment-proofs', FALSE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- Public buckets read access
CREATE POLICY "Public read catalog media"
ON storage.objects FOR SELECT
USING (bucket_id IN ('product-images', 'category-images', 'brand-assets', 'homepage-banners', 'customer-avatars'));

-- Admin write access for catalog & banner buckets
CREATE POLICY "Admins manage catalog & banner storage"
ON storage.objects FOR ALL
USING (
  bucket_id IN ('product-images', 'category-images', 'brand-assets', 'homepage-banners')
  AND public.is_admin(auth.uid())
);

-- Customer avatar upload/delete scoped to own userId folder
CREATE POLICY "Users manage own avatar"
ON storage.objects FOR ALL
USING (
  bucket_id = 'customer-avatars'
  AND auth.uid()::TEXT = (storage.foldername(name))[1]
);

-- Private payment proofs: owner can upload/read own folder; admins can read all
CREATE POLICY "Users upload own payment proofs"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'payment-proofs'
  AND auth.uid()::TEXT = (storage.foldername(name))[1]
);

CREATE POLICY "Users or admins read payment proofs"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'payment-proofs'
  AND (
    auth.uid()::TEXT = (storage.foldername(name))[1]
    OR public.is_admin(auth.uid())
  )
);
