import { NextResponse } from "next/server";
import { getProducts } from "@/services/catalog.service";
import { getCurrentUser } from "@/lib/auth/session";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const user = await getCurrentUser();
  const includeWholesale = searchParams.get("wholesale") === "true";

  const products = await getProducts(
    {
      categorySlug: searchParams.get("category") || undefined,
      brandSlug: searchParams.get("brand") || undefined,
      search: searchParams.get("q") || undefined,
      minPrice: searchParams.get("minPrice")
        ? Number(searchParams.get("minPrice"))
        : undefined,
      maxPrice: searchParams.get("maxPrice")
        ? Number(searchParams.get("maxPrice"))
        : undefined,
      inStockOnly: searchParams.get("inStock") === "true",
      onSaleOnly: searchParams.get("onSale") === "true",
      tag: (searchParams.get("tag") as "new" | "bestseller" | "featured" | "trending" | "offers") || undefined,
      sort: (searchParams.get("sort") as "newest" | "price_asc" | "price_desc" | "popularity" | "bestselling") || "newest",
      includeWholesaleTiers: includeWholesale,
    },
    user
  );

  return NextResponse.json({ products });
}
