"use client";

import React, { useState } from "react";
import { Search, PackageCheck } from "lucide-react";
import { formatBDT, formatDateShort } from "@/lib/utils";
import { useLocale } from "@/lib/i18n/context";

interface TrackedOrder {
  orderNumber: string;
  orderType: string;
  status: string;
  totalAmount: number;
  shippingDistrict: string;
  shippingArea: string;
  createdAt: string;
  payment: { method: string; status: string; transactionId?: string };
  items: { id: string; productName: string; quantity: number; lineTotal: number }[];
}

export default function TrackOrderPage() {
  const { locale, t } = useLocale();
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`
      );
      const data = await res.json();
      if (!res.ok) setError(data.error || "Order not found.");
      else setOrder(data.order);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#4A281B]">
          {t.account.trackOrder}
        </h1>
        <p className="text-sm text-[#806B5A]">
          Enter your UK-BD Imports order number and phone number to check live fulfillment status.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-4 shadow-xs"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#322219] mb-1">
              Order Number (e.g. UBD-10568)
            </label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="UBD-10568"
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#322219] mb-1">
              Phone Number
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
        {error && <p className="text-sm text-[#B5332A] font-medium">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] py-3 text-sm font-semibold hover:bg-[#3A2118]"
        >
          <Search className="w-4 h-4" />
          {loading ? "Checking..." : t.account.trackOrder}
        </button>
      </form>

      {order && (
        <div className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8D8BE] pb-3">
            <div>
              <p className="text-sm font-bold text-[#4A281B] flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-[#C49A58]" />
                Order #{order.orderNumber}
              </p>
              <p className="text-xs text-[#806B5A]">
                {formatDateShort(order.createdAt, locale)} • {order.shippingArea},{" "}
                {order.shippingDistrict}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#E2B86B]/30 text-[#4A281B] text-xs font-bold uppercase">
              {order.status}
            </span>
          </div>
          <div className="space-y-2 text-sm">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between">
                <span>
                  {item.productName} × {item.quantity}
                </span>
                <span className="font-semibold">
                  {formatBDT(item.lineTotal, locale)}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-[#E8D8BE] pt-3 flex items-center justify-between text-sm">
            <span className="text-[#806B5A]">
              Payment: {order.payment.method.toUpperCase()} ({order.payment.status})
            </span>
            <span className="font-bold text-base text-[#4A281B]">
              Total: {formatBDT(order.totalAmount, locale)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
