import { NextResponse } from "next/server";
import { requireWholesaleUser } from "@/lib/auth/session";
import { wholesaleQuotationSchema } from "@/lib/validation/schemas";
import {
  createWholesaleQuotation,
  listWholesaleQuotations,
} from "@/services/commerce.service";

export async function GET() {
  try {
    const user = await requireWholesaleUser();
    const quotations = await listWholesaleQuotations(user, false);
    return NextResponse.json({ quotations });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    return NextResponse.json(
      { error: "Wholesale account approval required." },
      { status: msg === "UNAUTHORIZED" ? 401 : 403 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireWholesaleUser();
    const parsed = wholesaleQuotationSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid quote request." },
        { status: 400 }
      );
    }
    const quotation = await createWholesaleQuotation(parsed.data, user);
    return NextResponse.json({ quotation }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN_WHOLESALE" ? 403 : 400 }
    );
  }
}
