import { NextResponse } from "next/server";
import { getOrderByNumber } from "@/services/commerce.service";
import { getCurrentUser } from "@/lib/auth/session";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderNumber = searchParams.get("orderNumber") || "";
  const phone = searchParams.get("phone") || "";
  if (!orderNumber.trim()) {
    return NextResponse.json(
      { error: "Order number is required." },
      { status: 400 }
    );
  }

  const order = await getOrderByNumber(orderNumber);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const user = await getCurrentUser();
  const isOwnerOrAdmin =
    user &&
    (user.role === "admin" ||
      user.role === "staff" ||
      order.userId === user.id);

  if (!isOwnerOrAdmin) {
    const cleanPhone = phone.replace(/\D/g, "");
    const ordPhone = order.customerPhone.replace(/\D/g, "");
    if (!cleanPhone || !ordPhone.endsWith(cleanPhone.slice(-6))) {
      return NextResponse.json(
        { error: "Phone number does not match order records." },
        { status: 403 }
      );
    }
  }

  return NextResponse.json({
    order: {
      orderNumber: order.orderNumber,
      orderType: order.orderType,
      status: order.status,
      totalAmount: order.totalAmount,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      discountAmount: order.discountAmount,
      shippingDistrict: order.shippingDistrict,
      shippingArea: order.shippingArea,
      createdAt: order.createdAt,
      payment: {
        method: order.payment.method,
        status: order.payment.status,
        transactionId: order.payment.transactionId,
      },
      items: order.items,
    },
  });
}
