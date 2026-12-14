import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth/session";
import { getSiteSettings } from "@/services/catalog.service";
import { adminSaveSiteSettings } from "@/services/commerce.service";

export async function GET() {
  try {
    await requireAdminUser();
    const settings = await getSiteSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    return NextResponse.json(
      { error: "Admin access required" },
      { status: msg === "UNAUTHORIZED" ? 401 : 403 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await requireAdminUser();
    const body = await request.json();
    const settings = await adminSaveSiteSettings(body, admin);
    return NextResponse.json({ settings });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 }
    );
  }
}
