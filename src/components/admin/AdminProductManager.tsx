"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Plus,
  Upload,
  Trash2,
  Pencil,
  X,
  ImagePlus,
  Search,
  Check,
} from "lucide-react";
import { useAppStore } from "@/components/providers/AppProviders";
import { computeDiscountPercent, formatBDT } from "@/lib/utils";
import type { Brand, Category, Product } from "@/types/domain";

interface VariantDraft {
  id?: string;
  title: string;
  titleBn: string;
  sku: string;
  price: string;
  salePrice: string;
  stockQty: string;
}

interface WholesaleTierDraft {
  id?: string;
  minQty: string;
  maxQty: string;
  unitPrice: string;
}

interface ProductFormState {
  id?: string;
  name: string;
  nameBn: string;
  sku: string;
  brandId: string;
  categoryId: string;
  price: string;
  salePrice: string;
  stockQty: string;
  lowStockThreshold: string;
  thumbnailUrl: string;
  images: string[];
  shortDescription: string;
  shortDescriptionBn: string;
  description: string;
  descriptionBn: string;
  originCountry: string;
  batchCode: string;
  expiryInfo: string;
  ingredients: string;
  allergens: string;
  tagsText: string;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isTrending: boolean;
  isWholesaleAvailable: boolean;
  wholesaleMinQty: string;
  variants: VariantDraft[];
  wholesaleTiers: WholesaleTierDraft[];
}

