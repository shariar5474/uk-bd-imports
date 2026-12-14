"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Upload, Check, Image as ImageIcon } from "lucide-react";
import { useAppStore } from "@/components/providers/AppProviders";
import type { HeroSlide } from "@/types/domain";

interface BannerFormState {
  id?: string;
  placement: "hero" | "promo_left" | "promo_right";
  eyebrow: string;
  eyebrowBn: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  primaryCtaText: string;
  primaryCtaTextBn: string;
  primaryCtaHref: string;
  secondaryCtaText: string;
  secondaryCtaTextBn: string;
  secondaryCtaHref: string;
  imageUrl: string;
  sortOrder: string;
  isActive: boolean;
}

const emptyBanner = (): BannerFormState => ({
  placement: "hero",
  eyebrow: "UK-BD IMPORTS",
  eyebrowBn: "ইউকে-বিডি ইমপোর্টস",
  title: "",
  titleBn: "",
  subtitle: "",
  subtitleBn: "",
  primaryCtaText: "Shop Now",
  primaryCtaTextBn: "এখনই কিনুন",
  primaryCtaHref: "/shop",
  secondaryCtaText: "",
  secondaryCtaTextBn: "",
  secondaryCtaHref: "/wholesale",
  imageUrl: "/images/hero-luxury-imports.jpg",
  sortOrder: "1",
  isActive: true,
});

