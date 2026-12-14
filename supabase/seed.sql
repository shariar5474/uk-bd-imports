-- ============================================================================
-- UK-BD IMPORTS — Idempotent Development Seed Script
-- Demo catalog, banners, coupons, shipping zones, and configurable site settings.
-- All demo business entities carry is_demo = TRUE so real production records
-- remain clearly separated.
-- ============================================================================

-- Categories (matching Reference Image 02)
INSERT INTO public.categories (slug, name, name_bn, description, image_url, display_order, is_featured, is_demo)
VALUES
  ('cosmetics', 'Cosmetics', 'কসমেটিক্স', 'Authentic UK & European lipsticks, foundations, and makeup essentials.', '/images/cat-cosmetics.jpg', 1, TRUE, TRUE),
  ('beauty-skincare', 'Beauty & Skincare', 'বিউটি ও স্কিনকেয়ার', 'Dermatologist-tested imported serums, cleansers, and moisturizers.', '/images/cat-skincare.jpg', 2, TRUE, TRUE),
  ('chocolates', 'Chocolates', 'চকোলেটস', 'Luxury European hazelnut pralines, dark bars, and gourmet chocolate assortments.', '/images/cat-chocolates.jpg', 3, TRUE, TRUE),
  ('baby-food-care', 'Baby Food & Care', 'বেবি ফুড ও কেয়ার', 'Trusted UK infant formulas, gentle lotions, and baby care essentials.', '/images/cat-baby-care.jpg', 4, TRUE, TRUE),
  ('personal-care', 'Personal Care', 'পার্সোনাল কেয়ার', 'Imported body washes, shampoos, and daily grooming care.', '/images/cat-personal-care.jpg', 5, TRUE, TRUE),
  ('other-imports', 'Other Imports', 'অন্যান্য ইমপোর্টস', 'Curated UK pantry delicacies, teas, gift hampers, and specialty imports.', '/images/cat-other-imports.jpg', 6, TRUE, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- Brands
INSERT INTO public.brands (slug, name, country, description, is_demo)
VALUES
  ('the-ordinary', 'The Ordinary', 'Canada / UK Import', 'Clinical formulations with integrity.', TRUE),
  ('maybelline', 'Maybelline', 'UK / Europe Import', 'Global cosmetics and long-wear lip essentials.', TRUE),
  ('ferrero', 'Ferrero', 'Italy / UK Import', 'Fine hazelnut confectionery and luxury gift boxes.', TRUE),
  ('aptamil', 'Aptamil', 'United Kingdom', 'Trusted infant nutrition and follow-on milk formulas.', TRUE),
  ('olay', 'Olay', 'UK / Europe Import', 'Advanced hydrating and regenerating skincare.', TRUE),
  ('cerave', 'CeraVe', 'United Kingdom', 'Essential ceramide moisturizers developed with dermatologists.', TRUE),
  ('loreal', 'L''Oréal Paris', 'France / UK Import', 'Hyaluronic acid serums and beauty innovation.', TRUE),
  ('dove', 'Dove', 'United Kingdom', 'Nourishing deep-moisture body care.', TRUE)
ON CONFLICT (slug) DO NOTHING;

-- Sample Demo Products (8 core SKUs matching Reference Image 02)
INSERT INTO public.products (
  slug, sku, name, name_bn, brand_id, category_id,
  short_description, short_description_bn, description, description_bn,
  price, sale_price, stock_qty, low_stock_threshold, thumbnail_url,
  origin_country, ingredients, expiry_info, allergens, batch_code,
  tags, is_new_arrival, is_best_seller, is_featured, is_trending,
  is_wholesale_available, wholesale_min_qty, is_demo
)
SELECT
  v.slug, v.sku, v.name, v.name_bn,
  (SELECT id FROM public.brands WHERE slug = v.brand_slug LIMIT 1),
  (SELECT id FROM public.categories WHERE slug = v.cat_slug LIMIT 1),
  v.short_desc, v.short_desc_bn, v.desc_full, v.desc_full_bn,
  v.price, v.sale_price, v.stock_qty, 8, v.thumb,
  v.origin, v.ingredients, v.expiry, v.allergens, v.batch,
  v.tags, v.is_new, v.is_best, v.is_feat, v.is_trend, TRUE, v.min_ws, TRUE
FROM (
  VALUES
    (
      'the-ordinary-niacinamide-10-zinc-1-30ml', 'UBD-SKN-001',
      'The Ordinary Niacinamide 10% + Zinc 1% Serum – 30ml',
      'দ্য অর্ডিনারি নিয়াসিনামাইড ১০% + জিঙ্ক ১% সিরাম – ৩০ মিলি',
      'the-ordinary', 'beauty-skincare',
      'High-strength vitamin and mineral blemish formula for clearer, balanced skin.',
      'উজ্জ্বল ও মসৃণ ত্বকের জন্য উচ্চ-শক্তির ভিটামিন এবং জিঙ্ক সিরাম।',
      'Imported directly via UK distribution channels. Formulated with 10% Niacinamide (Vitamin B3) and 1% Zinc PCA to visibly regulate sebum, refine pores, and support the skin moisture barrier.',
      'সরাসরি ইউকে ডিস্ট্রিবিউশন চ্যানেল থেকে আমদানিকৃত। ত্বকের অতিরিক্ত তেল নিয়ন্ত্রণ ও উজ্জ্বলতা বাড়াতে কার্যকর।',
      2100.00, 1690.00, 48, '/images/prod-niacinamide-serum.jpg',
      'Canada (UK Distribution)', 'Aqua (Water), Niacinamide, Pentylene Glycol, Zinc PCA, Dimethyl Isosorbide, Tamarindus Indica Seed Gum.',
      '12M PAO (See carton batch)', 'Patch test recommended before first use.', 'UK-26B14',
      ARRAY['serum', 'niacinamide', 'skincare', 'uk-import'], TRUE, TRUE, TRUE, TRUE, 12
    ),
    (
      'maybelline-superstay-matte-ink-lipstick', 'UBD-COS-002',
      'Maybelline SuperStay Matte Ink Lipstick',
      'মেবিলিন সুপারস্টে ম্যাট ইঙ্ক লিপস্টিক',
      'maybelline', 'cosmetics',
      'Saturated liquid matte lip color with up to 16-hour comfortable wear.',
      '১৬ ঘণ্টা পর্যন্ত স্থায়ী ম্যাট লিকুইড লিপস্টিক।',
      'Delivers intense pigment in a single stroke with a precision arrow applicator. Imported UK retail batch.',
      'এক স্ট্রোকে নিখুঁত রঙ ও দীর্ঘস্থায়ী ম্যাট ফিনিশ।',
      1550.00, 1290.00, 36, '/images/prod-matte-lipstick.jpg',
      'France / UK Import', 'Dimethicone, Trimethylsiloxysilicate, Isododecane, Nylon-611/Dimethicone Copolymer.',
      '24M PAO', 'External cosmetic use only.', 'UK-26M08',
      ARRAY['lipstick', 'matte', 'cosmetics'], TRUE, TRUE, TRUE, FALSE, 12
    ),
    (
      'ferrero-rocher-chocolate-16-pieces', 'UBD-CHC-003',
      'Ferrero Rocher Chocolate (16 Pieces)',
      'ফেরেরো রোশার চকোলেট (১৬ পিস)',
      'ferrero', 'chocolates',
      'Whole roasted hazelnut in creamy hazelnut filling inside crisp wafer and milk chocolate.',
      'ক্রিস্পি ওয়েফার এবং মিল্ক চকোলেটের ভেতর আস্ত ভাজা হ্যাজেলনাট।',
      'Classic 200g golden gift box containing 16 individually foil-wrapped Ferrero Rocher pralines.',
      'গিফট বক্সে ১৬ পিস গোল্ডেন ফয়েল মোড়ানো প্রিমিয়াম হ্যাজেলনাট চকোলেট।',
      1450.00, NULL, 64, '/images/prod-hazelnut-chocolates.jpg',
      'Italy / UK Retail Pack', 'Milk Chocolate (30%), Hazelnuts (28.5%), Sugar, Palm Oil, Wheat Flour, Whey Powder, Skimmed Milk Powder.',
      'Best before date printed on box base', 'Contains Tree Nuts (Hazelnuts), Milk, Gluten, Soy.', 'UK-26F19',
      ARRAY['chocolate', 'gift', 'hazelnut'], TRUE, TRUE, TRUE, TRUE, 10
    ),
    (
      'aptamil-baby-milk-formula-stage-2-800g', 'UBD-BAB-004',
      'Aptamil Baby Milk Formula Stage 2 (800g)',
      'অ্যাপটামিল বেবি মিল্ক ফর্মুলা স্টেজ ২ (৮০০ গ্রাম)',
      'aptamil', 'baby-food-care',
      'UK Follow-on milk formula for babies aged 6–12 months with Vitamin D, Iron, and Omega-3.',
      '৬ থেকে ১২ মাস বয়সী শিশুদের জন্য ইউকে ফলো-অন মিল্ক ফর্মুলা।',
      'Original UK 800g EasyPack tin imported in temperature-controlled air cargo.',
      'তাপমাত্রা-নিয়ন্ত্রিত এয়ার কার্গোতে ইউকে থেকে আমদানিকৃত আসল ৮০০ গ্রাম টিন।',
      3490.00, NULL, 24, '/images/prod-baby-formula.jpg',
      'United Kingdom', 'Dairy-based blend (Lactose, Skimmed Milk, Whey), Vegetable Oils, GOS/FOS, Vitamins A, C, D3, Iron.',
      'Check sealed lid expiry date', 'Contains Milk and Fish Oil.', 'UK-26A31',
      ARRAY['baby-milk', 'formula', 'uk-import'], TRUE, TRUE, TRUE, FALSE, 6
    ),
    (
      'olay-regenerist-micro-sculpting-cream', 'UBD-SKN-005',
      'Olay Regenerist Micro-Sculpting Cream',
      'ওলে রিজেনারেস্ট মাইক্রো-স্কাল্পটিং ক্রিম',
      'olay', 'beauty-skincare',
      'Deeply hydrating face moisturizer infused with Vitamin B3 (Niacinamide) and Amino-Peptides.',
      'ভিটামিন বি৩ ও অ্যামিনো-পেপটাইড সমৃদ্ধ গভীর ময়েশ্চারাইজিং ক্রিম।',
      'Visibly firms and smooths skin texture while locking in 24-hour moisture.',
      'ত্বককে মসৃণ ও টানটান রাখতে সহায়ক প্রিমিয়াম ফেস ক্রিম।',
      3490.00, 2790.00, 22, '/images/prod-regenerist-cream.jpg',
      'United Kingdom', 'Aqua, Glycerin, Isohexadecane, Niacinamide, Palmitoyl Pentapeptide-4, Sodium Hyaluronate.',
      '12M PAO', 'None listed.', 'UK-26O12',
      ARRAY['cream', 'anti-aging', 'skincare'], TRUE, FALSE, TRUE, TRUE, 10
    ),
    (
      'cerave-moisturizing-cream-454g', 'UBD-SKN-006',
      'CeraVe Moisturizing Cream 454g',
      'সেরাভি ময়েশ্চারাইজিং ক্রিম ৪৫৪ গ্রাম',
      'cerave', 'beauty-skincare',
      'Rich, non-greasy barrier cream with 3 essential ceramides and hyaluronic acid.',
      '৩টি এসেনশিয়াল সিরামাইড এবং হায়ালুরোনিক অ্যাসিডযুক্ত ক্রিম।',
      'Developed with dermatologists for dry to very dry skin on face and body.',
      'শুষ্ক ত্বকের সুরক্ষা ও আর্দ্রতা ধরে রাখার জন্য ডার্মাটোলজিস্ট অনুমোদিত ক্রিম।',
      2390.00, NULL, 30, '/images/prod-moisturizing-cream.jpg',
      'United Kingdom / EU', 'Aqua, Glycerin, Cetearyl Alcohol, Caprylic/Capric Triglyceride, Ceramide NP, Ceramide AP, Ceramide EOP.',
      '12M PAO', 'Fragrance-free.', 'UK-26C04',
      ARRAY['cerave', 'moisturizer', 'skincare'], FALSE, TRUE, TRUE, TRUE, 10
    ),
    (
      'loreal-revitalift-hyaluronic-serum-30ml', 'UBD-SKN-007',
      'L''Oréal Revitalift 1.5% Hyaluronic Serum – 30ml',
      'লরিয়াল রিভাইটালিফ্ট ১.৫% হায়ালুরোনিক সিরাম – ৩০ মিলি',
      'loreal', 'beauty-skincare',
      'Pure 1.5% Macro and Micro Hyaluronic Acid serum for instant hydration and plump skin.',
      'তাৎক্ষণিক হাইড্রেশন ও উজ্জ্বল ত্বকের জন্য বিশুদ্ধ হায়ালুরোনিক অ্যাসিড সিরাম।',
      'Lightweight, non-sticky fast-absorbing dropper serum imported from UK retail.',
      'হালকা ও দ্রুত শোষিত হওয়া ইউকে ইমপোর্টেড সিরাম।',
      3290.00, 2790.00, 18, '/images/prod-revitalift-serum.jpg',
      'Germany / UK Import', 'Aqua, Glycerin, Hydroxyethylpiperazine Ethane Sulfonic Acid, Sodium Hyaluronate.',
      '12M PAO', 'External use only.', 'UK-26L22',
      ARRAY['hyaluronic', 'serum', 'skincare'], FALSE, TRUE, FALSE, TRUE, 10
    ),
    (
      'dove-deep-moisture-body-wash-500ml', 'UBD-PER-008',
      'Dove Body Wash Deep Moisture – 500ml',
      'ডাভ ডিপ ময়েশ্চার বডি ওয়াশ – ৫০০ মিলি',
      'dove', 'personal-care',
      'Sulfate-free nourishing body cleanser with Microbiome Nutrient Serum.',
      'ত্বকের আর্দ্রতা রক্ষাকারী সালফেট-মুক্ত বডি ওয়াশ।',
      'Leaves skin softer and smoother after just one shower with rich creamy lather.',
      'প্রথম ব্যবহারেই ত্বককে করে আরও কোমল ও মসৃণ।',
      890.00, NULL, 55, '/images/prod-body-wash.jpg',
      'United Kingdom', 'Aqua, Cocamidopropyl Betaine, Sodium Lauroyl Glycinate, Glycerin, Helianthus Annuus Seed Oil.',
      '12M PAO', 'External use only.', 'UK-26D09',
      ARRAY['body-wash', 'personal-care'], FALSE, TRUE, FALSE, FALSE, 24
    )
) AS v(slug, sku, name, name_bn, brand_slug, cat_slug, short_desc, short_desc_bn, desc_full, desc_full_bn, price, sale_price, stock_qty, thumb, origin, ingredients, expiry, allergens, batch, tags, is_new, is_best, is_feat, is_trend, min_ws)
ON CONFLICT (slug) DO NOTHING;

-- Wholesale Tiers (protected by RLS)
INSERT INTO public.wholesale_price_tiers (product_id, min_qty, max_qty, unit_price)
SELECT p.id, t.min_qty, t.max_qty, ROUND(COALESCE(p.sale_price, p.price) * t.factor, 0)
FROM public.products p
CROSS JOIN (
  VALUES
    (10, 24, 0.82),
    (25, 49, 0.76),
    (50, NULL, 0.70)
) AS t(min_qty, max_qty, factor)
WHERE NOT EXISTS (
  SELECT 1 FROM public.wholesale_price_tiers wt WHERE wt.product_id = p.id AND wt.min_qty = t.min_qty
);

-- Banners (Hero + Dual Promo Banners)
INSERT INTO public.banners (
  placement, eyebrow, eyebrow_bn, title, title_bn, subtitle, subtitle_bn,
  primary_cta_text, primary_cta_text_bn, primary_cta_href,
  secondary_cta_text, secondary_cta_text_bn, secondary_cta_href,
  image_url, sort_order
)
SELECT * FROM (
  VALUES
    (
      'hero', 'UK-BD IMPORTS', 'ইউকে-বিডি ইমপোর্টস',
      'Premium Imported Products For You', 'আপনার জন্য প্রিমিয়াম ইমপোর্টেড পণ্য',
      'Global Products, Trusted Quality.', 'গ্লোবাল প্রোডাক্টস, ট্রাস্টেড কোয়ালিটি।',
      'Shop Now', 'এখনই কিনুন', '/shop',
      'Wholesale Inquiry', 'হোলসেল অনুসন্ধান', '/wholesale',
      '/images/hero-luxury-imports.jpg', 1
    ),
    (
      'promo_left', 'Skincare & Beauty', 'স্কিনকেয়ার ও বিউটি',
      'Beauty Essentials', 'বিউটি এসেনশিয়ালস',
      'Upto 30% Off', '৩০% পর্যন্ত ছাড়',
      'Shop Now', 'এখনই কিনুন', '/offers',
      '', '', '/shop',
      '/images/promo-beauty.jpg', 1
    ),
    (
      'promo_right', 'B2B Distribution', 'বি২বি ডিস্ট্রিবিউশন',
      'Wholesale Supply', 'হোলসেল সাপ্লাই',
      'For Businesses', 'ব্যবসায়ীদের জন্য',
      'Get Special Price', 'বিশেষ মূল্য পান', '/wholesale',
      '', '', '/wholesale',
      '/images/promo-wholesale.jpg', 2
    )
) AS b(placement, eyebrow, eyebrow_bn, title, title_bn, subtitle, subtitle_bn, p_txt, p_txt_bn, p_href, s_txt, s_txt_bn, s_href, img, ord)
WHERE NOT EXISTS (SELECT 1 FROM public.banners LIMIT 1);

-- Coupons
INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit)
VALUES
  ('WELCOME10', '10% welcome discount on orders above ৳1,500 (up to ৳400)', 'percent', 10.00, 1500.00, 400.00, 500),
  ('UKBD200', 'Flat ৳200 off on orders above ৳2,000', 'fixed', 200.00, 2000.00, 200.00, 500)
