"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/Button";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancelOrder = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${orderId}/cancel`, {
        method: "POST",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to cancel order.");
        return;
      }
      router.refresh();
    } catch {
      setError("Unable to cancel order.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-gutter-xs">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={loading}
        onClick={cancelOrder}
      >
        {loading ? "Cancelling..." : "Cancel order"}
      </Button>
      {error && (
        <p role="alert" className="font-body text-label-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
