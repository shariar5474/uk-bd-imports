import { ShopCatalogView } from "@/components/products/ShopCatalogView";
import { getBrands, getCategories, getProducts } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export default async function OffersPage() {
  const [products, categories, brands] = await Promise.all([
    getProducts({ tag: "offers" }),
    getCategories(),
    getBrands(),
  ]);

  return (
    <ShopCatalogView
      title="Special Offers & Deals"
      titleBn="বিশেষ অফার ও ডিসকাউন্ট"
      initialProducts={products}
      categories={categories}
      brands={brands}
    />
  );
}
