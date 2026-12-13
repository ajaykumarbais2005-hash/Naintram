import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = createPageMetadata({
  title: "Shipping Policy",
  description: "NAINTRAM shipping and delivery policy.",
  path: "/shipping-policy",
});

export default function ShippingPolicyPage() {
  return (
    <PolicyPage eyebrow="Customer Care" title="Shipping Policy">
      <section>
        <h2 className="font-headline text-title-md">Where we ship</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          We currently ship across India. Delivery availability and charges are
          confirmed at checkout using your PIN code.
        </p>
      </section>
      <section>
        <h2 className="font-headline text-title-md">Dispatch and delivery</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          Orders are usually dispatched within 2–4 business days. Most
          deliveries arrive within 5–10 business days after dispatch, though
          remote locations and public holidays may take longer.
        </p>
      </section>
      <section>
        <h2 className="font-headline text-title-md">Tracking and delays</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          Tracking information is shared when available. Weather, carrier
          disruptions, and address verification can delay delivery. Please
          contact hello@naintram.in if your order has not moved for 5 business
          days.
        </p>
      </section>
    </PolicyPage>
  );
}
