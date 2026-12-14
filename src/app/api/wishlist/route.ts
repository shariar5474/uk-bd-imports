import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readPreviewDb, updatePreviewDb } from "@/lib/demo-store";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ productIds: [] });

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data: wl } = await supabase
        .from("wishlists")
        .select("id, wishlist_items(product_id)")
        .eq("user_id", user.id)
        .maybeSingle();
      const ids = (
        (wl?.wishlist_items as Array<{ product_id: string }>) || []
      ).map((i) => i.product_id);
      return NextResponse.json({ productIds: ids });
    }
  }

  const db = readPreviewDb();
  return NextResponse.json({
    productIds: db.wishlistsByUser[user.id] || [],
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Login required to persist wishlist" }, { status: 401 });
  }
  const body = await request.json();
  const productId = String(body?.productId || "");
  if (!productId) {
    return NextResponse.json({ error: "productId required" }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "DB error" }, { status: 500 });
    let { data: wl } = await supabase
      .from("wishlists")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (!wl) {
      const created = await supabase
        .from("wishlists")
        .insert({ user_id: user.id })
        .select("id")
        .single();
      wl = created.data;
    }
    if (!wl) return NextResponse.json({ error: "Wishlist error" }, { status: 500 });

    const { data: existing } = await supabase
      .from("wishlist_items")
      .select("id")
      .eq("wishlist_id", wl.id)
      .eq("product_id", productId)
      .maybeSingle();

    let saved = false;
    if (existing) {
      await supabase.from("wishlist_items").delete().eq("id", existing.id);
    } else {
      await supabase
        .from("wishlist_items")
        .insert({ wishlist_id: wl.id, product_id: productId });
      saved = true;
    }
    return NextResponse.json({ saved });
  }

  const saved = updatePreviewDb((db) => {
    const cur = db.wishlistsByUser[user.id] || [];
    const idx = cur.indexOf(productId);
    if (idx >= 0) {
      cur.splice(idx, 1);
      db.wishlistsByUser[user.id] = cur;
      return false;
    }
    cur.push(productId);
    db.wishlistsByUser[user.id] = cur;
    return true;
  });
  return NextResponse.json({ saved });
}
