import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth/session";
import { productFormSchema } from "@/lib/validation/schemas";
import { adminUpsertProduct, getProducts } from "@/services/catalog.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { updatePreviewDb } from "@/lib/demo-store";

export async function GET() {
  try {
    const admin = await requireAdminUser();
    const products = await getProducts({ includeWholesaleTiers: true }, admin);
    return NextResponse.json({ products });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    return NextResponse.json(
      { error: "Admin access required" },
      { status: msg === "UNAUTHORIZED" ? 401 : 403 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdminUser();
    const body = await request.json();
    const parsed = productFormSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product fields" },
        { status: 400 }
      );
    }
    const product = await adminUpsertProduct(
      { ...parsed.data, id: body.id },
      admin
    );
    return NextResponse.json({ product }, { status: body.id ? 200 : 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await requireAdminUser();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || "";
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    if (isSupabaseConfigured()) {
      const admin = createAdminSupabaseClient();
      if (!admin) throw new Error("DB unavailable");
      await admin.from("products").update({ is_active: false }).eq("id", id);
      await admin.from("audit_logs").insert({
        actor_id: actor.id,
        actor_email: actor.email,
        action: "product_archived",
        entity_type: "product",
        entity_id: id,
        details: {},
      });
      return NextResponse.json({ ok: true });
    }

    updatePreviewDb((db) => {
      db.products = db.products.filter((p) => p.id !== id);
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    return NextResponse.json(
      { error: "Admin access required" },
      { status: msg === "UNAUTHORIZED" ? 401 : 403 }
    );
  }
}
