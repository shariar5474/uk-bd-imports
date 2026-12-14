import crypto from "node:crypto";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { readPreviewDb, updatePreviewDb } from "@/lib/demo-store";
import { getPaymentAdapter } from "@/lib/payments/provider";
import type {
  Address,
  AuditLogEntry,
  Coupon,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentVerificationStatus,
  ShippingZone,
  SiteSettings,
  UserSession,
  WholesaleApplication,
  WholesaleQuotation,
} from "@/types/domain";

export async function getShippingZones(): Promise<ShippingZone[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("shipping_zones")
        .select("*")
        .eq("is_active", true)
        .order("flat_rate");
      return (data || []).map((z) => ({
        id: z.id,
        name: z.name,
        nameBn: z.name_bn || z.name,
        districts: z.districts || [],
        flatRate: Number(z.flat_rate),
        freeOverAmount: z.free_over_amount ? Number(z.free_over_amount) : null,
        estimatedDays: z.estimated_days,
        isActive: Boolean(z.is_active),
      }));
    }
  }
  return readPreviewDb().shippingZones.filter((z) => z.isActive);
}

export async function calculateShippingFee(
  district: string,
  subtotal: number
): Promise<{ fee: number; zoneName: string; estimatedDays: string }> {
  const zones = await getShippingZones();
  const matched =
    zones.find((z) =>
      z.districts.some((d) => d.toLowerCase() === district.trim().toLowerCase())
    ) || zones[zones.length - 1];

  if (!matched) {
    return { fee: 120, zoneName: "Standard Delivery", estimatedDays: "2-4 business days" };
  }

  const fee =
    matched.freeOverAmount && subtotal >= matched.freeOverAmount
      ? 0
      : matched.flatRate;

  return {
    fee,
    zoneName: matched.name,
    estimatedDays: matched.estimatedDays,
  };
}

export async function validateCouponCode(
  code: string,
  subtotal: number
): Promise<{
  valid: boolean;
  coupon?: Coupon;
  discountAmount: number;
  message: string;
}> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, discountAmount: 0, message: "Enter a coupon code." };
  }

  let coupon: Coupon | undefined;
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("coupons")
        .select("*")
        .ilike("code", normalized)
        .eq("is_active", true)
        .maybeSingle();
      if (data) {
        coupon = {
          id: data.id,
          code: data.code,
          description: data.description,
          discountType: data.discount_type,
          discountValue: Number(data.discount_value),
          minOrderAmount: Number(data.min_order_amount),
          maxDiscountAmount: data.max_discount_amount
            ? Number(data.max_discount_amount)
            : null,
          usageLimit: data.usage_limit,
          usedCount: data.used_count,
          isActive: Boolean(data.is_active),
          expiresAt: data.expires_at,
        };
      }
    }
  } else {
    coupon = readPreviewDb().coupons.find(
      (c) => c.code.toUpperCase() === normalized && c.isActive
    );
  }

  if (!coupon) {
    return { valid: false, discountAmount: 0, message: "Invalid or expired coupon code." };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, discountAmount: 0, message: "This coupon has expired." };
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discountAmount: 0, message: "Coupon usage limit reached." };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      discountAmount: 0,
      message: `Minimum order of ৳${coupon.minOrderAmount} required for ${coupon.code}.`,
    };
  }

  let discount =
    coupon.discountType === "fixed"
      ? coupon.discountValue
      : Math.round((subtotal * coupon.discountValue) / 100);
  if (coupon.maxDiscountAmount) {
    discount = Math.min(discount, coupon.maxDiscountAmount);
  }
  discount = Math.min(discount, subtotal);

  return {
    valid: true,
    coupon,
    discountAmount: discount,
    message: `Coupon ${coupon.code} applied (Saved ৳${discount}).`,
  };
}

