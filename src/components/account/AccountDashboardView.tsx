"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Heart,
  MapPin,
  Settings,
  KeyRound,
  LogOut,
  Trash2,
  Plus,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ProductCard } from "@/components/products/ProductCard";
import { useAppStore } from "@/components/providers/AppProviders";
import { useLocale } from "@/lib/i18n/context";
import { formatBDT, formatDateShort } from "@/lib/utils";
import type { Address, Order, Product, UserSession } from "@/types/domain";

export function AccountDashboardView({
  user,
  initialOrders,
  initialAddresses,
  allProducts,
  defaultSection = "orders",
}: {
  user: UserSession;
  initialOrders: Order[];
  initialAddresses: Address[];
  allProducts: Product[];
  defaultSection?: "dashboard" | "orders" | "wishlist" | "addresses" | "profile" | "password";
}) {
  const { locale, t } = useLocale();
  const { wishlistIds, showToast } = useAppStore();
  const router = useRouter();

  const [section, setSection] = useState(defaultSection);
  const [orderTab, setOrderTab] = useState<string>("all");
  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);

  // Profile form
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address form
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrDistrict, setAddrDistrict] = useState("Dhaka");
  const [addrArea, setAddrArea] = useState("");
  const [addrStreet, setAddrStreet] = useState("");

  const filteredOrders =
    orderTab === "all"
      ? initialOrders
      : initialOrders.filter((o) => o.status === orderTab);

  const wishlistProducts = allProducts.filter((p) =>
    wishlistIds.includes(p.id)
  );

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });
      if (res.ok) showToast("Profile updated successfully.");
      else showToast("Could not update profile.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: addrLabel,
        fullName,
        phone: phone || "01700000000",
        district: addrDistrict,
        area: addrArea,
        streetAddress: addrStreet,
        isDefault: addresses.length === 0,
      }),
    });
    const data = await res.json();
    if (res.ok && data.address) {
      setAddresses((prev) => [data.address, ...prev]);
      setAddrArea("");
      setAddrStreet("");
      showToast("Address saved.");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const res = await fetch(`/api/account/addresses?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast("Address removed.");
    }
  };

  const navItems = [
    { id: "dashboard", label: t.account.dashboard, icon: LayoutDashboard },
    { id: "orders", label: t.account.myOrders, icon: ShoppingBag },
    { id: "wishlist", label: t.account.wishlist, icon: Heart },
    { id: "addresses", label: t.account.addresses, icon: MapPin },
    { id: "profile", label: t.account.profileSettings, icon: Settings },
    { id: "password", label: t.account.changePassword, icon: KeyRound },
  ] as const;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
        {/* Left Sidebar matching Reference Image 02 My Account panel */}
        <aside className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-5 shadow-xs">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E8D8BE]">
            <div className="w-11 h-11 rounded-full bg-[#4A281B] text-[#E2B86B] flex items-center justify-center font-bold text-base shrink-0">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm text-[#322219] truncate">
                {user.fullName}
              </p>
              <p className="text-xs text-[#806B5A] capitalize">
                {user.role === "wholesale" ? "Wholesale Partner" : "Customer"}
              </p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[#4A281B] text-[#FFF9F2]"
                      : "text-[#322219] hover:bg-[#F7F0E5]"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${active ? "text-[#E2B86B]" : "text-[#956747]"}`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#B5332A] hover:bg-[#FDF2F2] transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.auth.logout}</span>
            </button>
          </nav>

          {user.role === "wholesale" || user.wholesaleStatus === "approved" ? (
            <Link
              href="/wholesale/portal"
              className="block w-full text-center rounded-xl bg-gradient-to-r from-[#E2B86B] to-[#C49A58] text-[#2B1710] py-2.5 text-xs font-bold"
            >
              Open Wholesale Portal →
            </Link>
          ) : (
            <Link
              href="/wholesale/apply"
              className="block w-full text-center rounded-xl border border-[#C49A58] py-2 text-xs font-semibold text-[#4A281B] hover:bg-[#F7F0E5]"
            >
              Apply for Wholesale Account
            </Link>
          )}
        </aside>

        {/* Main Content Panel */}
        <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-[#E8D8BE] pb-4">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#4A281B]">
              {navItems.find((n) => n.id === section)?.label}
            </h1>
            <BrandLogo variant="light" size="sm" href="" />
          </div>

          {section === "dashboard" && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="rounded-xl bg-white border border-[#E8D8BE] p-4">
                  <p className="text-xs text-[#806B5A]">Total Orders</p>
                  <p className="text-2xl font-bold text-[#4A281B] mt-1">
                    {initialOrders.length}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-[#E8D8BE] p-4">
                  <p className="text-xs text-[#806B5A]">Wishlist Items</p>
                  <p className="text-2xl font-bold text-[#4A281B] mt-1">
                    {wishlistProducts.length}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-[#E8D8BE] p-4">
                  <p className="text-xs text-[#806B5A]">Saved Addresses</p>
                  <p className="text-2xl font-bold text-[#4A281B] mt-1">
                    {addresses.length}
                  </p>
                </div>
              </div>
              <p className="text-sm text-[#5C4435]">
                Signed in as <strong>{user.email}</strong>. Select{" "}
                <strong>My Orders</strong> to review receipts and live dispatch updates.
              </p>
            </div>
          )}

          {(section === "orders" || section === "dashboard") && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 border-b border-[#E8D8BE] pb-3">
                {[
                  { id: "all", label: t.account.allOrders },
                  { id: "pending", label: t.account.pending },
                  { id: "processing", label: t.account.processing },
                  { id: "shipped", label: t.account.shipped },
                  { id: "delivered", label: t.account.delivered },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOrderTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      orderTab === tab.id
                        ? "bg-[#4A281B] text-[#FFF9F2]"
                        : "bg-white border border-[#E8D8BE] text-[#322219]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <p className="text-sm text-[#806B5A] py-6">
                  No orders found in this status.
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="rounded-xl bg-white border border-[#E8D8BE] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#4A281B]">
                            Order #{ord.orderNumber}
                          </p>
                          <p className="text-xs text-[#806B5A]">
                            {t.account.placedOn}:{" "}
                            {formatDateShort(ord.createdAt, locale)}
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[#E2B86B]/30 text-[#4A281B] text-xs font-bold capitalize">
                          {ord.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#E8D8BE]/60">
                        <div className="flex items-center gap-2 overflow-x-auto">
                          {ord.items.slice(0, 4).map((it) => (
                            <div
                              key={it.id}
                              className="relative w-12 h-12 rounded-lg border border-[#E8D8BE] bg-[#FFFDF9] shrink-0 overflow-hidden"
                            >
                              <Image
                                src={it.imageUrl || "/images/prod-niacinamide-serum.jpg"}
                                alt={it.productName}
                                fill
                                sizes="48px"
                                className="object-contain p-1"
                              />
                            </div>
                          ))}
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-[#806B5A]">
                            {t.account.orderTotal}
                          </p>
                          <p className="text-base font-bold text-[#4A281B]">
                            {formatBDT(ord.totalAmount, locale)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === "wishlist" && (
            <div>
              {wishlistProducts.length === 0 ? (
                <p className="text-sm text-[#806B5A]">
                  Your wishlist is empty. Tap the heart icon on any product to save it.
                </p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {section === "addresses" && (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3">
                {addresses.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl bg-white border border-[#E8D8BE] p-4 flex items-start justify-between gap-3"
                  >
                    <div className="text-sm space-y-0.5">
                      <p className="font-bold text-[#4A281B]">{a.label}</p>
                      <p className="font-medium text-[#322219]">
                        {a.fullName} • {a.phone}
                      </p>
                      <p className="text-xs text-[#806B5A]">
                        {a.streetAddress}, {a.area}, {a.district}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(a.id)}
                      className="text-[#B5332A] p-1"
                      aria-label="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="rounded-xl bg-white border border-[#E8D8BE] p-5 space-y-3"
              >
                <h3 className="font-display text-xl font-bold text-[#4A281B] flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> Add New Address
                </h3>
                <input
                  type="text"
                  required
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home / Office)"
                  className="w-full rounded-lg border border-[#E8D8BE] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={addrDistrict}
                  onChange={(e) => setAddrDistrict(e.target.value)}
                  placeholder="District"
                  className="w-full rounded-lg border border-[#E8D8BE] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={addrArea}
                  onChange={(e) => setAddrArea(e.target.value)}
                  placeholder="City / Area"
                  className="w-full rounded-lg border border-[#E8D8BE] px-3 py-2 text-sm"
                />
                <textarea
                  required
                  rows={2}
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="Full Street Address"
                  className="w-full rounded-lg border border-[#E8D8BE] px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#4A281B] text-[#FFF9F2] py-2.5 text-sm font-semibold"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {section === "profile" && (
            <form onSubmit={handleSaveProfile} className="max-w-md space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Email
                </label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full rounded-xl border border-[#E8D8BE] bg-[#F7F0E5] px-3.5 py-2.5 text-sm text-[#806B5A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-xl bg-[#4A281B] text-[#FFF9F2] px-6 py-2.5 text-sm font-semibold"
              >
                {savingProfile ? "Saving..." : "Update Profile"}
              </button>
            </form>
          )}

          {section === "password" && (
            <div className="max-w-md space-y-3 text-sm text-[#5C4435]">
              <p>
                For security, password updates are handled via verified email
                recovery links.
              </p>
              <Link
                href="/forgot-password"
                className="inline-block rounded-xl bg-[#4A281B] text-[#FFF9F2] px-5 py-2.5 text-xs font-semibold"
              >
                Request Password Reset Link
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
