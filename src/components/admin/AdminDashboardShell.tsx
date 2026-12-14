"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Layers,
  Tag,
  Boxes,
  Building2,
  Users,
  CreditCard,
  TicketPercent,
  Star,
  Truck,
  BarChart3,
  Mail,
  Image as ImageIcon,
  Settings,
  Shield,
  ScrollText,
  LogOut,
  Check,
  X,
  AlertTriangle,
  Menu,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { AdminAnalyticsCharts } from "@/components/admin/AdminAnalyticsCharts";
import { AdminProductManager } from "@/components/admin/AdminProductManager";
import { AdminBannerManager } from "@/components/admin/AdminBannerManager";
import { useAppStore } from "@/components/providers/AppProviders";
import { formatBDT, formatDateShort } from "@/lib/utils";
import type {
  AuditLogEntry,
  Brand,
  Category,
  Coupon,
  HeroSlide,
  Order,
  OrderStatus,
  Product,
  ProductReview,
  ShippingZone,
  SiteSettings,
  UserSession,
  WholesaleApplication,
  WholesaleQuotation,
} from "@/types/domain";

type AdminSection =
  | "dashboard"
  | "orders"
  | "products"
  | "categories"
  | "brands"
  | "inventory"
  | "wholesale"
  | "customers"
  | "payments"
  | "coupons"
  | "reviews"
  | "shipping"
  | "reports"
  | "newsletter"
  | "banners"
  | "settings"
  | "admin_users"
  | "audit_logs";

interface AdminDashboardShellProps {
  adminUser: UserSession;
  isPreviewMode: boolean;
  analytics: {
    totalRevenue: number;
    todayRevenue: number;
    monthlyRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    wholesaleOrders: number;
    totalCustomers: number;
    lowStockCount: number;
    lowStockProducts: Product[];
    salesSeries: { date: string; retail: number; wholesale: number; total: number }[];
    orderStatusBreakdown: { status: string; count: number }[];
    bestSellingProducts: { name: string; units: number; revenue: number }[];
    retailRevenue: number;
    wholesaleRevenue: number;
  };
  initialOrders: Order[];
  initialProducts: Product[];
  initialCategories: Category[];
  initialBrands: Brand[];
  initialApplications: WholesaleApplication[];
  initialQuotations: WholesaleQuotation[];
  initialCoupons: Coupon[];
  initialReviews: ProductReview[];
  initialShippingZones: ShippingZone[];
  initialBanners: HeroSlide[];
  initialSettings: SiteSettings;
  initialCustomers: {
    id: string;
    email: string;
    fullName: string;
    phone: string;
    role?: string;
    wholesaleStatus: string;
    createdAt: string;
  }[];
  initialSubscribers: { id: string; email: string; locale: string; createdAt: string }[];
  initialAuditLogs: AuditLogEntry[];
}

