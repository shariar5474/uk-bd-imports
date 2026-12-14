"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export function AdminLoginForm({ isPreviewMode }: { isPreviewMode: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, adminOnly: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unauthorized");
        return;
      }
      router.push("/admin");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#3A2118] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#FFF9F2] border-2 border-[#C49A58]/50 shadow-2xl p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo variant="light" size="lg" />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#4A281B] text-[#E2B86B] px-3 py-1 text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>UK-BD Admin Console</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#322219]">
            Administrator Sign In
          </h1>
        </div>

        {isPreviewMode && (
          <div className="rounded-xl bg-[#F7F0E5] border border-[#E8D8BE] p-3 text-xs text-[#5C4435]">
            <strong>Preview Admin:</strong> <code>admin@ukbdimports.test</code> /{" "}
            <code>Admin123!</code>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#322219] mb-1">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ukbdimports.test"
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#322219] mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#E8D8BE] bg-white px-4 py-2.5 text-sm"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#B5332A] bg-[#FDF2F2] p-2.5 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] py-3 text-sm font-bold hover:bg-[#3A2118]"
          >
            <span>{loading ? "Verifying..." : "Sign In to Admin"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs">
          <Link href="/" className="text-[#75452D] hover:underline">
            ← Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
