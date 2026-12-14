import { NextResponse } from "next/server";
import { validateCouponCode } from "@/services/commerce.service";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = String(body?.code || "");
    const subtotal = Number(body?.subtotal || 0);
    const result = await validateCouponCode(code, subtotal);
    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch {
    return NextResponse.json(
      { valid: false, discountAmount: 0, message: "Could not validate coupon." },
      { status: 400 }
    );
  }
}
