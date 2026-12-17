"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { LockIcon, TrashIcon } from "@/components/Icons";
import { SavedAddressManager } from "@/components/SavedAddressManager";
import { formatINR } from "@/data/catalog";
import { useCartStore } from "@/store/useCartStore";

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  prefill: { name: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpayResponse) => void | Promise<void>;
  modal?: { ondismiss?: () => void };
  "payment.failed"?:
    | ((response: { error?: { description?: string } }) => void)
    | undefined;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => {
      open: () => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CartPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const hasHydrated = useCartStore((s) => s.hasHydrated);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const reconcileLegacyItems = useCartStore((s) => s.reconcileLegacyItems);

  const [address, setAddress] = useState({
    fullName: "Aarav Mehta",
    phone: "+91 98204 51290",
    line: "402 Gulmohar Residency, Bandra West",
    city: "Mumbai",
    state: "Maharashtra",
    pin: "400050",
  });
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [serverTotalSubtotal, setServerTotalSubtotal] = useState<number | null>(
    null
  );
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [pincodeStatus, setPincodeStatus] = useState<string | null>(null);
  const [demoPayment, setDemoPayment] = useState<{
    orderId: string;
    amount: number;
  } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"online" | "cod">(
    "online"
  );

  const visibleItems = hasHydrated ? items : [];
  const cartCount = visibleItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = visibleItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const remainingForFreeShipping = Math.max(0, 999 - cartSubtotal);
  const progress = Math.min(100, (cartSubtotal / 999) * 100);
  const shipping = cartSubtotal >= 999 ? 0 : 79;
  const codFee = paymentMethod === "cod" ? 49 : 0;
  const quoteIsCurrent = serverTotalSubtotal === cartSubtotal;
  const displayedCouponDiscount = quoteIsCurrent ? couponDiscount : 0;
  const displayedTotal =
    cartSubtotal - displayedCouponDiscount + shipping + codFee;

  useEffect(() => {
    if (hasHydrated) {
      void reconcileLegacyItems();
    }
  }, [hasHydrated, reconcileLegacyItems]);

  const resetServerQuote = () => {
    setServerTotalSubtotal(null);
    setCouponDiscount(0);
    setAppliedCoupon(null);
    setCouponCode("");
  };

  const handlePincodeCheck = async () => {
    setPincodeStatus(null);
    try {
      const response = await fetch("/api/pincode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode: address.pin }),
      });
      const data = (await response.json()) as {
        serviceable?: boolean;
        city?: string;
        error?: string;
      };
      setPincodeStatus(
        response.ok && data.serviceable
          ? `Serviceable${data.city ? ` — ${data.city}` : ""}`
          : data.error ?? "PIN code is not serviceable."
      );
    } catch {
      setPincodeStatus("Unable to check PIN code serviceability.");
    }
  };

  const handleApplyCoupon = async () => {
    setCouponError(null);
    setCouponLoading(true);
    try {
      const response = await fetch("/api/checkout/validate-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: visibleItems.map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
            size_or_shade: item.variant,
          })),
          address,
          couponCode,
        }),
      });
      const data = (await response.json()) as {
        couponCode?: string;
        discount?: number;
        shipping?: number;
        total?: number;
        error?: string;
      };
      if (!response.ok || !data.couponCode) {
        setCouponError(data.error ?? "Coupon could not be applied.");
        return;
      }
      setAppliedCoupon(data.couponCode);
      setCouponDiscount(data.discount ?? 0);
      setServerTotalSubtotal(cartSubtotal);
    } catch {
      setCouponError("Unable to validate coupon.");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    setCheckoutLoading(true);

    let createResponse: Response;
    try {
      createResponse = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: visibleItems.map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
            size_or_shade: item.variant,
          })),
          address,
          couponCode: appliedCoupon,
          payment_method: paymentMethod,
        }),
      });
    } catch {
      setCheckoutError("Unable to start checkout. Please try again.");
      setCheckoutLoading(false);
      return;
    }

    let createData: {
      orderId?: string;
      amount?: number;
      currency?: string;
      demo?: boolean;
      discount?: number;
      shipping?: number;
      total?: number;
      couponCode?: string | null;
      paymentMethod?: "online" | "cod";
      codFee?: number;
      error?: string;
    };
    try {
      createData = (await createResponse.json()) as typeof createData;
    } catch {
      setCheckoutError("Razorpay returned an invalid response. Please try again.");
      setCheckoutLoading(false);
      return;
    }
    if (!createResponse.ok || !createData.orderId) {
      setCheckoutError(createData.error ?? "Unable to start checkout.");
      setCheckoutLoading(false);
      return;
    }

    setCouponDiscount(createData.discount ?? 0);
    setServerTotalSubtotal(cartSubtotal);
    setAppliedCoupon(createData.couponCode ?? null);

    if (createData.paymentMethod === "cod") {
      clearCart();
      router.push(`/order-confirmation?order=${createData.orderId}`);
      router.refresh();
      return;
    }

    if (createData.demo) {
      setDemoPayment({
        orderId: createData.orderId,
        amount: createData.amount ?? 0,
      });
      setCheckoutLoading(false);
      return;
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    if (!keyId) {
      setCheckoutError("Razorpay Checkout is not configured.");
      setCheckoutLoading(false);
      return;
    }

    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded || !window.Razorpay) {
      setCheckoutError("Unable to load Razorpay Checkout. Please try again.");
      setCheckoutLoading(false);
      return;
    }

    const checkout = new window.Razorpay({
      key: keyId,
      amount: createData.amount ?? 0,
      currency: createData.currency ?? "INR",
      order_id: createData.orderId,
      name: "NAINTRAM",
      description: "NAINTRAM order",
      prefill: {
        name: address.fullName,
        contact: address.phone,
      },
      theme: { color: "#6E2D40" },
      handler: async (paymentResponse) => {
        let verifyResponse: Response;
        try {
          verifyResponse = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(paymentResponse),
          });
        } catch {
          setCheckoutError(
            "Payment succeeded but verification failed. Please contact support."
          );
          setCheckoutLoading(false);
          return;
        }

        let verifyData: {
          orderId?: string;
          error?: string;
        };
        try {
          verifyData = (await verifyResponse.json()) as typeof verifyData;
        } catch {
          setCheckoutError(
            "Payment succeeded but verification failed. Please contact support."
          );
          setCheckoutLoading(false);
          return;
        }
        if (!verifyResponse.ok || !verifyData.orderId) {
          setCheckoutError(
            verifyData.error ??
              "Payment verification failed. Please contact support."
          );
          setCheckoutLoading(false);
          return;
        }

        clearCart();
        router.push(`/order-confirmation?order=${verifyData.orderId}`);
        router.refresh();
      },
      modal: {
        ondismiss: () => {
          setCheckoutError("Payment cancelled. No charge was made.");
          setCheckoutLoading(false);
        },
      },
      "payment.failed": (response) => {
        setCheckoutError(
          response.error?.description ??
            "Payment failed. Please try another payment method."
        );
        setCheckoutLoading(false);
      },
    });

    checkout.open();
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl">
      {demoPayment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-payment-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/60 px-gutter-md"
        >
          <div className="clay w-full max-w-md p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs text-center">
              <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
                Razorpay Test Mode
              </span>
              <h2
                id="demo-payment-title"
                className="font-headline text-headline-sm text-on-surface"
              >
                Demo Payment
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                This demo checkout does not contact Razorpay or charge real money.
              </p>
            </div>

            <div className="rounded-md bg-surface-tint p-gutter-md flex items-center justify-between">
              <span className="font-body text-body-md text-on-surface-muted">
                Amount
              </span>
              <span className="font-headline text-title-md text-on-surface tabular-nums">
                {formatINR(demoPayment.amount / 100)}
              </span>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => {
                clearCart();
                router.push(
                  `/order-confirmation?order=${encodeURIComponent(
                    demoPayment.orderId
                  )}&demo=1&razorpay=1`
                );
                router.refresh();
              }}
            >
              Complete Demo Payment
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              fullWidth
              onClick={() => setDemoPayment(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      <div className="mb-gutter-xl">
        <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
          Checkout
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mt-gutter-xs">
          Your Bag &amp; Delivery
        </h1>
      </div>

      {!hasHydrated ? (
        <div className="clay p-gutter-xl font-body text-body-md text-on-surface-muted mb-section">
          Loading your bag...
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="clay p-gutter-xl text-center flex flex-col items-center gap-gutter-md mb-section">
          <p className="font-body text-body-md text-on-surface-muted">
            Your NAINTRAM bag is currently empty.
          </p>
          <Button href="/shop" variant="primary" size="lg">
            Explore Collection
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pb-section items-start">
          {/* Left Column: Cart Items + Delivery Address Form */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-xl">
            <SavedAddressManager
              onSelect={(savedAddress) => setAddress(savedAddress)}
            />

            <section className="clay p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between border-b border-outline-subtle pb-gutter-sm">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Bag Items ({cartCount})
                </h2>
                <Link href="/shop" className="font-body text-label-md text-on-surface underline">
                  Continue Shopping
                </Link>
              </div>

              {visibleItems.map((item, idx) => {
                const isLast = idx === visibleItems.length - 1;
                const totalForProduct = visibleItems.reduce(
                  (sum, it) => (it.productId === item.productId ? sum + it.quantity : sum),
                  0
                );
                const atStockLimit = totalForProduct >= item.stock;

                return (
                  <article
                    key={`${item.productId}-${item.variant}`}
                    className={`flex items-center gap-gutter-md ${
                      isLast ? "" : "pb-gutter-md border-b border-outline-subtle"
                    }`}
                  >
                    <div className="shrink-0 flex flex-col gap-gutter-sm">
                      <Link href={`/products/${item.slug}`}>
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={96}
                          height={112}
                          sizes="96px"
                          loading="lazy"
                          className="w-24 h-28 object-cover rounded-md"
                        />
                      </Link>
                      <div className="flex items-center gap-gutter-sm">
                        <button
                          type="button"
                          onClick={handlePincodeCheck}
                          className="font-body text-label-md text-on-surface underline"
                        >
                          Check serviceability
                        </button>
                        {pincodeStatus && (
                          <span className="font-body text-label-sm text-on-surface-muted">
                            {pincodeStatus}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex-1 flex flex-col gap-gutter-xs">
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div>
                          <h3 className="font-headline text-title-md text-on-surface">
                            <Link href={`/products/${item.slug}`} className="hover:underline">
                              {item.name}
                            </Link>
                          </h3>
                          <span className="font-body text-body-sm text-on-surface-muted">
                            {item.category === "clothing" ? "Size" : "Shade"}: {item.variant}
                            {" · "}
                            {item.stock} in stock
                          </span>
                        </div>
                        <span className="font-body text-title-md text-on-surface tabular-nums">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
                        <div className="flex items-center gap-gutter-sm">
                          <div className="clay-inset inline-flex items-center px-gutter-xs py-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                resetServerQuote();
                                updateQuantity(item.productId, item.variant, -1);
                              }}
                              aria-label={`Decrease quantity for ${item.name}`}
                              className="clay-pill clay-press w-7 h-7 inline-flex items-center justify-center text-on-surface hover:bg-surface-tint cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-7 text-center font-body text-label-md text-on-surface tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={atStockLimit}
                              onClick={() => {
                                resetServerQuote();
                                updateQuantity(item.productId, item.variant, 1);
                              }}
                              aria-label={`Increase quantity for ${item.name}`}
                              className="clay-pill clay-press w-7 h-7 inline-flex items-center justify-center text-on-surface hover:bg-surface-tint cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              +
                            </button>
                          </div>
                          {atStockLimit && (
                            <span className="font-body text-label-sm text-on-surface-muted">
                              Max stock reached
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            resetServerQuote();
                            removeItem(item.productId, item.variant);
                          }}
                          className="inline-flex items-center gap-gutter-xs font-body text-label-md text-on-surface-muted hover:text-error cursor-pointer"
                        >
                          <TrashIcon className="w-4 h-4" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            {/* Delivery Address Form */}
            <section className="clay p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
              <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-subtle pb-gutter-sm">
                Delivery Address
              </h2>
              <form
                id="checkout-address-form"
                className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
                onSubmit={handleCheckout}
              >
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Full Name</span>
                  <input
                    type="text"
                    required
                    value={address.fullName}
                    onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                    className="clay-inset w-full text-on-surface px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Phone Number</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    className="clay-inset w-full text-on-surface px-gutter-md py-gutter-sm font-body text-body-md tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>

                <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Address Line</span>
                  <input
                    type="text"
                    required
                    value={address.line}
                    onChange={(e) => setAddress({ ...address, line: e.target.value })}
                    className="clay-inset w-full text-on-surface px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">City</span>
                  <input
                    type="text"
                    required
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    className="clay-inset w-full text-on-surface px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>

                <div className="grid grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-md text-on-surface">State</span>
                    <input
                      type="text"
                      required
                      value={address.state}
                      onChange={(e) => setAddress({ ...address, state: e.target.value })}
                      className="clay-inset w-full text-on-surface px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-md text-on-surface">PIN Code</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={address.pin}
                      onChange={(e) => {
                        setAddress({ ...address, pin: e.target.value });
                        setPincodeStatus(null);
                      }}
                      className="clay-inset w-full text-on-surface px-gutter-md py-gutter-sm font-body text-body-md tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    />
                  </label>
                </div>
              </form>
            </section>
          </div>

          {/* Right Column: Order Summary */}
          <aside className="clay lg:col-span-5 p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg sticky top-28">
            <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-subtle pb-gutter-sm">
              Order Summary
            </h2>

            <div className="flex flex-col gap-gutter-sm">
              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="font-body text-label-lg text-on-surface">
                  Payment method
                </legend>
                <label className="flex items-center gap-gutter-sm font-body text-body-sm">
                  <input
                    type="radio"
                    name="payment-method"
                    value="online"
                    checked={paymentMethod === "online"}
                    onChange={() => setPaymentMethod("online")}
                  />
                  Pay online
                </label>
                <label className="flex items-center gap-gutter-sm font-body text-body-sm">
                  <input
                    type="radio"
                    name="payment-method"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                  />
                  Cash on delivery
                </label>
              </fieldset>
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-on-surface-muted">Subtotal</span>
                <span className="font-body text-body-md text-on-surface tabular-nums">
                  {formatINR(displayedTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-on-surface-muted">Shipping</span>
                <span className="inline-flex items-center gap-gutter-xs">
                  <span className="w-2 h-2 rounded-full bg-highlight" />
                  <span className="font-body text-body-md text-on-surface">
                    {shipping === 0 ? "Free" : formatINR(shipping)}
                  </span>
                </span>
              </div>
              {displayedCouponDiscount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-on-surface-muted">
                    Coupon {appliedCoupon}
                  </span>
                  <span className="font-body text-body-md text-on-surface tabular-nums">
                    -{formatINR(displayedCouponDiscount)}
                  </span>
                </div>
              )}
              {paymentMethod === "cod" && (
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-on-surface-muted">
                    COD fee
                  </span>
                  <span className="font-body text-body-md text-on-surface tabular-nums">
                    {formatINR(codFee)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-body text-label-md text-on-surface">
                  {remainingForFreeShipping > 0
                    ? `Add ${formatINR(remainingForFreeShipping)} more for free shipping`
                    : "You have free shipping"}
                </span>
                <span className="font-body text-label-sm text-on-surface-muted">₹999</span>
              </div>
              <div className="h-2 rounded-full bg-surface-tint overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="flex gap-gutter-sm">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Coupon code"
                className="clay-inset w-full px-gutter-md py-gutter-sm font-body text-body-sm"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={couponLoading || !couponCode.trim()}
                className="clay-pill clay-press px-gutter-md py-gutter-sm font-body text-label-md disabled:opacity-50"
              >
                {couponLoading ? "Checking..." : "Apply"}
              </button>
            </div>
            {couponError && (
              <p role="alert" className="font-body text-body-sm text-error">
                {couponError}
              </p>
            )}

            <div className="border-t border-outline-subtle pt-gutter-md flex items-center justify-between">
              <span className="font-headline text-title-md text-on-surface">Total</span>
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {formatINR(displayedTotal)}
              </span>
            </div>

            <Button
              type="submit"
              form="checkout-address-form"
              variant="primary"
              size="lg"
              fullWidth
              disabled={checkoutLoading}
            >
              <LockIcon className="w-[18px] h-[18px]" />
              <span>{checkoutLoading ? "Starting Checkout..." : "Pay with Razorpay"}</span>
            </Button>

            {checkoutError && (
              <p role="alert" className="font-body text-body-sm text-error text-center">
                {checkoutError}
              </p>
            )}

            <p className="font-body text-body-sm text-on-surface-muted text-center">
              UPI, Cards, NetBanking &amp; Wallets accepted securely via Razorpay.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