export function AdminProductManager({
  products,
  setProducts,
  categories,
  brands,
}: {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  categories: Category[];
  brands: Brand[];
}) {
  const { showToast } = useAppStore();
  const router = useRouter();

  const makeEmptyForm = (): ProductFormState => ({
    name: "",
    nameBn: "",
    sku: "",
    brandId: brands[0]?.id || "",
    categoryId: categories[0]?.id || "",
    price: "",
    salePrice: "",
    stockQty: "25",
    lowStockThreshold: "5",
    thumbnailUrl: "",
    images: [],
    shortDescription: "",
    shortDescriptionBn: "",
    description: "",
    descriptionBn: "",
    originCountry: "United Kingdom",
    batchCode: "",
    expiryInfo: "",
    ingredients: "",
    allergens: "",
    tagsText: "",
    isNewArrival: true,
    isBestSeller: false,
    isFeatured: true,
    isTrending: false,
    isWholesaleAvailable: true,
    wholesaleMinQty: "10",
    variants: [],
    wholesaleTiers: [],
  });

  const [form, setForm] = useState<ProductFormState>(makeEmptyForm);
  const [uploadingPrimary, setUploadingPrimary] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [galleryUrlInput, setGalleryUrlInput] = useState("");

  const regularNum = Number(form.price) || 0;
  const saleNum = form.salePrice ? Number(form.salePrice) : 0;
  const liveDiscount =
    regularNum > 0 && saleNum > 0 && saleNum < regularNum
      ? computeDiscountPercent(regularNum, saleNum)
      : 0;

  const uploadProductImage = async (file: File): Promise<string | null> => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/uploads/product-image", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Image upload failed", "error");
      return null;
    }
    return data.url as string;
  };

  const handlePrimaryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPrimary(true);
    try {
      const url = await uploadProductImage(file);
      if (url) {
        setForm((prev) => ({ ...prev, thumbnailUrl: url }));
        showToast("Primary product image uploaded.");
      }
    } finally {
      setUploadingPrimary(false);
      e.target.value = "";
    }
  };

  const handleGalleryFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingGallery(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await uploadProductImage(file);
        if (url) uploaded.push(url);
      }
      if (uploaded.length > 0) {
        setForm((prev) => ({
          ...prev,
          thumbnailUrl: prev.thumbnailUrl || uploaded[0],
          images: Array.from(new Set([...prev.images, ...uploaded])),
        }));
        showToast(`${uploaded.length} gallery image(s) added.`);
      }
    } finally {
      setUploadingGallery(false);
      e.target.value = "";
    }
  };

  const loadProductForEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      nameBn: p.nameBn || "",
      sku: p.sku,
      brandId: p.brandId,
      categoryId: p.categoryId,
      price: String(p.price),
      salePrice: p.salePrice ? String(p.salePrice) : "",
      stockQty: String(p.stockQty),
      lowStockThreshold: String(p.lowStockThreshold ?? 5),
      thumbnailUrl: p.thumbnailUrl,
      images: p.images || [],
      shortDescription: p.shortDescription,
      shortDescriptionBn: p.shortDescriptionBn || "",
      description: p.description,
      descriptionBn: p.descriptionBn || "",
      originCountry: p.originCountry || "United Kingdom",
      batchCode: p.batchCode || "",
      expiryInfo: p.expiryInfo || "",
      ingredients: p.ingredients || "",
      allergens: p.allergens || "",
      tagsText: (p.tags || []).join(", "),
      isNewArrival: p.isNewArrival,
      isBestSeller: p.isBestSeller,
      isFeatured: p.isFeatured,
      isTrending: p.isTrending,
      isWholesaleAvailable: p.isWholesaleAvailable,
      wholesaleMinQty: String(p.wholesaleMinQty || 10),
      variants: (p.variants || []).map((v) => ({
        id: v.id,
        title: v.title,
        titleBn: v.titleBn || "",
        sku: v.sku,
        price: String(v.price),
        salePrice: v.salePrice ? String(v.salePrice) : "",
        stockQty: String(v.stockQty),
      })),
      wholesaleTiers: (p.wholesaleTiers || []).map((wt) => ({
        id: wt.id,
        minQty: String(wt.minQty),
        maxQty: wt.maxQty ? String(wt.maxQty) : "",
        unitPrice: String(wt.unitPrice),
      })),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.thumbnailUrl.trim()) {
      showToast("Please upload or provide a primary product image.", "error");
      return;
    }
    const price = Number(form.price);
    const salePrice = form.salePrice.trim() ? Number(form.salePrice) : null;
    if (!Number.isFinite(price) || price <= 0) {
      showToast("Regular price must be greater than 0.", "error");
      return;
    }
    if (salePrice !== null && salePrice >= price) {
      showToast("Sale price must be lower than Regular price.", "error");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        id: form.id,
        name: form.name,
        nameBn: form.nameBn,
        sku: form.sku,
        brandId: form.brandId,
        categoryId: form.categoryId,
        price,
        salePrice,
        stockQty: Number(form.stockQty) || 0,
        lowStockThreshold: Number(form.lowStockThreshold) || 5,
        thumbnailUrl: form.thumbnailUrl.trim(),
        images: form.images,
        shortDescription: form.shortDescription,
        shortDescriptionBn: form.shortDescriptionBn,
        description: form.description,
        descriptionBn: form.descriptionBn,
        originCountry: form.originCountry,
        batchCode: form.batchCode,
        expiryInfo: form.expiryInfo,
        ingredients: form.ingredients,
        allergens: form.allergens,
        tags: form.tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        isNewArrival: form.isNewArrival,
        isBestSeller: form.isBestSeller,
        isFeatured: form.isFeatured,
        isTrending: form.isTrending,
        isWholesaleAvailable: form.isWholesaleAvailable,
        wholesaleMinQty: Number(form.wholesaleMinQty) || 10,
        variants: form.variants
          .filter((v) => v.title.trim() && v.sku.trim())
          .map((v) => ({
            id: v.id,
            title: v.title.trim(),
            titleBn: v.titleBn.trim(),
            sku: v.sku.trim(),
            price: Number(v.price) || price,
            salePrice: v.salePrice.trim() ? Number(v.salePrice) : null,
            stockQty: Number(v.stockQty) || 0,
          })),
        wholesaleTiers: form.wholesaleTiers
          .filter((wt) => Number(wt.minQty) > 0 && Number(wt.unitPrice) > 0)
          .map((wt) => ({
            id: wt.id,
            minQty: Number(wt.minQty),
            maxQty: wt.maxQty.trim() ? Number(wt.maxQty) : null,
            unitPrice: Number(wt.unitPrice),
          })),
      };

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not save product.", "error");
        return;
      }

      setProducts((prev) => {
        const exists = prev.some((x) => x.id === data.product.id);
        return exists
          ? prev.map((x) => (x.id === data.product.id ? data.product : x))
          : [data.product, ...prev];
      });
      showToast(
        form.id
          ? `Updated ${data.product.sku}`
          : `Added ${data.product.sku} to catalog!`
      );
      setForm(makeEmptyForm());
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      if (form.id === id) setForm(makeEmptyForm());
      showToast(`Removed ${name} from catalog.`);
      router.refresh();
    }
  };

  const filteredProducts = products.filter((p) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brandName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid xl:grid-cols-12 gap-6 items-start">
      {/* Add / Edit Product Form */}
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-6 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 sm:p-6 space-y-5 shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[#E8D8BE] pb-3">
          <h2 className="font-display text-2xl font-bold text-[#4A281B] flex items-center gap-2">
            {form.id ? <Pencil className="w-4 h-4" /> : <Plus className="w-5 h-5" />}
            <span>{form.id ? `Edit Product (${form.sku})` : "Add New Product"}</span>
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(makeEmptyForm())}
              className="text-xs font-semibold text-[#B5332A] hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {/* 1. Product Image Upload & Gallery */}
        <div className="rounded-xl bg-white border border-[#E8D8BE] p-4 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-[#4A281B]">
            1. Product Images &amp; Gallery *
          </p>

          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="relative w-24 h-24 rounded-xl bg-[#FFFDF9] border border-[#E8D8BE] overflow-hidden shrink-0 flex items-center justify-center">
              {form.thumbnailUrl ? (
                <Image
                  src={form.thumbnailUrl}
                  alt="Primary preview"
                  fill
                  sizes="96px"
                  className="object-contain p-1.5"
                />
              ) : (
                <ImagePlus className="w-7 h-7 text-[#C49A58]" />
              )}
            </div>

            <div className="flex-1 w-full space-y-2">
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A281B] text-[#FFF9F2] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#3A2118]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploadingPrimary ? "Uploading..." : "Upload Primary Image"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePrimaryFile}
                    className="hidden"
                  />
                </label>

                <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#C49A58] bg-[#FFF9F2] text-[#4A281B] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#F7F0E5]">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>
                    {uploadingGallery ? "Uploading..." : "+ Add Gallery Images"}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleGalleryFiles}
                    className="hidden"
                  />
                </label>
              </div>

              <input
                type="text"
                value={form.thumbnailUrl}
                onChange={(e) =>
                  setForm({ ...form, thumbnailUrl: e.target.value })
                }
                placeholder="Or paste primary image URL / path (e.g. /images/prod-niacinamide-serum.jpg)"
                className="w-full rounded-lg border border-[#E8D8BE] bg-[#FFF9F2] px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* Gallery URL adder + Previews */}
          <div className="flex gap-2">
            <input
              type="text"
              value={galleryUrlInput}
              onChange={(e) => setGalleryUrlInput(e.target.value)}
              placeholder="Optional: paste additional gallery image URL..."
              className="flex-1 rounded-lg border border-[#E8D8BE] px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if (!galleryUrlInput.trim()) return;
                setForm((prev) => ({
                  ...prev,
                  images: Array.from(
                    new Set([...prev.images, galleryUrlInput.trim()])
                  ),
                }));
                setGalleryUrlInput("");
              }}
              className="rounded-lg border border-[#E8D8BE] bg-[#F7F0E5] px-3 py-1.5 text-xs font-semibold text-[#4A281B]"
            >
              Add URL
            </button>
          </div>

          {form.images.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {form.images.map((img, idx) => (
                <div
                  key={`${img}-${idx}`}
                  className="relative w-14 h-14 rounded-lg border border-[#E8D8BE] bg-white overflow-hidden group"
                >
                  <Image
                    src={img}
                    alt={`Gallery ${idx + 1}`}
                    fill
                    sizes="56px"
                    className="object-contain p-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        images: prev.images.filter((_, i) => i !== idx),
                      }))
                    }
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#B5332A] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Remove gallery image"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 2. Core Identity & Category */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-[#4A281B]">
            2. Product Identity &amp; Classification
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Product Name (English) *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. CeraVe SA Smoothing Cleanser"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Product Name (Bangla)
              </label>
              <input
                type="text"
                value={form.nameBn}
                onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
                placeholder="বাংলা নাম (ঐচ্ছিক)"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                SKU *
              </label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="UBD-SKN-009"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Country of Origin
              </label>
              <input
                type="text"
                value={form.originCountry}
                onChange={(e) =>
                  setForm({ ...form, originCountry: e.target.value })
                }
                placeholder="United Kingdom"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Category *
              </label>
              <select
                value={form.categoryId}
                onChange={(e) =>
                  setForm({ ...form, categoryId: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Brand *
              </label>
              <select
                value={form.brandId}
                onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 3. Regular Price, Sale Price & Stock */}
        <div className="rounded-xl bg-white border border-[#E8D8BE] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-[#4A281B]">
              3. Pricing &amp; Inventory
            </p>
            {liveDiscount > 0 && (
              <span className="rounded-md bg-[#B5332A] text-white px-2 py-0.5 text-[11px] font-bold">
                Discount Badge: -{liveDiscount}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Regular Price (৳) *
              </label>
              <input
                type="number"
                required
                min={1}
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="e.g. 2100"
                className="w-full rounded-xl border border-[#E8D8BE] bg-[#FFF9F2] px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Sale Price (৳)
              </label>
              <input
                type="number"
                min={1}
                step="0.01"
                value={form.salePrice}
                onChange={(e) =>
                  setForm({ ...form, salePrice: e.target.value })
                }
                placeholder="Optional (e.g. 1690)"
                className="w-full rounded-xl border border-[#E8D8BE] bg-[#FFF9F2] px-3 py-2 text-sm font-semibold text-[#B5332A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Stock Quantity *
              </label>
              <input
                type="number"
                required
                min={0}
                value={form.stockQty}
                onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
                className="w-full rounded-xl border border-[#E8D8BE] bg-[#FFF9F2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Low Stock Alert
              </label>
              <input
                type="number"
                min={0}
                value={form.lowStockThreshold}
                onChange={(e) =>
                  setForm({ ...form, lowStockThreshold: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8D8BE] bg-[#FFF9F2] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* 4. Descriptions */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-[#4A281B]">
            4. Descriptions (English &amp; Bangla)
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Short Description (EN) *
              </label>
              <input
                type="text"
                required
                value={form.shortDescription}
                onChange={(e) =>
                  setForm({ ...form, shortDescription: e.target.value })
                }
                placeholder="1-line highlight shown above Add to Cart"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Short Description (BN)
              </label>
              <input
                type="text"
                value={form.shortDescriptionBn}
                onChange={(e) =>
                  setForm({ ...form, shortDescriptionBn: e.target.value })
                }
                placeholder="সংক্ষিপ্ত বিবরণ (বাংলা)"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Full Description (EN) *
              </label>
              <textarea
                required
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Full Description (BN)
              </label>
              <textarea
                rows={3}
                value={form.descriptionBn}
                onChange={(e) =>
                  setForm({ ...form, descriptionBn: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* 5. Import Batch, Ingredients, Expiry & Tags */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-[#4A281B]">
            5. Import Batch &amp; Product Details
          </p>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Batch Code
              </label>
              <input
                type="text"
                value={form.batchCode}
                onChange={(e) =>
                  setForm({ ...form, batchCode: e.target.value })
                }
                placeholder="e.g. UK-26X01"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Expiry / Shelf Life
              </label>
              <input
                type="text"
                value={form.expiryInfo}
                onChange={(e) =>
                  setForm({ ...form, expiryInfo: e.target.value })
                }
                placeholder="e.g. 12M PAO / Dec 2027"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Search Tags
              </label>
              <input
                type="text"
                value={form.tagsText}
                onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                placeholder="serum, uk-import, cleanser"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Ingredients
              </label>
              <input
                type="text"
                value={form.ingredients}
                onChange={(e) =>
                  setForm({ ...form, ingredients: e.target.value })
                }
                placeholder="Optional ingredient list"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                Allergens / Usage Note
              </label>
              <input
                type="text"
                value={form.allergens}
                onChange={(e) =>
                  setForm({ ...form, allergens: e.target.value })
                }
                placeholder="e.g. Contains Hazelnuts / Patch test"
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>

        {/* 6. Placement Toggles & Wholesale Settings */}
        <div className="rounded-xl bg-white border border-[#E8D8BE] p-4 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#4A281B]">
            6. Storefront Sections &amp; Wholesale Options
          </p>
          <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#322219]">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isNewArrival}
                onChange={(e) =>
                  setForm({ ...form, isNewArrival: e.target.checked })
                }
                className="rounded text-[#4A281B]"
              />
              New Arrival
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isBestSeller}
                onChange={(e) =>
                  setForm({ ...form, isBestSeller: e.target.checked })
                }
                className="rounded text-[#4A281B]"
              />
              Best Seller
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) =>
                  setForm({ ...form, isFeatured: e.target.checked })
                }
                className="rounded text-[#4A281B]"
              />
              Featured
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isTrending}
                onChange={(e) =>
                  setForm({ ...form, isTrending: e.target.checked })
                }
                className="rounded text-[#4A281B]"
              />
              Trending
            </label>
          </div>

          <div className="pt-2 border-t border-[#E8D8BE] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-bold text-[#4A281B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isWholesaleAvailable}
                  onChange={(e) =>
                    setForm({ ...form, isWholesaleAvailable: e.target.checked })
                  }
                  className="rounded text-[#4A281B]"
                />
                Available for Wholesale Portal
              </label>

              {form.isWholesaleAvailable && (
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <span>MOQ:</span>
                  <input
                    type="number"
                    min={1}
                    value={form.wholesaleMinQty}
                    onChange={(e) =>
                      setForm({ ...form, wholesaleMinQty: e.target.value })
                    }
                    className="w-20 rounded-lg border border-[#E8D8BE] px-2 py-1 text-xs"
                  />
                </label>
              )}
            </div>

            {form.isWholesaleAvailable && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#806B5A]">
                    Wholesale Quantity Price Tiers (Protected)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        wholesaleTiers: [
                          ...prev.wholesaleTiers,
                          { minQty: "10", maxQty: "", unitPrice: "" },
                        ],
                      }))
                    }
                    className="text-xs font-bold text-[#75452D] hover:underline"
                  >
                    + Add Tier
                  </button>
                </div>
                {form.wholesaleTiers.map((wt, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2 items-center">
                    <input
                      type="number"
                      placeholder="Min Qty"
                      value={wt.minQty}
                      onChange={(e) => {
                        const next = [...form.wholesaleTiers];
                        next[idx].minQty = e.target.value;
                        setForm({ ...form, wholesaleTiers: next });
                      }}
                      className="rounded-lg border border-[#E8D8BE] px-2 py-1 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="Max (opt)"
                      value={wt.maxQty}
                      onChange={(e) => {
                        const next = [...form.wholesaleTiers];
                        next[idx].maxQty = e.target.value;
                        setForm({ ...form, wholesaleTiers: next });
                      }}
                      className="rounded-lg border border-[#E8D8BE] px-2 py-1 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="Unit Price ৳"
                      value={wt.unitPrice}
                      onChange={(e) => {
                        const next = [...form.wholesaleTiers];
                        next[idx].unitPrice = e.target.value;
                        setForm({ ...form, wholesaleTiers: next });
                      }}
                      className="rounded-lg border border-[#E8D8BE] px-2 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          wholesaleTiers: prev.wholesaleTiers.filter(
                            (_, i) => i !== idx
                          ),
                        }))
                      }
                      className="text-[#B5332A] text-xs font-semibold flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 7. Variants (Size / Shade / Pack) */}
        <div className="rounded-xl bg-white border border-[#E8D8BE] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-[#4A281B]">
              7. Product Variants (Optional: Size / Shade / Pack)
            </p>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  variants: [
                    ...prev.variants,
                    {
                      title: "",
                      titleBn: "",
                      sku: `${prev.sku || "SKU"}-V${prev.variants.length + 1}`,
                      price: prev.price || "0",
                      salePrice: prev.salePrice || "",
                      stockQty: "10",
                    },
                  ],
                }))
              }
              className="text-xs font-bold text-[#75452D] hover:underline"
            >
              + Add Variant
            </button>
          </div>

          {form.variants.map((v, idx) => (
            <div
              key={idx}
              className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center border-t border-[#E8D8BE]/50 pt-2"
            >
              <input
                type="text"
                placeholder="Title (e.g. 50ml)"
                value={v.title}
                onChange={(e) => {
                  const next = [...form.variants];
                  next[idx].title = e.target.value;
                  setForm({ ...form, variants: next });
                }}
                className="sm:col-span-2 rounded-lg border border-[#E8D8BE] px-2 py-1 text-xs"
              />
              <input
                type="text"
                placeholder="Variant SKU"
                value={v.sku}
                onChange={(e) => {
                  const next = [...form.variants];
                  next[idx].sku = e.target.value;
                  setForm({ ...form, variants: next });
                }}
                className="rounded-lg border border-[#E8D8BE] px-2 py-1 text-xs"
              />
              <input
                type="number"
                placeholder="Reg ৳"
                value={v.price}
                onChange={(e) => {
                  const next = [...form.variants];
                  next[idx].price = e.target.value;
                  setForm({ ...form, variants: next });
                }}
                className="rounded-lg border border-[#E8D8BE] px-2 py-1 text-xs"
              />
              <input
                type="number"
                placeholder="Sale ৳"
                value={v.salePrice}
                onChange={(e) => {
                  const next = [...form.variants];
                  next[idx].salePrice = e.target.value;
                  setForm({ ...form, variants: next });
                }}
                className="rounded-lg border border-[#E8D8BE] px-2 py-1 text-xs"
              />
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  placeholder="Qty"
                  value={v.stockQty}
                  onChange={(e) => {
                    const next = [...form.variants];
                    next[idx].stockQty = e.target.value;
                    setForm({ ...form, variants: next });
                  }}
                  className="w-14 rounded-lg border border-[#E8D8BE] px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      variants: prev.variants.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-[#B5332A] p-1"
                  aria-label="Delete variant"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] py-3 text-sm font-bold hover:bg-[#3A2118] transition-colors disabled:opacity-60"
        >
          <Check className="w-4 h-4 text-[#E2B86B]" />
          <span>
            {saving
              ? "Saving..."
              : form.id
                ? "Update Product"
                : "Save Product to Catalog"}
          </span>
        </button>
      </form>

      {/* Catalog Product List */}
      <div className="xl:col-span-6 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-[#4A281B]">
            Catalog ({filteredProducts.length})
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#806B5A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by SKU, name, brand..."
              className="w-full rounded-xl border border-[#E8D8BE] bg-white pl-9 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[#E8D8BE] text-[#806B5A]">
              <tr>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Pricing</th>
                <th className="py-2 pr-3">Stock</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8D8BE]/60">
              {filteredProducts.map((p) => {
                const disc = computeDiscountPercent(p.price, p.salePrice);
                return (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <div className="relative w-10 h-10 rounded-lg bg-white border border-[#E8D8BE] overflow-hidden shrink-0">
                          <Image
                            src={p.thumbnailUrl}
                            alt={p.name}
                            fill
                            sizes="40px"
                            className="object-contain p-1"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#322219] line-clamp-1">
                            {p.name}
                          </p>
                          <p className="text-[11px] font-mono text-[#806B5A]">
                            {p.sku} • {p.brandName}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {p.salePrice && p.salePrice < p.price ? (
                        <div>
                          <span className="font-bold text-[#4A281B]">
                            {formatBDT(p.salePrice)}
                          </span>{" "}
                          <span className="text-xs line-through text-[#806B5A]">
                            {formatBDT(p.price)}
                          </span>
                          <span className="ml-1 rounded bg-[#B5332A] text-white px-1.5 py-0.5 text-[10px] font-bold">
                            -{disc}%
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-[#4A281B]">
                          {formatBDT(p.price)}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">{p.stockQty}</td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => loadProductForEdit(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E8D8BE] bg-white px-2.5 py-1 text-xs font-semibold text-[#4A281B] hover:border-[#C49A58] mr-1.5"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id, p.name)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E5B4B0] bg-[#FDF2F2] px-2 py-1 text-xs font-semibold text-[#B5332A]"
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
