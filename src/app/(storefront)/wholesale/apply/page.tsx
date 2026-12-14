"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { useAppStore } from "@/components/providers/AppProviders";

export default function WholesaleApplyPage() {
  const { showToast } = useAppStore();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    businessName: "",
    ownerName: "",
    email: "",
    phone: "",
    tradeLicenseNo: "",
    businessType: "Retail Store",
    district: "Dhaka",
    address: "",
    estimatedMonthlyVolume: "৳1,00,000 - ৳3,00,000",
    notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/wholesale/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit application.");
        return;
      }
      setSubmitted(true);
      showToast("Wholesale application submitted for admin review.");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="rounded-3xl bg-[#FFF9F2] border border-[#E8D8BE] p-8 text-center space-y-4 shadow-luxury">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#E9F5EE] text-[#226643] flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#4A281B]">
            Application Received
          </h1>
          <p className="text-sm text-[#5C4435]">
            Thank you for applying to the UK-BD Imports Wholesale Program. Once
            approved by our admin team, your account will unlock tiered wholesale
            pricing and bulk quotations.
          </p>
          <Link
            href="/wholesale"
            className="inline-flex items-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] px-6 py-3 text-sm font-semibold"
          >
            Back to Wholesale Overview <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="rounded-3xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 sm:p-10 space-y-6 shadow-luxury">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#4A281B]">
            Apply for Wholesale Account
          </h1>
          <p className="text-sm text-[#806B5A] mt-1">
            Register your retail business or distribution company to access MOQ tier pricing and B2B quotations.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Business / Store Name *
              </label>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) =>
                  setForm({ ...form, businessName: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Owner / Authorized Person *
              </label>
              <input
                type="text"
                required
                value={form.ownerName}
                onChange={(e) =>
                  setForm({ ...form, ownerName: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Business Email *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Trade License / BIN Number *
              </label>
              <input
                type="text"
                required
                value={form.tradeLicenseNo}
                onChange={(e) =>
                  setForm({ ...form, tradeLicenseNo: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Business Type *
              </label>
              <select
                value={form.businessType}
                onChange={(e) =>
                  setForm({ ...form, businessType: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
              >
                <option>Retail Store</option>
                <option>Pharmacy / Superstore</option>
                <option>Beauty Salon / Boutique</option>
                <option>Online Reseller</option>
                <option>Regional Distributor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                District *
              </label>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Estimated Monthly Order Volume *
              </label>
              <select
                value={form.estimatedMonthlyVolume}
                onChange={(e) =>
                  setForm({ ...form, estimatedMonthlyVolume: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
              >
                <option>৳50,000 - ৳1,00,000</option>
                <option>৳1,00,000 - ৳3,00,000</option>
                <option>৳3,00,000 - ৳10,00,000</option>
                <option>৳10,00,000+</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Business Address *
            </label>
            <textarea
              required
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Preferred Categories / Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-[#B5332A] bg-[#FDF2F2] p-3 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#4A281B] text-[#FFF9F2] py-3.5 text-sm font-bold hover:bg-[#3A2118] transition-colors"
          >
            {loading ? "Submitting Application..." : "Submit Wholesale Application"}
          </button>
        </form>
      </div>
    </div>
  );
}
