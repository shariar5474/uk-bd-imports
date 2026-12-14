import { AdminLoginForm } from "@/components/auth/AdminLoginForm";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  return <AdminLoginForm isPreviewMode={!isSupabaseConfigured()} />;
}
