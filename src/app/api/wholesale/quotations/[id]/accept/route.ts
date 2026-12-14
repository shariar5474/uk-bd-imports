import { NextResponse } from "next/server";
import { requireWholesaleUser } from "@/lib/auth/session";
import { acceptWholesaleQuotation } from "@/services/commerce.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireWholesaleUser();
    const { id } = await context.params;
    const result = await acceptWholesaleQuotation(id, user);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN_WHOLESALE" ? 403 : 400 }
    );
  }
}
