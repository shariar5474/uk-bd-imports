import { ShopCatalogView } from "@/components/products/ShopCatalogView";
import { getBrands, getCategories, getProducts } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; brand?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const [products, categories, brands] = await Promise.all([
    getProducts({ search: sp.q }),
    getCategories(),
    getBrands(),
  ]);

  return (
    <ShopCatalogView
      title="All Products"
      titleBn="সকল পণ্য"
      initialProducts={products}
      categories={categories}
      brands={brands}
      initialCategory={sp.category || ""}
      initialBrand={sp.brand || ""}
      initialSearch={sp.q || ""}
    />
  );
}
