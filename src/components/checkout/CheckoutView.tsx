"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Lock,
  Upload,
  CheckCircle2,
  Tag,
} from "lucide-react";
import { useAppStore } from "@/components/providers/AppProviders";
import { useLocale } from "@/lib/i18n/context";
import { formatBDT } from "@/lib/utils";
import type {
  Address,
  PaymentMethod,
  SiteSettings,
  UserSession,
} from "@/types/domain";

const DISTRICTS = [
  "Dhaka",
  "Gazipur",
  "Narayanganj",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
  "Cumilla",
  "Bogura",
  "Cox's Bazar",
];

export function CheckoutView({
  user,
  addresses,
  settings,
}: {
  user: UserSession | null;
  addresses: Address[];
  settings: SiteSettings;
}) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const {
    cart,
    cartSubtotal,
    couponCode,
    couponDiscount,
    applyCoupon,
    removeCoupon,
    clearCart,
    showToast,
  } = useAppStore();

  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];

  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `ukbd-${Date.now()}-${Math.random()}`
  );

  const [fullName, setFullName] = useState(
    defaultAddr?.fullName || user?.fullName || ""
  );
  const [phone, setPhone] = useState(defaultAddr?.phone || user?.phone || "");
  const [email, setEmail] = useState(user?.email || "");
  const [district, setDistrict] = useState(defaultAddr?.district || "Dhaka");
  const [area, setArea] = useState(defaultAddr?.area || "");
  const [streetAddress, setStreetAddress] = useState(
    defaultAddr?.streetAddress || ""
  );
  const [instructions, setInstructions] = useState("");

  const [shippingFee, setShippingFee] = useState(80);
  const [shippingZoneName, setShippingZoneName] = useState("Dhaka Metro");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [transactionId, setTransactionId] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);

  const [couponInput, setCouponInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(
      `/api/shipping/quote?district=${encodeURIComponent(district)}&subtotal=${cartSubtotal}`
    )
      .then((r) => r.json())
      .then((data) => {
        if (typeof data.fee === "number") {
          setShippingFee(data.fee);
          setShippingZoneName(data.zoneName || district);
        }
      })
      .catch(() => {});
  }, [district, cartSubtotal]);

  const totalAmount = Math.max(0, cartSubtotal + shippingFee - couponDiscount);

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads/payment-proof", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Upload failed", "error");
        return;
      }
      setProofUrl(data.path);
      showToast("Payment proof attached securely.");
    } finally {
      setUploadingProof(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          customerName: fullName,
          customerPhone: phone,
          customerEmail: email,
          shippingDistrict: district,
          shippingArea: area,
          shippingAddress: streetAddress,
          deliveryInstructions: instructions,
          paymentMethod,
          transactionId,
          senderPhone,
          paidAmount: totalAmount,
          proofUrl,
          couponCode,
          items: cart.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not complete order.");
        return;
      }
      clearCart();
      router.push(`/order-confirmation/${data.orderNumber}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#4A281B]">
          {t.checkout.title}
        </h1>
        <p className="text-[#806B5A]">{t.cart.emptyCart}</p>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] px-6 py-3 text-sm font-semibold"
        >
          {t.cart.continueShopping}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A281B] mb-6">
        {t.checkout.title}
      </h1>

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Delivery & Payment */}
        <div className="lg:col-span-7 space-y-6">
          {/* Delivery Details */}
          <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-4 shadow-xs">
            <h2 className="font-display text-2xl font-bold text-[#4A281B]">
              {t.checkout.shippingDetails}
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#322219] mb-1">
                  {t.checkout.fullName} *
                </label>
                <input
                  type="text"
                  required
                  data-testid="checkout-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#322219] mb-1">
                  {t.checkout.phone} *
                </label>
                <input
                  type="tel"
                  required
                  data-testid="checkout-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#322219] mb-1">
                  {t.checkout.email} *
                </label>
                <input
                  type="email"
                  required
                  data-testid="checkout-email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#322219] mb-1">
                  {t.checkout.district} *
                </label>
                <select
                  data-testid="checkout-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
                >
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#322219] mb-1">
                  {t.checkout.area} *
                </label>
                <input
                  type="text"
                  required
                  data-testid="checkout-area"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Banani / Dhanmondi / Agrabad"
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#322219] mb-1">
                  {t.checkout.instructions}
                </label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Optional gate/timing note"
                  className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                {t.checkout.address} *
              </label>
              <textarea
                required
                rows={2}
                data-testid="checkout-address"
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder="House, Road, Block, Apartment"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Payment Method Selection */}
          <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-4 shadow-xs">
            <h2 className="font-display text-2xl font-bold text-[#4A281B]">
              {t.checkout.paymentMethod}
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  { id: "cod", label: t.checkout.cod, accent: "#4A281B" },
                  { id: "bkash", label: t.checkout.bkash, accent: "#D12053" },
                  { id: "nagad", label: t.checkout.nagad, accent: "#F15A24" },
                  { id: "rocket", label: t.checkout.rocket, accent: "#8C3494" },
                ] as const
              ).map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  data-testid={`payment-${pm.id}`}
                  className={`rounded-xl border p-3 text-center text-xs sm:text-sm font-bold transition-all ${
                    paymentMethod === pm.id
                      ? "bg-[#4A281B] border-[#4A281B] text-[#FFF9F2] shadow-sm"
                      : "bg-white border-[#E8D8BE] text-[#322219] hover:border-[#C49A58]"
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>

            {paymentMethod !== "cod" && (
              <div className="rounded-xl bg-white border border-[#C49A58]/60 p-4 space-y-4">
                <div className="text-xs text-[#5C4435] space-y-1 bg-[#F7F0E5] p-3 rounded-lg">
                  <p className="font-bold text-[#4A281B]">
                    {settings.paymentInstructions[paymentMethod].accountType}:{" "}
                    <span className="font-mono">
                      {settings.paymentInstructions[paymentMethod].accountNumber}
                    </span>
                  </p>
                  <p>
                    {settings.paymentInstructions[paymentMethod].instructions}
                  </p>
                  <p className="font-semibold text-[#4A281B]">
                    Amount Due: {formatBDT(totalAmount, locale)}
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#322219] mb-1">
                      {t.checkout.transactionId} *
                    </label>
                    <input
                      type="text"
                      required
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="e.g. TRX9A7201B"
                      className="w-full rounded-xl border border-[#E8D8BE] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#322219] mb-1">
                      {t.checkout.senderPhone} *
                    </label>
                    <input
                      type="tel"
                      required
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full rounded-xl border border-[#E8D8BE] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#322219] mb-1.5">
                    {t.checkout.paymentProof}
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-dashed border-[#C49A58] bg-[#FFF9F2] px-4 py-3 text-xs font-medium text-[#4A281B] cursor-pointer hover:bg-[#F7F0E5]">
                    <Upload className="w-4 h-4 text-[#956747]" />
                    <span>
                      {uploadingProof
                        ? "Uploading securely..."
                        : proofUrl
                          ? "Payment proof attached ✓"
                          : "Upload JPG, PNG, WEBP, or PDF receipt (max 5MB)"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleProofUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Summary matching Reference 02 */}
        <aside className="lg:col-span-5 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-5 shadow-xs lg:sticky lg:top-36">
          <h2 className="font-display text-2xl font-bold text-[#4A281B]">
            {t.cart.orderSummary}
          </h2>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 pb-3 border-b border-[#E8D8BE]/60"
              >
                <div className="relative w-14 h-14 rounded-lg bg-white border border-[#E8D8BE] shrink-0 overflow-hidden">
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    sizes="56px"
                    className="object-contain p-1"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#322219] line-clamp-1">
                    {locale === "bn" ? item.nameBn : item.name}
                  </p>
                  <p className="text-[11px] text-[#806B5A]">
                    Qty: {item.quantity} × {formatBDT(item.unitPrice, locale)}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#4A281B]">
                  {formatBDT(item.unitPrice * item.quantity, locale)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon Box */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-4 h-4 text-[#806B5A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder={t.cart.couponPlaceholder}
                className="w-full rounded-xl border border-[#E8D8BE] bg-white pl-9 pr-3 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => applyCoupon(couponInput)}
              className="rounded-xl bg-[#75452D] text-[#FFF9F2] px-4 py-2 text-xs font-semibold"
            >
              {t.cart.applyCoupon}
            </button>
          </div>
          {couponCode && (
            <div className="flex items-center justify-between text-xs bg-[#E9F5EE] text-[#226643] px-3 py-2 rounded-lg">
              <span className="flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> {couponCode} applied
              </span>
              <button
                type="button"
                onClick={removeCoupon}
                className="underline font-semibold"
              >
                {t.cart.removeCoupon}
              </button>
            </div>
          )}

          <div className="space-y-2 text-sm border-t border-[#E8D8BE] pt-4">
            <div className="flex justify-between text-[#806B5A]">
              <span>{t.cart.subtotal}</span>
              <span className="font-semibold text-[#322219]">
                {formatBDT(cartSubtotal, locale)}
              </span>
            </div>
            <div className="flex justify-between text-[#806B5A]">
              <span>
                {t.cart.deliveryCharge} ({shippingZoneName})
              </span>
              <span className="font-semibold text-[#322219]">
                {shippingFee === 0 ? "Free" : formatBDT(shippingFee, locale)}
              </span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#226643]">
                <span>{t.cart.discount}</span>
                <span>-{formatBDT(couponDiscount, locale)}</span>
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-[#E8D8BE] text-lg font-bold text-[#4A281B]">
              <span>{t.cart.total}</span>
              <span>{formatBDT(totalAmount, locale)}</span>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-[#FDF2F2] border border-[#E5B4B0] p-3 text-xs font-semibold text-[#B5332A]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            data-testid="place-order-button"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] py-3.5 text-sm font-bold hover:bg-[#3A2118] transition-colors disabled:opacity-60"
          >
            <Lock className="w-4 h-4 text-[#E2B86B]" />
            <span>{submitting ? "Processing..." : t.checkout.placeOrder}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </form>
    </div>
  );
}