export async function createRetailOrder(
  input: {
    idempotencyKey: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    shippingDistrict: string;
    shippingArea: string;
    shippingAddress: string;
    deliveryInstructions?: string;
    paymentMethod: PaymentMethod;
    transactionId?: string;
    senderPhone?: string;
    proofUrl?: string;
    couponCode?: string;
    items: { productId: string; variantId?: string | null; quantity: number }[];
  },
  userId?: string | null
): Promise<{
  orderId: string;
  orderNumber: string;
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  totalAmount: number;
  duplicate: boolean;
}> {
  // Validate payment adapter before creating order
  const adapter = getPaymentAdapter(input.paymentMethod);

  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Supabase service client is not configured.");

    const { data, error } = await admin.rpc("create_retail_order", {
      p_idempotency_key: input.idempotencyKey,
      p_user_id: userId || null,
      p_customer_name: input.customerName,
      p_customer_phone: input.customerPhone,
      p_customer_email: input.customerEmail,
      p_shipping_district: input.shippingDistrict,
      p_shipping_area: input.shippingArea,
      p_shipping_address: input.shippingAddress,
      p_delivery_instructions: input.deliveryInstructions || "",
      p_payment_method: input.paymentMethod,
      p_transaction_id: input.transactionId || "",
      p_sender_phone: input.senderPhone || "",
      p_coupon_code: input.couponCode || "",
      p_items: input.items.map((i) => ({
        product_id: i.productId,
        variant_id: i.variantId || null,
        quantity: i.quantity,
      })),
    });

    if (error) {
      throw new Error(error.message);
    }

    const res = data as {
      order_id: string;
      order_number: string;
      subtotal: number;
      shipping_fee: number;
      discount_amount: number;
      total_amount: number;
      duplicate: boolean;
    };

    await adapter.initiate({
      orderNumber: res.order_number,
      amount: Number(res.total_amount),
      transactionId: input.transactionId,
      senderPhone: input.senderPhone,
    });

    if (input.proofUrl && !res.duplicate) {
      const { data: payRow } = await admin
        .from("payments")
        .select("id")
        .eq("order_id", res.order_id)
        .single();
      if (payRow) {
        await admin.from("payment_proofs").insert({
          payment_id: payRow.id,
          user_id: userId || null,
          storage_path: input.proofUrl,
          mime_type: "image/jpeg",
          file_size: 0,
        });
      }
    }

    return {
      orderId: res.order_id,
      orderNumber: res.order_number,
      subtotal: Number(res.subtotal),
      shippingFee: Number(res.shipping_fee),
      discountAmount: Number(res.discount_amount),
      totalAmount: Number(res.total_amount),
      duplicate: Boolean(res.duplicate),
    };
  }

  // Local preview atomic transaction
  const shippingPreview = await calculateShippingFee(
    input.shippingDistrict,
    0
  );
  void shippingPreview;

  return updatePreviewDb((db) => {
    const existing = db.orders.find(
      (o) => o.idempotencyKey === input.idempotencyKey
    );
    if (existing) {
      return {
        orderId: existing.id,
        orderNumber: existing.orderNumber,
        subtotal: existing.subtotal,
        shippingFee: existing.shippingFee,
        discountAmount: existing.discountAmount,
        totalAmount: existing.totalAmount,
        duplicate: true,
      };
    }

    let subtotal = 0;
    const orderItems: Order["items"] = [];

    for (const reqItem of input.items) {
      const product = db.products.find((p) => p.id === reqItem.productId);
      if (!product) throw new Error("Selected product no longer exists.");

      let unitPrice = product.salePrice ?? product.price;
      let sku = product.sku;

      if (reqItem.variantId && product.variants.length > 0) {
        const variant = product.variants.find((v) => v.id === reqItem.variantId);
        if (!variant) throw new Error(`Variant not found for ${product.name}`);
        if (variant.stockQty < reqItem.quantity) {
          throw new Error(`Insufficient stock for ${product.name} (${variant.title}).`);
        }
        variant.stockQty -= reqItem.quantity;
        unitPrice = variant.salePrice ?? variant.price;
        sku = variant.sku;
      } else if (product.stockQty < reqItem.quantity) {
        throw new Error(`Insufficient stock for ${product.name}.`);
      }

      product.stockQty = Math.max(0, product.stockQty - reqItem.quantity);
      const lineTotal = unitPrice * reqItem.quantity;
      subtotal += lineTotal;

      orderItems.push({
        id: `oi-${crypto.randomUUID().slice(0, 8)}`,
        productId: product.id,
        variantId: reqItem.variantId || null,
        productName: product.name,
        sku,
        imageUrl: product.thumbnailUrl,
        quantity: reqItem.quantity,
        unitPrice,
        lineTotal,
      });
    }

    const zone =
      db.shippingZones.find((z) =>
        z.districts.some(
          (d) => d.toLowerCase() === input.shippingDistrict.trim().toLowerCase()
        )
      ) || db.shippingZones[db.shippingZones.length - 1];

    const shippingFee = zone
      ? zone.freeOverAmount && subtotal >= zone.freeOverAmount
        ? 0
        : zone.flatRate
      : 120;

    let discountAmount = 0;
    let appliedCode: string | null = null;
    if (input.couponCode && input.couponCode.trim()) {
      const cpn = db.coupons.find(
        (c) =>
          c.code.toUpperCase() === input.couponCode!.trim().toUpperCase() &&
          c.isActive &&
          subtotal >= c.minOrderAmount
      );
      if (cpn) {
        discountAmount =
          cpn.discountType === "fixed"
            ? cpn.discountValue
            : Math.round((subtotal * cpn.discountValue) / 100);
        if (cpn.maxDiscountAmount) {
          discountAmount = Math.min(discountAmount, cpn.maxDiscountAmount);
        }
        discountAmount = Math.min(discountAmount, subtotal);
        cpn.usedCount += 1;
        appliedCode = cpn.code;
      }
    }

    const totalAmount = Math.max(0, subtotal + shippingFee - discountAmount);
    const now = new Date().toISOString();
    const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;
    const orderNumber = `UBD-${Math.floor(10600 + Math.random() * 89000)}`;

    const paymentStatus: PaymentVerificationStatus =
      input.paymentMethod === "cod" ? "unpaid" : "pending_verification";

    if (input.paymentMethod !== "cod" && (!input.transactionId || input.transactionId.trim().length < 5)) {
      throw new Error("A valid Transaction ID is required for mobile wallet payments.");
    }

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      idempotencyKey: input.idempotencyKey,
      userId: userId || null,
      orderType: "retail",
      status: "pending",
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail,
      shippingDistrict: input.shippingDistrict,
      shippingArea: input.shippingArea,
      shippingAddress: input.shippingAddress,
      deliveryInstructions: input.deliveryInstructions || "",
      subtotal,
      shippingFee,
      discountAmount,
      couponCode: appliedCode,
      totalAmount,
      items: orderItems,
      payment: {
        id: `pay-${crypto.randomUUID().slice(0, 8)}`,
        orderId,
        method: input.paymentMethod,
        amount: totalAmount,
        status: paymentStatus,
        transactionId: input.transactionId?.trim() || undefined,
        senderPhone: input.senderPhone?.trim() || undefined,
        proofUrl: input.proofUrl?.trim() || undefined,
        createdAt: now,
      },
      isDemo: false,
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(newOrder);
    return {
      orderId,
      orderNumber,
      subtotal,
      shippingFee,
      discountAmount,
      totalAmount,
      duplicate: false,
    };
  });
}

