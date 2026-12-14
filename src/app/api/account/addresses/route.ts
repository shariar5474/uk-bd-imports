import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { updatePreviewDb } from "@/lib/demo-store";
import { getUserAddresses } from "@/services/commerce.service";

const addrSchema = z.object({
  label: z.string().trim().min(1).max(40),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(10).max(20),
  district: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(80),
  streetAddress: z.string().trim().min(5).max(300),
  isDefault: z.boolean().optional().default(false),
});

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const addresses = await getUserAddresses(user.id);
    return NextResponse.json({ addresses });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const parsed = addrSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid address fields" }, { status: 400 });
    }

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) throw new Error("DB error");
      if (parsed.data.isDefault) {
        await supabase
          .from("addresses")
          .update({ is_default: false })
          .eq("user_id", user.id);
      }
      const { data, error } = await supabase
        .from("addresses")
        .insert({
          user_id: user.id,
          label: parsed.data.label,
          full_name: parsed.data.fullName,
          phone: parsed.data.phone,
          district: parsed.data.district,
          area: parsed.data.area,
          street_address: parsed.data.streetAddress,
          is_default: parsed.data.isDefault,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return NextResponse.json({ address: data }, { status: 201 });
    }

    const address = updatePreviewDb((db) => {
      if (parsed.data.isDefault) {
        for (const a of db.addresses) {
          if (a.userId === user.id) a.isDefault = false;
        }
      }
      const created = {
        id: `addr-${Date.now()}`,
        userId: user.id,
        ...parsed.data,
      };
      db.addresses.unshift(created);
      return created;
    });
    return NextResponse.json({ address }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || "";
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) throw new Error("DB error");
      await supabase
        .from("addresses")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      return NextResponse.json({ ok: true });
    }

    updatePreviewDb((db) => {
      db.addresses = db.addresses.filter(
        (a) => !(a.id === id && a.userId === user.id)
      );
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
