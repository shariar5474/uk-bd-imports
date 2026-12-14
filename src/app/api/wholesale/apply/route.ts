import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { wholesaleApplicationSchema } from "@/lib/validation/schemas";
import { submitWholesaleApplication } from "@/services/commerce.service";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const parsed = wholesaleApplicationSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid wholesale application." },
        { status: 400 }
      );
    }
    const application = await submitWholesaleApplication(
      parsed.data,
      user?.id || null
    );
    return NextResponse.json({ application }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Submission failed." },
      { status: 400 }
    );
  }
}
