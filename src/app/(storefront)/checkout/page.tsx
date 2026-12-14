import { CheckoutView } from "@/components/checkout/CheckoutView";
import { getCurrentUser } from "@/lib/auth/session";
import { getSiteSettings } from "@/services/catalog.service";
import { getUserAddresses } from "@/services/commerce.service";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [user, settings] = await Promise.all([
    getCurrentUser(),
    getSiteSettings(),
  ]);
  const addresses = user ? await getUserAddresses(user.id) : [];

  return <CheckoutView user={user} addresses={addresses} settings={settings} />;
}