export function AdminBannerManager({
  initialBanners,
}: {
  initialBanners: HeroSlide[];
}) {
  const { showToast } = useAppStore();
  const router = useRouter();
  const [banners, setBanners] = useState<HeroSlide[]>(initialBanners);
  const [form, setForm] = useState<BannerFormState>(emptyBanner);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "homepage-banners");
      const res = await fetch("/api/admin/uploads/product-image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Banner upload failed", "error");
        return;
      }
      setForm((prev) => ({ ...prev, imageUrl: data.url }));
      showToast("Banner image uploaded!");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const loadForEdit = (b: HeroSlide) => {
    setForm({
      id: b.id,
      placement: b.placement,
      eyebrow: b.eyebrow || "",
      eyebrowBn: b.eyebrowBn || "",
      title: b.title || "",
      titleBn: b.titleBn || "",
      subtitle: b.subtitle || "",
      subtitleBn: b.subtitleBn || "",
      primaryCtaText: b.primaryCtaText || "Shop Now",
      primaryCtaTextBn: b.primaryCtaTextBn || "এখনই কিনুন",
      primaryCtaHref: b.primaryCtaHref || "/shop",
      secondaryCtaText: b.secondaryCtaText || "",
      secondaryCtaTextBn: b.secondaryCtaTextBn || "",
      secondaryCtaHref: b.secondaryCtaHref || "/wholesale",
      imageUrl: b.imageUrl,
      sortOrder: String(b.sortOrder ?? 1),
      isActive: b.isActive,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "banner",
          ...form,
          sortOrder: Number(form.sortOrder) || 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save banner", "error");
        return;
      }
      if (data.banner) {
        setBanners((prev) => {
          const exists = prev.some((x) => x.id === data.banner.id);
          return exists
            ? prev.map((x) => (x.id === data.banner.id ? data.banner : x))
            : [data.banner, ...prev];
        });
      }
      showToast(form.id ? "Banner updated!" : "Banner added!");
      setForm(emptyBanner());
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/cms?entity=banner&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setBanners((prev) => prev.filter((b) => b.id !== id));
      if (form.id === id) setForm(emptyBanner());
      showToast("Banner removed.");
      router.refresh();
    }
  };

  return (
    <div className="grid xl:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSave}
        className="xl:col-span-5 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-4 shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[#E8D8BE] pb-3">
          <h2 className="font-display text-2xl font-bold text-[#4A281B] flex items-center gap-2">
            {form.id ? <Pencil className="w-4 h-4" /> : <Plus className="w-5 h-5" />}
            <span>{form.id ? "Edit Banner" : "Add / Edit Banner"}</span>
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(emptyBanner())}
              className="text-xs font-semibold text-[#B5332A] hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {/* Banner Image Upload & Preview */}
        <div className="rounded-xl bg-white border border-[#E8D8BE] p-3.5 space-y-3">
          <div className="relative w-full h-32 rounded-lg bg-[#F7F0E5] border border-[#E8D8BE] overflow-hidden flex items-center justify-center">
            {form.imageUrl ? (
              <Image
                src={form.imageUrl}
                alt="Banner preview"
                fill
                sizes="420px"
                className="object-cover"
              />
            ) : (
              <ImageIcon className="w-8 h-8 text-[#C49A58]" />
            )}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A281B] text-[#FFF9F2] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#3A2118]">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? "Uploading..." : "Upload Banner Image"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="Or paste image URL / path"
              className="flex-1 min-w-[160px] rounded-lg border border-[#E8D8BE] px-3 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Placement</label>
            <select
              value={form.placement}
              onChange={(e) =>
                setForm({
                  ...form,
                  placement: e.target.value as BannerFormState["placement"],
                })
              }
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="hero">Hero Slider (Top)</option>
              <option value="promo_left">Promo Left (Beauty)</option>
              <option value="promo_right">Promo Right (Wholesale)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Sort Order</label>
            <input
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Headline (English) *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Premium Imported Products For You"
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Headline (Bangla)</label>
            <input
              type="text"
              value={form.titleBn}
              onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
              placeholder="বাংলা শিরোনাম"
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Subtitle (English)</label>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder="Global Products, Trusted Quality."
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Subtitle (Bangla)</label>
            <input
              type="text"
              value={form.subtitleBn}
              onChange={(e) => setForm({ ...form, subtitleBn: e.target.value })}
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Button Text (EN)</label>
            <input
              type="text"
              value={form.primaryCtaText}
              onChange={(e) => setForm({ ...form, primaryCtaText: e.target.value })}
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Button Link</label>
            <input
              type="text"
              value={form.primaryCtaHref}
              onChange={(e) => setForm({ ...form, primaryCtaHref: e.target.value })}
              placeholder="/shop"
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Secondary Button (Opt)</label>
            <input
              type="text"
              value={form.secondaryCtaText}
              onChange={(e) => setForm({ ...form, secondaryCtaText: e.target.value })}
              placeholder="Wholesale Inquiry"
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Secondary Link</label>
            <input
              type="text"
              value={form.secondaryCtaHref}
              onChange={(e) => setForm({ ...form, secondaryCtaHref: e.target.value })}
              placeholder="/wholesale"
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-[#322219] cursor-pointer">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            className="rounded text-[#4A281B]"
          />
          Active on Homepage
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] py-2.5 text-sm font-bold hover:bg-[#3A2118]"
        >
          <Check className="w-4 h-4 text-[#E2B86B]" />
          <span>{saving ? "Saving..." : form.id ? "Update Banner" : "Save Banner"}</span>
        </button>
      </form>

      {/* Banners List */}
      <div className="xl:col-span-7 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-3">
        <h2 className="font-display text-2xl font-bold text-[#4A281B]">
          Homepage Hero &amp; Promo Banners ({banners.length})
        </h2>
        {banners.map((b) => (
          <div
            key={b.id}
            className="rounded-xl bg-white border border-[#E8D8BE] p-4 flex flex-wrap justify-between items-center gap-4 text-sm"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="relative w-24 h-16 rounded-lg border border-[#E8D8BE] bg-[#F7F0E5] overflow-hidden shrink-0">
                <Image
                  src={b.imageUrl}
                  alt={b.title}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#F7F0E5] border border-[#E8D8BE]">
                  {b.placement}
                </span>
                <p className="font-bold text-[#4A281B] mt-1 truncate">{b.title}</p>
                <p className="text-xs text-[#806B5A] truncate">{b.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => loadForEdit(b)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E8D8BE] bg-[#FFF9F2] px-3 py-1.5 text-xs font-semibold text-[#4A281B] hover:border-[#C49A58]"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(b.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5B4B0] bg-[#FDF2F2] px-2.5 py-1.5 text-xs font-semibold text-[#B5332A]"
                aria-label={`Delete ${b.title}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
