"use client";

import React, { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/products/ProductCard";
import { useLocale } from "@/lib/i18n/context";
import { formatBDT } from "@/lib/utils";
import type { Brand, Category, Product } from "@/types/domain";

interface ShopCatalogViewProps {
  title: string;
  titleBn?: string;
  initialProducts: Product[];
  categories: Category[];
  brands: Brand[];
  initialCategory?: string;
  initialBrand?: string;
  initialSearch?: string;
}

export function ShopCatalogView({
  title,
  titleBn,
  initialProducts,
  categories,
  brands,
  initialCategory = "",
  initialBrand = "",
  initialSearch = "",
}: ShopCatalogViewProps) {
  const { locale, t } = useLocale();
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory ? [initialCategory] : []
  );
  const [selectedBrands, setSelectedBrands] = useState<string[]>(
    initialBrand ? [initialBrand] : []
  );
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<
    "newest" | "price_asc" | "price_desc" | "popularity" | "bestselling"
  >("newest");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const toggleItem = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const filtered = useMemo(() => {
    let list = initialProducts.slice();

    if (selectedCategories.length > 0) {
      list = list.filter((p) => selectedCategories.includes(p.categorySlug));
    }
    if (selectedBrands.length > 0) {
      list = list.filter((p) =>
        selectedBrands.some(
          (slug) =>
            brands.find((b) => b.slug === slug)?.id === p.brandId
        )
      );
    }
    list = list.filter((p) => (p.salePrice ?? p.price) <= maxPrice);
    if (inStockOnly) list = list.filter((p) => p.stockQty > 0);
    if (onSaleOnly) {
      list = list.filter((p) => p.salePrice && p.salePrice < p.price);
    }
    if (minRating > 0) {
      list = list.filter((p) => p.reviewCount > 0 && p.ratingAvg >= minRating);
    }

    switch (sortBy) {
      case "price_asc":
        list.sort((a, b) => (a.salePrice ?? a.price) - (b.salePrice ?? b.price));
        break;
      case "price_desc":
        list.sort((a, b) => (b.salePrice ?? b.price) - (a.salePrice ?? a.price));
        break;
      case "popularity":
        list.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      case "bestselling":
        list.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
        break;
      default:
        list.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }
    return list;
  }, [
    initialProducts,
    selectedCategories,
    selectedBrands,
    brands,
    maxPrice,
    inStockOnly,
    onSaleOnly,
    minRating,
    sortBy,
  ]);

  const clearAll = () => {
    setSelectedCategories([]);
    setSelectedBrands([]);
    setMaxPrice(5000);
    setInStockOnly(false);
    setOnSaleOnly(false);
    setMinRating(0);
  };

  const filterPanel = (
    <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-6">
      <div className="flex items-center justify-between border-b border-[#E8D8BE] pb-3">
        <h2 className="font-display text-xl font-bold text-[#4A281B]">
          {t.shop.filters}
        </h2>
        <button
          type="button"
          onClick={clearAll}
          className="text-xs font-semibold text-[#75452D] hover:underline"
        >
          {t.shop.clearFilters}
        </button>
      </div>

      {/* Category Filter */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-[#322219]">{t.shop.category}</h3>
        <div className="space-y-2">
          {categories.map((cat) => (
            <label
              key={cat.id}
              className="flex items-center justify-between gap-2 text-sm text-[#322219] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(cat.slug)}
                  onChange={() =>
                    toggleItem(
                      selectedCategories,
                      cat.slug,
                      setSelectedCategories
                    )
                  }
                  className="rounded border-[#C49A58] text-[#4A281B] focus:ring-[#C49A58]"
                />
                <span>{locale === "bn" ? cat.nameBn : cat.name}</span>
              </span>
              <span className="text-xs text-[#806B5A]">
                ({cat.productCount ?? 0})
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-2.5 pt-2 border-t border-[#E8D8BE]">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#322219]">
            {t.shop.priceRange}
          </h3>
          <span className="text-xs font-semibold text-[#4A281B]">
            {formatBDT(0, locale)} – {formatBDT(maxPrice, locale)}
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={5000}
          step={100}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#4A281B]"
        />
      </div>

      {/* Brand Filter */}
      <div className="space-y-2.5 pt-2 border-t border-[#E8D8BE]">
        <h3 className="text-sm font-bold text-[#322219]">{t.shop.brand}</h3>
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {brands.map((br) => (
            <label
              key={br.id}
              className="flex items-center justify-between gap-2 text-sm text-[#322219] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(br.slug)}
                  onChange={() =>
                    toggleItem(selectedBrands, br.slug, setSelectedBrands)
                  }
                  className="rounded border-[#C49A58] text-[#4A281B]"
                />
                <span>{br.name}</span>
              </span>
              <span className="text-xs text-[#806B5A]">
                ({br.productCount ?? 0})
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability & Discount */}
      <div className="space-y-2 pt-2 border-t border-[#E8D8BE]">
        <h3 className="text-sm font-bold text-[#322219]">
          {t.shop.availability}
        </h3>
        <label className="flex items-center gap-2 text-sm text-[#322219] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="rounded border-[#C49A58] text-[#4A281B]"
          />
          <span>{t.shop.inStockOnly}</span>
        </label>
        <label className="flex items-center gap-2 text-sm text-[#322219] cursor-pointer">
          <input
            type="checkbox"
            checked={onSaleOnly}
            onChange={(e) => setOnSaleOnly(e.target.checked)}
            className="rounded border-[#C49A58] text-[#4A281B]"
          />
          <span>{t.shop.onSaleOnly}</span>
        </label>
        <label className="flex items-center gap-2 text-sm text-[#322219] cursor-pointer">
          <input
            type="checkbox"
            checked={minRating >= 4}
            onChange={(e) => setMinRating(e.target.checked ? 4 : 0)}
            className="rounded border-[#C49A58] text-[#4A281B]"
          />
          <span>4★ &amp; above (Rated)</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block sticky top-36">{filterPanel}</aside>

        {/* Mobile Filter Drawer */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 bg-black/50"
            />
            <div className="relative z-10 w-80 max-w-full bg-[#F7F0E5] h-full overflow-y-auto p-4">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1.5 rounded-lg bg-white border border-[#E8D8BE]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {filterPanel}
            </div>
          </div>
        )}

        {/* Main Grid */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8D8BE]">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#4A281B]">
                {locale === "bn" && titleBn ? titleBn : title}{" "}
                <span className="text-base font-sans font-normal text-[#806B5A]">
                  ({filtered.length})
                </span>
              </h1>
              {initialSearch && (
                <p className="text-xs text-[#806B5A] mt-0.5">
                  Search results for &ldquo;{initialSearch}&rdquo;
                </p>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-lg bg-[#FFF9F2] border border-[#E8D8BE] px-3 py-2 text-xs font-semibold text-[#4A281B]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {t.shop.filters}
              </button>

              <label className="flex items-center gap-2 text-xs sm:text-sm text-[#806B5A]">
                <span>{t.shop.sortBy}:</span>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as typeof sortBy)
                  }
                  className="rounded-lg bg-[#FFF9F2] border border-[#E8D8BE] px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#322219] focus:outline-none focus:border-[#C49A58]"
                >
                  <option value="newest">{t.shop.sortNewest}</option>
                  <option value="price_asc">{t.shop.sortPriceLow}</option>
                  <option value="price_desc">{t.shop.sortPriceHigh}</option>
                  <option value="popularity">{t.shop.sortPopularity}</option>
                  <option value="bestselling">{t.shop.sortBestSelling}</option>
                </select>
              </label>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-12 text-center space-y-4">
              <p className="text-[#806B5A] font-medium">
                {t.shop.noProductsFound}
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="rounded-xl bg-[#4A281B] text-[#FFF9F2] px-5 py-2.5 text-sm font-semibold"
              >
                {t.shop.clearFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
