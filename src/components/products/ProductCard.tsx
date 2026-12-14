"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingCart, Star, Eye } from "lucide-react";
import { useAppStore } from "@/components/providers/AppProviders";
import { useLocale } from "@/lib/i18n/context";
import { computeDiscountPercent, formatBDT } from "@/lib/utils";
import type { Product } from "@/types/domain";

export function ProductCard({ product }: { product: Product }) {
  const { locale, t } = useLocale();
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    setQuickViewProduct,
    setCartOpen,
  } = useAppStore();

  const saved = isWishlisted(product.id);
  const effectivePrice = product.salePrice ?? product.price;
  const discountPct = computeDiscountPercent(product.price, product.salePrice);
  const outOfStock = product.stockQty <= 0;

  return (
    <article
      data-testid={`product-card-${product.slug}`}
      className="group relative flex flex-col rounded-2xl bg-white border border-[#E8D8BE] overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover"
    >
      {/* Top Badges & Wishlist */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between pointer-events-none">
        {discountPct > 0 ? (
          <span className="rounded-md bg-[#B5332A] text-white text-[11px] font-bold px-2 py-0.5 shadow-xs">
            -{discountPct}%
          </span>
        ) : outOfStock ? (
          <span className="rounded-md bg-[#322219]/85 text-white text-[11px] font-semibold px-2 py-0.5">
            {t.product.outOfStock}
          </span>
        ) : (
          <span />
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={`Wishlist ${product.name}`}
          className={`pointer-events-auto w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
            saved
              ? "bg-[#4A281B] border-[#4A281B] text-[#E2B86B]"
              : "bg-white/95 border-[#E8D8BE] text-[#75452D] hover:border-[#C49A58] hover:text-[#4A281B]"
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? "fill-[#E2B86B]" : ""}`} />
        </button>
      </div>

      {/* Product Studio Image Stage */}
      <div className="relative aspect-square w-full bg-[#FFFDF9] overflow-hidden border-b border-[#E8D8BE]/50">
        <Link
          href={`/products/${product.slug}`}
          className="block w-full h-full relative"
        >
          <Image
            src={product.thumbnailUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-contain p-4 transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Quick View Hover Pill */}
        <button
          type="button"
          onClick={() => setQuickViewProduct(product)}
          className="hidden sm:inline-flex items-center gap-1.5 absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-full bg-[#3A2118]/90 text-[#FFF9F2] px-3 py-1 text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#4A281B]"
        >
          <Eye className="w-3.5 h-3.5" />
          {t.product.quickView}
        </button>
      </div>

      {/* Product Info */}
      <div className="flex-1 p-3.5 flex flex-col justify-between gap-2.5">
        <div>
          <div className="text-[11px] font-medium text-[#806B5A] uppercase tracking-wide mb-0.5">
            {product.brandName}
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="text-sm font-semibold text-[#322219] hover:text-[#75452D] line-clamp-2 leading-snug"
          >
            {locale === "bn" ? product.nameBn : product.name}
          </Link>

          {product.reviewCount > 0 && (
            <div className="flex items-center gap-1 mt-1.5">
              <div className="flex text-[#D9A13B]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3 h-3 ${
                      i < Math.round(product.ratingAvg)
                        ? "fill-[#D9A13B]"
                        : "text-[#E8D8BE]"
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] text-[#806B5A]">
                ({product.reviewCount})
              </span>
            </div>
          )}
        </div>

        {/* Price + Square Espresso Cart Button matching Reference 02 */}
        <div className="flex items-end justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-base font-bold text-[#4A281B]">
              {formatBDT(effectivePrice, locale)}
            </span>
            {product.salePrice && product.salePrice < product.price && (
              <span className="text-xs line-through text-[#806B5A]">
                {formatBDT(product.price, locale)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => {
              addToCart(product, 1);
              setCartOpen(true);
            }}
            data-testid={`add-to-cart-${product.slug}`}
            aria-label={`Add ${product.name} to cart`}
            className="w-9 h-9 rounded-lg bg-[#4A281B] text-[#FFF9F2] flex items-center justify-center shrink-0 hover:bg-[#75452D] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
