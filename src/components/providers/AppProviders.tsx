"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { LocaleProvider, useLocale } from "@/lib/i18n/context";
import type { CartItem, Locale, Product } from "@/types/domain";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error";
}

interface AppContextValue {
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, variantId?: string | null) => void;
  updateCartQty: (itemId: string, qty: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  couponCode: string;
  couponDiscount: number;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;
  showToast: (message: string, type?: "success" | "error") => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function InnerAppProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setCartOpen] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const savedCart = localStorage.getItem("ukbd_cart");
        if (savedCart) setCart(JSON.parse(savedCart));
        const savedWishlist = localStorage.getItem("ukbd_wishlist");
        if (savedWishlist) setWishlistIds(JSON.parse(savedWishlist));
      } catch {
        // ignore storage issues
      }
    });

    // Sync wishlist if user is authenticated
    fetch("/api/wishlist")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.productIds && Array.isArray(data.productIds) && data.productIds.length > 0) {
          setWishlistIds((prev) => Array.from(new Set([...prev, ...data.productIds])));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("ukbd_cart", JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem("ukbd_wishlist", JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3200);
  };

  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const addToCart = (
    product: Product,
    quantity = 1,
    variantId?: string | null
  ) => {
    const variant = variantId
      ? product.variants.find((v) => v.id === variantId)
      : product.variants[0];
    const effectiveVariantId = variant?.id ?? null;
    const unitPrice = variant
      ? variant.salePrice ?? variant.price
      : product.salePrice ?? product.price;
    const originalPrice = variant
      ? variant.salePrice && variant.salePrice < variant.price
        ? variant.price
        : null
      : product.salePrice && product.salePrice < product.price
        ? product.price
        : null;
    const maxStock = variant ? variant.stockQty : product.stockQty;

    if (maxStock <= 0) {
      showToast(t.product.outOfStock, "error");
      return;
    }

    const itemId = `${product.id}:${effectiveVariantId || "default"}`;
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.id === itemId);
      if (idx >= 0) {
        const next = [...prev];
        const nextQty = Math.min(maxStock, next[idx].quantity + quantity);
        next[idx] = { ...next[idx], quantity: nextQty, unitPrice, maxStock };
        return next;
      }
      return [
        ...prev,
        {
          id: itemId,
          productId: product.id,
          variantId: effectiveVariantId,
          variantTitle: variant?.title || null,
          slug: product.slug,
          name: product.name,
          nameBn: product.nameBn,
          brandName: product.brandName,
          sku: variant?.sku || product.sku,
          imageUrl: product.thumbnailUrl,
          unitPrice,
          originalPrice,
          quantity: Math.min(maxStock, quantity),
          maxStock,
        },
      ];
    });
    showToast(`${t.product.addedToCart}: ${product.name}`);
  };

  const updateCartQty = (itemId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, quantity: Math.min(item.maxStock, qty) }
          : item
      )
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  };

  const clearCart = () => {
    setCart([]);
    setCouponCode("");
    setCouponDiscount(0);
  };

  const applyCoupon = async (code: string) => {
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal: cartSubtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        showToast(data.message || "Invalid coupon", "error");
        return { ok: false, message: data.message || "Invalid coupon" };
      }
      setCouponCode(data.coupon.code);
      setCouponDiscount(data.discountAmount);
      showToast(data.message);
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, message: "Coupon check failed" };
    }
  };

  const removeCoupon = () => {
    setCouponCode("");
    setCouponDiscount(0);
  };

  const toggleWishlist = async (productId: string) => {
    const exists = wishlistIds.includes(productId);
    setWishlistIds((prev) =>
      exists ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    showToast(
      exists ? t.product.removedFromWishlist : t.product.addedToWishlist
    );
    try {
      await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
    } catch {
      // keep local wishlist for guest
    }
  };

  const isWishlisted = (productId: string) => wishlistIds.includes(productId);

  return (
    <AppContext.Provider
      value={{
        cart,
        cartCount,
        cartSubtotal,
        isCartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        couponCode,
        couponDiscount,
        applyCoupon,
        removeCoupon,
        wishlistIds,
        toggleWishlist,
        isWishlisted,
        quickViewProduct,
        setQuickViewProduct,
        showToast,
      }}
    >
      {children}
      {/* Toast Notification Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 shadow-luxury text-sm font-medium transition-all ${
              toast.type === "error"
                ? "bg-[#FDF2F2] border-[#E5B4B0] text-[#8E221B]"
                : "bg-[#3A2118] border-[#C49A58]/50 text-[#FFF9F2]"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-[#B5332A]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#E2B86B]" />
            )}
            <span className="flex-1 line-clamp-2">{toast.message}</span>
            <button
              type="button"
              onClick={() =>
                setToasts((prev) => prev.filter((x) => x.id !== toast.id))
              }
              className="opacity-70 hover:opacity-100"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function AppProviders({
  children,
  initialLocale = "en",
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  return (
    <LocaleProvider initialLocale={initialLocale}>
      <InnerAppProvider>{children}</InnerAppProvider>
    </LocaleProvider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppStore must be used within AppProviders");
  return ctx;
}
