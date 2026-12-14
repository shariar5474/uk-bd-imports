import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { readPreviewDb, updatePreviewDb } from "@/lib/demo-store";
import { slugify } from "@/lib/utils";
import type {
  Brand,
  Category,
  HeroSlide,
  Product,
  ProductReview,
  SiteSettings,
  UserSession,
} from "@/types/domain";

export interface ProductFilterOptions {
  categorySlug?: string;
  brandSlug?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  onSaleOnly?: boolean;
  minRating?: number;
  tag?: "new" | "bestseller" | "featured" | "trending" | "offers";
  sort?: "newest" | "price_asc" | "price_desc" | "popularity" | "bestselling";
  includeWholesaleTiers?: boolean;
}

function canSeeWholesale(user?: UserSession | null): boolean {
  if (!user) return false;
  return (
    user.role === "admin" ||
    user.role === "wholesale" ||
    user.wholesaleStatus === "approved"
  );
}

function sanitizeProduct(
  product: Product,
  allowWholesale: boolean
): Product {
  if (allowWholesale) return product;
  // Never expose protected wholesale pricing tiers to retail/anonymous users
  return {
    ...product,
    wholesaleTiers: undefined,
  };
}

export async function getCategories(): Promise<Category[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const [{ data: cats }, { data: prods }] = await Promise.all([
        supabase
          .from("categories")
          .select("*")
          .eq("is_active", true)
          .order("display_order", { ascending: true }),
        supabase.from("products").select("category_id").eq("is_active", true),
      ]);
      const counts = new Map<string, number>();
      for (const p of prods || []) {
        counts.set(p.category_id, (counts.get(p.category_id) || 0) + 1);
      }
      return (cats || []).map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        nameBn: c.name_bn || c.name,
        description: c.description || "",
        imageUrl: c.image_url || "/images/cat-other-imports.jpg",
        displayOrder: c.display_order || 0,
        isFeatured: Boolean(c.is_featured),
        productCount: counts.get(c.id) || 0,
      }));
    }
  }

  const db = readPreviewDb();
  return db.categories
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((c) => ({
      ...c,
      productCount: db.products.filter((p) => p.categoryId === c.id).length,
    }));
}

export async function getBrands(): Promise<Brand[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const [{ data: brands }, { data: prods }] = await Promise.all([
        supabase.from("brands").select("*").eq("is_active", true).order("name"),
        supabase.from("products").select("brand_id").eq("is_active", true),
      ]);
      const counts = new Map<string, number>();
      for (const p of prods || []) {
        counts.set(p.brand_id, (counts.get(p.brand_id) || 0) + 1);
      }
      return (brands || []).map((b) => ({
        id: b.id,
        slug: b.slug,
        name: b.name,
        country: b.country || "UK",
        logoUrl: b.logo_url || undefined,
        description: b.description || "",
        productCount: counts.get(b.id) || 0,
      }));
    }
  }

  const db = readPreviewDb();
  return db.brands.map((b) => ({
    ...b,
    productCount: db.products.filter((p) => p.brandId === b.id).length,
  }));
}

