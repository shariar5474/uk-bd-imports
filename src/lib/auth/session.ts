import crypto from "node:crypto";
import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { readPreviewDb } from "@/lib/demo-store";
import type { UserRole, UserSession, WholesaleStatus } from "@/types/domain";

const SESSION_COOKIE = "ukbd_preview_session";

function getSessionSecret(): string {
  return (
    process.env.UKBD_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "uk-bd-imports-local-preview-hmac-secret-2026"
  );
}

export function signPreviewToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now() })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyPreviewToken(token?: string | null): string | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { uid?: string };
    return parsed.uid || null;
  } catch {
    return null;
  }
}

export async function setPreviewSessionCookie(userId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, signPreviewToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearPreviewSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<UserSession | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, phone, avatar_url, wholesale_status")
        .eq("id", user.id)
        .maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);

    const roleList = (roles || []).map((r) => r.role as UserRole);
    let effectiveRole: UserRole = "customer";
    if (roleList.includes("admin")) effectiveRole = "admin";
    else if (roleList.includes("staff")) effectiveRole = "staff";
    else if (
      roleList.includes("wholesale") ||
      profile?.wholesale_status === "approved"
    ) {
      effectiveRole = "wholesale";
    }

    return {
      id: user.id,
      email: user.email || "",
      fullName: profile?.full_name || user.email || "Customer",
      phone: profile?.phone || "",
      avatarUrl: profile?.avatar_url || undefined,
      role: effectiveRole,
      wholesaleStatus:
        (profile?.wholesale_status as WholesaleStatus) || "none",
    };
  }

  // Local preview mode (strictly server-signed cookie + server-stored roles)
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const uid = verifyPreviewToken(token);
  if (!uid) return null;

  const db = readPreviewDb();
  const found = db.users.find((u) => u.id === uid);
  if (!found) return null;

  return {
    id: found.id,
    email: found.email,
    fullName: found.fullName,
    phone: found.phone,
    role: found.role,
    wholesaleStatus: found.wholesaleStatus,
  };
}

export async function requireAuthenticatedUser(): Promise<UserSession> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireAdminUser(): Promise<UserSession> {
  const user = await requireAuthenticatedUser();
  if (user.role !== "admin" && user.role !== "staff") {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function requireWholesaleUser(): Promise<UserSession> {
  const user = await requireAuthenticatedUser();
  const allowed =
    user.role === "admin" ||
    user.role === "wholesale" ||
    user.wholesaleStatus === "approved";
  if (!allowed) {
    throw new Error("FORBIDDEN_WHOLESALE");
  }
  return user;
}