export async function getOrdersForUser(userId: string): Promise<Order[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("orders")
        .select("*, order_items(*), payments(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      return (data || []).map(mapSupabaseOrder);
    }
  }
  return readPreviewDb().orders.filter((o) => o.userId === userId);
}

export async function getAllOrdersForAdmin(): Promise<Order[]> {
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (admin) {
      const { data } = await admin
        .from("orders")
        .select("*, order_items(*), payments(*)")
        .order("created_at", { ascending: false });
      return (data || []).map(mapSupabaseOrder);
    }
  }
  return readPreviewDb().orders;
}

export async function getOrderByNumber(
  orderNumber: string
): Promise<Order | null> {
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (admin) {
      const { data } = await admin
        .from("orders")
        .select("*, order_items(*), payments(*)")
        .eq("order_number", orderNumber)
        .maybeSingle();
      return data ? mapSupabaseOrder(data) : null;
    }
  }
  return (
    readPreviewDb().orders.find(
      (o) => o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase()
    ) || null
  );
}

function mapSupabaseOrder(row: Record<string, unknown>): Order {
  const items = ((row.order_items as Array<Record<string, unknown>>) || []).map(
    (i) => ({
      id: String(i.id),
      productId: String(i.product_id),
      variantId: i.variant_id ? String(i.variant_id) : null,
      productName: String(i.product_name),
      sku: String(i.sku),
      imageUrl: String(i.image_url || ""),
      quantity: Number(i.quantity),
      unitPrice: Number(i.unit_price),
      lineTotal: Number(i.line_total),
    })
  );
  const payArr = Array.isArray(row.payments)
    ? (row.payments as Array<Record<string, unknown>>)
    : row.payments
      ? [row.payments as Record<string, unknown>]
      : [];
  const p = payArr[0] || {};
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    idempotencyKey: String(row.idempotency_key),
    userId: row.user_id ? String(row.user_id) : null,
    orderType: (row.order_type as "retail" | "wholesale") || "retail",
    status: (row.status as OrderStatus) || "pending",
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerEmail: String(row.customer_email),
    shippingDistrict: String(row.shipping_district),
    shippingArea: String(row.shipping_area),
    shippingAddress: String(row.shipping_address),
    deliveryInstructions: row.delivery_instructions
      ? String(row.delivery_instructions)
      : "",
    subtotal: Number(row.subtotal),
    shippingFee: Number(row.shipping_fee),
    discountAmount: Number(row.discount_amount),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    totalAmount: Number(row.total_amount),
    items,
    payment: {
      id: String(p.id || ""),
      orderId: String(row.id),
      method: (p.method as PaymentMethod) || "cod",
      amount: Number(p.amount ?? row.total_amount),
      status: (p.status as PaymentVerificationStatus) || "unpaid",
      transactionId: p.transaction_id ? String(p.transaction_id) : undefined,
      senderPhone: p.sender_phone ? String(p.sender_phone) : undefined,
      notes: p.notes ? String(p.notes) : undefined,
      verifiedAt: p.verified_at ? String(p.verified_at) : undefined,
      createdAt: String(p.created_at || row.created_at),
    },
    isDemo: Boolean(row.is_demo),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function adminUpdateOrderStatus(
  orderId: string,
  status: OrderStatus,
  actor: UserSession
): Promise<Order> {
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Supabase admin unavailable");
    await admin.from("orders").update({ status }).eq("id", orderId);
    await admin.from("audit_logs").insert({
      actor_id: actor.id,
      actor_email: actor.email,
      action: "order_status_updated",
      entity_type: "order",
      entity_id: orderId,
      details: { status },
    });
    const { data } = await admin
      .from("orders")
      .select("*, order_items(*), payments(*)")
      .eq("id", orderId)
      .single();
    return mapSupabaseOrder(data!);
  }

  return updatePreviewDb((db) => {
    const ord = db.orders.find((o) => o.id === orderId);
    if (!ord) throw new Error("Order not found");
    ord.status = status;
    ord.updatedAt = new Date().toISOString();
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: actor.id,
      actorEmail: actor.email,
      action: "order_status_updated",
      entityType: "order",
      entityId: ord.orderNumber,
      details: `Order ${ord.orderNumber} marked as ${status}`,
      createdAt: new Date().toISOString(),
    });
    return ord;
  });
}

