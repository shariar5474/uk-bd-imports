import { NextResponse } from "next/server";
import { calculateShippingFee, getShippingZones } from "@/services/commerce.service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const district = searchParams.get("district") || "";
  const subtotal = Number(searchParams.get("subtotal") || 0);
  if (!district) {
    const zones = await getShippingZones();
    return NextResponse.json({ zones });
  }
  const quote = await calculateShippingFee(district, subtotal);
  return NextResponse.json(quote);
}