export async function getProducts(
  filters: ProductFilterOptions = {},
  user?: UserSession | null
): Promise<Product[]> {
  const allowWholesale = Boolean(
    filters.includeWholesaleTiers && canSeeWholesale(user)
  );

  let list: Product[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data: rows } = await supabase
        .from("products")
        .select(
          `*, brands(id, slug, name), categories(id, slug, name), product_images(image_url, sort_order), product_variants(*), product_reviews(rating, is_approved)`
        )
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      const tiersByProduct = new Map<string, Product["wholesaleTiers"]>();
      if (allowWholesale) {
        const { data: tiers } = await supabase
          .from("wholesale_price_tiers")
          .select("*")
          .order("min_qty", { ascending: true });
        for (const t of tiers || []) {
          const arr = tiersByProduct.get(t.product_id) || [];
          arr.push({
            id: t.id,
            productId: t.product_id,
            minQty: t.min_qty,
            maxQty: t.max_qty,
            unitPrice: Number(t.unit_price),
          });
          tiersByProduct.set(t.product_id, arr);
        }
      }

      list = (rows || []).map((r) => {
        const approvedReviews = (
          (r.product_reviews as Array<{ rating: number; is_approved: boolean }>) ||
          []
        ).filter((rev) => rev.is_approved);
        const reviewCount = approvedReviews.length;
        const ratingAvg =
          reviewCount > 0
            ? Number(
                (
                  approvedReviews.reduce((acc, cur) => acc + cur.rating, 0) /
                  reviewCount
                ).toFixed(1)
              )
            : 0;
        const imgs = (
          (r.product_images as Array<{ image_url: string; sort_order: number }>) ||
          []
        )
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((x) => x.image_url);

        return {
          id: r.id,
          slug: r.slug,
          sku: r.sku,
          name: r.name,
          nameBn: r.name_bn || r.name,
          brandId: r.brand_id,
          brandName: (r.brands as { name?: string })?.name || "Imported",
          categoryId: r.category_id,
          categorySlug: (r.categories as { slug?: string })?.slug || "",
          categoryName: (r.categories as { name?: string })?.name || "",
          shortDescription: r.short_description || "",
          shortDescriptionBn: r.short_description_bn || r.short_description || "",
          description: r.description || "",
          descriptionBn: r.description_bn || r.description || "",
          price: Number(r.price),
          salePrice: r.sale_price !== null ? Number(r.sale_price) : null,
          stockQty: Number(r.stock_qty),
          lowStockThreshold: Number(r.low_stock_threshold ?? 5),
          thumbnailUrl: r.thumbnail_url || "/images/prod-niacinamide-serum.jpg",
          images: imgs.length > 0 ? imgs : [r.thumbnail_url],
          originCountry: r.origin_country || "United Kingdom",
          ingredients: r.ingredients || undefined,
          expiryInfo: r.expiry_info || undefined,
          allergens: r.allergens || undefined,
          batchCode: r.batch_code || undefined,
          tags: r.tags || [],
          isNewArrival: Boolean(r.is_new_arrival),
          isBestSeller: Boolean(r.is_best_seller),
          isFeatured: Boolean(r.is_featured),
          isTrending: Boolean(r.is_trending),
          isWholesaleAvailable: Boolean(r.is_wholesale_available),
          wholesaleMinQty: Number(r.wholesale_min_qty || 10),
          ratingAvg,
          reviewCount,
          variants: (
            (r.product_variants as Array<Record<string, unknown>>) || []
          ).map((v) => ({
            id: String(v.id),
            productId: String(v.product_id),
            sku: String(v.sku),
            title: String(v.title),
            titleBn: v.title_bn ? String(v.title_bn) : undefined,
            price: Number(v.price),
            salePrice: v.sale_price !== null ? Number(v.sale_price) : null,
            stockQty: Number(v.stock_qty),
            attributes: (v.attributes as Record<string, string>) || {},
          })),
          wholesaleTiers: allowWholesale
            ? tiersByProduct.get(r.id) || []
            : undefined,
          isDemo: Boolean(r.is_demo),
          createdAt: r.created_at,
        };
      });
    }
  } else {
    const db = readPreviewDb();
    list = db.products.map((p) => {
      const productReviews = db.reviews.filter(
        (rv) => rv.productId === p.id && rv.isApproved
      );
      const reviewCount = productReviews.length;
      const ratingAvg =
        reviewCount > 0
          ? Number(
              (
                productReviews.reduce((s, r) => s + r.rating, 0) / reviewCount
              ).toFixed(1)
            )
          : p.ratingAvg || 0;
      return sanitizeProduct(
        {
          ...p,
          reviewCount,
          ratingAvg,
        },
        allowWholesale
      );
    });
  }

  // Apply filters uniformly
  if (filters.categorySlug && filters.categorySlug !== "all") {
    list = list.filter((p) => p.categorySlug === filters.categorySlug);
  }
  if (filters.brandSlug && filters.brandSlug !== "all") {
    const brandList = await getBrands();
    const targetBrand = brandList.find((b) => b.slug === filters.brandSlug);
    if (targetBrand) {
      list = list.filter((p) => p.brandId === targetBrand.id);
    }
  }
  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.nameBn.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }
  if (typeof filters.minPrice === "number") {
    list = list.filter(
      (p) => (p.salePrice ?? p.price) >= filters.minPrice!
    );
  }
  if (typeof filters.maxPrice === "number") {
    list = list.filter(
      (p) => (p.salePrice ?? p.price) <= filters.maxPrice!
    );
  }
  if (filters.inStockOnly) {
    list = list.filter((p) => p.stockQty > 0);
  }
  if (filters.onSaleOnly) {
    list = list.filter(
      (p) => p.salePrice !== null && p.salePrice !== undefined && p.salePrice < p.price
    );
  }
  if (typeof filters.minRating === "number" && filters.minRating > 0) {
    list = list.filter((p) => p.reviewCount > 0 && p.ratingAvg >= filters.minRating!);
  }
  if (filters.tag === "new") list = list.filter((p) => p.isNewArrival);
  if (filters.tag === "bestseller") list = list.filter((p) => p.isBestSeller);
  if (filters.tag === "featured") list = list.filter((p) => p.isFeatured);
  if (filters.tag === "trending") list = list.filter((p) => p.isTrending);
  if (filters.tag === "offers") {
    list = list.filter(
      (p) => p.salePrice !== null && p.salePrice !== undefined && p.salePrice < p.price
    );
  }

  // Sorting
  switch (filters.sort) {
    case "price_asc":
      list.sort((a, b) => (a.salePrice ?? a.price) - (b.salePrice ?? b.price));
      break;
    case "price_desc":
      list.sort((a, b) => (b.salePrice ?? b.price) - (a.salePrice ?? a.price));
      break;
    case "popularity":
      list.sort((a, b) => b.reviewCount - a.reviewCount || b.ratingAvg - a.ratingAvg);
      break;
    case "bestselling":
      list.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
      break;
    case "newest":
    default:
      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      break;
  }

  return list;
}

