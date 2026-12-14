-- ============================================================================
-- UK-BD IMPORTS — Complete PostgreSQL & Supabase Schema
-- 30 Core Tables + Indexes + Triggers + Row Level Security + Atomic RPCs
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper timestamp trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  avatar_url TEXT,
  wholesale_status TEXT NOT NULL DEFAULT 'none' CHECK (wholesale_status IN ('none', 'pending', 'approved', 'rejected')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. user_roles (never editable by client directly)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'wholesale', 'staff', 'admin')),
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);

-- Security helper functions (SECURITY DEFINER to safely inspect roles inside RLS)
CREATE OR REPLACE FUNCTION public.has_role(target_uid UUID, required_role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = target_uid AND role = required_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(target_uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = target_uid AND role IN ('admin', 'staff')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_approved_wholesale(target_uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = target_uid AND p.wholesale_status = 'approved'
  ) OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = target_uid AND ur.role IN ('wholesale', 'admin')
  );
$$;

-- Trigger on auth.users signup -> profile + default customer role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. addresses
CREATE TABLE IF NOT EXISTS public.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home',
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  district TEXT NOT NULL,
  area TEXT NOT NULL,
  street_address TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_addresses_user_id ON public.addresses(user_id);

-- 4. categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  name_bn TEXT NOT NULL DEFAULT '',
  description TEXT DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  display_order INT NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. brands
CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'UK',
  logo_url TEXT,
  description TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  name_bn TEXT NOT NULL DEFAULT '',
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE RESTRICT,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  short_description TEXT NOT NULL DEFAULT '',
  short_description_bn TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_bn TEXT NOT NULL DEFAULT '',
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  sale_price NUMERIC(12, 2) CHECK (sale_price IS NULL OR sale_price >= 0),
  stock_qty INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  low_stock_threshold INT NOT NULL DEFAULT 5,
  thumbnail_url TEXT NOT NULL DEFAULT '',
  origin_country TEXT NOT NULL DEFAULT 'United Kingdom',
  ingredients TEXT,
  expiry_info TEXT,
  allergens TEXT,
  batch_code TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
  is_best_seller BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_trending BOOLEAN NOT NULL DEFAULT FALSE,
  is_wholesale_available BOOLEAN NOT NULL DEFAULT TRUE,
  wholesale_min_qty INT NOT NULL DEFAULT 10,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand_id ON public.products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);

-- 7. product_images
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images(product_id);

-- 8. product_variants
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  title_bn TEXT DEFAULT '',
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  sale_price NUMERIC(12, 2) CHECK (sale_price IS NULL OR sale_price >= 0),
  stock_qty INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON public.product_variants(product_id);

-- 9. inventory_movements
CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  quantity_delta INT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('order_placed', 'order_cancelled', 'manual_restock', 'manual_adjustment', 'wholesale_order')),
  reference_id UUID,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_id ON public.inventory_movements(product_id);

-- 10. wishlists
CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. wishlist_items
CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wishlist_id UUID NOT NULL REFERENCES public.wishlists(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (wishlist_id, product_id)
);

-- 12. carts
CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_token TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT cart_owner_check CHECK (user_id IS NOT NULL OR guest_token IS NOT NULL)
);

-- 13. cart_items
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cart_id, product_id, variant_id)
);

-- 14. orders
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  order_type TEXT NOT NULL DEFAULT 'retail' CHECK (order_type IN ('retail', 'wholesale')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  shipping_district TEXT NOT NULL,
  shipping_area TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  delivery_instructions TEXT DEFAULT '',
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  shipping_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  coupon_code TEXT,
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);

-- 15. order_items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  sku TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  line_total NUMERIC(12, 2) NOT NULL CHECK (line_total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

-- 16. payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('cod', 'bkash', 'nagad', 'rocket')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'pending_verification', 'verified', 'rejected')),
  provider_account TEXT,
  transaction_id TEXT,
  sender_phone TEXT,
  notes TEXT,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. payment_proofs
