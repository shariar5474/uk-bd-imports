import { HomepageView } from "@/components/home/HomepageView";
import {
  getBanners,
  getCategories,
  getProducts,
  getSiteSettings,
} from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [banners, categories, products, settings] = await Promise.all([
    getBanners(),
    getCategories(),
    getProducts({ sort: "newest" }),
    getSiteSettings(),
  ]);

  return (
    <HomepageView
      banners={banners}
      categories={categories}
      products={products}
      settings={settings}
    />
  );
}
