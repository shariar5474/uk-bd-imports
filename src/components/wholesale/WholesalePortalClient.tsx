"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileSpreadsheet, Package, Plus, Trash2 } from "lucide-react";
import { useAppStore } from "@/components/providers/AppProviders";
import { formatBDT, formatDateShort } from "@/lib/utils";
import type { Product, UserSession, WholesaleQuotation } from "@/types/domain";

export function WholesalePortalClient({
  user,
  products,
  initialQuotations,
}: {
  user: UserSession;
  products: Product[];
  initialQuotations: WholesaleQuotation[];
}) {
  const { showToast } = useAppStore();
  const router = useRouter();
  const [quotations, setQuotations] = useState<WholesaleQuotation[]>(
    initialQuotations
  );
  const [draftItems, setDraftItems] = useState<
    { product: Product; quantity: number }[]
  >([]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const getTierPrice = (p: Product, qty: number): number => {
    const tiers = (p.wholesaleTiers || [])
      .slice()
      .sort((a, b) => b.minQty - a.minQty);
    const match = tiers.find((t) => qty >= t.minQty);
    return match ? match.unitPrice : p.salePrice ?? p.price;
  };

  const addProductToQuote = (p: Product) => {
    setDraftItems((prev) => {
      const idx = prev.findIndex((i) => i.product.id === p.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 5 };
        return next;
      }
      return [...prev, { product: p, quantity: p.wholesaleMinQty || 10 }];
    });
  };

  const submitQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draftItems.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/wholesale/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerNotes: notes,
          items: draftItems.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
            requestedUnitPrice: getTierPrice(i.product, i.quantity),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not create quote", "error");
        return;
      }
      setQuotations((prev) => [data.quotation, ...prev]);
      setDraftItems([]);
      setNotes("");
      showToast(`Quotation ${data.quotation.quoteNumber} submitted!`);
    } finally {
      setSubmitting(false);
    }
  };

  const acceptQuotation = async (quoteId: string) => {
    const res = await fetch(`/api/wholesale/quotations/${quoteId}/accept`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not accept quotation", "error");
      return;
    }
    setQuotations((prev) =>
      prev.map((q) => (q.id === quoteId ? data.quotation : q))
    );
    showToast(`Wholesale order ${data.order.orderNumber} created!`);
    router.refresh();
  };

  const draftTotal = draftItems.reduce(
    (s, i) => s + getTierPrice(i.product, i.quantity) * i.quantity,
    0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#3A2118] text-[#FFF9F2] p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#E2B86B]">
            Approved Wholesale Partner Portal
          </p>
          <h1 className="font-display text-3xl font-bold mt-1">
            Welcome, {user.fullName}
          </h1>
          <p className="text-xs text-[#E8D8BE] mt-0.5">
            Tiered B2B rates &amp; bulk quotation management
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C49A58] text-[#2B1710] px-4 py-1.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4" /> Wholesale Active
        </span>
      </div>

      {/* Wholesale Catalog + Draft Quotation Builder */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#4A281B] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#C49A58]" /> Wholesale Product Catalog
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            {products.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex gap-3">
                  <div className="relative w-20 h-20 rounded-xl bg-white border border-[#E8D8BE] shrink-0 overflow-hidden">
                    <Image
                      src={p.thumbnailUrl}
                      alt={p.name}
                      fill
                      sizes="80px"
                      className="object-contain p-1.5"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-[#806B5A]">{p.sku}</p>
                    <h3 className="text-sm font-bold text-[#322219] line-clamp-2">
                      {p.name}
                    </h3>
                    <p className="text-xs font-semibold text-[#75452D] mt-1">
                      MOQ: {p.wholesaleMinQty} units • Stock: {p.stockQty}
                    </p>
                  </div>
                </div>

                {/* Protected Wholesale Tiers */}
                <div className="rounded-xl bg-white border border-[#E8D8BE] p-2.5 space-y-1 text-xs">
                  <p className="font-bold text-[#4A281B]">
                    Wholesale Quantity Tiers:
                  </p>
                  {(p.wholesaleTiers || []).map((tier) => (
                    <div key={tier.id} className="flex justify-between">
                      <span className="text-[#806B5A]">
                        {tier.minQty}
                        {tier.maxQty ? `–${tier.maxQty}` : "+"} units
                      </span>
                      <span className="font-bold text-[#4A281B]">
                        {formatBDT(tier.unitPrice)} / unit
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => addProductToQuote(p)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A281B] text-[#FFF9F2] py-2 text-xs font-bold hover:bg-[#3A2118]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add to Bulk Quote
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Bulk Quote Builder */}
        <aside className="lg:col-span-4 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 space-y-4 sticky top-28">
          <h2 className="font-display text-2xl font-bold text-[#4A281B] flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#C49A58]" /> Bulk Quote Request
          </h2>

          {draftItems.length === 0 ? (
            <p className="text-xs text-[#806B5A]">
              Add products from the wholesale catalog to prepare a quotation request.
            </p>
          ) : (
            <form onSubmit={submitQuotation} className="space-y-3">
              {draftItems.map((item) => (
                <div
                  key={item.product.id}
                  className="rounded-xl bg-white border border-[#E8D8BE] p-3 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-[#322219] line-clamp-1">
                      {item.product.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftItems((prev) =>
                          prev.filter((x) => x.product.id !== item.product.id)
                        )
                      }
                      className="text-[#B5332A]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value));
                        setDraftItems((prev) =>
                          prev.map((x) =>
                            x.product.id === item.product.id
                              ? { ...x, quantity: val }
                              : x
                          )
                        );
                      }}
                      className="w-20 rounded-lg border border-[#E8D8BE] px-2 py-1 text-xs font-bold"
                    />
                    <span className="font-bold text-[#4A281B]">
                      {formatBDT(
                        getTierPrice(item.product, item.quantity) *
                          item.quantity
                      )}
                    </span>
                  </div>
                </div>
              ))}

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery timeline or carton notes..."
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3 py-2 text-xs"
              />

              <div className="flex justify-between font-bold text-sm text-[#4A281B] pt-2 border-t border-[#E8D8BE]">
                <span>Estimated Quote Total</span>
                <span>{formatBDT(draftTotal)}</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#4A281B] text-[#FFF9F2] py-2.5 text-xs font-bold hover:bg-[#3A2118]"
              >
                {submitting ? "Submitting..." : "Submit Bulk Quote Request"}
              </button>
            </form>
          )}
        </aside>
      </div>

      {/* Quotations History */}
      <section className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#4A281B]">
          My Quotations &amp; Wholesale Orders
        </h2>

        {quotations.length === 0 ? (
          <p className="text-sm text-[#806B5A]">No quotations submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {quotations.map((q) => (
              <div
                key={q.id}
                className="rounded-xl bg-white border border-[#E8D8BE] p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#4A281B]">
                    {q.quoteNumber} •{" "}
                    <span className="uppercase text-xs px-2 py-0.5 rounded bg-[#F7F0E5] border border-[#E8D8BE]">
                      {q.status}
                    </span>
                  </p>
                  <p className="text-xs text-[#806B5A]">
                    {formatDateShort(q.createdAt)} • {q.items.length} line items
                  </p>
                  {q.adminNotes && (
                    <p className="text-xs text-[#75452D]">
                      Admin Note: {q.adminNotes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-base font-bold text-[#4A281B]">
                    {formatBDT(q.totalAmount)}
                  </span>
                  {q.status === "quoted" && (
                    <button
                      type="button"
                      onClick={() => acceptQuotation(q.id)}
                      className="rounded-xl bg-gradient-to-r from-[#E2B86B] to-[#C49A58] text-[#2B1710] px-4 py-2 text-xs font-bold hover:brightness-105"
                    >
                      Accept &amp; Create Order
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
