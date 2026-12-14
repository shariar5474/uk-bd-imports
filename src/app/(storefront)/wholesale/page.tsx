import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, ArrowRight, Building2, FileSpreadsheet, ShieldCheck, Truck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function WholesaleLandingPage() {
  const user = await getCurrentUser();
  const isApprovedWholesale =
    user &&
    (user.role === "admin" ||
      user.role === "wholesale" ||
      user.wholesaleStatus === "approved");

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-10">
      {/* Hero Banner matching Reference Image 02 Wholesale Portal panel */}
      <section className="relative rounded-3xl overflow-hidden border border-[#E8D8BE] bg-[#F5EAD8] shadow-luxury grid lg:grid-cols-12 items-center">
        <div className="lg:col-span-7 p-8 sm:p-12 space-y-5 relative z-10">
          <span className="inline-block rounded-full bg-[#4A281B] text-[#E2B86B] px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
            UK-BD B2B Distribution
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#4A281B] leading-tight">
            Wholesale Supply
            <span className="block text-2xl sm:text-3xl font-semibold text-[#75452D] mt-1">
              For Retailers &amp; Businesses
            </span>
          </h1>

          <ul className="grid sm:grid-cols-2 gap-3 pt-1">
            {[
              "Special Wholesale Pricing",
              "Bulk Order & Quotation",
              "Business Account Access",
              "Dedicated Support",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-2.5 text-sm font-semibold text-[#322219]"
              >
                <CheckCircle2 className="w-5 h-5 text-[#C49A58] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-3 pt-2">
            {isApprovedWholesale ? (
              <Link
                href="/wholesale/portal"
                className="inline-flex items-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] px-6 py-3 text-sm font-bold hover:bg-[#3A2118] transition-colors"
              >
                Open Wholesale Catalog &amp; Quotes
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href="/wholesale/apply"
                className="inline-flex items-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] px-6 py-3 text-sm font-bold hover:bg-[#3A2118] transition-colors"
              >
                Apply for Wholesale
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <Link
              href="#workflow"
              className="inline-flex items-center gap-2 rounded-xl border border-[#4A281B]/40 bg-[#FFF9F2] text-[#4A281B] px-6 py-3 text-sm font-semibold hover:bg-[#E8D8BE]/50 transition-colors"
            >
              Learn More
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[380px] h-full">
          <Image
            src="/images/promo-wholesale.jpg"
            alt="UK-BD Imports Wholesale Distribution Boxes"
            fill
            sizes="(max-width: 1024px) 100vw, 520px"
            className="object-cover"
          />
        </div>
      </section>

      {/* Workflow Steps */}
      <section id="workflow" className="space-y-5">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="font-display text-3xl font-bold text-[#4A281B]">
            How Our Wholesale Program Works
          </h2>
          <p className="text-sm text-[#806B5A]">
            Protected tiered B2B pricing is unlocked exclusively for verified retail stores, pharmacies, and corporate buyers.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              step: "01",
              title: "Business Application",
              desc: "Submit your store or company details with trade license info.",
              icon: Building2,
            },
            {
              step: "02",
              title: "Admin Approval",
              desc: "Our wholesale desk verifies your business profile and activates tier pricing.",
              icon: ShieldCheck,
            },
            {
              step: "03",
              title: "Bulk Quote & Pricing",
              desc: "Select SKUs above MOQ and request or receive a custom B2B quotation.",
              icon: FileSpreadsheet,
            },
            {
              step: "04",
              title: "Accept & Dispatch",
              desc: "Accept the approved quote to generate a tracked wholesale order.",
              icon: Truck,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.step}
                className="rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-6 space-y-3 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#C49A58]">
                    STEP {card.step}
                  </span>
                  <Icon className="w-5 h-5 text-[#4A281B]" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#4A281B]">
                  {card.title}
                </h3>
                <p className="text-xs text-[#5C4435] leading-relaxed">
                  {card.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