CREATE TABLE IF NOT EXISTS public.payment_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. wholesale_applications
CREATE TABLE IF NOT EXISTS public.wholesale_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  business_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  trade_license_no TEXT NOT NULL,
  business_type TEXT NOT NULL,
  district TEXT NOT NULL,
  address TEXT NOT NULL,
  estimated_monthly_volume TEXT NOT NULL,
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. wholesale_price_tiers (PROTECTED: only approved wholesale or admins can read!)
CREATE TABLE IF NOT EXISTS public.wholesale_price_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  min_qty INT NOT NULL CHECK (min_qty > 0),
  max_qty INT CHECK (max_qty IS NULL OR max_qty >= min_qty),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_wholesale_tiers_product_id ON public.wholesale_price_tiers(product_id);

-- 20. wholesale_quotations
CREATE TABLE IF NOT EXISTS public.wholesale_quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_number TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'quoted', 'accepted', 'rejected', 'converted')),
  customer_notes TEXT DEFAULT '',
  admin_notes TEXT DEFAULT '',
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  valid_until TIMESTAMPTZ,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. wholesale_quotation_items
CREATE TABLE IF NOT EXISTS public.wholesale_quotation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id UUID NOT NULL REFERENCES public.wholesale_quotations(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  sku TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  quantity INT NOT NULL CHECK (quantity > 0),
  requested_unit_price NUMERIC(12, 2),
  quoted_unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  line_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. coupons
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('fixed', 'percent')),
  discount_value NUMERIC(12, 2) NOT NULL CHECK (discount_value > 0),
  min_order_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  max_discount_amount NUMERIC(12, 2),
  usage_limit INT,
  used_count INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. coupon_redemptions
CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  discount_applied NUMERIC(12, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (coupon_id, order_id)
);

-- 24. product_reviews
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT DEFAULT '',
  comment TEXT NOT NULL,
  is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_reviews_product_id ON public.product_reviews(product_id);

-- 25. banners
CREATE TABLE IF NOT EXISTS public.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  placement TEXT NOT NULL CHECK (placement IN ('hero', 'promo_left', 'promo_right')),
  eyebrow TEXT NOT NULL DEFAULT '',
  eyebrow_bn TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  title_bn TEXT NOT NULL DEFAULT '',
  subtitle TEXT NOT NULL DEFAULT '',
  subtitle_bn TEXT NOT NULL DEFAULT '',
  primary_cta_text TEXT NOT NULL DEFAULT 'Shop Now',
  primary_cta_text_bn TEXT NOT NULL DEFAULT 'এখনই কিনুন',
  primary_cta_href TEXT NOT NULL DEFAULT '/shop',
  secondary_cta_text TEXT NOT NULL DEFAULT '',
  secondary_cta_text_bn TEXT NOT NULL DEFAULT '',
  secondary_cta_href TEXT NOT NULL DEFAULT '/wholesale',
  image_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 26. newsletter_subscribers
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 27. shipping_zones
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_bn TEXT NOT NULL DEFAULT '',
  districts TEXT[] NOT NULL DEFAULT '{}',
  flat_rate NUMERIC(12, 2) NOT NULL CHECK (flat_rate >= 0),
  free_over_amount NUMERIC(12, 2),
  estimated_days TEXT NOT NULL DEFAULT '2-4 business days',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 28. site_settings
CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 29. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 30. audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- Attach updated_at triggers
DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles', 'addresses', 'categories', 'brands', 'products',
    'product_variants', 'carts', 'cart_items', 'orders', 'payments',
    'wholesale_applications', 'wholesale_quotations', 'banners'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', tbl, tbl);
  END LOOP;
