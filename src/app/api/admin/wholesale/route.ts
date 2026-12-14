import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth/session";
import {
  adminApproveQuotation,
  listWholesaleApplications,
  listWholesaleQuotations,
  reviewWholesaleApplication,
} from "@/services/commerce.service";

export async function GET() {
  try {
    const admin = await requireAdminUser();
    const [applications, quotations] = await Promise.all([
      listWholesaleApplications(),
      listWholesaleQuotations(admin, true),
    ]);
    return NextResponse.json({ applications, quotations });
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
    const body = await request.json();

    if (body.action === "review_application") {
      const app = await reviewWholesaleApplication(
        body.applicationId,
        body.decision,
        admin
      );
      return NextResponse.json({ application: app });
    }

    if (body.action === "prepare_quotation") {
      const quote = await adminApproveQuotation(
        body.quoteId,
        body.adminNotes || "",
        body.itemPrices || [],
        admin
      );
      return NextResponse.json({ quotation: quote });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 }
    );
  }
}
