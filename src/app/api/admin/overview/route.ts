import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth/session";
import { getAdminAnalytics } from "@/services/commerce.service";

export async function GET() {
  try {
    await requireAdminUser();
    const stats = await getAdminAnalytics();
    return NextResponse.json(stats);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    return NextResponse.json(
      { error: "Admin access required" },
      { status: msg === "UNAUTHORIZED" ? 401 : 403 }
    );
  }
}
