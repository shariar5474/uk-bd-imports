import { z } from "zod";

export const checkoutSchema = z
  .object({
    idempotencyKey: z.string().min(8).max(128),
    customerName: z.string().trim().min(2, "Full name is required").max(120),
    customerPhone: z
      .string()
      .trim()
      .min(10, "Valid Bangladesh phone number is required")
      .max(20),
    customerEmail: z.string().trim().email("Valid email address is required"),
    shippingDistrict: z.string().trim().min(2, "District is required"),
    shippingArea: z.string().trim().min(2, "City / Area is required"),
    shippingAddress: z.string().trim().min(5, "Street address is required").max(400),
    deliveryInstructions: z.string().trim().max(400).optional().default(""),
    paymentMethod: z.enum(["cod", "bkash", "nagad", "rocket"]),
    transactionId: z.string().trim().max(80).optional().default(""),
    senderPhone: z.string().trim().max(25).optional().default(""),
    paidAmount: z.number().nonnegative().optional(),
    proofUrl: z.string().trim().max(600).optional().default(""),
    couponCode: z.string().trim().max(40).optional().default(""),
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          variantId: z.string().nullable().optional(),
          quantity: z.number().int().min(1).max(500),
        })
      )
      .min(1, "Cart cannot be empty"),
  })
  .superRefine((data, ctx) => {
    if (data.paymentMethod !== "cod") {
      if (!data.transactionId || data.transactionId.length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["transactionId"],
          message: "Transaction ID (minimum 5 characters) is required for mobile wallet payments.",
        });
      }
      if (!data.senderPhone || data.senderPhone.length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["senderPhone"],
          message: "Sender mobile number is required for verification.",
        });
      }
    }
  });

export const wholesaleApplicationSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required").max(160),
  ownerName: z.string().trim().min(2, "Owner / Contact name is required").max(120),
  email: z.string().trim().email("Valid business email is required"),
  phone: z.string().trim().min(10, "Valid phone number is required").max(25),
  tradeLicenseNo: z.string().trim().min(3, "Trade license / registration number is required").max(80),
  businessType: z.string().trim().min(2, "Business type is required").max(80),
  district: z.string().trim().min(2, "District is required").max(80),
  address: z.string().trim().min(5, "Business address is required").max(300),
  estimatedMonthlyVolume: z.string().trim().min(2, "Estimated monthly volume is required").max(100),
  notes: z.string().trim().max(500).optional().default(""),
});

export const wholesaleQuotationSchema = z.object({
  customerNotes: z.string().trim().max(600).optional().default(""),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(10000),
        requestedUnitPrice: z.number().positive().optional(),
      })
    )
    .min(1, "Add at least one product to request a quotation"),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(""),
  comment: z.string().trim().min(5, "Please share a short review").max(1000),
});

export const productFormSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(200),
  nameBn: z.string().trim().max(200).optional().default(""),
  sku: z.string().trim().min(2, "SKU is required").max(60),
  brandId: z.string().min(1, "Brand is required"),
  categoryId: z.string().min(1, "Category is required"),
  shortDescription: z.string().trim().min(4, "Short description is required").max(300),
  shortDescriptionBn: z.string().trim().max(300).optional().default(""),
  description: z.string().trim().min(4, "Full description is required").max(3000),
  descriptionBn: z.string().trim().max(3000).optional().default(""),
  price: z.number().positive("Regular price must be greater than 0"),
  salePrice: z.number().positive().nullable().optional(),
  stockQty: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  thumbnailUrl: z.string().trim().min(1, "Primary product image is required"),
  images: z.array(z.string().trim().min(1)).optional().default([]),
  originCountry: z.string().trim().min(2).default("United Kingdom"),
  ingredients: z.string().trim().optional().default(""),
  expiryInfo: z.string().trim().optional().default(""),
  allergens: z.string().trim().optional().default(""),
  batchCode: z.string().trim().optional().default(""),
  tags: z.array(z.string().trim()).optional().default([]),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  isWholesaleAvailable: z.boolean().default(true),
  wholesaleMinQty: z.number().int().min(1).default(10),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        sku: z.string().trim().min(1),
        title: z.string().trim().min(1),
        titleBn: z.string().trim().optional().default(""),
        price: z.number().positive(),
        salePrice: z.number().positive().nullable().optional(),
        stockQty: z.number().int().min(0),
      })
    )
    .optional()
    .default([]),
  wholesaleTiers: z
    .array(
      z.object({
        id: z.string().optional(),
        minQty: z.number().int().min(1),
        maxQty: z.number().int().min(1).nullable().optional(),
        unitPrice: z.number().positive(),
      })
    )
    .optional()
    .default([]),
});
