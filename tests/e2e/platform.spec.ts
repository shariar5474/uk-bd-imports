import path from "node:path";
import fs from "node:fs";
import { test, expect } from "@playwright/test";

const SHOT_DIR =
  "C:\\Users\\Lab C\\.gemini\\antigravity\\brain\\f558770a-c408-46a9-8206-11806baa3d89\\qa-screenshots";

test.beforeAll(() => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
});

test("Full Retail, Bilingual, Wholesale, Admin, Security & Visual QA Suite", async ({
  page,
  request,
}) => {
  test.setTimeout(120000);

  // 1. Security Check: Unauthenticated admin API must return 401
  const unauthAdmin = await request.get("/api/admin/overview");
  expect(unauthAdmin.status()).toBe(401);

  // Security Check: Anonymous /api/products?wholesale=true must NOT expose wholesaleTiers
  const anonProds = await (
    await request.get("/api/products?wholesale=true")
  ).json();
  expect(anonProds.products.length).toBeGreaterThan(0);
  expect(anonProds.products[0].wholesaleTiers).toBeUndefined();

  // 2. Homepage + Visual Screenshot + Bilingual Switcher
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: "Premium Imported Products For You" })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Shop by Category" })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "New Arrivals" })
  ).toBeVisible();
  await page.screenshot({
    path: path.join(SHOT_DIR, "01-homepage-desktop.png"),
    fullPage: true,
  });

  // Mobile Homepage Screenshot
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  await page.screenshot({
    path: path.join(SHOT_DIR, "01b-homepage-mobile.png"),
    fullPage: false,
  });
  await page.setViewportSize({ width: 1440, height: 900 });

  // Switch to Bangla and verify real UI translation changes
  await page.getByTestId("lang-bn").click();
  await expect(
    page.getByRole("heading", { name: "ক্যাটাগরি অনুযায়ী কিনুন" })
  ).toBeVisible();
  await page.getByTestId("lang-en").click();
  await expect(
    page.getByRole("heading", { name: "Shop by Category" })
  ).toBeVisible();

  // 3. Shop Page + Filters + Screenshot
  await page.goto("/shop", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: /All Products/i })
  ).toBeVisible();
  await page.screenshot({
    path: path.join(SHOT_DIR, "02-shop-page.png"),
    fullPage: false,
  });

  // 4. Product Details Page + Add to Cart + Screenshot
  await page.goto("/products/the-ordinary-niacinamide-10-zinc-1-30ml", {
    waitUntil: "networkidle",
  });
  await expect(
    page.getByRole("heading", {
      name: /The Ordinary Niacinamide 10% \+ Zinc 1% Serum/i,
    })
  ).toBeVisible();
  await page.screenshot({
    path: path.join(SHOT_DIR, "03-product-details.png"),
    fullPage: false,
  });

  await page.getByTestId("pdp-add-to-cart").click();
  await expect(page.getByLabel("Shopping Cart Drawer")).toBeVisible();
  await page.waitForTimeout(450);
  await page.screenshot({
    path: path.join(SHOT_DIR, "04-cart-drawer.png"),
    fullPage: false,
  });

  // 5. Checkout & Order Placement
  await page.getByRole("link", { name: /Proceed to Checkout/i }).click();
  await expect(page).toHaveURL(/\/checkout/);

  await page.getByTestId("checkout-name").fill("Ayesha Rahman");
  await page.getByTestId("checkout-phone").fill("01711998877");
  await page.getByTestId("checkout-email").fill("ayesha@example.com");
  await page.getByTestId("checkout-area").fill("Dhanmondi");
  await page.getByTestId("checkout-address").fill("House 22, Road 7A, Dhanmondi");

  await page.getByTestId("payment-bkash").click();
  await page.getByPlaceholder("e.g. TRX9A7201B").fill("BKA88229911");
  await page.locator('input[placeholder="017XXXXXXXX"]').last().fill("01711998877");

  await page.screenshot({
    path: path.join(SHOT_DIR, "05-checkout-page.png"),
    fullPage: false,
  });

  await page.getByTestId("place-order-button").click();
  await expect(page).toHaveURL(/\/order-confirmation\/UBD-/);
  await expect(
    page.getByRole("heading", { name: /Order Confirmed: #UBD-/i })
  ).toBeVisible();
  await expect(page.getByText(/Payment Verification Pending/i)).toBeVisible();

  // 6. Login & Customer Account Dashboard + Screenshot
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.screenshot({
    path: path.join(SHOT_DIR, "06-login-page.png"),
    fullPage: false,
  });
  await page.getByPlaceholder("you@example.com").fill("customer@ukbdimports.test");
  await page.getByPlaceholder("••••••••").fill("Customer123!");
  await page.locator("form").getByRole("button", { name: /^Login$/i }).click();
  await expect(page).toHaveURL(/\/account/);
  await expect(page.getByText("Order #UBD-10568")).toBeVisible();
  await page.screenshot({
    path: path.join(SHOT_DIR, "07-customer-account.png"),
    fullPage: false,
  });

  // Security check: customer MUST NOT access /api/admin/overview (403)
  const customerAdminApi = await page.request.get("/api/admin/overview");
  expect(customerAdminApi.status()).toBe(403);

  // Logout
  await page.getByRole("button", { name: /Logout/i }).click();
  await expect(page).toHaveURL(/\/$/);

  // 7. Wholesale Landing & Approved Wholesale Portal Workflow
  await page.goto("/wholesale", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: /Wholesale Supply/i })
  ).toBeVisible();
  await page.screenshot({
    path: path.join(SHOT_DIR, "08-wholesale-landing.png"),
    fullPage: false,
  });

  // Login as approved wholesale partner
  await page.goto("/login?redirect=/wholesale/portal");
  await page.getByPlaceholder("you@example.com").fill("wholesale@ukbdimports.test");
  await page.getByPlaceholder("••••••••").fill("Wholesale123!");
  await page.locator("form").getByRole("button", { name: /^Login$/i }).click();
  await expect(page).toHaveURL(/\/wholesale\/portal/);
  await expect(
    page.getByRole("heading", { name: /Wholesale Product Catalog/i })
  ).toBeVisible();
  await page.screenshot({
    path: path.join(SHOT_DIR, "09-wholesale-portal.png"),
    fullPage: false,
  });

  // 8. Admin Login, Analytics Dashboard, Payment Verification & Screenshot
  await page.goto("/admin/login", { waitUntil: "networkidle" });
  await page.getByPlaceholder("admin@ukbdimports.test").fill("admin@ukbdimports.test");
  await page.getByPlaceholder("••••••••").fill("Admin123!");
  await page.getByRole("button", { name: /Sign In to Admin/i }).click();
  await expect(page).toHaveURL(/\/admin/);
  await expect(page.getByText("Total Revenue")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Sales Overview" })
  ).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(SHOT_DIR, "10-admin-dashboard.png"),
    fullPage: false,
  });

  // Verify the newly placed bKash payment in Admin -> Payments
  await page.getByTestId("admin-nav-payments").click();
  await expect(page.getByText("BKA88229911").first()).toBeVisible();
  await page.getByRole("button", { name: "Verify" }).first().click();
  await expect(page.getByText(/Payment verified/i).first()).toBeVisible();

  // Verify updated Admin -> Products form (image upload, regular/sale price, variants, wholesale tiers)
  await page.getByTestId("admin-nav-products").click();
  await expect(page.getByText("1. Product Images & Gallery *")).toBeVisible();
  await expect(page.getByText("Regular Price (৳) *")).toBeVisible();
  await expect(page.getByText("Sale Price (৳)")).toBeVisible();
  await page.screenshot({
    path: path.join(SHOT_DIR, "11-admin-products.png"),
    fullPage: false,
  });
});