export function AdminDashboardShell(props: AdminDashboardShellProps) {
  const { showToast } = useAppStore();
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [orders, setOrders] = useState(props.initialOrders);
  const [products, setProducts] = useState(props.initialProducts);
  const [applications, setApplications] = useState(props.initialApplications);
  const [quotations, setQuotations] = useState(props.initialQuotations);
  const [shippingZones, setShippingZones] = useState(props.initialShippingZones);
  const [settings, setSettings] = useState(props.initialSettings);

  // New Coupon Form
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    description: "",
    discountType: "percent" as "percent" | "fixed",
    discountValue: 10,
    minOrderAmount: 1000,
  });

  // New Category / Brand forms
  const [newCatName, setNewCatName] = useState("");
  const [newBrandName, setNewBrandName] = useState("");

  const menuItems: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "orders", label: "Orders", icon: ShoppingBag },
    { id: "products", label: "Products", icon: Package },
    { id: "categories", label: "Categories", icon: Layers },
    { id: "brands", label: "Brands", icon: Tag },
    { id: "inventory", label: "Inventory", icon: Boxes },
    { id: "wholesale", label: "Wholesale", icon: Building2 },
    { id: "customers", label: "Customers", icon: Users },
    { id: "payments", label: "Payments", icon: CreditCard },
    { id: "coupons", label: "Coupons & Promos", icon: TicketPercent },
    { id: "reviews", label: "Reviews", icon: Star },
    { id: "shipping", label: "Shipping", icon: Truck },
    { id: "reports", label: "Reports", icon: BarChart3 },
    { id: "newsletter", label: "Newsletter", icon: Mail },
    { id: "banners", label: "Banners", icon: ImageIcon },
    { id: "settings", label: "Website Settings", icon: Settings },
    { id: "admin_users", label: "Admin Users", icon: Shield },
    { id: "audit_logs", label: "Audit Logs", icon: ScrollText },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      showToast(`Order ${data.order.orderNumber} updated to ${status}`);
      router.refresh();
    }
  };

  const verifyPayment = async (
    orderId: string,
    decision: "verified" | "rejected"
  ) => {
    const res = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        decision,
        notes: `Reviewed by ${props.adminUser.email}`,
      }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      showToast(`Payment ${decision} for ${data.order.orderNumber}`);
      router.refresh();
    }
  };

  const handleAdjustStock = async (productId: string, stockQty: number) => {
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, stockQty, reason: "Admin panel update" }),
    });
    const data = await res.json();
    if (res.ok && data.product) {
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? data.product : p))
      );
      showToast(`Stock updated for ${data.product.sku}`);
    }
  };

  const handleWholesaleAppReview = async (
    applicationId: string,
    decision: "approved" | "rejected"
  ) => {
    const res = await fetch("/api/admin/wholesale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_application",
        applicationId,
        decision,
      }),
    });
    const data = await res.json();
    if (res.ok && data.application) {
      setApplications((prev) =>
        prev.map((a) => (a.id === applicationId ? data.application : a))
      );
      showToast(`Application ${decision}`);
    }
  };

  const handleApproveQuote = async (quoteId: string) => {
    const res = await fetch("/api/admin/wholesale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "prepare_quotation",
        quoteId,
        adminNotes: "Approved wholesale tier pricing — ready for acceptance.",
        itemPrices: [],
      }),
    });
    const data = await res.json();
    if (res.ok && data.quotation) {
      setQuotations((prev) =>
        prev.map((q) => (q.id === quoteId ? data.quotation : q))
      );
      showToast(`Quotation ${data.quotation.quoteNumber} sent to buyer`);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      showToast("Website settings saved!");
      router.refresh();
    } else {
      showToast("Failed to update settings", "error");
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F7F0E5]">
      {/* Deep Chocolate Brown Sidebar matching Reference Image 02 */}
      <aside
        className={`${
          mobileNavOpen ? "fixed inset-y-0 left-0 z-50 flex" : "hidden lg:flex"
        } w-64 bg-[#3A2118] text-[#E8D8BE] flex-col shrink-0 border-r border-[#2B1710]`}
      >
        <div className="p-4 border-b border-[#75452D]/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BrandLogo variant="dark" size="sm" href="/" />
            <div>
              <p className="font-display text-lg font-bold tracking-wide bg-gradient-to-r from-[#FFF8E8] via-[#F2CE84] to-[#C49A58] bg-clip-text text-transparent leading-tight">
                UK-BD Admin
              </p>
              <p className="text-[10px] text-[#C49A58] uppercase tracking-wider">
                Control Center
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1 text-[#E8D8BE]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileNavOpen(false);
                }}
                data-testid={`admin-nav-${item.id}`}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  active
                    ? "bg-gradient-to-r from-[#E2B86B] to-[#C49A58] text-[#2B1710] shadow-sm"
                    : "text-[#E8D8BE] hover:bg-[#4A281B] hover:text-[#FFF9F2]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#75452D]/40 space-y-2">
          <Link
            href="/"
            className="block text-center rounded-xl border border-[#C49A58]/40 py-2 text-xs font-semibold text-[#E8D8BE] hover:bg-[#4A281B]"
          >
            View Live Storefront →
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#2B1710] py-2 text-xs font-semibold text-[#E8D8BE] hover:text-white"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Cream Content Surface */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-[#FFF9F2] border-b border-[#E8D8BE] px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E8D8BE] text-[#4A281B]"
              aria-label="Open Admin Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#4A281B]">
                {menuItems.find((m) => m.id === section)?.label}
              </h1>
              <p className="text-xs text-[#806B5A]">
                Signed in as {props.adminUser.email}
              </p>
            </div>
          </div>

          {props.isPreviewMode && (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#FDF4E2] border border-[#C49A58] px-3 py-1 text-[11px] font-semibold text-[#75452D]">
              Preview Datastore Active (Configure .env.local for live Supabase)
            </span>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-8 space-y-6">
          {/* 1. DASHBOARD OVERVIEW */}
          {section === "dashboard" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: "Total Revenue",
                    value: formatBDT(props.analytics.totalRevenue),
                    sub: `Today: ${formatBDT(props.analytics.todayRevenue)}`,
                  },
                  {
                    label: "Total Orders",
                    value: String(props.analytics.totalOrders),
                    sub: `Pending: ${props.analytics.pendingOrders} • Done: ${props.analytics.completedOrders}`,
                  },
                  {
                    label: "Wholesale Orders",
                    value: String(props.analytics.wholesaleOrders),
                    sub: `Revenue: ${formatBDT(props.analytics.wholesaleRevenue)}`,
                  },
                  {
                    label: "Customers & Low Stock",
                    value: String(props.analytics.totalCustomers),
                    sub: `${props.analytics.lowStockCount} low-stock SKUs`,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 shadow-xs space-y-1"
                  >
                    <p className="text-xs font-semibold text-[#806B5A]">
                      {kpi.label}
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold text-[#4A281B]">
                      {kpi.value}
                    </p>
                    <p className="text-[11px] text-[#75452D]">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <AdminAnalyticsCharts
                salesSeries={props.analytics.salesSeries}
                orderStatusBreakdown={props.analytics.orderStatusBreakdown}
                totalOrders={props.analytics.totalOrders}
                retailRevenue={props.analytics.retailRevenue}
                wholesaleRevenue={props.analytics.wholesaleRevenue}
              />

              {props.analytics.lowStockProducts.length > 0 && (
                <div className="rounded-2xl bg-[#FDF4E2] border border-[#C49A58] p-5 space-y-2">
                  <p className="text-sm font-bold text-[#4A281B] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#B5332A]" /> Low
                    Stock Alerts
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {props.analytics.lowStockProducts.map((p) => (
                      <span
                        key={p.id}
                        className="rounded-lg bg-white border border-[#E8D8BE] px-3 py-1 text-xs font-medium text-[#322219]"
                      >
                        {p.sku} — {p.name} ({p.stockQty} left)
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. ORDERS MANAGEMENT */}
          {section === "orders" && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-[#E8D8BE] text-[#806B5A]">
                  <tr>
                    <th className="py-3 pr-4">Order #</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Type</th>
                    <th className="py-3 pr-4">Payment</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8D8BE]/60">
                  {orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 pr-4 font-bold text-[#4A281B]">
                        {ord.orderNumber}
                        <span className="block text-[11px] font-normal text-[#806B5A]">
                          {formatDateShort(ord.createdAt)}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-semibold">{ord.customerName}</p>
                        <p className="text-xs text-[#806B5A]">
                          {ord.customerPhone}
                        </p>
                      </td>
                      <td className="py-3 pr-4 capitalize">{ord.orderType}</td>
                      <td className="py-3 pr-4 uppercase text-xs">
                        {ord.payment.method} ({ord.payment.status})
                      </td>
                      <td className="py-3 pr-4 font-bold">
                        {formatBDT(ord.totalAmount)}
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={ord.status}
                          onChange={(e) =>
                            updateOrderStatus(
                              ord.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="rounded-lg border border-[#E8D8BE] bg-white px-2.5 py-1 text-xs font-semibold"
                        >
                          <option value="pending">pending</option>
                          <option value="processing">processing</option>
                          <option value="shipped">shipped</option>
                          <option value="delivered">delivered</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 3. PRODUCTS MANAGEMENT */}
          {section === "products" && (
            <AdminProductManager
              products={products}
              setProducts={setProducts}
              categories={props.initialCategories}
              brands={props.initialBrands}
            />
          )}

          {/* 4. INVENTORY MANAGEMENT */}
          {section === "inventory" && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8D8BE] text-[#806B5A]">
                  <tr>
                    <th className="py-2 pr-4">SKU</th>
                    <th className="py-2 pr-4">Product</th>
                    <th className="py-2 pr-4">Current Stock</th>
                    <th className="py-2 pr-4">Quick Restock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8D8BE]/60">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-4 font-mono text-xs">{p.sku}</td>
                      <td className="py-3 pr-4 font-semibold">{p.name}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            p.stockQty <= p.lowStockThreshold
                              ? "bg-[#FDF2F2] text-[#B5332A]"
                              : "bg-[#E9F5EE] text-[#226643]"
                          }`}
                        >
                          {p.stockQty} units
                        </span>
                      </td>
                      <td className="py-3 pr-4 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(p.id, p.stockQty + 10)}
                          className="rounded-lg bg-[#4A281B] text-[#FFF9F2] px-3 py-1 text-xs font-semibold"
                        >
                          +10 Units
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleAdjustStock(p.id, Math.max(0, p.stockQty - 5))
                          }
                          className="rounded-lg border border-[#E8D8BE] bg-white px-3 py-1 text-xs font-semibold"
                        >
                          -5
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. WHOLESALE APPLICATIONS & QUOTATIONS */}
          {section === "wholesale" && (
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#4A281B]">
                  Wholesale Business Applications
                </h2>
                <div className="space-y-3">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-xl bg-white border border-[#E8D8BE] p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-0.5 text-sm">
                        <p className="font-bold text-[#4A281B]">
                          {app.businessName} ({app.businessType})
                        </p>
                        <p className="text-xs text-[#5C4435]">
                          {app.ownerName} • {app.email} • {app.phone} • License:{" "}
                          {app.tradeLicenseNo}
                        </p>
                        <p className="text-xs text-[#806B5A]">
                          {app.district} • Monthly Est: {app.estimatedMonthlyVolume}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-[#F7F0E5] text-xs font-bold uppercase">
                          {app.status}
                        </span>
                        {app.status === "pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleWholesaleAppReview(app.id, "approved")
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#226643] text-white px-3 py-1.5 text-xs font-bold"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleWholesaleAppReview(app.id, "rejected")
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#B5332A] text-white px-3 py-1.5 text-xs font-bold"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#4A281B]">
                  Wholesale Quotations
                </h2>
                <div className="space-y-3">
                  {quotations.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-xl bg-white border border-[#E8D8BE] p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#4A281B]">
                          {q.quoteNumber} — {q.businessName}
                        </p>
                        <p className="text-xs text-[#806B5A]">
                          {q.items.length} SKUs • Total:{" "}
                          {formatBDT(q.totalAmount)} • Status:{" "}
                          <strong className="uppercase">{q.status}</strong>
                        </p>
                      </div>
                      {q.status === "submitted" && (
                        <button
                          type="button"
                          onClick={() => handleApproveQuote(q.id)}
                          className="rounded-lg bg-[#4A281B] text-[#FFF9F2] px-4 py-2 text-xs font-bold"
                        >
                          Approve &amp; Send Quote
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. PAYMENTS VERIFICATION */}
          {section === "payments" && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-4 overflow-x-auto">
              <h2 className="font-display text-2xl font-bold text-[#4A281B]">
                Payment Verification Queue
              </h2>
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-[#E8D8BE] text-[#806B5A]">
                  <tr>
                    <th className="py-2 pr-4">Order #</th>
                    <th className="py-2 pr-4">Method</th>
                    <th className="py-2 pr-4">TrxID / Sender</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8D8BE]/60">
                  {orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 pr-4 font-bold">{ord.orderNumber}</td>
                      <td className="py-3 pr-4 uppercase font-semibold">
                        {ord.payment.method}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        {ord.payment.transactionId || "—"}
                        {ord.payment.senderPhone
                          ? ` (${ord.payment.senderPhone})`
                          : ""}
                      </td>
                      <td className="py-3 pr-4 font-bold">
                        {formatBDT(ord.payment.amount)}
                      </td>
                      <td className="py-3 pr-4 uppercase text-xs font-bold">
                        {ord.payment.status}
                      </td>
                      <td className="py-3 pr-4 flex gap-2">
                        {ord.payment.status === "pending_verification" && (
                          <>
                            <button
                              type="button"
                              onClick={() => verifyPayment(ord.id, "verified")}
                              className="rounded-lg bg-[#226643] text-white px-2.5 py-1 text-xs font-bold"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => verifyPayment(ord.id, "rejected")}
                              className="rounded-lg bg-[#B5332A] text-white px-2.5 py-1 text-xs font-bold"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 7. CATEGORIES & BRANDS */}
          {(section === "categories" || section === "brands") && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-5">
              {section === "categories" ? (
                <>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/admin/cms", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          entity: "category",
                          name: newCatName,
                        }),
                      });
                      if (res.ok) {
                        setNewCatName("");
                        showToast("Category added");
                        router.refresh();
                      }
                    }}
                    className="flex gap-2 max-w-md"
                  >
                    <input
                      type="text"
                      required
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="New Category Name"
                      className="flex-1 rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#4A281B] text-[#FFF9F2] px-4 py-2 text-xs font-bold"
                    >
                      Add
                    </button>
                  </form>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {props.initialCategories.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl bg-white border border-[#E8D8BE] p-3 text-sm font-semibold"
                      >
                        {c.name} ({c.productCount ?? 0} items)
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/admin/cms", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          entity: "brand",
                          name: newBrandName,
                        }),
                      });
                      if (res.ok) {
                        setNewBrandName("");
                        showToast("Brand added");
                        router.refresh();
                      }
                    }}
                    className="flex gap-2 max-w-md"
                  >
                    <input
                      type="text"
                      required
                      value={newBrandName}
                      onChange={(e) => setNewBrandName(e.target.value)}
                      placeholder="New Brand Name"
                      className="flex-1 rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#4A281B] text-[#FFF9F2] px-4 py-2 text-xs font-bold"
                    >
                      Add
                    </button>
                  </form>
                  <div className="grid sm:grid-cols-4 gap-3">
                    {props.initialBrands.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl bg-white border border-[#E8D8BE] p-3 text-sm"
                      >
                        <p className="font-bold">{b.name}</p>
                        <p className="text-xs text-[#806B5A]">{b.country}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* 8. COUPONS & PROMOTIONS */}
          {section === "coupons" && (
            <div className="grid md:grid-cols-2 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/admin/cms", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ entity: "coupon", ...newCoupon }),
                  });
                  if (res.ok) {
                    showToast("Coupon created!");
                    setNewCoupon({ ...newCoupon, code: "", description: "" });
                    router.refresh();
                  }
                }}
                className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-3"
              >
                <h2 className="font-display text-xl font-bold text-[#4A281B]">
                  Create Coupon Code
                </h2>
                <input
                  type="text"
                  required
                  value={newCoupon.code}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })
                  }
                  placeholder="Code (e.g. EID15)"
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={newCoupon.description}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, description: e.target.value })
                  }
                  placeholder="Description"
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={newCoupon.discountType}
                    onChange={(e) =>
                      setNewCoupon({
                        ...newCoupon,
                        discountType: e.target.value as "percent" | "fixed",
                      })
                    }
                    className="rounded-xl border border-[#E8D8BE] bg-white px-2 py-2 text-xs"
                  >
                    <option value="percent">Percent %</option>
                    <option value="fixed">Fixed ৳</option>
                  </select>
                  <input
                    type="number"
                    required
                    value={newCoupon.discountValue}
                    onChange={(e) =>
                      setNewCoupon({
                        ...newCoupon,
                        discountValue: Number(e.target.value),
                      })
                    }
                    className="rounded-xl border border-[#E8D8BE] bg-white px-2 py-2 text-xs"
                  />
                  <input
                    type="number"
                    value={newCoupon.minOrderAmount}
                    onChange={(e) =>
                      setNewCoupon({
                        ...newCoupon,
                        minOrderAmount: Number(e.target.value),
                      })
                    }
                    placeholder="Min Order ৳"
                    className="rounded-xl border border-[#E8D8BE] bg-white px-2 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#4A281B] text-[#FFF9F2] py-2.5 text-sm font-bold"
                >
                  Save Coupon
                </button>
              </form>

              <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-3">
                <h2 className="font-display text-xl font-bold text-[#4A281B]">
                  Active Coupons
                </h2>
                {props.initialCoupons.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl bg-white border border-[#E8D8BE] p-3 flex justify-between items-center text-sm"
                  >
                    <div>
                      <p className="font-bold text-[#4A281B]">{c.code}</p>
                      <p className="text-xs text-[#806B5A]">{c.description}</p>
                    </div>
                    <span className="text-xs font-bold">
                      {c.discountType === "percent"
                        ? `${c.discountValue}%`
                        : formatBDT(c.discountValue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. CUSTOMERS / REVIEWS / SHIPPING / REPORTS / NEWSLETTER / BANNERS / ADMIN USERS / AUDIT */}
          {section === "customers" && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8D8BE] text-[#806B5A]">
                  <tr>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Phone</th>
                    <th className="py-2 pr-4">Wholesale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8D8BE]/60">
                  {props.initialCustomers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 pr-4 font-semibold">{c.fullName}</td>
                      <td className="py-2.5 pr-4">{c.email}</td>
                      <td className="py-2.5 pr-4">{c.phone}</td>
                      <td className="py-2.5 pr-4 capitalize">{c.wholesaleStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {section === "reviews" && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-3">
              {props.initialReviews.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl bg-white border border-[#E8D8BE] p-4 flex justify-between items-center gap-4 text-sm"
                >
                  <div>
                    <p className="font-bold">
                      {r.authorName} — {r.rating}★
                    </p>
                    <p className="text-xs text-[#5C4435]">{r.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/admin/cms", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          entity: "review_moderate",
                          reviewId: r.id,
                          isApproved: !r.isApproved,
                        }),
                      });
                      showToast("Review visibility updated");
                      router.refresh();
                    }}
                    className="rounded-lg border border-[#E8D8BE] px-3 py-1 text-xs font-semibold"
                  >
                    {r.isApproved ? "Approved" : "Hidden"}
                  </button>
                </div>
              ))}
            </div>
          )}

          {section === "shipping" && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-3">
              <h2 className="font-display text-2xl font-bold text-[#4A281B]">
                Shipping Zones &amp; Delivery Charges
              </h2>
              {shippingZones.map((z, idx) => (
                <div
                  key={z.id}
                  className="rounded-xl bg-white border border-[#E8D8BE] p-4 flex flex-wrap justify-between items-center gap-4 text-sm"
                >
                  <div>
                    <p className="font-bold text-[#4A281B]">{z.name}</p>
                    <p className="text-xs text-[#806B5A]">
                      {z.districts.join(", ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <label className="flex items-center gap-1">
                      <span>Fee ৳:</span>
                      <input
                        type="number"
                        value={z.flatRate}
                        onChange={(e) => {
                          const next = [...shippingZones];
                          next[idx] = { ...z, flatRate: Number(e.target.value) };
                          setShippingZones(next);
                        }}
                        className="w-20 rounded-lg border border-[#E8D8BE] px-2 py-1 font-bold"
                      />
                    </label>
                    <label className="flex items-center gap-1">
                      <span>Free over ৳:</span>
                      <input
                        type="number"
                        value={z.freeOverAmount ?? ""}
                        onChange={(e) => {
                          const next = [...shippingZones];
                          next[idx] = {
                            ...z,
                            freeOverAmount: e.target.value
                              ? Number(e.target.value)
                              : null,
                          };
                          setShippingZones(next);
                        }}
                        className="w-24 rounded-lg border border-[#E8D8BE] px-2 py-1"
                      />
                    </label>
                    <input
                      type="text"
                      value={z.estimatedDays}
                      onChange={(e) => {
                        const next = [...shippingZones];
                        next[idx] = { ...z, estimatedDays: e.target.value };
                        setShippingZones(next);
                      }}
                      className="w-32 rounded-lg border border-[#E8D8BE] px-2 py-1"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/admin/cms", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            entity: "shipping_zone",
                            id: z.id,
                            flatRate: z.flatRate,
                            freeOverAmount: z.freeOverAmount,
                            estimatedDays: z.estimatedDays,
                          }),
                        });
                        if (res.ok) showToast(`Updated ${z.name}`);
                      }}
                      className="rounded-lg bg-[#4A281B] text-[#FFF9F2] px-3 py-1.5 font-semibold"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === "reports" && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#4A281B]">
                Best-Selling Products Report
              </h2>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8D8BE] text-[#806B5A]">
                  <tr>
                    <th className="py-2 pr-4">Product</th>
                    <th className="py-2 pr-4">Units Sold</th>
                    <th className="py-2 pr-4">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8D8BE]/60">
                  {props.analytics.bestSellingProducts.map((b, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 pr-4 font-semibold">{b.name}</td>
                      <td className="py-2.5 pr-4">{b.units}</td>
                      <td className="py-2.5 pr-4 font-bold text-[#4A281B]">
                        {formatBDT(b.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {section === "newsletter" && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-3">
              <h2 className="font-display text-xl font-bold text-[#4A281B]">
                Newsletter Subscribers ({props.initialSubscribers.length})
              </h2>
              {props.initialSubscribers.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl bg-white border border-[#E8D8BE] px-4 py-2.5 text-sm flex justify-between"
                >
                  <span>{s.email}</span>
                  <span className="text-xs text-[#806B5A] uppercase">
                    {s.locale}
                  </span>
                </div>
              ))}
            </div>
          )}

          {section === "banners" && (
            <AdminBannerManager initialBanners={props.initialBanners} />
          )}

          {/* WEBSITE SETTINGS CMS */}
          {section === "settings" && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-5 max-w-4xl"
            >
              <h2 className="font-display text-2xl font-bold text-[#4A281B]">
                Website &amp; Storefront Settings
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Contact Email
                  </label>
                  <input
                    type="text"
                    value={settings.contactEmail}
                    onChange={(e) =>
                      setSettings({ ...settings, contactEmail: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={settings.contactPhone}
                    onChange={(e) =>
                      setSettings({ ...settings, contactPhone: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    WhatsApp Support Number
                  </label>
                  <input
                    type="text"
                    value={settings.whatsappNumber}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        whatsappNumber: e.target.value,
                      })
                    }
                    placeholder="8801XXXXXXXXX"
                    className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Office / Distribution Address
                  </label>
                  <input
                    type="text"
                    value={settings.officeAddress}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        officeAddress: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    bKash Account Number
                  </label>
                  <input
                    type="text"
                    value={settings.paymentInstructions.bkash.accountNumber}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentInstructions: {
                          ...settings.paymentInstructions,
                          bkash: {
                            ...settings.paymentInstructions.bkash,
                            accountNumber: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nagad Account Number
                  </label>
                  <input
                    type="text"
                    value={settings.paymentInstructions.nagad.accountNumber}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentInstructions: {
                          ...settings.paymentInstructions,
                          nagad: {
                            ...settings.paymentInstructions.nagad,
                            accountNumber: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Rocket Account Number
                  </label>
                  <input
                    type="text"
                    value={settings.paymentInstructions.rocket.accountNumber}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentInstructions: {
                          ...settings.paymentInstructions,
                          rocket: {
                            ...settings.paymentInstructions.rocket,
                            accountNumber: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Facebook Page URL
                  </label>
                  <input
                    type="text"
                    value={settings.socialLinks.facebook}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        socialLinks: {
                          ...settings.socialLinks,
                          facebook: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Footer Brand Description
                </label>
                <textarea
                  rows={2}
                  value={settings.footerDescription}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      footerDescription: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#4A281B] text-[#FFF9F2] px-6 py-2.5 text-sm font-bold hover:bg-[#3A2118]"
              >
                Save Storefront Settings
              </button>
            </form>
          )}

          {section === "admin_users" && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-3 text-sm">
              <h2 className="font-display text-2xl font-bold text-[#4A281B]">
                Role-Based Access Control
              </h2>
              <p className="text-[#5C4435]">
                Admin roles are enforced via PostgreSQL <code>user_roles</code>{" "}
                RLS policies and server-side session verification. Never assign
                admin privileges from client requests.
              </p>
            </div>
          )}

          {section === "audit_logs" && (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-2">
              {props.initialAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-white border border-[#E8D8BE] px-4 py-2.5 text-xs flex flex-wrap justify-between gap-2"
                >
                  <span>
                    <strong className="text-[#4A281B]">{log.action}</strong> —{" "}
                    {log.details} ({log.actorEmail})
                  </span>
                  <span className="text-[#806B5A]">
                    {formatDateShort(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
