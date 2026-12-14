import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { readPreviewDb, updatePreviewDb } from "@/lib/demo-store";
import { getBanners, getBrands, getCategories } from "@/services/catalog.service";
import { getAuditLogs, getShippingZones } from "@/services/commerce.service";
import { slugify } from "@/lib/utils";

export async function GET() {
  try {
    await requireAdminUser();
    const [categories, brands, banners, shippingZones, auditLogs] =
      await Promise.all([
        getCategories(),
        getBrands(),
        getBanners(),
        getShippingZones(),
        getAuditLogs(),
      ]);

    if (isSupabaseConfigured()) {
      const admin = createAdminSupabaseClient()!;
      const [{ data: coupons }, { data: reviews }, { data: subs }, { data: users }] =
        await Promise.all([
          admin.from("coupons").select("*").order("created_at", { ascending: false }),
          admin.from("product_reviews").select("*").order("created_at", { ascending: false }),
          admin.from("newsletter_subscribers").select("*").order("created_at", { ascending: false }),
          admin.from("profiles").select("id, email, full_name, phone, wholesale_status, created_at"),
        ]);
      return NextResponse.json({
        categories,
        brands,
        banners,
        shippingZones,
        auditLogs,
        coupons: (coupons || []).map((c) => ({
          id: c.id,
          code: c.code,
          description: c.description,
          discountType: c.discount_type,
          discountValue: Number(c.discount_value),
          minOrderAmount: Number(c.min_order_amount),
          maxDiscountAmount: c.max_discount_amount ? Number(c.max_discount_amount) : null,
          usageLimit: c.usage_limit,
          usedCount: c.used_count,
          isActive: Boolean(c.is_active),
        })),
        reviews: (reviews || []).map((r) => ({
          id: r.id,
          productId: r.product_id,
          authorName: r.author_name,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          isApproved: Boolean(r.is_approved),
          createdAt: r.created_at,
        })),
        newsletterSubscribers: subs || [],
        customers: (users || []).map((u) => ({
          id: u.id,
          email: u.email,
          fullName: u.full_name,
          phone: u.phone,
          wholesaleStatus: u.wholesale_status,
          createdAt: u.created_at,
        })),
      });
    }

    const db = readPreviewDb();
    return NextResponse.json({
      categories,
      brands,
      banners,
      shippingZones,
      auditLogs,
      coupons: db.coupons,
      reviews: db.reviews,
      newsletterSubscribers: db.newsletterSubscribers,
      customers: db.users.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        role: u.role,
        wholesaleStatus: u.wholesaleStatus,
        createdAt: u.createdAt,
      })),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    return NextResponse.json(
      { error: "Admin access required" },
      { status: msg === "UNAUTHORIZED" ? 401 : 403 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdminUser();
    const body = await request.json();

    if (body.entity === "coupon") {
      const code = String(body.code || "").trim().toUpperCase();
      if (!code) throw new Error("Coupon code required");
      if (isSupabaseConfigured()) {
        const admin = createAdminSupabaseClient()!;
        await admin.from("coupons").upsert(
          {
            code,
            description: body.description || "",
            discount_type: body.discountType || "percent",
            discount_value: Number(body.discountValue || 10),
            min_order_amount: Number(body.minOrderAmount || 0),
            max_discount_amount: body.maxDiscountAmount ? Number(body.maxDiscountAmount) : null,
            is_active: body.isActive ?? true,
          },
          { onConflict: "code" }
        );
      } else {
        updatePreviewDb((db) => {
          db.coupons.unshift({
            id: `cpn-${Date.now()}`,
            code,
            description: body.description || "",
            discountType: body.discountType || "percent",
            discountValue: Number(body.discountValue || 10),
            minOrderAmount: Number(body.minOrderAmount || 0),
            maxDiscountAmount: body.maxDiscountAmount ? Number(body.maxDiscountAmount) : null,
            usageLimit: 500,
            usedCount: 0,
            isActive: true,
          });
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.entity === "category") {
      const name = String(body.name || "").trim();
      if (!name) throw new Error("Category name required");
      const slug = slugify(name);
      if (isSupabaseConfigured()) {
        const admin = createAdminSupabaseClient()!;
        await admin.from("categories").upsert(
          {
            slug,
            name,
            name_bn: body.nameBn || name,
            image_url: body.imageUrl || "/images/cat-other-imports.jpg",
            display_order: Number(body.displayOrder || 10),
          },
          { onConflict: "slug" }
        );
      } else {
        updatePreviewDb((db) => {
          db.categories.push({
            id: `cat-${Date.now()}`,
            slug,
            name,
            nameBn: body.nameBn || name,
            imageUrl: body.imageUrl || "/images/cat-other-imports.jpg",
            displayOrder: Number(body.displayOrder || db.categories.length + 1),
            isFeatured: true,
          });
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.entity === "brand") {
      const name = String(body.name || "").trim();
      if (!name) throw new Error("Brand name required");
      const slug = slugify(name);
      if (isSupabaseConfigured()) {
        const admin = createAdminSupabaseClient()!;
        await admin.from("brands").upsert(
          { slug, name, country: body.country || "United Kingdom" },
          { onConflict: "slug" }
        );
      } else {
        updatePreviewDb((db) => {
          db.brands.push({
            id: `br-${Date.now()}`,
            slug,
            name,
            country: body.country || "United Kingdom",
          });
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.entity === "banner") {
      if (isSupabaseConfigured()) {
        const admin = createAdminSupabaseClient()!;
        await admin.from("banners").upsert({
          id: body.id || undefined,
          placement: body.placement || "hero",
          eyebrow: body.eyebrow || "UK-BD IMPORTS",
          eyebrow_bn: body.eyebrowBn || body.eyebrow || "ইউকে-বিডি ইমপোর্টস",
          title: body.title,
          title_bn: body.titleBn || body.title,
          subtitle: body.subtitle || "",
          subtitle_bn: body.subtitleBn || body.subtitle || "",
          primary_cta_text: body.primaryCtaText || "Shop Now",
          primary_cta_text_bn: body.primaryCtaTextBn || "এখনই কিনুন",
          primary_cta_href: body.primaryCtaHref || "/shop",
          image_url: body.imageUrl || "/images/hero-luxury-imports.jpg",
          is_active: true,
        });
      } else {
        updatePreviewDb((db) => {
          const idx = body.id ? db.banners.findIndex((b) => b.id === body.id) : -1;
          const banner = {
            id: idx >= 0 ? db.banners[idx].id : `ban-${Date.now()}`,
            placement: body.placement || "hero",
            eyebrow: body.eyebrow || "UK-BD IMPORTS",
            eyebrowBn: body.eyebrowBn || body.eyebrow || "ইউকে-বিডি ইমপোর্টস",
            title: body.title,
            titleBn: body.titleBn || body.title,
            subtitle: body.subtitle || "",
            subtitleBn: body.subtitleBn || body.subtitle || "",
            primaryCtaText: body.primaryCtaText || "Shop Now",
            primaryCtaTextBn: body.primaryCtaTextBn || "এখনই কিনুন",
            primaryCtaHref: body.primaryCtaHref || "/shop",
            secondaryCtaText: body.secondaryCtaText || "",
            secondaryCtaTextBn: body.secondaryCtaTextBn || "",
            secondaryCtaHref: body.secondaryCtaHref || "/wholesale",
            imageUrl: body.imageUrl || "/images/hero-luxury-imports.jpg",
            isActive: true,
            sortOrder: idx >= 0 ? db.banners[idx].sortOrder : db.banners.length + 1,
          };
          if (idx >= 0) db.banners[idx] = banner;
          else db.banners.unshift(banner);
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.entity === "review_moderate") {
      if (isSupabaseConfigured()) {
        const admin = createAdminSupabaseClient()!;
        await admin
          .from("product_reviews")
          .update({ is_approved: Boolean(body.isApproved) })
          .eq("id", body.reviewId);
      } else {
        updatePreviewDb((db) => {
          const r = db.reviews.find((x) => x.id === body.reviewId);
          if (r) r.isApproved = Boolean(body.isApproved);
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.entity === "shipping_zone") {
      if (isSupabaseConfigured()) {
        const admin = createAdminSupabaseClient()!;
        await admin
          .from("shipping_zones")
          .update({
            flat_rate: Number(body.flatRate),
            free_over_amount: body.freeOverAmount ? Number(body.freeOverAmount) : null,
          })
          .eq("id", body.id);
      } else {
        updatePreviewDb((db) => {
          const z = db.shippingZones.find((x) => x.id === body.id);
          if (z) {
            z.flatRate = Number(body.flatRate);
            z.freeOverAmount = body.freeOverAmount ? Number(body.freeOverAmount) : null;
          }
        });
      }
      return NextResponse.json({ ok: true });
    }

    void actor;
    return NextResponse.json({ error: "Unsupported CMS entity" }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 }
    );
  }
}
