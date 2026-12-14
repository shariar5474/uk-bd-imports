import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, afterAll, describe, expect, it } from "vitest";

const testDbFile = path.join(
  os.tmpdir(),
  `ukbd-vitest-db-${process.pid}-${Date.now()}.json`
);
process.env.UKBD_STORE_PATH = testDbFile;

describe("UK-BD Imports Domain & Security Logic", () => {
  beforeAll(() => {
    if (fs.existsSync(testDbFile)) fs.unlinkSync(testDbFile);
  });

  afterAll(() => {
    if (fs.existsSync(testDbFile)) fs.unlinkSync(testDbFile);
  });

  it("validates coupons and enforces minimum order thresholds", async () => {
    const { validateCouponCode } = await import("@/services/commerce.service");

    const invalid = await validateCouponCode("FAKECODE", 5000);
    expect(invalid.valid).toBe(false);

    const tooLow = await validateCouponCode("WELCOME10", 900);
    expect(tooLow.valid).toBe(false);

    const validPct = await validateCouponCode("WELCOME10", 3000);
    expect(validPct.valid).toBe(true);
    expect(validPct.discountAmount).toBe(300);

    const cappedPct = await validateCouponCode("WELCOME10", 8000);
    expect(cappedPct.discountAmount).toBe(400);

    const validFixed = await validateCouponCode("UKBD200", 2500);
    expect(validFixed.valid).toBe(true);
    expect(validFixed.discountAmount).toBe(200);
  });

  it("calculates shipping zones and free shipping thresholds accurately", async () => {
    const { calculateShippingFee } = await import("@/services/commerce.service");

    const dhaka = await calculateShippingFee("Dhaka", 2000);
    expect(dhaka.fee).toBe(80);

    const dhakaFree = await calculateShippingFee("Dhaka", 6000);
    expect(dhakaFree.fee).toBe(0);

    const sylhet = await calculateShippingFee("Sylhet", 2000);
    expect(sylhet.fee).toBe(140);
  });

  it("never leaks wholesale pricing tiers to anonymous or retail users", async () => {
    const { getProducts } = await import("@/services/catalog.service");

    const anonProducts = await getProducts({ includeWholesaleTiers: true }, null);
    expect(anonProducts.length).toBeGreaterThan(0);
    expect(anonProducts[0].wholesaleTiers).toBeUndefined();

    const retailProducts = await getProducts(
      { includeWholesaleTiers: true },
      {
        id: "u1",
        email: "r@test.com",
        fullName: "Retail",
        role: "customer",
        wholesaleStatus: "none",
      }
    );
    expect(retailProducts[0].wholesaleTiers).toBeUndefined();

    const wsProducts = await getProducts(
      { includeWholesaleTiers: true },
      {
        id: "u2",
        email: "w@test.com",
        fullName: "Wholesale",
        role: "wholesale",
        wholesaleStatus: "approved",
      }
    );
    expect(wsProducts[0].wholesaleTiers?.length).toBeGreaterThan(0);
  });

  it("deducts inventory atomically and prevents duplicate order creation via idempotencyKey", async () => {
    const { getProducts } = await import("@/services/catalog.service");
    const { createRetailOrder } = await import("@/services/commerce.service");

    const before = (await getProducts({})).find((p) => p.id === "prod-1")!;
    const initialStock = before.stockQty;

    const first = await createRetailOrder({
      idempotencyKey: "idem-test-0001",
      customerName: "Test Buyer",
      customerPhone: "01711223344",
      customerEmail: "buyer@test.com",
      shippingDistrict: "Dhaka",
      shippingArea: "Banani",
      shippingAddress: "Road 11, Banani",
      paymentMethod: "bkash",
      transactionId: "TRX998877",
      senderPhone: "01711223344",
      items: [{ productId: "prod-1", quantity: 2 }],
    });

    expect(first.duplicate).toBe(false);
    expect(first.totalAmount).toBeGreaterThan(0);

    // Repeat submission with same idempotencyKey
    const second = await createRetailOrder({
      idempotencyKey: "idem-test-0001",
      customerName: "Test Buyer",
      customerPhone: "01711223344",
      customerEmail: "buyer@test.com",
      shippingDistrict: "Dhaka",
      shippingArea: "Banani",
      shippingAddress: "Road 11, Banani",
      paymentMethod: "bkash",
      transactionId: "TRX998877",
      senderPhone: "01711223344",
      items: [{ productId: "prod-1", quantity: 2 }],
    });

    expect(second.duplicate).toBe(true);
    expect(second.orderNumber).toBe(first.orderNumber);

    const after = (await getProducts({})).find((p) => p.id === "prod-1")!;
    expect(after.stockQty).toBe(initialStock - 2);
  });

  it("signs and verifies HMAC preview tokens and rejects tampering", async () => {
    const { signPreviewToken, verifyPreviewToken } = await import(
      "@/lib/auth/session"
    );
    const token = signPreviewToken("user-admin-demo");
    expect(verifyPreviewToken(token)).toBe("user-admin-demo");
    expect(verifyPreviewToken(token + "tamper")).toBeNull();
  });

  it("enforces manual payment verification status on mobile wallet adapters", async () => {
    const { getPaymentAdapter } = await import("@/lib/payments/provider");
    const bkash = getPaymentAdapter("bkash");
    await expect(
      bkash.initiate({ orderNumber: "UBD-1", amount: 1000, transactionId: "" })
    ).rejects.toThrow();

    const res = await bkash.initiate({
      orderNumber: "UBD-1",
      amount: 1000,
      transactionId: "TRX12345",
      senderPhone: "01700000000",
    });
    expect(res.status).toBe("pending_verification");
    expect(res.requiresManualVerification).toBe(true);
  });
});
