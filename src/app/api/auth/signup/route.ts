import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { hashPassword, updatePreviewDb } from "@/lib/demo-store";
import { setPreviewSessionCookie } from "@/lib/auth/session";

const signupSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().min(10).max(20),
  password: z.string().min(6).max(128),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill all required signup fields (password min 6 chars)." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const { fullName, phone, password } = parsed.data;

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json({ error: "Auth unavailable" }, { status: 500 });
      }
      const siteUrl =
        process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${siteUrl}/auth/callback`,
          data: {
            full_name: fullName,
            phone,
          },
        },
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({
        user: data.user
          ? {
              id: data.user.id,
              email: data.user.email,
              fullName,
              phone,
              role: "customer", // Always customer on signup
              wholesaleStatus: "none",
            }
          : null,
        requiresEmailConfirmation: !data.session,
      });
    }

    // Preview mode signup — strictly assigns role: "customer" (never trusts client role)
    const created = updatePreviewDb((db) => {
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        throw new Error("EMAIL_EXISTS");
      }
      const user = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        email,
        passwordHash: hashPassword(password),
        fullName,
        phone,
        role: "customer" as const,
        wholesaleStatus: "none" as const,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      return user;
    });

    await setPreviewSessionCookie(created.id);
    return NextResponse.json({
      user: {
        id: created.id,
        email: created.email,
        fullName: created.fullName,
        phone: created.phone,
        role: created.role,
        wholesaleStatus: created.wholesaleStatus,
      },
      requiresEmailConfirmation: false,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Unable to create account." },
      { status: 500 }
    );
  }
}
