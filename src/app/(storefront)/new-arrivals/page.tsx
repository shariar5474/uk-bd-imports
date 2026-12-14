import { ShopCatalogView } from "@/components/products/ShopCatalogView";
import { getBrands, getCategories, getProducts } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export default async function NewArrivalsPage() {
  const [products, categories, brands] = await Promise.all([
    getProducts({ tag: "new" }),
    getCategories(),
    getBrands(),
  ]);

  return (
    <ShopCatalogView
      title="New Arrivals"
      titleBn="নতুন আগমন"
      initialProducts={products}
      categories={categories}
      brands={brands}
    />
  );
}
