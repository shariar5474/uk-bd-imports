import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv, isSupabaseAdminConfigured } from "./config";

export function createAdminSupabaseClient() {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }
  const { url } = getSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