export async function adminVerifyPayment(
  orderId: string,
  decision: "verified" | "rejected",
  notes: string,
  actor: UserSession
): Promise<Order> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Supabase admin unavailable");
    await admin
      .from("payments")
      .update({
        status: decision,
        notes,
        verified_by: actor.id,
        verified_at: now,
      })
      .eq("order_id", orderId);

    if (decision === "verified") {
      await admin
        .from("orders")
        .update({ status: "processing" })
        .eq("id", orderId)
        .eq("status", "pending");
    }

    await admin.from("audit_logs").insert({
      actor_id: actor.id,
      actor_email: actor.email,
      action: `payment_${decision}`,
      entity_type: "payment",
      entity_id: orderId,
      details: { notes },
    });
    const { data } = await admin
      .from("orders")
      .select("*, order_items(*), payments(*)")
      .eq("id", orderId)
      .single();
    return mapSupabaseOrder(data!);
  }

  return updatePreviewDb((db) => {
    const ord = db.orders.find((o) => o.id === orderId);
    if (!ord) throw new Error("Order not found");
    ord.payment.status = decision;
    ord.payment.notes = notes;
    ord.payment.verifiedBy = actor.email;
    ord.payment.verifiedAt = now;
    if (decision === "verified" && ord.status === "pending") {
      ord.status = "processing";
    }
    ord.updatedAt = now;
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: actor.id,
      actorEmail: actor.email,
      action: `payment_${decision}`,
      entityType: "payment",
      entityId: ord.orderNumber,
      details: `${ord.payment.method.toUpperCase()} TrxID ${ord.payment.transactionId || "N/A"} ${decision}`,
      createdAt: now,
    });
    return ord;
  });
}

// ============================================================================
// WHOLESALE WORKFLOW SERVICES
// ============================================================================
export async function submitWholesaleApplication(
  input: Omit<
    WholesaleApplication,
    "id" | "status" | "reviewedBy" | "reviewedAt" | "createdAt" | "userId"
  >,
  userId?: string | null
): Promise<WholesaleApplication> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Database unavailable");
    const { data, error } = await admin
      .from("wholesale_applications")
      .insert({
        user_id: userId || null,
        business_name: input.businessName,
        owner_name: input.ownerName,
        email: input.email,
        phone: input.phone,
        trade_license_no: input.tradeLicenseNo,
        business_type: input.businessType,
        district: input.district,
        address: input.address,
        estimated_monthly_volume: input.estimatedMonthlyVolume,
        notes: input.notes || "",
        status: "pending",
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || "Application failed");
    if (userId) {
      await admin
        .from("profiles")
        .update({ wholesale_status: "pending" })
        .eq("id", userId);
    }
    return {
      id: data.id,
      userId: data.user_id,
      businessName: data.business_name,
      ownerName: data.owner_name,
      email: data.email,
      phone: data.phone,
      tradeLicenseNo: data.trade_license_no,
      businessType: data.business_type,
      district: data.district,
      address: data.address,
      estimatedMonthlyVolume: data.estimated_monthly_volume,
      notes: data.notes,
      status: data.status,
      createdAt: data.created_at,
    };
  }

  return updatePreviewDb((db) => {
    const app: WholesaleApplication = {
      id: `wapp-${Date.now()}`,
      userId: userId || null,
      ...input,
      status: "pending",
      createdAt: now,
    };
    db.wholesaleApplications.unshift(app);
    if (userId) {
      const usr = db.users.find((u) => u.id === userId);
      if (usr && usr.wholesaleStatus === "none") {
        usr.wholesaleStatus = "pending";
      }
    }
    return app;
  });
}

export async function listWholesaleApplications(): Promise<WholesaleApplication[]> {
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (admin) {
      const { data } = await admin
        .from("wholesale_applications")
        .select("*")
        .order("created_at", { ascending: false });
      return (data || []).map((d) => ({
        id: d.id,
        userId: d.user_id,
        businessName: d.business_name,
        ownerName: d.owner_name,
        email: d.email,
        phone: d.phone,
        tradeLicenseNo: d.trade_license_no,
        businessType: d.business_type,
        district: d.district,
        address: d.address,
        estimatedMonthlyVolume: d.estimated_monthly_volume,
        notes: d.notes || "",
        status: d.status,
        reviewedBy: d.reviewed_by || undefined,
        reviewedAt: d.reviewed_at || undefined,
        createdAt: d.created_at,
      }));
    }
  }
  return readPreviewDb().wholesaleApplications;
}

