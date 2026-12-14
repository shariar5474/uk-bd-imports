import { ShopCatalogView } from "@/components/products/ShopCatalogView";
import { getBrands, getCategories, getProducts } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export default async function BestSellersPage() {
  const [products, categories, brands] = await Promise.all([
    getProducts({ tag: "bestseller" }),
    getCategories(),
    getBrands(),
  ]);

  return (
    <ShopCatalogView
      title="Best Sellers"
      titleBn="বেস্ট সেলার"
      initialProducts={products}
      categories={categories}
      brands={brands}
    />
  );
}
