import type { MetadataRoute } from "next";
import { getProducts } from "@/services/catalog.service";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const products = await getProducts({});

  const staticRoutes = [
    "",
    "/shop",
    "/offers",
    "/new-arrivals",
    "/best-sellers",
    "/wholesale",
    "/wholesale/apply",
    "/track-order",
    "/policies",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  const productRoutes = products.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: new Date(p.createdAt),
  }));

  return [...staticRoutes, ...productRoutes];
}
