"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, MessageCircle, Send } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useLocale } from "@/lib/i18n/context";
import { useAppStore } from "@/components/providers/AppProviders";
import type { Category, SiteSettings } from "@/types/domain";

export function StoreFooter({
  categories,
  settings,
}: {
  categories: Category[];
  settings: SiteSettings;
}) {
  const { locale, t } = useLocale();
  const { showToast } = useAppStore();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), locale }),
      });
      if (res.ok) {
        showToast(
          locale === "bn"
            ? "নিউজলেটারে সফলভাবে যুক্ত হয়েছেন।"
            : "Subscribed to UK-BD Imports updates."
        );
        setEmail("");
      } else {
        showToast("Please enter a valid email.", "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#3A2118] text-[#E8D8BE] border-t-4 border-[#C49A58] mt-16">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand & Description */}
        <div className="space-y-4">
          <BrandLogo variant="dark" size="md" showWordmark priority />
          <p className="text-sm leading-relaxed text-[#E8D8BE]/85">
            {locale === "bn"
              ? settings.footerDescriptionBn
              : settings.footerDescription}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {settings.socialLinks?.facebook && (
              <a
                href={settings.socialLinks.facebook}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1 rounded-full bg-[#4A281B] border border-[#C49A58]/40 text-xs font-medium hover:bg-[#C49A58] hover:text-[#2B1710] transition-colors"
              >
                Facebook
              </a>
            )}
            {settings.socialLinks?.instagram && (
              <a
                href={settings.socialLinks.instagram}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1 rounded-full bg-[#4A281B] border border-[#C49A58]/40 text-xs font-medium hover:bg-[#C49A58] hover:text-[#2B1710] transition-colors"
              >
                Instagram
              </a>
            )}
            {settings.whatsappNumber && (
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#25D366]/20 border border-[#25D366]/50 text-xs font-medium text-[#FFF9F2]"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </a>
            )}
          </div>
        </div>

        {/* Navigation & Customer Services */}
        <div className="grid grid-cols-2 gap-6">
          <div>
            <h3 className="font-display text-lg font-bold text-[#FFF9F2] mb-3">
              {t.nav.shop}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/shop" className="hover:text-[#E2B86B]">
                  {t.shop.allProducts}
                </Link>
              </li>
              <li>
                <Link href="/new-arrivals" className="hover:text-[#E2B86B]">
                  {t.home.newArrivals}
                </Link>
              </li>
              <li>
                <Link href="/best-sellers" className="hover:text-[#E2B86B]">
                  {t.home.bestSellers}
                </Link>
              </li>
              <li>
                <Link href="/offers" className="hover:text-[#E2B86B]">
                  {t.nav.offers}
                </Link>
              </li>
              <li>
                <Link href="/wholesale" className="hover:text-[#E2B86B]">
                  {t.nav.wholesale}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-[#FFF9F2] mb-3">
              {t.nav.allCategories}
            </h3>
            <ul className="space-y-2 text-sm">
              {categories.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/shop?category=${c.slug}`}
                    className="hover:text-[#E2B86B]"
                  >
                    {locale === "bn" ? c.nameBn : c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Customer Service & Policies */}
        <div>
          <h3 className="font-display text-lg font-bold text-[#FFF9F2] mb-3">
            Customer Services
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/account" className="hover:text-[#E2B86B]">
                {t.nav.account}
              </Link>
            </li>
            <li>
              <Link href="/track-order" className="hover:text-[#E2B86B]">
                {t.account.trackOrder}
              </Link>
            </li>
            <li>
              <Link href="/wholesale/apply" className="hover:text-[#E2B86B]">
                {t.wholesale.applyForWholesale}
              </Link>
            </li>
            <li>
              <Link href="/policies#shipping" className="hover:text-[#E2B86B]">
                Shipping Policy
              </Link>
            </li>
            <li>
              <Link href="/policies#returns" className="hover:text-[#E2B86B]">
                Return & Privacy Policy
              </Link>
            </li>
          </ul>
          <div className="mt-4 space-y-1.5 text-xs text-[#E8D8BE]/80">
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#C49A58] shrink-0" />
              <span>{settings.contactEmail}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#C49A58] shrink-0" />
              <span>{settings.contactPhone}</span>
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#C49A58] shrink-0 mt-0.5" />
              <span>
                {locale === "bn" ? settings.officeAddressBn : settings.officeAddress}
              </span>
            </p>
          </div>
        </div>

        {/* Newsletter */}
        <div className="space-y-3">
          <h3 className="font-display text-lg font-bold text-[#FFF9F2]">
            {t.home.newsletterTitle}
          </h3>
          <p className="text-xs text-[#E8D8BE]/85 leading-relaxed">
            {t.home.newsletterSubtitle}
          </p>
          <form onSubmit={handleSubscribe} className="space-y-2.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.home.newsletterPlaceholder}
              className="w-full rounded-xl bg-[#2B1710] border border-[#75452D] px-3.5 py-2.5 text-sm text-[#FFF9F2] placeholder:text-[#806B5A] focus:outline-none focus:border-[#C49A58]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E2B86B] to-[#C49A58] text-[#2B1710] py-2.5 text-sm font-bold hover:brightness-105 transition-all"
            >
              <Send className="w-4 h-4" />
              {t.home.subscribe}
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-[#75452D]/40 bg-[#2B1710] py-4 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#E8D8BE]/75">
          <span>{t.brand.copyright}</span>
          <span>
            {locale === "bn" ? settings.sloganBn : settings.slogan}
          </span>
        </div>
      </div>
    </footer>
  );
}
