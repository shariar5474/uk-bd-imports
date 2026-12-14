import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { reviewSchema } from "@/lib/validation/schemas";
import { getProductReviews, submitProductReview } from "@/services/catalog.service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId") || "";
  if (!productId) {
    return NextResponse.json({ reviews: [] });
  }
  const reviews = await getProductReviews(productId);
  return NextResponse.json({ reviews });
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const parsed = reviewSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review input." },
        { status: 400 }
      );
    }
    const review = await submitProductReview({
      ...parsed.data,
      userId: user?.id || null,
    });
    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to submit review." },
      { status: 400 }
    );
  }
}
