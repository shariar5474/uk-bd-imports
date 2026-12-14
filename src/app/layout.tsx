import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, Noto_Sans_Bengali } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { QuickViewModal } from "@/components/products/QuickViewModal";
import type { Locale } from "@/types/domain";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: {
    default: "UK-BD IMPORTS — Global Products, Trusted Quality.",
    template: "%s | UK-BD IMPORTS",
  },
  description:
    "International importing, retail shopping, and wholesale distribution across Bangladesh. Authentic UK & European cosmetics, skincare, chocolates, and baby care.",
  openGraph: {
    title: "UK-BD IMPORTS — Global Products, Trusted Quality.",
    description:
      "Authentic imported products for retail shoppers and wholesale partners across Bangladesh.",
    type: "website",
    images: ["/brand/uk-bd-logo.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get("ukbd_locale")?.value;
  const initialLocale: Locale = localeCookie === "bn" ? "bn" : "en";

  return (
    <html
      lang={initialLocale}
      className={`${cormorant.variable} ${inter.variable} ${notoBengali.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F7F0E5] text-[#322219]">
        <AppProviders initialLocale={initialLocale}>
          {children}
          <CartDrawer />
          <QuickViewModal />
        </AppProviders>
      </body>
    </html>
  );
}