END $$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
DO $$
DECLARE t TEXT;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Public catalog & content read policies
CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (is_active = TRUE OR public.is_admin(auth.uid()));
CREATE POLICY "Admin manage categories" ON public.categories FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Public read brands" ON public.brands FOR SELECT USING (is_active = TRUE OR public.is_admin(auth.uid()));
CREATE POLICY "Admin manage brands" ON public.brands FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Public read products" ON public.products FOR SELECT USING (is_active = TRUE OR public.is_admin(auth.uid()));
CREATE POLICY "Admin manage products" ON public.products FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Public read product_images" ON public.product_images FOR SELECT USING (TRUE);
CREATE POLICY "Admin manage product_images" ON public.product_images FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Public read product_variants" ON public.product_variants FOR SELECT USING (TRUE);
CREATE POLICY "Admin manage product_variants" ON public.product_variants FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Public read approved reviews" ON public.product_reviews FOR SELECT USING (is_approved = TRUE OR auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "Users create own reviews" ON public.product_reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admin manage reviews" ON public.product_reviews FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Public read active banners" ON public.banners FOR SELECT USING (is_active = TRUE OR public.is_admin(auth.uid()));
CREATE POLICY "Admin manage banners" ON public.banners FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Public read shipping_zones" ON public.shipping_zones FOR SELECT USING (is_active = TRUE OR public.is_admin(auth.uid()));
CREATE POLICY "Admin manage shipping_zones" ON public.shipping_zones FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Public read site_settings" ON public.site_settings FOR SELECT USING (TRUE);
CREATE POLICY "Admin manage site_settings" ON public.site_settings FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Public read active coupons" ON public.coupons FOR SELECT USING (is_active = TRUE OR public.is_admin(auth.uid()));
CREATE POLICY "Admin manage coupons" ON public.coupons FOR ALL USING (public.is_admin(auth.uid()));

-- Profiles & Roles (prevent users from escalating roles!)
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin(auth.uid()));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Admin manage profiles" ON public.profiles FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "Only admins manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Addresses, Wishlists, Carts
CREATE POLICY "Users manage own addresses" ON public.addresses FOR ALL USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "Users manage own wishlist" ON public.wishlists FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage own wishlist_items" ON public.wishlist_items FOR ALL USING (
  EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.user_id = auth.uid())
);
CREATE POLICY "Users manage own carts" ON public.carts FOR ALL USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "Users manage own cart_items" ON public.cart_items FOR ALL USING (
  EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()) OR public.is_admin(auth.uid())
);

-- Orders & Payments
CREATE POLICY "Users read own orders" ON public.orders FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "Admin manage orders" ON public.orders FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Users read own order_items" ON public.order_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin(auth.uid())))
);
CREATE POLICY "Admin manage order_items" ON public.order_items FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Users read own payments" ON public.payments FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin(auth.uid())))
);
CREATE POLICY "Admin manage payments" ON public.payments FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Users read/insert own payment_proofs" ON public.payment_proofs FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "Users insert own payment_proofs" ON public.payment_proofs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admin manage payment_proofs" ON public.payment_proofs FOR ALL USING (public.is_admin(auth.uid()));

-- Wholesale Protection (STRICT: non-wholesale users cannot query wholesale_price_tiers!)
CREATE POLICY "Approved wholesale or admin read wholesale_price_tiers" ON public.wholesale_price_tiers
  FOR SELECT USING (public.is_approved_wholesale(auth.uid()) OR public.is_admin(auth.uid()));
CREATE POLICY "Admin manage wholesale_price_tiers" ON public.wholesale_price_tiers
  FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Users read/create own wholesale_applications" ON public.wholesale_applications
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "Users submit wholesale_applications" ON public.wholesale_applications
  FOR INSERT WITH CHECK (auth.uid() = user_id OR auth.uid() IS NULL);
CREATE POLICY "Admin manage wholesale_applications" ON public.wholesale_applications
  FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Wholesale users read/create own quotations" ON public.wholesale_quotations
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "Wholesale users create quotations" ON public.wholesale_quotations
  FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_approved_wholesale(auth.uid()));
CREATE POLICY "Wholesale users accept quoted quotations" ON public.wholesale_quotations
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "Admin manage wholesale_quotations" ON public.wholesale_quotations
  FOR ALL USING (public.is_admin(auth.uid()));

CREATE POLICY "Read own quotation items" ON public.wholesale_quotation_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.wholesale_quotations q WHERE q.id = quotation_id AND (q.user_id = auth.uid() OR public.is_admin(auth.uid())))
  );