export async function getProductBySlug(
  slug: string,
  user?: UserSession | null
): Promise<Product | null> {
  const products = await getProducts(
    { includeWholesaleTiers: canSeeWholesale(user) },
    user
  );
  return products.find((p) => p.slug === slug || p.id === slug) || null;
}

export async function getProductReviews(
  productId: string
): Promise<ProductReview[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("product_reviews")
        .select("*")
        .eq("product_id", productId)
        .eq("is_approved", true)
        .order("created_at", { ascending: false });
      return (data || []).map((r) => ({
        id: r.id,
        productId: r.product_id,
        userId: r.user_id,
        authorName: r.author_name,
        rating: r.rating,
        title: r.title || "",
        comment: r.comment,
        isVerifiedPurchase: Boolean(r.is_verified_purchase),
        isApproved: Boolean(r.is_approved),
        createdAt: r.created_at,
      }));
    }
  }
  const db = readPreviewDb();
  return db.reviews
    .filter((r) => r.productId === productId && r.isApproved)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

export async function submitProductReview(input: {
  productId: string;
  userId?: string | null;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
}): Promise<ProductReview> {
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Database not available");
    const { data, error } = await admin
      .from("product_reviews")
      .insert({
        product_id: input.productId,
        user_id: input.userId || null,
        author_name: input.authorName,
        rating: input.rating,
        title: input.title || "",
        comment: input.comment,
        is_verified_purchase: Boolean(input.userId),
        is_approved: true,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to save review");
    return {
      id: data.id,
      productId: data.product_id,
      userId: data.user_id,
      authorName: data.author_name,
      rating: data.rating,
      title: data.title || "",
      comment: data.comment,
      isVerifiedPurchase: Boolean(data.is_verified_purchase),
      isApproved: Boolean(data.is_approved),
      createdAt: data.created_at,
    };
  }

  return updatePreviewDb((db) => {
    const review: ProductReview = {
      id: `rev-${Date.now()}`,
      productId: input.productId,
      userId: input.userId || null,
      authorName: input.authorName,
      rating: input.rating,
      title: input.title || "",
      comment: input.comment,
      isVerifiedPurchase: Boolean(input.userId),
      isApproved: true,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    return review;
  });
}

export async function getBanners(): Promise<HeroSlide[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("banners")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (data && data.length > 0) {
        return data.map((b) => ({
          id: b.id,
          placement: b.placement,
          eyebrow: b.eyebrow,
          eyebrowBn: b.eyebrow_bn || b.eyebrow,
          title: b.title,
          titleBn: b.title_bn || b.title,
          subtitle: b.subtitle,
          subtitleBn: b.subtitle_bn || b.subtitle,
          primaryCtaText: b.primary_cta_text,
          primaryCtaTextBn: b.primary_cta_text_bn || b.primary_cta_text,
          primaryCtaHref: b.primary_cta_href,
          secondaryCtaText: b.secondary_cta_text || "",
          secondaryCtaTextBn: b.secondary_cta_text_bn || b.secondary_cta_text || "",
          secondaryCtaHref: b.secondary_cta_href || "/shop",
          imageUrl: b.image_url,
          isActive: Boolean(b.is_active),
          sortOrder: b.sort_order || 0,
        }));
      }
    }
  }
  const db = readPreviewDb();
  return db.banners
    .filter((b) => b.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "storefront")
        .maybeSingle();
      if (data?.value) {
        const previewDefaults = readPreviewDb().siteSettings;
        return {
          ...previewDefaults,
          ...(data.value as Partial<SiteSettings>),
        };
      }
    }
  }
  return readPreviewDb().siteSettings;
}

