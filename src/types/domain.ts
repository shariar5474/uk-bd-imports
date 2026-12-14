export type Locale = "en" | "bn";

export type UserRole = "customer" | "wholesale" | "admin" | "staff";

export type WholesaleStatus = "none" | "pending" | "approved" | "rejected";

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "cod" | "bkash" | "nagad" | "rocket";

export type PaymentVerificationStatus =
  | "unpaid"
  | "pending_verification"
  | "verified"
  | "rejected";

export interface Category {
  id: string;
  slug: string;
  name: string;
  nameBn: string;
  description?: string;
  imageUrl: string;
  displayOrder: number;
  isFeatured: boolean;
  productCount?: number;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  country: string;
  logoUrl?: string;
  description?: string;
  productCount?: number;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  title: string;
  titleBn?: string;
  price: number;
  salePrice?: number | null;
  stockQty: number;
  attributes: Record<string, string>;
}

export interface WholesaleTier {
  id: string;
  productId: string;
  minQty: number;
  maxQty?: number | null;
  unitPrice: number;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId?: string | null;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  nameBn: string;
  brandId: string;
  brandName: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  shortDescription: string;
  shortDescriptionBn: string;
  description: string;
  descriptionBn: string;
  price: number;
  salePrice?: number | null;
  stockQty: number;
  lowStockThreshold: number;
  thumbnailUrl: string;
  images: string[];
  originCountry: string;
  ingredients?: string;
  expiryInfo?: string;
  allergens?: string;
  batchCode?: string;
  tags: string[];
  isNewArrival: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isTrending: boolean;
  isWholesaleAvailable: boolean;
  wholesaleMinQty: number;
  ratingAvg: number;
  reviewCount: number;
  variants: ProductVariant[];
  wholesaleTiers?: WholesaleTier[];
  isDemo?: boolean;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  variantId?: string | null;
  variantTitle?: string | null;
  slug: string;
  name: string;
  nameBn: string;
  brandName: string;
  sku: string;
  imageUrl: string;
  unitPrice: number;
  originalPrice?: number | null;
  quantity: number;
  maxStock: number;
  isWholesale?: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: "fixed" | "percent";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt?: string | null;
}

export interface ShippingZone {
  id: string;
  name: string;
  nameBn: string;
  districts: string[];
  flatRate: number;
  freeOverAmount?: number | null;
  estimatedDays: string;
  isActive: boolean;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  phone: string;
  district: string;
  area: string;
  streetAddress: string;
  isDefault: boolean;
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId?: string | null;
  productName: string;
  sku: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentVerificationStatus;
  providerAccount?: string;
  transactionId?: string;
  senderPhone?: string;
  proofUrl?: string;
  notes?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  idempotencyKey: string;
  userId?: string | null;
  orderType: "retail" | "wholesale";
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingDistrict: string;
  shippingArea: string;
  shippingAddress: string;
  deliveryInstructions?: string;
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  couponCode?: string | null;
  totalAmount: number;
  items: OrderItem[];
  payment: PaymentRecord;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WholesaleApplication {
  id: string;
  userId?: string | null;
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  tradeLicenseNo: string;
  businessType: string;
  district: string;
  address: string;
  estimatedMonthlyVolume: string;
  notes?: string;
  status: "pending" | "approved" | "rejected";
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface WholesaleQuotationItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  imageUrl: string;
  quantity: number;
  requestedUnitPrice?: number;
  quotedUnitPrice: number;
  lineTotal: number;
}

export interface WholesaleQuotation {
  id: string;
  quoteNumber: string;
  userId: string;
  businessName: string;
  contactEmail: string;
  contactPhone: string;
  status: "submitted" | "quoted" | "accepted" | "rejected" | "converted";
  customerNotes?: string;
  adminNotes?: string;
  totalAmount: number;
  validUntil?: string;
  items: WholesaleQuotationItem[];
  orderId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  eyebrowBn: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  primaryCtaText: string;
  primaryCtaTextBn: string;
  primaryCtaHref: string;
  secondaryCtaText: string;
  secondaryCtaTextBn: string;
  secondaryCtaHref: string;
  imageUrl: string;
  placement: "hero" | "promo_left" | "promo_right";
  isActive: boolean;
  sortOrder: number;
}

export interface SiteSettings {
  brandName: string;
  slogan: string;
  sloganBn: string;
  announcementItems: { text: string; textBn: string }[];
  trustItems: { title: string; titleBn: string; icon: string }[];
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  officeAddress: string;
  officeAddressBn: string;
  paymentInstructions: Record<
    Exclude<PaymentMethod, "cod">,
    { accountNumber: string; accountType: string; instructions: string }
  >;
  footerDescription: string;
  footerDescriptionBn: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    whatsapp: string;
  };
  policies: {
    privacy: string;
    terms: string;
    shipping: string;
    returns: string;
  };
}

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  role: UserRole;
  wholesaleStatus: WholesaleStatus;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}