export async function reviewWholesaleApplication(
  applicationId: string,
  decision: "approved" | "rejected",
  actor: UserSession
): Promise<WholesaleApplication> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Database unavailable");
    const { data: app } = await admin
      .from("wholesale_applications")
      .update({
        status: decision,
        reviewed_by: actor.id,
        reviewed_at: now,
      })
      .eq("id", applicationId)
      .select()
      .single();
    if (!app) throw new Error("Application not found");

    if (app.user_id) {
      await admin
        .from("profiles")
        .update({ wholesale_status: decision })
        .eq("id", app.user_id);
      if (decision === "approved") {
        await admin
          .from("user_roles")
          .upsert({ user_id: app.user_id, role: "wholesale", assigned_by: actor.id }, { onConflict: "user_id,role" });
      }
    }
    await admin.from("audit_logs").insert({
      actor_id: actor.id,
      actor_email: actor.email,
      action: `wholesale_application_${decision}`,
      entity_type: "wholesale_application",
      entity_id: applicationId,
      details: { businessName: app.business_name },
    });
    return {
      id: app.id,
      userId: app.user_id,
      businessName: app.business_name,
      ownerName: app.owner_name,
      email: app.email,
      phone: app.phone,
      tradeLicenseNo: app.trade_license_no,
      businessType: app.business_type,
      district: app.district,
      address: app.address,
      estimatedMonthlyVolume: app.estimated_monthly_volume,
      notes: app.notes || "",
      status: app.status,
      reviewedAt: app.reviewed_at,
      createdAt: app.created_at,
    };
  }

  return updatePreviewDb((db) => {
    const app = db.wholesaleApplications.find((a) => a.id === applicationId);
    if (!app) throw new Error("Application not found");
    app.status = decision;
    app.reviewedBy = actor.email;
    app.reviewedAt = now;
    const targetUser =
      (app.userId && db.users.find((u) => u.id === app.userId)) ||
      db.users.find((u) => u.email.toLowerCase() === app.email.toLowerCase());
    if (targetUser) {
      targetUser.wholesaleStatus = decision;
      if (decision === "approved" && targetUser.role === "customer") {
        targetUser.role = "wholesale";
      }
    }
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: actor.id,
      actorEmail: actor.email,
      action: `wholesale_application_${decision}`,
      entityType: "wholesale_application",
      entityId: app.id,
      details: `${app.businessName} (${app.email}) -> ${decision}`,
      createdAt: now,
    });
    return app;
  });
}

export async function createWholesaleQuotation(
  input: {
    customerNotes?: string;
    items: { productId: string; quantity: number; requestedUnitPrice?: number }[];
  },
  user: UserSession
): Promise<WholesaleQuotation> {
  const now = new Date().toISOString();
  const quoteNumber = `UBD-QT-${Math.floor(1000 + Math.random() * 9000)}`;

  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Database unavailable");
    const { data: prods } = await admin
      .from("products")
      .select("id, name, sku, thumbnail_url, price, sale_price, wholesale_price_tiers(*)")
      .in(
        "id",
        input.items.map((i) => i.productId)
      );

    let total = 0;
    const qItems = input.items.map((item) => {
      const p = (prods || []).find((x) => x.id === item.productId);
      if (!p) throw new Error("Product not found");
      const tiers = ((p.wholesale_price_tiers as Array<Record<string, unknown>>) || []).sort(
        (a, b) => Number(b.min_qty) - Number(a.min_qty)
      );
      const matchedTier = tiers.find((t) => item.quantity >= Number(t.min_qty));
      const baseUnit = matchedTier
        ? Number(matchedTier.unit_price)
        : Number(p.sale_price ?? p.price);
      const lineTotal = baseUnit * item.quantity;
      total += lineTotal;
      return {
        product_id: p.id,
        product_name: p.name,
        sku: p.sku,
        image_url: p.thumbnail_url,
        quantity: item.quantity,
        requested_unit_price: item.requestedUnitPrice ?? baseUnit,
        quoted_unit_price: baseUnit,
        line_total: lineTotal,
      };
    });

    const { data: quote, error } = await admin
      .from("wholesale_quotations")
      .insert({
        quote_number: quoteNumber,
        user_id: user.id,
        business_name: user.fullName,
        contact_email: user.email,
        contact_phone: user.phone || "",
        status: "submitted",
        customer_notes: input.customerNotes || "",
        total_amount: total,
      })
      .select()
      .single();
    if (error || !quote) throw new Error(error?.message || "Quotation failed");

    await admin
      .from("wholesale_quotation_items")
      .insert(qItems.map((qi) => ({ ...qi, quotation_id: quote.id })));

    return getQuotationById(quote.id) as Promise<WholesaleQuotation>;
  }

  return updatePreviewDb((db) => {
    let total = 0;
    const items = input.items.map((req) => {
      const p = db.products.find((x) => x.id === req.productId);
      if (!p) throw new Error("Product not found");
      const tiers = (p.wholesaleTiers || [])
        .slice()
        .sort((a, b) => b.minQty - a.minQty);
      const tier = tiers.find((t) => req.quantity >= t.minQty);
      const unitPrice = tier ? tier.unitPrice : p.salePrice ?? p.price;
      const lineTotal = unitPrice * req.quantity;
      total += lineTotal;
      return {
        id: `wqi-${crypto.randomUUID().slice(0, 6)}`,
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        imageUrl: p.thumbnailUrl,
        quantity: req.quantity,
        requestedUnitPrice: req.requestedUnitPrice ?? unitPrice,
        quotedUnitPrice: unitPrice,
        lineTotal,
      };
    });

    const quote: WholesaleQuotation = {
      id: `wq-${Date.now()}`,
      quoteNumber,
      userId: user.id,
      businessName: user.fullName,
      contactEmail: user.email,
      contactPhone: user.phone || "",
      status: "submitted",
      customerNotes: input.customerNotes || "",
      totalAmount: total,
      items,
      createdAt: now,
      updatedAt: now,
    };
    db.wholesaleQuotations.unshift(quote);
    return quote;
  });
}

