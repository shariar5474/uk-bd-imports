import { NextResponse } from "next/server";
import { z } from "zod";
import { subscribeNewsletter } from "@/services/commerce.service";

const schema = z.object({
  email: z.string().trim().email(),
  locale: z.enum(["en", "bn"]).optional().default("en"),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    await subscribeNewsletter(parsed.data.email, parsed.data.locale);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to subscribe." },
      { status: 500 }
    );
  }
}
