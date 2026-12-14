"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, Star, ShoppingCart, Heart, Minus, Plus } from "lucide-react";
import { useAppStore } from "@/components/providers/AppProviders";
import { useLocale } from "@/lib/i18n/context";
import { computeDiscountPercent, formatBDT } from "@/lib/utils";

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    setCartOpen,
    toggleWishlist,
    isWishlisted,
  } = useAppStore();
  const { locale, t } = useLocale();
  const [qty, setQty] = useState(1);

  if (!quickViewProduct) return null;
  const p = quickViewProduct;
  const effectivePrice = p.salePrice ?? p.price;
  const discountPct = computeDiscountPercent(p.price, p.salePrice);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setQuickViewProduct(null)}
          className="fixed inset-0 bg-[#2B1710]/60 backdrop-blur-xs"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          className="relative z-10 w-full max-w-2xl rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] shadow-2xl overflow-hidden grid md:grid-cols-2"
        >
          <button
            type="button"
            onClick={() => setQuickViewProduct(null)}
            className="absolute right-3 top-3 z-20 p-2 rounded-full bg-white/90 border border-[#E8D8BE] text-[#4A281B] hover:bg-[#4A281B] hover:text-white transition-colors"
            aria-label="Close Quick View"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative bg-white min-h-[260px] sm:min-h-[340px] flex items-center justify-center p-6 border-b md:border-b-0 md:border-r border-[#E8D8BE]">
            <Image
              src={p.thumbnailUrl}
              alt={p.name}
              fill
              sizes="(max-width: 768px) 100vw, 340px"
              className="object-contain p-6"
            />
            {discountPct > 0 && (
              <span className="absolute left-3 top-3 rounded-md bg-[#B5332A] text-white text-xs font-bold px-2 py-0.5">
                -{discountPct}%
              </span>
            )}
          </div>

          <div className="p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#956747]">
                {p.brandName} • {p.originCountry}
              </div>
              <h3 className="font-display text-2xl font-bold text-[#322219] leading-snug">
                {locale === "bn" ? p.nameBn : p.name}
              </h3>

              {p.reviewCount > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-[#806B5A]">
                  <div className="flex text-[#D9A13B]">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < Math.round(p.ratingAvg)
                            ? "fill-[#D9A13B]"
                            : "text-[#E8D8BE]"
                        }`}
                      />
                    ))}
                  </div>
                  <span>
                    ({p.reviewCount} {t.product.reviews})
                  </span>
                </div>
              )}

              <div className="flex items-baseline gap-2.5 pt-1">
                <span className="text-2xl font-bold text-[#4A281B]">
                  {formatBDT(effectivePrice, locale)}
                </span>
                {p.salePrice && p.salePrice < p.price && (
                  <span className="text-sm line-through text-[#806B5A]">
                    {formatBDT(p.price, locale)}
                  </span>
                )}
              </div>

              <p className="text-sm text-[#806B5A] leading-relaxed">
                {locale === "bn" ? p.shortDescriptionBn : p.shortDescription}
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[#322219]">
                  {t.product.quantity}:
                </span>
                <div className="inline-flex items-center rounded-lg border border-[#E8D8BE] bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-2 text-[#4A281B]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-sm font-semibold">{qty}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setQty((q) => Math.min(Math.max(1, p.stockQty), q + 1))
                    }
                    className="p-2 text-[#4A281B]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={p.stockQty <= 0}
                  onClick={() => {
                    addToCart(p, qty);
                    setQuickViewProduct(null);
                    setCartOpen(true);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] py-2.5 px-4 text-sm font-semibold hover:bg-[#3A2118] transition-colors disabled:opacity-50"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {t.product.addToCart}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(p.id)}
                  className={`p-2.5 rounded-xl border transition-colors ${
                    isWishlisted(p.id)
                      ? "bg-[#4A281B] border-[#4A281B] text-[#E2B86B]"
                      : "bg-white border-[#E8D8BE] text-[#4A281B] hover:border-[#C49A58]"
                  }`}
                  aria-label="Toggle wishlist"
                >
                  <Heart
                    className={`w-5 h-5 ${
                      isWishlisted(p.id) ? "fill-[#E2B86B]" : ""
                    }`}
                  />
                </button>
              </div>

              <Link
                href={`/products/${p.slug}`}
                onClick={() => setQuickViewProduct(null)}
                className="block text-center text-xs font-semibold text-[#75452D] hover:underline pt-1"
              >
                View Full Product Details →
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
