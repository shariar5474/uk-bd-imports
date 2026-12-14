"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  PackageCheck,
  Lock,
  Truck,
  Headphones,
} from "lucide-react";
import { ProductCard } from "@/components/products/ProductCard";
import { useLocale } from "@/lib/i18n/context";
import type { Category, HeroSlide, Product, SiteSettings } from "@/types/domain";

interface HomepageViewProps {
  banners: HeroSlide[];
  categories: Category[];
  products: Product[];
  settings: SiteSettings;
}

const TRUST_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  shield: ShieldCheck,
  package: PackageCheck,
  lock: Lock,
  truck: Truck,
  headphones: Headphones,
};

export function HomepageView({
  banners,
  categories,
  products,
  settings,
}: HomepageViewProps) {
  const { locale, t } = useLocale();
  const heroSlides = banners.filter((b) => b.placement === "hero");
  const promoLeft = banners.find((b) => b.placement === "promo_left");
  const promoRight = banners.find((b) => b.placement === "promo_right");

  const [slideIdx, setSlideIdx] = useState(0);
  const [collectionTab, setCollectionTab] = useState<
    "bestsellers" | "featured" | "trending" | "offers"
  >("bestsellers");

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const activeSlide = heroSlides[slideIdx] || heroSlides[0];

  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 5);
  const curatedMap = {
    bestsellers: products.filter((p) => p.isBestSeller).slice(0, 5),
    featured: products.filter((p) => p.isFeatured).slice(0, 5),
    trending: products.filter((p) => p.isTrending).slice(0, 5),
    offers: products
      .filter((p) => p.salePrice && p.salePrice < p.price)
      .slice(0, 5),
  };

  return (
    <div className="pb-6">
      {/* D. Hero Slider Section */}
      <section className="relative bg-gradient-to-b from-[#EFE2CE] to-[#F7F0E5]">
        <div className="max-w-7xl mx-auto px-4 pt-4 pb-0">
          {activeSlide && (
            <div className="relative rounded-t-2xl overflow-hidden border border-b-0 border-[#E8D8BE] bg-[#F5E9D6] min-h-[340px] sm:min-h-[410px] lg:min-h-[450px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide.id}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.4 }}
                  transition={{ duration: 0.45 }}
                  className="relative w-full h-full min-h-[340px] sm:min-h-[410px] lg:min-h-[450px]"
                >
                  <Image
                    src={activeSlide.imageUrl}
                    alt={activeSlide.title}
                    fill
                    priority
                    sizes="(max-width: 1280px) 100vw, 1280px"
                    className="object-cover object-right"
                  />
                  {/* Soft warm cream left gradient to keep hero copy crisp */}
                  <div className="absolute inset-0 bg-gradient-to-r from-[#F7EFE1] via-[#F7EFE1]/88 sm:via-[#F7EFE1]/75 to-transparent" />

                  <div className="relative z-10 h-full min-h-[340px] sm:min-h-[410px] lg:min-h-[450px] flex items-center px-6 sm:px-12 lg:px-16 py-10">
                    <div className="max-w-lg space-y-4">
                      <p className="text-xs sm:text-sm font-bold tracking-[0.22em] uppercase text-[#75452D]">
                        {locale === "bn"
                          ? activeSlide.eyebrowBn
                          : activeSlide.eyebrow}
                      </p>
                      <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold text-[#4A281B] leading-[1.06]">
                        {locale === "bn"
                          ? activeSlide.titleBn
                          : activeSlide.title}
                      </h1>
                      <p className="text-base sm:text-lg text-[#5C4435] font-medium">
                        {locale === "bn"
                          ? activeSlide.subtitleBn
                          : activeSlide.subtitle}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <Link
                          href={activeSlide.primaryCtaHref}
                          className="inline-flex items-center gap-2 rounded-full bg-[#4A281B] text-[#FFF9F2] px-6 py-3 text-sm font-semibold shadow-md hover:bg-[#3A2118] transition-colors"
                        >
                          <span>
                            {locale === "bn"
                              ? activeSlide.primaryCtaTextBn
                              : activeSlide.primaryCtaText}
                          </span>
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                        {activeSlide.secondaryCtaText && (
                          <Link
                            href={activeSlide.secondaryCtaHref}
                            className="inline-flex items-center gap-2 rounded-full bg-[#FFF9F2]/95 border border-[#4A281B]/45 text-[#4A281B] px-6 py-3 text-sm font-semibold hover:bg-[#E8D8BE]/60 transition-colors"
                          >
                            {locale === "bn"
                              ? activeSlide.secondaryCtaTextBn
                              : activeSlide.secondaryCtaText}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Slider Arrows */}
              {heroSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIdx(
                        (prev) =>
                          (prev - 1 + heroSlides.length) % heroSlides.length
                      )
                    }
                    aria-label="Previous Slide"
                    className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#3A2118]/70 text-[#FFF9F2] items-center justify-center hover:bg-[#3A2118] transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIdx((prev) => (prev + 1) % heroSlides.length)
                    }
                    aria-label="Next Slide"
                    className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#3A2118]/70 text-[#FFF9F2] items-center justify-center hover:bg-[#3A2118] transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
                    {heroSlides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSlideIdx(idx)}
                        aria-label={`Slide ${idx + 1}`}
                        className={`h-2 rounded-full transition-all ${
                          idx === slideIdx
                            ? "w-6 bg-[#4A281B]"
                            : "w-2 bg-[#4A281B]/35"
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* E. Trust / Service Bar (Deep Espresso Band matching Reference 02) */}
          <div className="bg-[#4A281B] text-[#FFF9F2] rounded-b-2xl border border-t-0 border-[#3A2118] shadow-md">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#75452D]/60">
              {settings.trustItems.map((item, idx) => {
                const Icon = TRUST_ICONS[item.icon] || ShieldCheck;
                return (
                  <div
                    key={idx}
                    className="flex items-center gap-3 px-4 py-3.5 justify-start lg:justify-center"
                  >
                    <div className="w-9 h-9 rounded-full border border-[#C49A58]/60 bg-[#3A2118] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#E2B86B]" />
                    </div>
                    <span className="text-xs font-medium leading-snug text-[#F7F0E5]">
                      {locale === "bn" ? item.titleBn : item.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* F. Shop by Category */}
      <section className="max-w-7xl mx-auto px-4 mt-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4A281B]">
            {t.home.shopByCategory}
          </h2>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#75452D] hover:text-[#4A281B]"
          >
            {t.home.viewAllCategories}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.slice(0, 6).map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] overflow-hidden shadow-xs hover:shadow-card-hover hover:border-[#C49A58] transition-all"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-white">
                <Image
                  src={cat.imageUrl}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="py-3 px-2 text-center">
                <h3 className="text-sm font-semibold text-[#322219] group-hover:text-[#75452D] truncate">
                  {locale === "bn" ? cat.nameBn : cat.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* G.1 New Arrivals Section */}
      <section className="max-w-7xl mx-auto px-4 mt-12">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4A281B]">
            {t.home.newArrivals}
          </h2>
          <Link
            href="/new-arrivals"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#75452D] hover:text-[#4A281B]"
          >
            {t.home.viewAll}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* H. Dual Promotional Banners (Beauty Essentials + Wholesale Supply) */}
      <section className="max-w-7xl mx-auto px-4 mt-12 grid md:grid-cols-2 gap-5">
        {promoLeft && (
          <div className="relative rounded-2xl overflow-hidden border border-[#E8D8BE] bg-[#FFF2EE] min-h-[200px] flex items-center shadow-xs">
            <Image
              src={promoLeft.imageUrl}
              alt={promoLeft.title}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-right"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#FFF7F3] via-[#FFF7F3]/85 to-transparent" />
            <div className="relative z-10 p-6 sm:p-8 max-w-xs space-y-2.5">
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#4A281B]">
                {locale === "bn" ? promoLeft.titleBn : promoLeft.title}
              </h3>
              <p className="text-base font-bold text-[#75452D]">
                {locale === "bn" ? promoLeft.subtitleBn : promoLeft.subtitle}
              </p>
              <Link
                href={promoLeft.primaryCtaHref}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A281B] text-[#FFF9F2] px-4 py-2 text-xs font-semibold hover:bg-[#3A2118] transition-colors"
              >
                {locale === "bn"
                  ? promoLeft.primaryCtaTextBn
                  : promoLeft.primaryCtaText}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {promoRight && (
          <div className="relative rounded-2xl overflow-hidden border border-[#E8D8BE] bg-[#F5EAD8] min-h-[200px] flex items-center shadow-xs">
            <Image
              src={promoRight.imageUrl}
              alt={promoRight.title}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-right"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#F7EFE0] via-[#F7EFE0]/85 to-transparent" />
            <div className="relative z-10 p-6 sm:p-8 max-w-xs space-y-2.5">
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#4A281B]">
                {locale === "bn" ? promoRight.titleBn : promoRight.title}
              </h3>
              <p className="text-base font-bold text-[#75452D]">
                {locale === "bn" ? promoRight.subtitleBn : promoRight.subtitle}
              </p>
              <Link
                href={promoRight.primaryCtaHref}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A281B] text-[#FFF9F2] px-4 py-2 text-xs font-semibold hover:bg-[#3A2118] transition-colors"
              >
                {locale === "bn"
                  ? promoRight.primaryCtaTextBn
                  : promoRight.primaryCtaText}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* G.2 Best Sellers / Featured / Trending / Special Offers */}
      <section className="max-w-7xl mx-auto px-4 mt-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "bestsellers", label: t.home.bestSellers },
                { id: "featured", label: t.home.featuredProducts },
                { id: "trending", label: t.home.trendingProducts },
                { id: "offers", label: t.home.specialOffers },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCollectionTab(tab.id)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                  collectionTab === tab.id
                    ? "bg-[#4A281B] text-[#FFF9F2]"
                    : "bg-[#FFF9F2] border border-[#E8D8BE] text-[#4A281B] hover:border-[#C49A58]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Link
            href={
              collectionTab === "offers"
                ? "/offers"
                : collectionTab === "bestsellers"
                  ? "/best-sellers"
                  : "/shop"
            }
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#75452D] hover:text-[#4A281B]"
          >
            {t.home.viewAll}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {curatedMap[collectionTab].map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
