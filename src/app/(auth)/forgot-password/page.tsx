"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setMessage(
          "Password recovery email requires live Supabase Auth credentials in .env.local. In preview mode, use the seeded test credentials or create a new account."
        );
        return;
      }
      const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/account`,
      });
      if (err) setError(err.message);
      else setMessage("If an account exists for that email, a password reset link has been sent.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F0E5] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#FFF9F2] border border-[#E8D8BE] shadow-luxury p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo variant="light" size="lg" />
          <h1 className="font-display text-2xl font-bold text-[#4A281B]">
            Password Recovery
          </h1>
          <p className="text-xs text-[#806B5A]">
            Enter your account email to receive a secure password reset link.
          </p>
        </div>

        <form onSubmit={handleReset} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-[#E8D8BE] bg-white px-4 py-2.5 text-sm"
          />
          {error && <p className="text-xs text-[#B5332A]">{error}</p>}
          {message && (
            <p className="text-xs text-[#226643] bg-[#E9F5EE] p-3 rounded-xl">
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#4A281B] text-[#FFF9F2] py-3 text-sm font-bold hover:bg-[#3A2118]"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <div className="text-center text-xs">
          <Link href="/login" className="text-[#75452D] font-semibold hover:underline">
            ← Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