async function getQuotationById(id: string): Promise<WholesaleQuotation | null> {
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (admin) {
      const { data } = await admin
        .from("wholesale_quotations")
        .select("*, wholesale_quotation_items(*)")
        .eq("id", id)
        .maybeSingle();
      if (!data) return null;
      return {
        id: data.id,
        quoteNumber: data.quote_number,
        userId: data.user_id,
        businessName: data.business_name,
        contactEmail: data.contact_email,
        contactPhone: data.contact_phone,
        status: data.status,
        customerNotes: data.customer_notes,
        adminNotes: data.admin_notes,
        totalAmount: Number(data.total_amount),
        validUntil: data.valid_until || undefined,
        orderId: data.order_id || null,
        items: (
          (data.wholesale_quotation_items as Array<Record<string, unknown>>) ||
          []
        ).map((i) => ({
          id: String(i.id),
          productId: String(i.product_id),
          productName: String(i.product_name),
          sku: String(i.sku),
          imageUrl: String(i.image_url || ""),
          quantity: Number(i.quantity),
          requestedUnitPrice: i.requested_unit_price
            ? Number(i.requested_unit_price)
            : undefined,
          quotedUnitPrice: Number(i.quoted_unit_price),
          lineTotal: Number(i.line_total),
        })),
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    }
  }
  return readPreviewDb().wholesaleQuotations.find((q) => q.id === id) || null;
}

export async function listWholesaleQuotations(
  user?: UserSession | null,
  isAdminView = false
): Promise<WholesaleQuotation[]> {
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (admin) {
      let query = admin
        .from("wholesale_quotations")
        .select("*, wholesale_quotation_items(*)")
        .order("created_at", { ascending: false });
      if (!isAdminView && user) {
        query = query.eq("user_id", user.id);
      }
      const { data } = await query;
      return (data || []).map((q) => ({
        id: q.id,
        quoteNumber: q.quote_number,
        userId: q.user_id,
        businessName: q.business_name,
        contactEmail: q.contact_email,
        contactPhone: q.contact_phone,
        status: q.status,
        customerNotes: q.customer_notes,
        adminNotes: q.admin_notes,
        totalAmount: Number(q.total_amount),
        validUntil: q.valid_until || undefined,
        orderId: q.order_id || null,
        items: (
          (q.wholesale_quotation_items as Array<Record<string, unknown>>) || []
        ).map((i) => ({
          id: String(i.id),
          productId: String(i.product_id),
          productName: String(i.product_name),
          sku: String(i.sku),
          imageUrl: String(i.image_url || ""),
          quantity: Number(i.quantity),
          requestedUnitPrice: i.requested_unit_price
            ? Number(i.requested_unit_price)
            : undefined,
          quotedUnitPrice: Number(i.quoted_unit_price),
          lineTotal: Number(i.line_total),
        })),
        createdAt: q.created_at,
        updatedAt: q.updated_at,
      }));
    }
  }

  const all = readPreviewDb().wholesaleQuotations;
  if (isAdminView) return all;
  return user ? all.filter((q) => q.userId === user.id) : [];
}

export async function adminApproveQuotation(
  quoteId: string,
  adminNotes: string,
  itemPrices: { itemId: string; quotedUnitPrice: number }[],
  actor: UserSession
): Promise<WholesaleQuotation> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Database unavailable");
    const existing = await getQuotationById(quoteId);
    if (!existing) throw new Error("Quotation not found");

    let newTotal = 0;
    for (const item of existing.items) {
      const override = itemPrices.find((p) => p.itemId === item.id);
      const price = override ? override.quotedUnitPrice : item.quotedUnitPrice;
      const lineTotal = price * item.quantity;
      newTotal += lineTotal;
      await admin
        .from("wholesale_quotation_items")
        .update({ quoted_unit_price: price, line_total: lineTotal })
        .eq("id", item.id);
    }

    await admin
      .from("wholesale_quotations")
      .update({
        status: "quoted",
        admin_notes: adminNotes,
        total_amount: newTotal,
        valid_until: new Date(Date.now() + 7 * 86400000).toISOString(),
      })
      .eq("id", quoteId);

    await admin.from("audit_logs").insert({
      actor_id: actor.id,
      actor_email: actor.email,
      action: "wholesale_quote_sent",
      entity_type: "wholesale_quotation",
      entity_id: quoteId,
      details: { totalAmount: newTotal },
    });

    return (await getQuotationById(quoteId))!;
  }

  return updatePreviewDb((db) => {
    const quote = db.wholesaleQuotations.find((q) => q.id === quoteId);
    if (!quote) throw new Error("Quotation not found");
    let total = 0;
    for (const item of quote.items) {
      const override = itemPrices.find((p) => p.itemId === item.id);
      if (override && override.quotedUnitPrice > 0) {
        item.quotedUnitPrice = override.quotedUnitPrice;
      }
      item.lineTotal = item.quotedUnitPrice * item.quantity;
      total += item.lineTotal;
    }
    quote.totalAmount = total;
    quote.adminNotes = adminNotes;
    quote.status = "quoted";
    quote.updatedAt = now;
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: actor.id,
      actorEmail: actor.email,
      action: "wholesale_quote_sent",
      entityType: "wholesale_quotation",
      entityId: quote.quoteNumber,
      details: `Prepared quote ${quote.quoteNumber} totaling ৳${total}`,
      createdAt: now,
    });
    return quote;
  });
}

