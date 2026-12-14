import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F0E5]" />}>
      <AuthCard defaultTab="login" isPreviewMode={!isSupabaseConfigured()} />
    </Suspense>
  );
}
