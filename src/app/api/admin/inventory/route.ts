import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth/session";
import { adminAdjustStock } from "@/services/catalog.service";

const stockSchema = z.object({
  productId: z.string().min(1),
  stockQty: z.number().int().min(0),
  reason: z.string().trim().max(200).optional().default("Manual stock adjustment"),
});

export async function POST(request: Request) {
  try {
    const admin = await requireAdminUser();
    const parsed = stockSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid stock update" }, { status: 400 });
    }
    const product = await adminAdjustStock(
      parsed.data.productId,
      parsed.data.stockQty,
      parsed.data.reason,
      admin
    );
    return NextResponse.json({ product });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 }
    );
  }
}
