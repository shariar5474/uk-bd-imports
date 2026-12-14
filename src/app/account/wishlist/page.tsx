import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getOrdersForUser, getUserAddresses } from "@/services/commerce.service";
import { getCategories, getProducts, getSiteSettings } from "@/services/catalog.service";
import { AccountDashboardView } from "@/components/account/AccountDashboardView";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";

export const dynamic = "force-dynamic";

export default async function AccountWishlistPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/account/wishlist");

  const [orders, addresses, products, categories, settings] = await Promise.all([
    getOrdersForUser(user.id),
    getUserAddresses(user.id),
    getProducts({}),
    getCategories(),
    getSiteSettings(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F0E5]">
      <StoreHeader categories={categories} settings={settings} user={user} />
      <main className="flex-1">
        <AccountDashboardView
          user={user}
          initialOrders={orders}
          initialAddresses={addresses}
          allProducts={products}
          defaultSection="wishlist"
        />
      </main>
      <StoreFooter categories={categories} settings={settings} />
    </div>
  );
}