CREATE POLICY "Insert own quotation items" ON public.wholesale_quotation_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.wholesale_quotations q WHERE q.id = quotation_id AND q.user_id = auth.uid())
  );
CREATE POLICY "Admin manage quotation items" ON public.wholesale_quotation_items
  FOR ALL USING (public.is_admin(auth.uid()));

-- Newsletter, Notifications, Inventory Movements, Coupon Redemptions, Audit Logs
CREATE POLICY "Anyone can subscribe newsletter" ON public.newsletter_subscribers FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Admin read newsletter" ON public.newsletter_subscribers FOR SELECT USING (public.is_admin(auth.uid()));

CREATE POLICY "Users read own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "Users update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admin manage inventory_movements" ON public.inventory_movements FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Admin manage coupon_redemptions" ON public.coupon_redemptions FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Admin read audit_logs" ON public.audit_logs FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "Admin insert audit_logs" ON public.audit_logs FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

-- ============================================================================
-- TRANSACTION-SAFE ORDER CREATION RPC
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_retail_order(
  p_idempotency_key TEXT,
  p_user_id UUID,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT,
  p_shipping_district TEXT,
  p_shipping_area TEXT,
  p_shipping_address TEXT,
  p_delivery_instructions TEXT,
  p_payment_method TEXT,
  p_transaction_id TEXT,
  p_sender_phone TEXT,
  p_coupon_code TEXT,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_order public.orders%ROWTYPE;
  v_order_id UUID;
  v_order_number TEXT;
  v_item JSONB;
  v_product public.products%ROWTYPE;
  v_variant public.product_variants%ROWTYPE;
  v_qty INT;
  v_unit_price NUMERIC(12,2);
  v_subtotal NUMERIC(12,2) := 0;
  v_shipping_fee NUMERIC(12,2) := 0;
  v_discount NUMERIC(12,2) := 0;
  v_total NUMERIC(12,2) := 0;
  v_coupon public.coupons%ROWTYPE;
  v_zone public.shipping_zones%ROWTYPE;
  v_payment_status TEXT;
BEGIN
  -- Idempotency check (prevents duplicate orders on double-submit)
  SELECT * INTO v_existing_order FROM public.orders WHERE idempotency_key = p_idempotency_key;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'order_id', v_existing_order.id,
      'order_number', v_existing_order.order_number,
      'total_amount', v_existing_order.total_amount,
      'duplicate', TRUE
    );
  END IF;

  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart cannot be empty';
  END IF;

  v_order_number := 'UBD-' || TO_CHAR(NOW(), 'YYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT, 1, 5));

  INSERT INTO public.orders (
    order_number, idempotency_key, user_id, order_type, status,
    customer_name, customer_phone, customer_email,
    shipping_district, shipping_area, shipping_address, delivery_instructions,
    subtotal, shipping_fee, discount_amount, coupon_code, total_amount
  ) VALUES (
    v_order_number, p_idempotency_key, p_user_id, 'retail', 'pending',
    p_customer_name, p_customer_phone, p_customer_email,
    p_shipping_district, p_shipping_area, p_shipping_address, COALESCE(p_delivery_instructions, ''),
    0, 0, 0, NULLIF(TRIM(COALESCE(p_coupon_code, '')), ''), 0
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INT;
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity';
    END IF;

    SELECT * INTO v_product FROM public.products
    WHERE id = (v_item->>'product_id')::UUID AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found';
    END IF;

    IF (v_item->>'variant_id') IS NOT NULL AND (v_item->>'variant_id') <> '' THEN
      SELECT * INTO v_variant FROM public.product_variants
      WHERE id = (v_item->>'variant_id')::UUID AND product_id = v_product.id
      FOR UPDATE;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Variant not found';
      END IF;
      IF v_variant.stock_qty < v_qty THEN
        RAISE EXCEPTION 'Insufficient stock for %', v_product.name;
      END IF;
      v_unit_price := COALESCE(v_variant.sale_price, v_variant.price);
      UPDATE public.product_variants SET stock_qty = stock_qty - v_qty WHERE id = v_variant.id;
    ELSE
      IF v_product.stock_qty < v_qty THEN
        RAISE EXCEPTION 'Insufficient stock for %', v_product.name;
      END IF;
      v_unit_price := COALESCE(v_product.sale_price, v_product.price);
    END IF;

    UPDATE public.products SET stock_qty = GREATEST(0, stock_qty - v_qty) WHERE id = v_product.id;

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, product_name, sku, image_url, quantity, unit_price, line_total
    ) VALUES (
      v_order_id, v_product.id, NULLIF(v_item->>'variant_id', '')::UUID,
      v_product.name, COALESCE(v_variant.sku, v_product.sku), v_product.thumbnail_url,
      v_qty, v_unit_price, v_unit_price * v_qty
    );

    INSERT INTO public.inventory_movements (product_id, variant_id, quantity_delta, reason, reference_id, actor_id, notes)
    VALUES (v_product.id, NULLIF(v_item->>'variant_id', '')::UUID, -v_qty, 'order_placed', v_order_id, p_user_id, v_order_number);

    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  END LOOP;

  -- Shipping lookup
  SELECT * INTO v_zone FROM public.shipping_zones
  WHERE is_active = TRUE AND p_shipping_district = ANY(districts)
  LIMIT 1;
  IF NOT FOUND THEN
    SELECT * INTO v_zone FROM public.shipping_zones WHERE is_active = TRUE ORDER BY flat_rate DESC LIMIT 1;
  END IF;
  IF FOUND THEN
    IF v_zone.free_over_amount IS NOT NULL AND v_subtotal >= v_zone.free_over_amount THEN
      v_shipping_fee := 0;
    ELSE
      v_shipping_fee := v_zone.flat_rate;
    END IF;
  ELSE
    v_shipping_fee := 120;
  END IF;

  -- Coupon validation
  IF p_coupon_code IS NOT NULL AND TRIM(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon FROM public.coupons
    WHERE UPPER(code) = UPPER(TRIM(p_coupon_code)) AND is_active = TRUE
    FOR UPDATE;
    IF FOUND AND (v_coupon.expires_at IS NULL OR v_coupon.expires_at > NOW())
       AND (v_coupon.usage_limit IS NULL OR v_coupon.used_count < v_coupon.usage_limit)
       AND v_subtotal >= v_coupon.min_order_amount THEN
      IF v_coupon.discount_type = 'fixed' THEN
        v_discount := v_coupon.discount_value;
      ELSE
        v_discount := ROUND((v_subtotal * v_coupon.discount_value) / 100.0, 2);
        IF v_coupon.max_discount_amount IS NOT NULL THEN
          v_discount := LEAST(v_discount, v_coupon.max_discount_amount);
        END IF;
      END IF;
      v_discount := LEAST(v_discount, v_subtotal);
      UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon.id;
      INSERT INTO public.coupon_redemptions (coupon_id, order_id, user_id, discount_applied)
      VALUES (v_coupon.id, v_order_id, p_user_id, v_discount);
    END IF;
  END IF;

  v_total := GREATEST(0, v_subtotal + v_shipping_fee - v_discount);

  UPDATE public.orders
  SET subtotal = v_subtotal,
      shipping_fee = v_shipping_fee,
      discount_amount = v_discount,
      total_amount = v_total
  WHERE id = v_order_id;

  v_payment_status := CASE
    WHEN p_payment_method = 'cod' THEN 'unpaid'
    ELSE 'pending_verification'
  END;

  INSERT INTO public.payments (order_id, method, amount, status, transaction_id, sender_phone)
  VALUES (v_order_id, p_payment_method, v_total, v_payment_status, NULLIF(TRIM(COALESCE(p_transaction_id, '')), ''), NULLIF(TRIM(COALESCE(p_sender_phone, '')), ''));

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'shipping_fee', v_shipping_fee,
    'discount_amount', v_discount,
    'total_amount', v_total,
    'duplicate', FALSE
  );
END;
$$;
