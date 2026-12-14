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
            id: body.id || undefined,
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
          const idx = body.id ? db.coupons.findIndex((c) => c.id === body.id) : -1;
          if (idx >= 0) {
            db.coupons[idx] = {
              ...db.coupons[idx],
              code,
              description: body.description || "",
              discountType: body.discountType || "percent",
              discountValue: Number(body.discountValue || 10),
              minOrderAmount: Number(body.minOrderAmount || 0),
              isActive: body.isActive ?? db.coupons[idx].isActive,
            };
          } else {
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
              isActive: body.isActive ?? true,
            });
          }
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
        if (body.id) {
          const { data, error } = await admin
            .from("categories")
            .update({
              slug,
              name,
              name_bn: body.nameBn || name,
              image_url: body.imageUrl || "/images/cat-other-imports.jpg",
              display_order: Number(body.displayOrder || 10),
            })
            .eq("id", body.id)
            .select()
            .single();
          if (error) throw new Error(error.message);
          return NextResponse.json({ category: data });
        }
        const { data, error } = await admin
          .from("categories")
          .upsert(
            {
              slug,
              name,
              name_bn: body.nameBn || name,
              image_url: body.imageUrl || "/images/cat-other-imports.jpg",
              display_order: Number(body.displayOrder || 10),
            },
            { onConflict: "slug" }
          )
          .select()
          .single();
        if (error) throw new Error(error.message);
        return NextResponse.json({ category: data });
      } else {
        const cat = updatePreviewDb((db) => {
          const idx = body.id ? db.categories.findIndex((c) => c.id === body.id) : -1;
          if (idx >= 0) {
            db.categories[idx] = {
              ...db.categories[idx],
              slug,
              name,
              nameBn: body.nameBn || name,
              imageUrl: body.imageUrl || db.categories[idx].imageUrl,
              displayOrder: Number(body.displayOrder || db.categories[idx].displayOrder),
            };
            return db.categories[idx];
          }
          const created = {
            id: `cat-${Date.now()}`,
            slug,
            name,
            nameBn: body.nameBn || name,
            imageUrl: body.imageUrl || "/images/cat-other-imports.jpg",
            displayOrder: Number(body.displayOrder || db.categories.length + 1),
            isFeatured: true,
          };
          db.categories.push(created);
          return created;
        });
        return NextResponse.json({ category: cat });
      }
    }

    if (body.entity === "brand") {
      const name = String(body.name || "").trim();
      if (!name) throw new Error("Brand name required");
      const slug = slugify(name);
      if (isSupabaseConfigured()) {
        const admin = createAdminSupabaseClient()!;
        if (body.id) {
          const { data, error } = await admin
            .from("brands")
            .update({ slug, name, country: body.country || "United Kingdom" })
            .eq("id", body.id)
            .select()
            .single();
          if (error) throw new Error(error.message);
          return NextResponse.json({ brand: data });
        }
        const { data, error } = await admin
          .from("brands")
          .upsert(
            { slug, name, country: body.country || "United Kingdom" },
            { onConflict: "slug" }
          )
          .select()
          .single();
        if (error) throw new Error(error.message);
        return NextResponse.json({ brand: data });
      } else {
        const brand = updatePreviewDb((db) => {
          const idx = body.id ? db.brands.findIndex((b) => b.id === body.id) : -1;
          if (idx >= 0) {
            db.brands[idx] = {
              ...db.brands[idx],
              slug,
              name,
              country: body.country || db.brands[idx].country,
            };
            return db.brands[idx];
          }
          const created = {
            id: `br-${Date.now()}`,
            slug,
            name,
            country: body.country || "United Kingdom",
          };
          db.brands.push(created);
          return created;
        });
        return NextResponse.json({ brand });
      }
    }

    if (body.entity === "banner") {
      if (!body.title || !String(body.title).trim()) {
        throw new Error("Banner title is required");
      }
      if (isSupabaseConfigured()) {
        const admin = createAdminSupabaseClient()!;
        const payload = {
          placement: body.placement || "hero",
          eyebrow: body.eyebrow || "UK-BD IMPORTS",
          eyebrow_bn: body.eyebrowBn || body.eyebrow || "ইউকে-বিডি ইমপোর্টস",
          title: String(body.title).trim(),
          title_bn: body.titleBn || String(body.title).trim(),
          subtitle: body.subtitle || "",
          subtitle_bn: body.subtitleBn || body.subtitle || "",
          primary_cta_text: body.primaryCtaText || "Shop Now",
          primary_cta_text_bn: body.primaryCtaTextBn || "এখনই কিনুন",
          primary_cta_href: body.primaryCtaHref || "/shop",
          secondary_cta_text: body.secondaryCtaText || "",
          secondary_cta_text_bn: body.secondaryCtaTextBn || "",
          secondary_cta_href: body.secondaryCtaHref || "/wholesale",
          image_url: body.imageUrl || "/images/hero-luxury-imports.jpg",
          is_active: body.isActive ?? true,
          sort_order: Number(body.sortOrder ?? 1),
        };
        const { data, error } = body.id
          ? await admin.from("banners").update(payload).eq("id", body.id).select().single()
          : await admin.from("banners").insert(payload).select().single();
        if (error || !data) throw new Error(error?.message || "Failed to save banner");
        return NextResponse.json({
          banner: {
            id: data.id,
            placement: data.placement,
            eyebrow: data.eyebrow,
            eyebrowBn: data.eyebrow_bn,
            title: data.title,
            titleBn: data.title_bn,
            subtitle: data.subtitle,
            subtitleBn: data.subtitle_bn,
            primaryCtaText: data.primary_cta_text,
            primaryCtaTextBn: data.primary_cta_text_bn,
            primaryCtaHref: data.primary_cta_href,
            secondaryCtaText: data.secondary_cta_text || "",
            secondaryCtaTextBn: data.secondary_cta_text_bn || "",
            secondaryCtaHref: data.secondary_cta_href || "/wholesale",
            imageUrl: data.image_url,
            isActive: Boolean(data.is_active),
            sortOrder: data.sort_order,
          },
        });
      } else {
        const banner = updatePreviewDb((db) => {
          const idx = body.id ? db.banners.findIndex((b) => b.id === body.id) : -1;
          const next = {
            id: idx >= 0 ? db.banners[idx].id : `ban-${Date.now()}`,
            placement: body.placement || "hero",
            eyebrow: body.eyebrow || "UK-BD IMPORTS",
            eyebrowBn: body.eyebrowBn || body.eyebrow || "ইউকে-বিডি ইমপোর্টস",
            title: String(body.title).trim(),
            titleBn: body.titleBn || String(body.title).trim(),
            subtitle: body.subtitle || "",
            subtitleBn: body.subtitleBn || body.subtitle || "",
            primaryCtaText: body.primaryCtaText || "Shop Now",
            primaryCtaTextBn: body.primaryCtaTextBn || "এখনই কিনুন",
            primaryCtaHref: body.primaryCtaHref || "/shop",
            secondaryCtaText: body.secondaryCtaText || "",
            secondaryCtaTextBn: body.secondaryCtaTextBn || "",
            secondaryCtaHref: body.secondaryCtaHref || "/wholesale",
            imageUrl: body.imageUrl || "/images/hero-luxury-imports.jpg",
            isActive: body.isActive ?? true,
            sortOrder: Number(body.sortOrder ?? (idx >= 0 ? db.banners[idx].sortOrder : db.banners.length + 1)),
          };
          if (idx >= 0) db.banners[idx] = next;
          else db.banners.unshift(next);
          return next;
        });
        return NextResponse.json({ banner });
      }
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
            estimated_days: body.estimatedDays || "2-4 business days",
          })
          .eq("id", body.id);
      } else {
        updatePreviewDb((db) => {
          const z = db.shippingZones.find((x) => x.id === body.id);
          if (z) {
            z.flatRate = Number(body.flatRate);
            z.freeOverAmount = body.freeOverAmount ? Number(body.freeOverAmount) : null;
            if (body.estimatedDays) z.estimatedDays = body.estimatedDays;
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

export async function DELETE(request: Request) {
  try {
    await requireAdminUser();
    const { searchParams } = new URL(request.url);
    const entity = searchParams.get("entity") || "";
    const id = searchParams.get("id") || "";
    if (!entity || !id) {
      return NextResponse.json({ error: "entity and id required" }, { status: 400 });
    }

    if (isSupabaseConfigured()) {
      const admin = createAdminSupabaseClient()!;
      if (entity === "banner") await admin.from("banners").delete().eq("id", id);
      else if (entity === "coupon") await admin.from("coupons").delete().eq("id", id);
      else if (entity === "category") await admin.from("categories").update({ is_active: false }).eq("id", id);
      else if (entity === "brand") await admin.from("brands").update({ is_active: false }).eq("id", id);
      return NextResponse.json({ ok: true });
    }

    updatePreviewDb((db) => {
      if (entity === "banner") db.banners = db.banners.filter((b) => b.id !== id);
      else if (entity === "coupon") db.coupons = db.coupons.filter((c) => c.id !== id);
      else if (entity === "category") db.categories = db.categories.filter((c) => c.id !== id);
      else if (entity === "brand") db.brands = db.brands.filter((b) => b.id !== id);
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    return NextResponse.json(
      { error: "Admin access required" },
      { status: msg === "UNAUTHORIZED" ? 401 : 403 }
    );
  }
}
