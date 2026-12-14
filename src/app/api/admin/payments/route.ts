import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth/session";
import { adminVerifyPayment, getAllOrdersForAdmin } from "@/services/commerce.service";

const verifySchema = z.object({
  orderId: z.string().min(1),
  decision: z.enum(["verified", "rejected"]),
  notes: z.string().trim().max(300).optional().default(""),
});

export async function GET() {
  try {
    await requireAdminUser();
    const orders = await getAllOrdersForAdmin();
    return NextResponse.json({
      payments: orders.map((o) => ({
        ...o.payment,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
      })),
    });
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
    const parsed = verifySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification request" }, { status: 400 });
    }
    const order = await adminVerifyPayment(
      parsed.data.orderId,
      parsed.data.decision,
      parsed.data.notes,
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
