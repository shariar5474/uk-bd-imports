"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  ShoppingCart,
  Heart,
  Minus,
  Plus,
  ZoomIn,
  ChevronRight,
  Package,
  ShieldCheck,
} from "lucide-react";
import { ProductCard } from "@/components/products/ProductCard";
import { useAppStore } from "@/components/providers/AppProviders";
import { useLocale } from "@/lib/i18n/context";
import { computeDiscountPercent, formatBDT, formatDateShort } from "@/lib/utils";
import type { Product, ProductReview } from "@/types/domain";

interface ProductDetailViewProps {
  product: Product;
  reviews: ProductReview[];
  relatedProducts: Product[];
}

export function ProductDetailView({
  product,
  reviews: initialReviews,
  relatedProducts,
}: ProductDetailViewProps) {
  const { locale, t } = useLocale();
  const {
    addToCart,
    setCartOpen,
    toggleWishlist,
    isWishlisted,
    showToast,
  } = useAppStore();
  const router = useRouter();

  const gallery =
    product.images.length > 0 ? product.images : [product.thumbnailUrl];
  const [selectedImg, setSelectedImg] = useState(gallery[0]);
  const [zoomed, setZoomed] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.variants[0]?.id ?? null
  );
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<"info" | "reviews">("info");
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);

  // Review form state
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const selectedVariant = product.variants.find(
    (v) => v.id === selectedVariantId
  );
  const basePrice = selectedVariant ? selectedVariant.price : product.price;
  const salePrice = selectedVariant
    ? selectedVariant.salePrice
    : product.salePrice;
  const effectivePrice = salePrice ?? basePrice;
  const discountPct = computeDiscountPercent(basePrice, salePrice);
  const stockQty = selectedVariant ? selectedVariant.stockQty : product.stockQty;
  const saved = isWishlisted(product.id);

  const handleBuyNow = () => {
    addToCart(product, qty, selectedVariantId);
    router.push("/checkout");
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          authorName,
          rating,
          title: reviewTitle,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not post review", "error");
        return;
      }
      setReviews((prev) => [data.review, ...prev]);
      setAuthorName("");
      setReviewTitle("");
      setComment("");
      showToast("Review submitted successfully.");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-7 space-y-12">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#806B5A]">
        <Link href="/" className="hover:text-[#4A281B]">
          {t.nav.home}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link
          href={`/shop?category=${product.categorySlug}`}
          className="hover:text-[#4A281B]"
        >
          {product.categoryName}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-[#322219] font-medium truncate">
          {locale === "bn" ? product.nameBn : product.name}
        </span>
      </nav>

      {/* Main Product Layout matching Reference Image 02 top-right panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 sm:p-8 shadow-xs">
        {/* Left Gallery: Vertical Thumbnails + Main Image with Zoom */}
        <div className="lg:col-span-6 flex flex-col-reverse sm:flex-row gap-4">
          <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:w-20 shrink-0">
            {gallery.map((imgUrl, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedImg(imgUrl)}
                className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white border overflow-hidden shrink-0 transition-all ${
                  selectedImg === imgUrl
                    ? "border-[#4A281B] ring-2 ring-[#C49A58]/50"
                    : "border-[#E8D8BE] hover:border-[#956747]"
                }`}
              >
                <Image
                  src={imgUrl}
                  alt={`${product.name} thumbnail ${idx + 1}`}
                  fill
                  sizes="80px"
                  className="object-contain p-1.5"
                />
              </button>
            ))}
          </div>

          <div
            onClick={() => setZoomed((z) => !z)}
            className="relative flex-1 aspect-square rounded-2xl bg-white border border-[#E8D8BE] overflow-hidden cursor-zoom-in group"
          >
            <Image
              src={selectedImg}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 480px"
              className={`object-contain p-6 transition-transform duration-300 ${
                zoomed ? "scale-150" : "group-hover:scale-105"
              }`}
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#FFF9F2]/90 border border-[#E8D8BE] px-2.5 py-1 text-[11px] font-medium text-[#4A281B]">
              <ZoomIn className="w-3.5 h-3.5" />
              {zoomed ? "Reset Zoom" : "Click to Zoom"}
            </span>
          </div>
        </div>

        {/* Right Details Panel */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#956747]">
                {product.brandName} • {t.product.sku}:{" "}
                {selectedVariant?.sku || product.sku}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full font-semibold ${
                  stockQty > product.lowStockThreshold
                    ? "bg-[#E9F5EE] text-[#226643]"
                    : stockQty > 0
                      ? "bg-[#FDF4E2] text-[#8E5D11]"
                      : "bg-[#FDF2F2] text-[#B5332A]"
                }`}
              >
                {stockQty > product.lowStockThreshold
                  ? `${t.product.inStock} (${stockQty})`
                  : stockQty > 0
                    ? `${t.product.lowStock} (${stockQty} left)`
                    : t.product.outOfStock}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#322219] leading-tight">
              {locale === "bn" ? product.nameBn : product.name}
            </h1>

            {reviews.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex text-[#D9A13B]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(product.ratingAvg || 5)
                          ? "fill-[#D9A13B]"
                          : "text-[#E8D8BE]"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-medium text-[#806B5A]">
                  ({reviews.length} {t.product.reviews})
                </span>
              </div>
            )}

            {/* Price Row matching Reference 02 */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="text-3xl font-bold text-[#4A281B]">
                {formatBDT(effectivePrice, locale)}
              </span>
              {salePrice && salePrice < basePrice && (
                <>
                  <span className="text-lg line-through text-[#806B5A]">
                    {formatBDT(basePrice, locale)}
                  </span>
                  <span className="rounded-md bg-[#B5332A] text-white text-xs font-bold px-2.5 py-1">
                    -{discountPct}%
                  </span>
                </>
              )}
            </div>

            <p className="text-sm text-[#5C4435] leading-relaxed">
              {locale === "bn"
                ? product.shortDescriptionBn
                : product.shortDescription}
            </p>

            {/* Variant Selection */}
            {product.variants.length > 0 && (
              <div className="space-y-2 pt-1">
                <span className="text-xs font-bold uppercase tracking-wide text-[#322219]">
                  Select Option:
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        selectedVariantId === v.id
                          ? "bg-[#4A281B] border-[#4A281B] text-[#FFF9F2]"
                          : "bg-white border-[#E8D8BE] text-[#322219] hover:border-[#C49A58]"
                      }`}
                    >
                      {locale === "bn" && v.titleBn ? v.titleBn : v.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Stepper */}
            <div className="space-y-2 pt-1">
              <span className="text-xs font-bold uppercase tracking-wide text-[#322219]">
                {t.product.quantity}:
              </span>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center rounded-xl border border-[#E8D8BE] bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-[#4A281B] hover:bg-[#F7F0E5] rounded-l-xl"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-bold text-[#322219]">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQty((q) => Math.min(Math.max(1, stockQty), q + 1))
                    }
                    className="p-2.5 text-[#4A281B] hover:bg-[#F7F0E5] rounded-r-xl"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* CTA Buttons matching Reference 02: Add to Cart (Espresso) + Buy Now (Gold) + Wishlist */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={stockQty <= 0}
                onClick={() => {
                  addToCart(product, qty, selectedVariantId);
                  setCartOpen(true);
                }}
                data-testid="pdp-add-to-cart"
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] py-3.5 px-5 text-sm font-bold hover:bg-[#3A2118] transition-colors disabled:opacity-50"
              >
                <ShoppingCart className="w-4 h-4" />
                {t.product.addToCart}
              </button>

              <button
                type="button"
                disabled={stockQty <= 0}
                onClick={handleBuyNow}
                className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E2B86B] to-[#C49A58] text-[#2B1710] py-3.5 px-5 text-sm font-bold hover:brightness-105 transition-all disabled:opacity-50"
              >
                {t.product.buyNow}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Save to Wishlist"
                className={`p-3.5 rounded-xl border transition-colors ${
                  saved
                    ? "bg-[#4A281B] border-[#4A281B] text-[#E2B86B]"
                    : "bg-white border-[#E8D8BE] text-[#4A281B] hover:border-[#C49A58]"
                }`}
              >
                <Heart className={`w-5 h-5 ${saved ? "fill-[#E2B86B]" : ""}`} />
              </button>
            </div>

            {product.isWholesaleAvailable && (
              <div className="flex items-center justify-between rounded-xl bg-[#F7F0E5] border border-[#E8D8BE] px-4 py-2.5 text-xs">
                <span className="flex items-center gap-2 text-[#4A281B] font-medium">
                  <Package className="w-4 h-4 text-[#956747]" />
                  Bulk orders available (MOQ: {product.wholesaleMinQty}+ units)
                </span>
                <Link
                  href="/wholesale"
                  className="font-bold text-[#75452D] hover:underline"
                >
                  Wholesale Portal →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Product Information & Reviews Tabs */}
      <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 sm:p-8 space-y-6">
        <div className="flex gap-6 border-b border-[#E8D8BE]">
          <button
            type="button"
            onClick={() => setActiveTab("info")}
            className={`pb-3 text-sm font-bold border-b-2 transition-colors ${
              activeTab === "info"
                ? "border-[#4A281B] text-[#4A281B]"
                : "border-transparent text-[#806B5A] hover:text-[#322219]"
            }`}
          >
            {t.product.information}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`pb-3 text-sm font-bold border-b-2 transition-colors ${
              activeTab === "reviews"
                ? "border-[#4A281B] text-[#4A281B]"
                : "border-transparent text-[#806B5A] hover:text-[#322219]"
            }`}
          >
            {t.product.customerReviews} ({reviews.length})
          </button>
        </div>

        {activeTab === "info" ? (
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h3 className="font-display text-xl font-bold text-[#4A281B]">
                {t.product.description}
              </h3>
              <p className="text-sm text-[#5C4435] leading-relaxed">
                {locale === "bn" ? product.descriptionBn : product.description}
              </p>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl bg-white border border-[#E8D8BE] p-3.5">
                <dt className="text-xs text-[#806B5A]">{t.product.origin}</dt>
                <dd className="font-semibold text-[#322219] mt-0.5">
                  {product.originCountry}
                </dd>
              </div>
              {product.batchCode && (
                <div className="rounded-xl bg-white border border-[#E8D8BE] p-3.5">
                  <dt className="text-xs text-[#806B5A]">{t.product.batch}</dt>
                  <dd className="font-semibold text-[#322219] mt-0.5">
                    {product.batchCode}
                  </dd>
                </div>
              )}
              {product.expiryInfo && (
                <div className="rounded-xl bg-white border border-[#E8D8BE] p-3.5">
                  <dt className="text-xs text-[#806B5A]">{t.product.expiry}</dt>
                  <dd className="font-semibold text-[#322219] mt-0.5">
                    {product.expiryInfo}
                  </dd>
                </div>
              )}
              {product.allergens && (
                <div className="rounded-xl bg-white border border-[#E8D8BE] p-3.5">
                  <dt className="text-xs text-[#806B5A]">
                    {t.product.allergens}
                  </dt>
                  <dd className="font-semibold text-[#322219] mt-0.5">
                    {product.allergens}
                  </dd>
                </div>
              )}
              {product.ingredients && (
                <div className="sm:col-span-2 rounded-xl bg-white border border-[#E8D8BE] p-3.5">
                  <dt className="text-xs text-[#806B5A]">
                    {t.product.ingredients}
                  </dt>
                  <dd className="text-xs text-[#322219] mt-1 leading-relaxed">
                    {product.ingredients}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        ) : (
          <div className="grid md:grid-cols-12 gap-8">
            <div className="md:col-span-7 space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#806B5A]">
                  No reviews yet. Be the first to review this product.
                </p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl bg-white border border-[#E8D8BE] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-[#322219] flex items-center gap-2">
                        {rev.authorName}
                        {rev.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#226643]">
                            <ShieldCheck className="w-3.5 h-3.5" /> Verified
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-[#806B5A]">
                        {formatDateShort(rev.createdAt, locale)}
                      </span>
                    </div>
                    <div className="flex text-[#D9A13B]">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3.5 h-3.5 ${
                            idx < rev.rating ? "fill-[#D9A13B]" : "text-[#E8D8BE]"
                          }`}
                        />
                      ))}
                    </div>
                    {rev.title && (
                      <p className="text-sm font-semibold text-[#4A281B]">
                        {rev.title}
                      </p>
                    )}
                    <p className="text-sm text-[#5C4435]">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSubmitReview}
              className="md:col-span-5 rounded-xl bg-white border border-[#E8D8BE] p-5 space-y-3 h-fit"
            >
              <h3 className="font-display text-xl font-bold text-[#4A281B]">
                {t.product.writeReview}
              </h3>
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your Name"
                className="w-full rounded-lg border border-[#E8D8BE] px-3 py-2 text-sm"
              />
              <div className="flex items-center gap-2 text-sm">
                <span>Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating
                          ? "fill-[#D9A13B] text-[#D9A13B]"
                          : "text-[#E8D8BE]"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline (Optional)"
                className="w-full rounded-lg border border-[#E8D8BE] px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with this product..."
                className="w-full rounded-lg border border-[#E8D8BE] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full rounded-xl bg-[#4A281B] text-[#FFF9F2] py-2.5 text-sm font-semibold hover:bg-[#3A2118]"
              >
                {t.product.submitReview}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4A281B]">
            {t.product.relatedProducts}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {relatedProducts.slice(0, 5).map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
