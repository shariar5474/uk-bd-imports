"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Minus,
  Plus,
  ShoppingBag,
  ArrowRight,
  Tag,
  Trash2,
} from "lucide-react";
import { useAppStore } from "@/components/providers/AppProviders";
import { useLocale } from "@/lib/i18n/context";
import { formatBDT } from "@/lib/utils";

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    isCartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    couponCode,
    couponDiscount,
    applyCoupon,
    removeCoupon,
  } = useAppStore();
  const { locale, t } = useLocale();
  const [codeInput, setCodeInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [applying, setApplying] = useState(false);

  const estimatedShipping = cartSubtotal >= 5000 || cartSubtotal === 0 ? 0 : 80;
  const total = Math.max(0, cartSubtotal + estimatedShipping - couponDiscount);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setApplying(true);
    setCouponError("");
    const res = await applyCoupon(codeInput.trim());
    if (!res.ok) setCouponError(res.message);
    else setCodeInput("");
    setApplying(false);
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-50 bg-[#2B1710]/55 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            aria-label="Shopping Cart Drawer"
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md overflow-hidden bg-[#FFF9F2] border-l border-[#E8D8BE] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-[#3A2118] text-[#FFF9F2]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#E2B86B]" />
                <h2 className="font-display text-xl font-semibold">
                  {t.cart.yourCart} ({cartCount} {t.cart.items})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#4A281B] text-[#E8D8BE]"
                aria-label="Close Cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[#F7F0E5] border border-[#E8D8BE] flex items-center justify-center">
                    <ShoppingBag className="w-7 h-7 text-[#956747]" />
                  </div>
                  <p className="text-[#806B5A] font-medium">{t.cart.emptyCart}</p>
                  <Link
                    href="/shop"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#4A281B] text-[#FFF9F2] px-5 py-2.5 text-sm font-medium hover:bg-[#75452D] transition-colors"
                  >
                    {t.cart.continueShopping}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3.5 p-3 rounded-xl bg-white border border-[#E8D8BE]"
                  >
                    <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-[#FFFDF9] border border-[#E8D8BE]/60 shrink-0">
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="80px"
                        className="object-contain p-1.5"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="text-sm font-semibold text-[#322219] hover:text-[#75452D] line-clamp-2"
                        >
                          {locale === "bn" ? item.nameBn : item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="text-[#806B5A] hover:text-[#B5332A] p-0.5"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {item.variantTitle && (
                        <p className="text-xs text-[#806B5A] mt-0.5">
                          {item.variantTitle}
                        </p>
                      )}
                      <div className="flex items-center justify-between mt-2.5">
                        <span className="text-sm font-bold text-[#4A281B]">
                          {formatBDT(item.unitPrice, locale)}
                        </span>
                        <div className="inline-flex items-center rounded-lg border border-[#E8D8BE] bg-[#FFF9F2]">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(item.id, item.quantity - 1)
                            }
                            className="p-1.5 text-[#4A281B] hover:bg-[#E8D8BE]/50 rounded-l-lg"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold text-[#322219]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(item.id, item.quantity + 1)
                            }
                            className="p-1.5 text-[#4A281B] hover:bg-[#E8D8BE]/50 rounded-r-lg"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Summary & Checkout */}
            {cart.length > 0 && (
              <div className="border-t border-[#E8D8BE] bg-[#F7F0E5] p-5 space-y-4">
                <form onSubmit={handleApplyCoupon} className="flex gap-2 min-w-0">
                  <div className="relative flex-1 min-w-0">
                    <Tag className="w-4 h-4 text-[#806B5A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder={t.cart.couponPlaceholder}
                      className="w-full min-w-0 rounded-lg border border-[#E8D8BE] bg-white pl-9 pr-3 py-2 text-xs text-[#322219] focus:outline-none focus:border-[#C49A58]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={applying}
                    className="rounded-lg bg-[#75452D] text-[#FFF9F2] px-3.5 py-2 text-xs font-semibold hover:bg-[#4A281B] transition-colors disabled:opacity-60"
                  >
                    {t.cart.applyCoupon}
                  </button>
                </form>
                {couponError && (
                  <p className="text-xs text-[#B5332A]">{couponError}</p>
                )}
                {couponCode && (
                  <div className="flex items-center justify-between text-xs bg-white border border-[#C49A58]/50 rounded-lg px-3 py-1.5">
                    <span className="font-semibold text-[#4A281B]">
                      Coupon: {couponCode} (-{formatBDT(couponDiscount, locale)})
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-[#B5332A] hover:underline"
                    >
                      {t.cart.removeCoupon}
                    </button>
                  </div>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#806B5A]">
                    <span>{t.cart.subtotal}</span>
                    <span className="font-medium text-[#322219]">
                      {formatBDT(cartSubtotal, locale)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#806B5A]">
                    <span>{t.cart.deliveryCharge}</span>
                    <span className="font-medium text-[#322219]">
                      {estimatedShipping === 0
                        ? "Free"
                        : formatBDT(estimatedShipping, locale)}
                    </span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-[#2D6A4F]">
                      <span>{t.cart.discount}</span>
                      <span>-{formatBDT(couponDiscount, locale)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-[#E8D8BE] text-base font-bold text-[#4A281B]">
                    <span>{t.cart.total}</span>
                    <span>{formatBDT(total, locale)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  <Link
                    href="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] py-3 text-sm font-semibold hover:bg-[#3A2118] transition-colors shadow-sm"
                  >
                    {t.cart.proceedToCheckout}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="w-full rounded-xl border border-[#E8D8BE] bg-white py-2.5 text-xs font-semibold text-[#4A281B] hover:bg-[#FFF9F2] transition-colors"
                  >
                    {t.cart.continueShopping}
                  </button>
                </div>

                {/* Payment Method Badges matching Reference 02 */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-semibold text-[#806B5A]">
                  <span className="px-2 py-0.5 rounded bg-white border border-[#E8D8BE]">
                    Cash on Delivery
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white border border-[#E8D8BE] text-[#D12053]">
                    bKash
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white border border-[#E8D8BE] text-[#F15A24]">
                    Nagad
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white border border-[#E8D8BE] text-[#8C3494]">
                    Rocket
                  </span>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
