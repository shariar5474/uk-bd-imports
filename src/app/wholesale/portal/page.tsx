import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getCategories,
  getProducts,
  getSiteSettings,
} from "@/services/catalog.service";
import { listWholesaleQuotations } from "@/services/commerce.service";
import { WholesalePortalClient } from "@/components/wholesale/WholesalePortalClient";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";

export const dynamic = "force-dynamic";

export default async function WholesalePortalPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/wholesale/portal");

  const allowed =
    user.role === "admin" ||
    user.role === "wholesale" ||
    user.wholesaleStatus === "approved";

  if (!allowed) {
    redirect("/wholesale/apply");
  }

  const [products, quotations, categories, settings] = await Promise.all([
    getProducts({ includeWholesaleTiers: true }, user),
    listWholesaleQuotations(user, false),
    getCategories(),
    getSiteSettings(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F0E5]">
      <StoreHeader categories={categories} settings={settings} user={user} />
      <main className="flex-1">
        <WholesalePortalClient
          user={user}
          products={products.filter((p) => p.isWholesaleAvailable)}
          initialQuotations={quotations}
        />
      </main>
      <StoreFooter categories={categories} settings={settings} />
    </div>
  );
}
