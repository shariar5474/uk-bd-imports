import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { readPreviewDb } from "@/lib/demo-store";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  getBanners,
  getBrands,
  getCategories,
  getProducts,
  getSiteSettings,
} from "@/services/catalog.service";
import {
  getAdminAnalytics,
  getAllOrdersForAdmin,
  getAuditLogs,
  getShippingZones,
  listWholesaleApplications,
  listWholesaleQuotations,
} from "@/services/commerce.service";
import { AdminDashboardShell } from "@/components/admin/AdminDashboardShell";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "staff")) {
    redirect("/admin/login");
  }

  const [
    analytics,
    orders,
    products,
    categories,
    brands,
    applications,
    quotations,
    shippingZones,
    banners,
    settings,
    auditLogs,
  ] = await Promise.all([
    getAdminAnalytics(),
    getAllOrdersForAdmin(),
    getProducts({ includeWholesaleTiers: true }, user),
    getCategories(),
    getBrands(),
    listWholesaleApplications(),
    listWholesaleQuotations(user, true),
    getShippingZones(),
    getBanners(),
    getSiteSettings(),
    getAuditLogs(),
  ]);

  let coupons = readPreviewDb().coupons;
  let reviews = readPreviewDb().reviews;
  let customers = readPreviewDb().users.map((u) => ({
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone,
    role: u.role,
    wholesaleStatus: u.wholesaleStatus,
    createdAt: u.createdAt,
  }));
  let subscribers = readPreviewDb().newsletterSubscribers;

  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (admin) {
      const [{ data: cpn }, { data: rev }, { data: prof }, { data: nl }] =
        await Promise.all([
          admin.from("coupons").select("*"),
          admin.from("product_reviews").select("*"),
          admin.from("profiles").select("*"),
          admin.from("newsletter_subscribers").select("*"),
        ]);
      coupons = (cpn || []).map((c) => ({
        id: c.id,
        code: c.code,
        description: c.description,
        discountType: c.discount_type,
        discountValue: Number(c.discount_value),
        minOrderAmount: Number(c.min_order_amount),
        maxDiscountAmount: c.max_discount_amount
          ? Number(c.max_discount_amount)
          : null,
        usageLimit: c.usage_limit,
        usedCount: c.used_count,
        isActive: Boolean(c.is_active),
      }));
      reviews = (rev || []).map((r) => ({
        id: r.id,
        productId: r.product_id,
        authorName: r.author_name,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        isVerifiedPurchase: Boolean(r.is_verified_purchase),
        isApproved: Boolean(r.is_approved),
        createdAt: r.created_at,
      }));
      customers = (prof || []).map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.full_name,
        phone: u.phone,
        role: "customer",
        wholesaleStatus: u.wholesale_status,
        createdAt: u.created_at,
      }));
      subscribers = (nl || []).map((s) => ({
        id: s.id,
        email: s.email,
        locale: s.locale,
        createdAt: s.created_at,
      }));
    }
  }

  return (
    <AdminDashboardShell
      adminUser={user}
      isPreviewMode={!isSupabaseConfigured()}
      analytics={analytics}
      initialOrders={orders}
      initialProducts={products}
      initialCategories={categories}
      initialBrands={brands}
      initialApplications={applications}
      initialQuotations={quotations}
      initialCoupons={coupons}
      initialReviews={reviews}
      initialShippingZones={shippingZones}
      initialBanners={banners}
      initialSettings={settings}
      initialCustomers={customers}
      initialSubscribers={subscribers}
      initialAuditLogs={auditLogs}
    />
  );
}
