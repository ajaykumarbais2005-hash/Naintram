"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";

export function ReturnRequestButton({
  orderId,
  orderItemId,
  category,
  deliveredAt,
  existingStatus,
}: {
  orderId: string;
  orderItemId: string;
  category: "clothing" | "cosmetics";
  deliveredAt: string | null;
  existingStatus?: string;
}) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"return" | "exchange">("return");
  const [reason, setReason] = useState("");
  const [unopened, setUnopened] = useState(false);
  const [status, setStatus] = useState(existingStatus);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const withinWindow =
    deliveredAt &&
    Date.now() - new Date(deliveredAt).getTime() <= 7 * 24 * 60 * 60 * 1000;

  if (status) {
    return (
      <span className="font-body text-label-md text-on-surface-muted">
        Return request: {status}
      </span>
    );
  }
  if (!withinWindow) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          order_item_id: orderItemId,
          type,
          reason,
          unopened,
        }),
      });
      const data = (await response.json()) as {
        request?: { status: string };
        error?: string;
      };
      if (!response.ok || !data.request) {
        setError(data.error ?? "Unable to request a return.");
        return;
      }
      setStatus(data.request.status);
      setOpen(false);
    } catch {
      setError("Unable to request a return.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xs">
      {!open && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setOpen(true)}
        >
          Request return or exchange
        </Button>
      )}
      {open && (
        <form
          className="clay-inset p-gutter-sm flex flex-col gap-gutter-sm"
          onSubmit={handleSubmit}
        >
          <select
            value={type}
            onChange={(event) =>
              setType(event.target.value as "return" | "exchange")
            }
            className="clay-inset px-gutter-sm py-gutter-xs"
          >
            <option value="return">Return</option>
            <option value="exchange">Exchange</option>
          </select>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Reason"
            required
            className="clay-inset px-gutter-sm py-gutter-xs"
          />
          {category === "cosmetics" && (
            <label className="flex items-center gap-gutter-xs font-body text-body-sm">
              <input
                type="checkbox"
                checked={unopened}
                onChange={(event) => setUnopened(event.target.checked)}
                required
              />
              This cosmetic is unopened
            </label>
          )}
          <div className="flex gap-gutter-sm">
            <Button type="submit" variant="primary" size="sm" disabled={loading}>
              {loading ? "Sending..." : "Submit"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
          </div>
          {error && (
            <p role="alert" className="font-body text-body-sm text-error">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