ON CONFLICT (code) DO NOTHING;

-- Shipping Zones (configurable in Admin Settings)
INSERT INTO public.shipping_zones (name, name_bn, districts, flat_rate, free_over_amount, estimated_days)
SELECT * FROM (
  VALUES
    ('Dhaka Metro', 'ঢাকা মেট্রো', ARRAY['Dhaka'], 80.00, 5000.00, '1-2 business days'),
    ('Dhaka Suburbs & Division', 'ঢাকা বিভাগ ও পার্শ্ববর্তী', ARRAY['Gazipur', 'Narayanganj', 'Savar', 'Tangail', 'Narsingdi'], 110.00, 7000.00, '2-3 business days'),
    ('Nationwide Bangladesh', 'সারাদেশ (বাংলাদেশ)', ARRAY['Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur', 'Mymensingh', 'Cumilla', 'Bogura', 'Cox''s Bazar'], 140.00, 10000.00, '3-5 business days')
) AS sz(name, name_bn, districts, flat_rate, free_over_amount, estimated_days)
WHERE NOT EXISTS (SELECT 1 FROM public.shipping_zones LIMIT 1);

-- Configurable Site Settings (clearly labeled editable defaults, zero fabricated phone/gateway credentials)
INSERT INTO public.site_settings (key, value)
VALUES (
  'storefront',
  '{
    "brandName": "UK-BD IMPORTS",
    "slogan": "Global Products, Trusted Quality.",
    "sloganBn": "গ্লোবাল প্রোডাক্টস, ট্রাস্টেড কোয়ালিটি।",
    "announcementItems": [
      {"text": "Authentic Imported Products", "textBn": "আসল ইমপোর্টেড পণ্য"},
      {"text": "Retail & Wholesale Supply", "textBn": "রিটেইল ও হোলসেল সাপ্লাই"},
      {"text": "Fast Delivery Across Bangladesh", "textBn": "সারাদেশে দ্রুত ডেলিভারি"}
    ],
    "trustItems": [
      {"title": "100% Authentic Imported Products", "titleBn": "১০০% আসল ইমপোর্টেড পণ্য", "icon": "shield"},
      {"title": "Retail & Wholesale Supply", "titleBn": "রিটেইল ও হোলসেল সাপ্লাই", "icon": "package"},
      {"title": "Secure Shopping & Payment", "titleBn": "নিরাপদ শপিং ও পেমেন্ট", "icon": "lock"},
      {"title": "Fast & Reliable Delivery", "titleBn": "দ্রুত ও নির্ভরযোগ্য ডেলিভারি", "icon": "truck"},
      {"title": "Dedicated Customer Support", "titleBn": "ডেডিকেটেড কাস্টমার সাপোর্ট", "icon": "headphones"}
    ],
    "contactEmail": "Configure in Admin Settings",
    "contactPhone": "Configure in Admin Settings",
    "whatsappNumber": "",
    "officeAddress": "Dhaka Distribution Desk (Configure in Admin Settings)",
    "officeAddressBn": "ঢাকা ডিস্ট্রিবিউশন ডেস্ক (অ্যাডমিন সেটিংসে আপডেট করুন)"
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;
