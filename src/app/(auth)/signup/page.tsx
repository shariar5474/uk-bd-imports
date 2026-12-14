import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F0E5]" />}>
      <AuthCard defaultTab="signup" isPreviewMode={!isSupabaseConfigured()} />
    </Suspense>
  );
}