export async function acceptWholesaleQuotation(
  quoteId: string,
  user: UserSession
): Promise<{ quotation: WholesaleQuotation; order: Order }> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Database unavailable");
    const quote = await getQuotationById(quoteId);
    if (!quote || quote.userId !== user.id) {
      throw new Error("Quotation not found");
    }
    if (quote.status === "converted") {
      throw new Error("Quotation has already been converted to an order.");
    }
    const orderNumber = `UBD-WS-${Math.floor(10000 + Math.random() * 89999)}`;
    const { data: ord, error } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        idempotency_key: `ws-quote-${quote.id}`,
        user_id: user.id,
        order_type: "wholesale",
        status: "processing",
        customer_name: quote.businessName,
        customer_phone: quote.contactPhone || "01700000000",
        customer_email: quote.contactEmail,
        shipping_district: "Dhaka",
        shipping_area: "Commercial Dispatch",
        shipping_address: "Wholesale Partner Delivery Desk",
        subtotal: quote.totalAmount,
        shipping_fee: 0,
        discount_amount: 0,
        total_amount: quote.totalAmount,
      })
      .select()
      .single();
    if (error || !ord) throw new Error(error?.message || "Failed to create wholesale order");

    for (const item of quote.items) {
      await admin.from("order_items").insert({
        order_id: ord.id,
        product_id: item.productId,
        product_name: item.productName,
        sku: item.sku,
        image_url: item.imageUrl,
        quantity: item.quantity,
        unit_price: item.quotedUnitPrice,
        line_total: item.lineTotal,
      });
    }
    await admin.from("payments").insert({
      order_id: ord.id,
      method: "cod",
      amount: quote.totalAmount,
      status: "unpaid",
      notes: `Wholesale Quote ${quote.quoteNumber}`,
    });
    await admin
      .from("wholesale_quotations")
      .update({ status: "converted", order_id: ord.id })
      .eq("id", quoteId);

    const { data: fullOrder } = await admin
      .from("orders")
      .select("*, order_items(*), payments(*)")
      .eq("id", ord.id)
      .single();

    return {
      quotation: (await getQuotationById(quoteId))!,
      order: mapSupabaseOrder(fullOrder!),
    };
  }

  return updatePreviewDb((db) => {
    const quote = db.wholesaleQuotations.find(
      (q) => q.id === quoteId && q.userId === user.id
    );
    if (!quote) throw new Error("Quotation not found");
    if (quote.status === "converted") {
      throw new Error("Quotation has already been converted to an order.");
    }
    if (quote.status !== "quoted" && quote.status !== "accepted") {
      throw new Error("Quotation must be priced by admin before acceptance.");
    }

    const orderId = `ord-ws-${Date.now()}`;
    const orderNumber = `UBD-WS-${Math.floor(10000 + Math.random() * 89999)}`;

    for (const qi of quote.items) {
      const prod = db.products.find((p) => p.id === qi.productId);
      if (prod) {
        prod.stockQty = Math.max(0, prod.stockQty - qi.quantity);
      }
    }

    const order: Order = {
      id: orderId,
      orderNumber,
      idempotencyKey: `ws-quote-${quote.id}`,
      userId: user.id,
      orderType: "wholesale",
      status: "processing",
      customerName: quote.businessName,
      customerPhone: quote.contactPhone || "01700000000",
      customerEmail: quote.contactEmail,
      shippingDistrict: "Dhaka",
      shippingArea: "Commercial Dispatch",
      shippingAddress: "Wholesale Partner Delivery Desk",
      subtotal: quote.totalAmount,
      shippingFee: 0,
      discountAmount: 0,
      totalAmount: quote.totalAmount,
      items: quote.items.map((qi) => ({
        id: `oi-${crypto.randomUUID().slice(0, 6)}`,
        productId: qi.productId,
        productName: qi.productName,
        sku: qi.sku,
        imageUrl: qi.imageUrl,
        quantity: qi.quantity,
        unitPrice: qi.quotedUnitPrice,
        lineTotal: qi.lineTotal,
      })),
      payment: {
        id: `pay-${crypto.randomUUID().slice(0, 6)}`,
        orderId,
        method: "cod",
        amount: quote.totalAmount,
        status: "unpaid",
        notes: `Wholesale Quote ${quote.quoteNumber}`,
        createdAt: now,
      },
      isDemo: false,
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(order);
    quote.status = "converted";
    quote.orderId = order.id;
    quote.updatedAt = now;

    return { quotation: quote, order };
  });
}

// ============================================================================
// ACCOUNT, WISHLIST, ADDRESSES & ADMIN ANALYTICS
// ============================================================================
export async function getUserAddresses(userId: string): Promise<Address[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", userId)
        .order("is_default", { ascending: false });
      return (data || []).map((a) => ({
        id: a.id,
        userId: a.user_id,
        label: a.label,
        fullName: a.full_name,
        phone: a.phone,
        district: a.district,
        area: a.area,
        streetAddress: a.street_address,
        isDefault: Boolean(a.is_default),
      }));
    }
  }
  return readPreviewDb().addresses.filter((a) => a.userId === userId);
}

