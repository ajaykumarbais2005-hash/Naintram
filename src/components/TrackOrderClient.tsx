"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";

interface TrackedOrder {
  id: string;
  status: string;
  courierName: string | null;
  trackingUrl: string | null;
  createdAt: string;
  timeline: Array<{ status: string; created_at: string }>;
}

export function TrackOrderClient() {
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);
    try {
      const response = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId, phone }),
      });
      const data = (await response.json()) as {
        order?: TrackedOrder;
        error?: string;
      };
      if (!response.ok || !data.order) {
        setError(data.error ?? "Order not found.");
        return;
      }
      setOrder(data.order);
    } catch {
      setError("Unable to track the order.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-gutter-md md:px-gutter-xl py-section">
      <section className="clay p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
        <div>
          <span className="font-body text-label-md text-on-surface-muted uppercase">
            Order tracking
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            Track your order
          </h1>
        </div>
        <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-on-surface">
              Order ID
            </span>
            <input
              value={orderId}
              onChange={(event) => setOrderId(event.target.value)}
              required
              className="clay-inset w-full px-gutter-md py-gutter-sm"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-on-surface">
              Phone number used on the order
            </span>
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              required
              className="clay-inset w-full px-gutter-md py-gutter-sm"
            />
          </label>
          <Button type="submit" variant="primary" size="md" disabled={loading}>
            {loading ? "Tracking..." : "Track Order"}
          </Button>
        </form>

        {error && (
          <p role="alert" className="font-body text-body-sm text-error">
            {error}
          </p>
        )}

        {order && (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-body text-title-md text-on-surface">
                {order.id}
              </span>
              <span className="clay-pill bg-primary text-on-primary px-gutter-md py-gutter-xs">
                {order.status}
              </span>
            </div>
            {order.courierName && (
              <p className="font-body text-body-sm text-on-surface-muted">
                Courier: {order.courierName}
              </p>
            )}
            {order.trackingUrl && (
              <a
                href={order.trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="font-body text-label-lg text-on-surface underline"
              >
                Open tracking link
              </a>
            )}
            <div className="flex flex-col gap-gutter-sm">
              {order.timeline.map((entry, index) => (
                <div
                  key={`${entry.status}-${entry.created_at}-${index}`}
                  className="clay-inset p-gutter-sm flex justify-between gap-gutter-sm"
                >
                  <span className="font-body text-body-sm text-on-surface">
                    {entry.status}
                  </span>
                  <span className="font-body text-label-sm text-on-surface-muted">
                    {new Date(entry.created_at).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
