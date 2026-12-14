import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth/session";
import {
  adminUpdateOrderStatus,
  getAllOrdersForAdmin,
} from "@/services/commerce.service";

const statusSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum(["pending", "processing", "shipped", "delivered", "cancelled"]),
});

export async function GET() {
  try {
    await requireAdminUser();
    const orders = await getAllOrdersForAdmin();
    return NextResponse.json({ orders });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    return NextResponse.json(
      { error: "Admin access required" },
      { status: msg === "UNAUTHORIZED" ? 401 : 403 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdminUser();
    const parsed = statusSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid order status" }, { status: 400 });
    }
    const order = await adminUpdateOrderStatus(
      parsed.data.orderId,
      parsed.data.status,
      admin
    );
    return NextResponse.json({ order });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 }
    );
  }
}
