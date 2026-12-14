import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readPreviewDb, hashPassword } from "@/lib/demo-store";
import { setPreviewSessionCookie } from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
  adminOnly: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const { password, adminOnly } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json({ error: "Auth unavailable" }, { status: 500 });
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message || "Invalid email or password" },
          { status: 401 }
        );
      }
      const [{ data: roles }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", data.user.id),
        supabase
          .from("profiles")
          .select("full_name, phone, wholesale_status")
          .eq("id", data.user.id)
          .maybeSingle(),
      ]);

      const roleList = (roles || []).map((r) => r.role);
      const isAdmin = roleList.includes("admin") || roleList.includes("staff");
      if (adminOnly && !isAdmin) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: "Administrator access required." },
          { status: 403 }
        );
      }

      return NextResponse.json({
        user: {
          id: data.user.id,
          email: data.user.email,
          fullName: profile?.full_name || data.user.email,
          role: isAdmin
            ? "admin"
            : roleList.includes("wholesale")
              ? "wholesale"
              : "customer",
          wholesaleStatus: profile?.wholesale_status || "none",
        },
      });
    }

    // Preview mode login
    const db = readPreviewDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.passwordHash !== hashPassword(password)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }
    if (adminOnly && user.role !== "admin" && user.role !== "staff") {
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 }
      );
    }

    await setPreviewSessionCookie(user.id);
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        wholesaleStatus: user.wholesaleStatus,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to complete login." },
      { status: 500 }
    );
  }
}
