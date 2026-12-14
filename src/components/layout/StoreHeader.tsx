"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Heart,
  User,
  ShoppingCart,
  Menu,
  X,
  Plane,
  ChevronDown,
  Tag,
  ArrowRight,
  Globe,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useAppStore } from "@/components/providers/AppProviders";
import { useLocale } from "@/lib/i18n/context";
import { formatBDT } from "@/lib/utils";
import type { Category, Product, SiteSettings, UserSession } from "@/types/domain";

interface StoreHeaderProps {
  categories: Category[];
  settings: SiteSettings;
  user: UserSession | null;
}

export function StoreHeader({ categories, settings, user }: StoreHeaderProps) {
  const { locale, setLocale, t } = useLocale();
  const { cartCount, setCartOpen, wishlistIds } = useAppStore();
  const router = useRouter();
  const pathname = usePathname();

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setSuggestions((data.products || []).slice(0, 5));
        setShowSuggestions(true);
      } catch {
        // ignore
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    const q = searchQuery.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/shop", label: t.nav.shop },
    { href: "/shop?category=cosmetics", label: t.nav.cosmetics },
    { href: "/shop?category=beauty-skincare", label: t.nav.skincare },
    { href: "/shop?category=chocolates", label: t.nav.chocolates },
    { href: "/shop?category=baby-food-care", label: t.nav.babyCare },
    { href: "/wholesale", label: t.nav.wholesale },
  ];

  return (
    <header className="sticky top-0 z-40 w-full shadow-md">
      {/* A. Top Announcement Bar */}
      <div className="bg-[#2B1710] text-[#E8D8BE] text-xs border-b border-[#75452D]/35">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 md:gap-5 overflow-x-auto no-scrollbar whitespace-nowrap">
            {settings.announcementItems.map((item, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && (
                  <span className="text-[#956747]/60 hidden sm:inline">|</span>
                )}
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {idx === 0 && (
                    <Plane className="w-3.5 h-3.5 text-[#E2B86B] shrink-0" />
                  )}
                  <span>{locale === "bn" ? item.textBn : item.text}</span>
                </span>
              </React.Fragment>
            ))}
          </div>

          {/* Language Switcher matching Reference 02 top-right */}
          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center gap-1 shrink-0 rounded-md border border-[#C49A58]/40 bg-[#3A2118] px-2 py-0.5"
          >
            <Globe className="w-3 h-3 text-[#E2B86B] mr-0.5 hidden sm:inline" />
            <button
              type="button"
              onClick={() => setLocale("bn")}
              data-testid="lang-bn"
              className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                locale === "bn"
                  ? "bg-[#C49A58] text-[#2B1710]"
                  : "text-[#E8D8BE] hover:text-white"
              }`}
            >
              বাংলা
            </button>
            <span className="text-[#956747]">|</span>
            <button
              type="button"
              onClick={() => setLocale("en")}
              data-testid="lang-en"
              className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                locale === "en"
                  ? "bg-[#C49A58] text-[#2B1710]"
                  : "text-[#E8D8BE] hover:text-white"
              }`}
            >
              English
            </button>
          </div>
        </div>
      </div>

      {/* B. Main Deep Chocolate Brown Header */}
      <div className="bg-[#3A2118] text-[#FFF9F2] py-2.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 md:gap-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg text-[#E8D8BE] hover:bg-[#4A281B]"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <BrandLogo variant="dark" size="md" showWordmark priority />
          </div>

          {/* Search Bar with Live Suggestions */}
          <div
            ref={searchBoxRef}
            className="hidden md:block flex-1 max-w-xl relative"
          >
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim().length < 2) {
                    setSuggestions([]);
                    setShowSuggestions(false);
                  }
                }}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true);
                }}
                placeholder={t.nav.searchPlaceholder}
                aria-label={t.nav.searchPlaceholder}
                className="w-full rounded-full bg-[#FFF9F2] text-[#322219] placeholder:text-[#806B5A] pl-5 pr-12 py-2.5 text-sm border border-[#E8D8BE] focus:outline-none focus:ring-2 focus:ring-[#C49A58]"
              />
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#4A281B] hover:bg-[#E8D8BE]/50 transition-colors"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] shadow-2xl overflow-hidden z-50">
                {suggestions.map((p) => (
                  <Link
                    key={p.id}
                    href={`/products/${p.slug}`}
                    onClick={() => setShowSuggestions(false)}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F7F0E5] transition-colors border-b border-[#E8D8BE]/50 last:border-b-0"
                  >
                    <div className="relative w-10 h-10 rounded-lg bg-white border border-[#E8D8BE] shrink-0 overflow-hidden">
                      <Image
                        src={p.thumbnailUrl}
                        alt={p.name}
                        fill
                        sizes="40px"
                        className="object-contain p-1"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#322219] truncate">
                        {locale === "bn" ? p.nameBn : p.name}
                      </p>
                      <p className="text-[11px] text-[#806B5A]">
                        {p.brandName}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#4A281B]">
                      {formatBDT(p.salePrice ?? p.price, locale)}
                    </span>
                  </Link>
                ))}
                <Link
                  href={`/shop?q=${encodeURIComponent(searchQuery.trim())}`}
                  onClick={() => setShowSuggestions(false)}
                  className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-[#4A281B] bg-[#F7F0E5] hover:bg-[#E8D8BE]/60"
                >
                  View all results <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Right Action Icons: Wishlist, Account, Cart */}
          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/account/wishlist"
              className="flex flex-col items-center gap-0.5 text-[#E8D8BE] hover:text-[#E2B86B] transition-colors relative"
            >
              <div className="relative">
                <Heart className="w-5 h-5" />
                {wishlistIds.length > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#C49A58] text-[#2B1710] text-[10px] font-bold flex items-center justify-center">
                    {wishlistIds.length}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium hidden sm:inline">
                {t.nav.wishlist}
              </span>
            </Link>

            <Link
              href={
                user
                  ? user.role === "admin" || user.role === "staff"
                    ? "/admin"
                    : "/account"
                  : "/login"
              }
              className="flex flex-col items-center gap-0.5 text-[#E8D8BE] hover:text-[#E2B86B] transition-colors"
            >
              <User className="w-5 h-5" />
              <span className="text-[11px] font-medium hidden sm:inline max-w-[84px] truncate">
                {user ? user.fullName.split(" ")[0] : t.nav.account}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              data-testid="header-cart-button"
              className="flex flex-col items-center gap-0.5 text-[#E8D8BE] hover:text-[#E2B86B] transition-colors relative"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5" />
                <span
                  data-testid="header-cart-count"
                  className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E2B86B] text-[#2B1710] text-[10px] font-bold flex items-center justify-center"
                >
                  {cartCount}
                </span>
              </div>
              <span className="text-[11px] font-medium hidden sm:inline">
                {t.nav.cart} ({cartCount})
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <form onSubmit={handleSearchSubmit} className="mt-2.5 md:hidden relative">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.nav.searchPlaceholder}
            className="w-full rounded-full bg-[#FFF9F2] text-[#322219] placeholder:text-[#806B5A] pl-4 pr-10 py-2 text-xs border border-[#E8D8BE] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#4A281B]"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* C. Navigation Strip */}
      <nav
        aria-label="Main Navigation"
        className="hidden lg:block bg-[#4A281B] border-t border-[#75452D]/40 text-[#FFF9F2]"
      >
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            {/* Gold All Categories Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setCatDropdownOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#E2B86B] to-[#C49A58] text-[#2B1710] px-4 py-1.5 text-sm font-bold shadow-sm hover:brightness-105 transition-all"
              >
                <Menu className="w-4 h-4" />
                <span>{t.nav.allCategories}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {catDropdownOpen && (
                <div
                  onMouseLeave={() => setCatDropdownOpen(false)}
                  className="absolute left-0 top-full mt-2 w-72 rounded-xl bg-[#FFF9F2] border border-[#E8D8BE] shadow-2xl py-2 z-50"
                >
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/shop?category=${cat.slug}`}
                      onClick={() => setCatDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2 text-sm text-[#322219] hover:bg-[#F7F0E5] transition-colors"
                    >
                      <div className="relative w-8 h-8 rounded-md overflow-hidden border border-[#E8D8BE] shrink-0">
                        <Image
                          src={cat.imageUrl}
                          alt={cat.name}
                          fill
                          sizes="32px"
                          className="object-cover"
                        />
                      </div>
                      <span className="flex-1 font-medium">
                        {locale === "bn" ? cat.nameBn : cat.name}
                      </span>
                      <span className="text-xs text-[#806B5A]">
                        {cat.productCount ?? ""}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-5 text-sm font-medium">
              {navLinks.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href.split("?")[0]);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`transition-colors whitespace-nowrap ${
                      active
                        ? "text-[#E2B86B] font-semibold"
                        : "text-[#F7F0E5] hover:text-[#E2B86B]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <Link
            href="/offers"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C49A58]/70 bg-[#3A2118] px-3.5 py-1.5 text-xs font-bold text-[#E2B86B] hover:bg-[#C49A58] hover:text-[#2B1710] transition-colors"
          >
            <Tag className="w-3.5 h-3.5" />
            <span>{t.nav.offers}</span>
          </Link>
        </div>
      </nav>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#4A281B] border-t border-[#75452D]/40 text-[#FFF9F2] px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 px-3 rounded-lg text-sm font-medium hover:bg-[#3A2118]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/offers"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 px-3 rounded-lg text-sm font-bold text-[#E2B86B] hover:bg-[#3A2118]"
          >
            {t.nav.offers}
          </Link>
        </div>
      )}
    </header>
  );
}