export async function getAdminAnalytics() {
  const [orders, dbOrders, products, customersCount] = await Promise.all([
    getAllOrdersForAdmin(),
    Promise.resolve(null),
    import("./catalog.service").then((m) => m.getProducts({})),
    (async () => {
      if (isSupabaseConfigured()) {
        const admin = createAdminSupabaseClient();
        if (admin) {
          const { count } = await admin
            .from("profiles")
            .select("id", { count: "exact", head: true });
          return count || 0;
        }
      }
      return readPreviewDb().users.length;
    })(),
  ]);
  void dbOrders;

  const validOrders = orders.filter((o) => o.status !== "cancelled");
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const monthPrefix = now.toISOString().slice(0, 7);

  const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
  const todayRevenue = validOrders
    .filter((o) => o.createdAt.slice(0, 10) === todayStr)
    .reduce((s, o) => s + o.totalAmount, 0);
  const monthlyRevenue = validOrders
    .filter((o) => o.createdAt.slice(0, 7) === monthPrefix)
    .reduce((s, o) => s + o.totalAmount, 0);

  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const completedOrders = orders.filter((o) => o.status === "delivered").length;
  const wholesaleOrders = orders.filter((o) => o.orderType === "wholesale").length;
  const lowStockProducts = products.filter(
    (p) => p.stockQty <= p.lowStockThreshold
  );

  // Order status breakdown computed strictly from real orders
  const statuses: OrderStatus[] = [
    "pending",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ];
  const orderStatusBreakdown = statuses.map((status) => ({
    status,
    count: orders.filter((o) => o.status === status).length,
  }));

  // Revenue by day (last 7 days)
  const salesMap = new Map<string, { date: string; retail: number; wholesale: number; total: number }>();
  for (let d = 6; d >= 0; d--) {
    const dt = new Date(Date.now() - d * 86400000);
    const key = dt.toISOString().slice(0, 10);
    const label = dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    salesMap.set(key, { date: label, retail: 0, wholesale: 0, total: 0 });
  }
  for (const ord of validOrders) {
    const key = ord.createdAt.slice(0, 10);
    const bucket = salesMap.get(key);
    if (bucket) {
      bucket.total += ord.totalAmount;
      if (ord.orderType === "wholesale") bucket.wholesale += ord.totalAmount;
      else bucket.retail += ord.totalAmount;
    }
  }

  // Best-selling products from real order items
  const skuAgg = new Map<string, { name: string; units: number; revenue: number }>();
  for (const ord of validOrders) {
    for (const item of ord.items) {
      const cur = skuAgg.get(item.productId) || {
        name: item.productName,
        units: 0,
        revenue: 0,
      };
      cur.units += item.quantity;
      cur.revenue += item.lineTotal;
      skuAgg.set(item.productId, cur);
    }
  }
  const bestSellingProducts = Array.from(skuAgg.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return {
    totalRevenue,
    todayRevenue,
    monthlyRevenue,
    totalOrders: orders.length,
    pendingOrders,
    completedOrders,
    wholesaleOrders,
    totalCustomers: customersCount,
    lowStockCount: lowStockProducts.length,
    lowStockProducts,
    salesSeries: Array.from(salesMap.values()),
    orderStatusBreakdown,
    bestSellingProducts,
    retailRevenue: validOrders
      .filter((o) => o.orderType === "retail")
      .reduce((s, o) => s + o.totalAmount, 0),
    wholesaleRevenue: validOrders
      .filter((o) => o.orderType === "wholesale")
      .reduce((s, o) => s + o.totalAmount, 0),
  };
}

export async function getAuditLogs(): Promise<AuditLogEntry[]> {
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (admin) {
      const { data } = await admin
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      return (data || []).map((a) => ({
        id: a.id,
        actorId: a.actor_id || "",
        actorEmail: a.actor_email || "",
        action: a.action,
        entityType: a.entity_type,
        entityId: a.entity_id,
        details: JSON.stringify(a.details || {}),
        createdAt: a.created_at,
      }));
    }
  }
  return readPreviewDb().auditLogs;
}

export async function adminSaveSiteSettings(
  next: SiteSettings,
  actor: UserSession
): Promise<SiteSettings> {
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) throw new Error("Database unavailable");
    await admin.from("site_settings").upsert({
      key: "storefront",
      value: next,
      updated_by: actor.id,
      updated_at: new Date().toISOString(),
    });
    return next;
  }
  return updatePreviewDb((db) => {
    db.siteSettings = next;
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorId: actor.id,
      actorEmail: actor.email,
      action: "site_settings_updated",
      entityType: "site_settings",
      entityId: "storefront",
      details: "Updated storefront settings & announcement content",
      createdAt: new Date().toISOString(),
    });
    return db.siteSettings;
  });
}

export async function subscribeNewsletter(
  email: string,
  locale: string
): Promise<void> {
  const clean = email.trim().toLowerCase();
  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (admin) {
      await admin
        .from("newsletter_subscribers")
        .upsert({ email: clean, locale }, { onConflict: "email" });
      return;
    }
  }
  updatePreviewDb((db) => {
    if (!db.newsletterSubscribers.some((s) => s.email === clean)) {
      db.newsletterSubscribers.unshift({
        id: `nl-${Date.now()}`,
        email: clean,
        locale,
        createdAt: new Date().toISOString(),
      });
    }
  });
}
