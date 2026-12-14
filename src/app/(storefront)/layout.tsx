import React from "react";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { getCategories, getSiteSettings } from "@/services/catalog.service";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [categories, settings, user] = await Promise.all([
    getCategories(),
    getSiteSettings(),
    getCurrentUser(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F0E5]">
      <StoreHeader categories={categories} settings={settings} user={user} />
      <main className="flex-1">{children}</main>
      <StoreFooter categories={categories} settings={settings} />
    </div>
  );
}
