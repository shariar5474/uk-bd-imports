"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useLocale } from "@/lib/i18n/context";
import { useAppStore } from "@/components/providers/AppProviders";

export function AuthCard({
  defaultTab = "login",
  isPreviewMode,
}: {
  defaultTab?: "login" | "signup";
  isPreviewMode: boolean;
}) {
  const { t } = useLocale();
  const { showToast } = useAppStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/account";

  const [tab, setTab] = useState<"login" | "signup">(defaultTab);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Form fields
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const endpoint = tab === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        tab === "login"
          ? { email, password }
          : { fullName, phone, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      if (data.requiresEmailConfirmation) {
        showToast("Verification link sent to your email. Please verify before signing in.");
        setTab("login");
        return;
      }

      showToast(tab === "login" ? "Welcome back!" : "Account created!");
      const target =
        data.user?.role === "admin" || data.user?.role === "staff"
          ? "/admin"
          : redirectTo;
      router.push(target);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F0E5] flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-4xl rounded-3xl bg-[#FFF9F2] border border-[#E8D8BE] shadow-luxury overflow-hidden grid md:grid-cols-12">
        {/* Left Visual Brand Panel matching Reference 02 Login Panel */}
        <div className="md:col-span-5 bg-gradient-to-b from-[#EFE2CE] to-[#E8D8BE]/70 p-8 flex flex-col items-center justify-between text-center border-b md:border-b-0 md:border-r border-[#E8D8BE]">
          <div className="pt-4">
            <BrandLogo variant="light" size="xl" priority />
          </div>

          <div className="space-y-3 my-6">
            <h2 className="font-display text-2xl font-bold text-[#4A281B]">
              {t.brand.slogan}
            </h2>
            <p className="text-xs text-[#5C4435] leading-relaxed">
              Manage your retail orders, saved addresses, wishlist, and wholesale distribution inquiries in one place.
            </p>
          </div>

          <div className="w-full rounded-2xl bg-[#FFF9F2]/80 border border-[#E8D8BE] p-3 text-left text-[11px] text-[#5C4435] space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-[#4A281B]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C49A58]" />
              <span>Protected Account Access</span>
            </div>
            {isPreviewMode ? (
              <p className="text-[11px] leading-snug">
                Preview Demo Accounts: <br />
                Customer: <code>customer@ukbdimports.test</code> / <code>Customer123!</code>
                <br />
                Wholesale: <code>wholesale@ukbdimports.test</code> / <code>Wholesale123!</code>
              </p>
            ) : (
              <p>Secured by Supabase Authentication &amp; Row-Level Security.</p>
            )}
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-10 space-y-6 bg-white">
          {/* Tabs: Login | Signup */}
          <div className="flex border-b border-[#E8D8BE]">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError("");
              }}
              className={`flex-1 pb-3 text-base font-bold border-b-2 transition-colors ${
                tab === "login"
                  ? "border-[#4A281B] text-[#4A281B]"
                  : "border-transparent text-[#806B5A]"
              }`}
            >
              {t.auth.login}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("signup");
                setError("");
              }}
              className={`flex-1 pb-3 text-base font-bold border-b-2 transition-colors ${
                tab === "signup"
                  ? "border-[#4A281B] text-[#4A281B]"
                  : "border-transparent text-[#806B5A]"
              }`}
            >
              {t.auth.signup}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === "signup" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#322219] mb-1">
                    {t.auth.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Sohel Ahmed"
                    className="w-full rounded-xl border border-[#E8D8BE] bg-[#FFF9F2] px-4 py-2.5 text-sm focus:outline-none focus:border-[#C49A58]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#322219] mb-1">
                    {t.auth.phone}
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-xl border border-[#E8D8BE] bg-[#FFF9F2] px-4 py-2.5 text-sm focus:outline-none focus:border-[#C49A58]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                {t.auth.emailOrPhone}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#E8D8BE] bg-[#FFF9F2] px-4 py-2.5 text-sm focus:outline-none focus:border-[#C49A58]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#322219] mb-1">
                {t.auth.password}
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#E8D8BE] bg-[#FFF9F2] pl-4 pr-10 py-2.5 text-sm focus:outline-none focus:border-[#C49A58]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#806B5A]"
                  aria-label="Toggle Password Visibility"
                >
                  {showPass ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {tab === "login" && (
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-[#5C4435] cursor-pointer">
                  <input
                    type="checkbox"
                    defaultChecked
                    className="rounded border-[#C49A58] text-[#4A281B]"
                  />
                  <span>{t.auth.rememberMe}</span>
                </label>
                <Link
                  href="/forgot-password"
                  className="font-semibold text-[#75452D] hover:underline"
                >
                  {t.auth.forgotPassword}
                </Link>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-[#FDF2F2] border border-[#E5B4B0] px-3.5 py-2.5 text-xs font-medium text-[#B5332A]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] py-3 text-sm font-bold hover:bg-[#3A2118] transition-colors disabled:opacity-60"
            >
              <span>
                {loading
                  ? "Please wait..."
                  : tab === "login"
                    ? t.auth.loginBtn
                    : t.auth.signupBtn}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 border-t border-[#E8D8BE] flex items-center justify-between text-xs text-[#806B5A]">
            <Link href="/" className="hover:text-[#4A281B]">
              ← Back to Storefront
            </Link>
            <Link href="/admin/login" className="hover:text-[#4A281B] font-medium">
              Admin Login →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
