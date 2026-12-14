import { getSiteSettings } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export default async function PoliciesPage() {
  const settings = await getSiteSettings();
  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A281B]">
        Store Policies &amp; Guidelines
      </h1>
      <div className="space-y-4">
        <section id="shipping" className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-2">
          <h2 className="font-display text-2xl font-bold text-[#4A281B]">Shipping Policy</h2>
          <p className="text-sm text-[#5C4435] leading-relaxed">{settings.policies.shipping}</p>
        </section>
        <section id="returns" className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-2">
          <h2 className="font-display text-2xl font-bold text-[#4A281B]">Return &amp; Refund Policy</h2>
          <p className="text-sm text-[#5C4435] leading-relaxed">{settings.policies.returns}</p>
        </section>
        <section id="privacy" className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-2">
          <h2 className="font-display text-2xl font-bold text-[#4A281B]">Privacy Policy</h2>
          <p className="text-sm text-[#5C4435] leading-relaxed">{settings.policies.privacy}</p>
        </section>
        <section id="terms" className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-2">
          <h2 className="font-display text-2xl font-bold text-[#4A281B]">Terms &amp; Conditions</h2>
          <p className="text-sm text-[#5C4435] leading-relaxed">{settings.policies.terms}</p>
        </section>
      </div>
    </div>
  );
}
