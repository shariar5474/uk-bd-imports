import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Package, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { getOrderByNumber } from "@/services/commerce.service";
import { formatBDT, formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const order = await getOrderByNumber(orderNumber);
  if (!order) notFound();

  const isPendingVerification =
    order.payment.status === "pending_verification";

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="rounded-3xl bg-[#FFF9F2] border border-[#E8D8BE] shadow-luxury p-6 sm:p-10 space-y-6">
        <div className="flex flex-col items-center text-center space-y-3 border-b border-[#E8D8BE] pb-6">
          <BrandLogo variant="light" size="md" href="" />
          <div className="w-12 h-12 rounded-full bg-[#E9F5EE] text-[#226643] flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#4A281B]">
            Order Confirmed: #{order.orderNumber}
          </h1>
          <p className="text-sm text-[#5C4435]">
            Placed on {formatDateShort(order.createdAt)} •{" "}
            {order.customerName} ({order.customerPhone})
          </p>
        </div>

        {isPendingVerification && (
          <div className="rounded-xl bg-[#FDF4E2] border border-[#C49A58] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#5C4435]">
            <Clock className="w-5 h-5 text-[#956747] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#4A281B]">
                Payment Verification Pending ({order.payment.method.toUpperCase()})
              </p>
              <p>
                TrxID <strong>{order.payment.transactionId}</strong> has been
                submitted. Our verification desk will confirm your payment before
                dispatch.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#4A281B] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#C49A58]" /> Items Ordered
          </h2>
          <div className="divide-y divide-[#E8D8BE]/60 rounded-xl bg-white border border-[#E8D8BE] px-4">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-semibold text-[#322219]">
                    {item.productName}
                  </p>
                  <p className="text-xs text-[#806B5A]">
                    Qty: {item.quantity} × {formatBDT(item.unitPrice)}
                  </p>
                </div>
                <span className="font-bold text-[#4A281B]">
                  {formatBDT(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-white border border-[#E8D8BE] p-4 space-y-1.5 text-sm">
          <div className="flex justify-between text-[#806B5A]">
            <span>Delivery Address</span>
            <span className="text-right text-[#322219] font-medium">
              {order.shippingAddress}, {order.shippingArea},{" "}
              {order.shippingDistrict}
            </span>
          </div>
          <div className="flex justify-between text-[#806B5A]">
            <span>Payment Method</span>
            <span className="font-semibold text-[#322219] uppercase">
              {order.payment.method} ({order.payment.status.replace("_", " ")})
            </span>
          </div>
          <div className="flex justify-between text-[#806B5A]">
            <span>Shipping Fee</span>
            <span>{formatBDT(order.shippingFee)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-[#226643]">
              <span>Discount</span>
              <span>-{formatBDT(order.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-[#E8D8BE] text-base font-bold text-[#4A281B]">
            <span>Total Amount</span>
            <span>{formatBDT(order.totalAmount)}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 justify-center pt-2">
          <Link
            href="/account"
            className="inline-flex items-center gap-2 rounded-xl bg-[#4A281B] text-[#FFF9F2] px-5 py-2.5 text-sm font-semibold"
          >
            View My Orders <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8D8BE] bg-white text-[#4A281B] px-5 py-2.5 text-sm font-semibold"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