export async function adminUpsertProduct(
  input: {
    id?: string;
    name: string;
    nameBn?: string;
    sku: string;
    brandId: string;
    categoryId: string;
    shortDescription: string;
    shortDescriptionBn?: string;
    description: string;
    descriptionBn?: string;
    price: number;
    salePrice?: number | null;
    stockQty: number;
    lowStockThreshold?: number;
    thumbnailUrl: string;
    images?: string[];
    originCountry?: string;
    ingredients?: string;
    expiryInfo?: string;
    allergens?: string;
    batchCode?: string;
    tags?: string[];
    isNewArrival?: boolean;
    isBestSeller?: boolean;
    isFeatured?: boolean;
    isTrending?: boolean;
    isWholesaleAvailable?: boolean;
    wholesaleMinQty?: number;
    variants?: {
      id?: string;
      sku: string;
      title: string;
      titleBn?: string;
      price: number;
      salePrice?: number | null;
      stockQty: number;
    }[];
    wholesaleTiers?: {
      id?: string;
      minQty: number;
      maxQty?: number | null;
      unitPrice: number;
    }[];
  },
  actor: UserSession
): Promise<Product> {
  if (input.salePrice && input.salePrice >= input.price) {
    throw new Error("Sale price must be lower than regular price.");
  }
  const slug = slugify(`${input.name}-${input.sku}`);
  const galleryImages = Array.from(
    new Set([input.thumbnailUrl, ...(input.images || [])].filter(Boolean))
  );

  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Supabase admin client unavailable");
    const payload = {
      slug,
      sku: input.sku,
      name: input.name,
      name_bn: input.nameBn || input.name,
      brand_id: input.brandId,
      category_id: input.categoryId,
      short_description: input.shortDescription,
      short_description_bn: input.shortDescriptionBn || input.shortDescription,
      description: input.description,
      description_bn: input.descriptionBn || input.description,
      price: input.price,
      sale_price: input.salePrice ?? null,
      stock_qty: input.stockQty,
      low_stock_threshold: input.lowStockThreshold ?? 5,
      thumbnail_url: input.thumbnailUrl,
      origin_country: input.originCountry || "United Kingdom",
      ingredients: input.ingredients || null,
      expiry_info: input.expiryInfo || null,
      allergens: input.allergens || null,
      batch_code: input.batchCode || null,
      tags: input.tags || [],
      is_new_arrival: Boolean(input.isNewArrival),
      is_best_seller: Boolean(input.isBestSeller),
      is_featured: Boolean(input.isFeatured),
      is_trending: Boolean(input.isTrending),
      is_wholesale_available: input.isWholesaleAvailable ?? true,
      wholesale_min_qty: input.wholesaleMinQty ?? 10,
      is_demo: false,
    };

    const { data, error } = input.id
      ? await admin.from("products").update(payload).eq("id", input.id).select().single()
      : await admin.from("products").insert(payload).select().single();
    if (error || !data) throw new Error(error?.message || "Failed to save product");

    // Sync product_images
    await admin.from("product_images").delete().eq("product_id", data.id);
    if (galleryImages.length > 0) {
      await admin.from("product_images").insert(
        galleryImages.map((url, idx) => ({
          product_id: data.id,
          image_url: url,
          sort_order: idx,
        }))
      );
    }

    // Sync product_variants if provided
    if (input.variants) {
      await admin.from("product_variants").delete().eq("product_id", data.id);
      if (input.variants.length > 0) {
        await admin.from("product_variants").insert(
          input.variants.map((v) => ({
            product_id: data.id,
            sku: v.sku,
            title: v.title,
            title_bn: v.titleBn || "",
            price: v.price,
            sale_price: v.salePrice ?? null,
            stock_qty: v.stockQty,
          }))
        );
      }
    }

    // Sync wholesale_price_tiers if provided
    if (input.wholesaleTiers) {
      await admin.from("wholesale_price_tiers").delete().eq("product_id", data.id);
      if (input.wholesaleTiers.length > 0) {
        await admin.from("wholesale_price_tiers").insert(
          input.wholesaleTiers.map((wt) => ({
            product_id: data.id,
            min_qty: wt.minQty,
            max_qty: wt.maxQty ?? null,
            unit_price: wt.unitPrice,
          }))
        );
      }
    }

    await admin.from("audit_logs").insert({
      actor_id: actor.id,
      actor_email: actor.email,
      action: input.id ? "product_updated" : "product_created",
      entity_type: "product",
      entity_id: data.id,
      details: { sku: input.sku, name: input.name },
    });

    const found = await getProductBySlug(data.slug, actor);
    if (!found) throw new Error("Product reload failed");
    return found;
  }

  return updatePreviewDb((db) => {
    const brand = db.brands.find((b) => b.id === input.brandId);
    const cat = db.categories.find((c) => c.id === input.categoryId);
    const existingIdx = input.id
      ? db.products.findIndex((p) => p.id === input.id)
      : -1;
    const prodId =
      existingIdx >= 0 ? db.products[existingIdx].id : `prod-${Date.now()}`;

    const record: Product = {
      id: prodId,
      slug,
      sku: input.sku,
      name: input.name,
      nameBn: input.nameBn || input.name,
      brandId: input.brandId,
      brandName: brand?.name || "Imported",
      categoryId: input.categoryId,
      categorySlug: cat?.slug || "other-imports",
      categoryName: cat?.name || "Other Imports",
      shortDescription: input.shortDescription,
      shortDescriptionBn: input.shortDescriptionBn || input.shortDescription,
      description: input.description,
      descriptionBn: input.descriptionBn || input.description,
      price: input.price,
      salePrice: input.salePrice ?? null,
      stockQty: input.stockQty,
      lowStockThreshold: input.lowStockThreshold ?? 5,
      thumbnailUrl: input.thumbnailUrl,
      images: galleryImages,
      originCountry: input.originCountry || "United Kingdom",
      ingredients: input.ingredients,
      expiryInfo: input.expiryInfo,
      allergens: input.allergens,
      batchCode: input.batchCode,
      tags: input.tags || [],
      isNewArrival: Boolean(input.isNewArrival),
      isBestSeller: Boolean(input.isBestSeller),
      isFeatured: Boolean(input.isFeatured),
      isTrending: Boolean(input.isTrending),
      isWholesaleAvailable: input.isWholesaleAvailable ?? true,
      wholesaleMinQty: input.wholesaleMinQty ?? 10,
      ratingAvg: existingIdx >= 0 ? db.products[existingIdx].ratingAvg : 0,
      reviewCount: existingIdx >= 0 ? db.products[existingIdx].reviewCount : 0,
      variants: (input.variants || []).map((v, idx) => ({
        id: v.id || `var-${Date.now()}-${idx}`,
        productId: prodId,
        sku: v.sku,
        title: v.title,
        titleBn: v.titleBn,
        price: v.price,
        salePrice: v.salePrice ?? null,
        stockQty: v.stockQty,
        attributes: {},
      })),
      wholesaleTiers: (input.wholesaleTiers || []).map((wt, idx) => ({
        id: wt.id || `wt-${Date.now()}-${idx}`,
        productId: prodId,
        minQty: wt.minQty,
        maxQty: wt.maxQty ?? null,
        unitPrice: wt.unitPrice,
      })),
      isDemo: false,
      createdAt:
        existingIdx >= 0
          ? db.products[existingIdx].createdAt
          : new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      db.products[existingIdx] = record;
    } else {
      db.products.unshift(record);
    }

    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: actor.id,
      actorEmail: actor.email,
      action: existingIdx >= 0 ? "product_updated" : "product_created",
      entityType: "product",
      entityId: record.id,
      details: `${record.sku} — ${record.name}`,
      createdAt: new Date().toISOString(),
    });

    return record;
  });
}

export async function adminAdjustStock(
  productId: string,
  newStockQty: number,
  reason: string,
  actor: UserSession
): Promise<Product> {
  if (newStockQty < 0) throw new Error("Stock cannot be negative");

  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Supabase admin unavailable");
    const { data: prod } = await admin
      .from("products")
      .select("stock_qty")
      .eq("id", productId)
      .single();
    const delta = newStockQty - (prod?.stock_qty ?? 0);
    await admin
      .from("products")
      .update({ stock_qty: newStockQty })
      .eq("id", productId);
    await admin.from("inventory_movements").insert({
      product_id: productId,
      quantity_delta: delta,
      reason: "manual_adjustment",
      actor_id: actor.id,
      notes: reason || "Admin stock update",
    });
    const updated = await getProductBySlug(productId, actor);
    if (!updated) throw new Error("Product not found");
    return updated;
  }

  return updatePreviewDb((db) => {
    const prod = db.products.find((p) => p.id === productId);
    if (!prod) throw new Error("Product not found");
    const prev = prod.stockQty;
    prod.stockQty = newStockQty;
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: actor.id,
      actorEmail: actor.email,
      action: "stock_adjusted",
      entityType: "product",
      entityId: productId,
      details: `${prod.sku}: ${prev} -> ${newStockQty} (${reason || "Manual update"})`,
      createdAt: new Date().toISOString(),
    });
    return prod;
  });
}
