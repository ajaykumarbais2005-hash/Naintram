import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = createPageMetadata({
  title: "Refund & Return Policy",
  description: "NAINTRAM returns and refund policy.",
  path: "/refund-policy",
});

export default function RefundPolicyPage() {
  return (
    <PolicyPage eyebrow="Customer Care" title="Refund & Return Policy">
      <p>We accept returns of unused apparel within 7 days of delivery.</p>
      <section>
        <h2 className="font-headline text-title-md">Eligible items</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          Items must be unworn, unwashed, unused, and returned with original tags,
          packaging, and proof of purchase. Cosmetic products are non-returnable
          once opened. Unopened cosmetics may be eligible within the 7-day window.
        </p>
      </section>
      <section>
        <h2 className="font-headline text-title-md">Damaged or incorrect items</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          Contact hello@naintram.in within 48 hours of delivery with your order
          number and clear photos. We will arrange a replacement or refund where
          applicable.
        </p>
      </section>
      <section>
        <h2 className="font-headline text-title-md">Refunds</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          Approved refunds are returned to the original payment method. Banks
          may take 5–10 business days to reflect the credit after we process it.
          Shipping charges are non-refundable except for damaged or incorrect
          items.
        </p>
      </section>
    </PolicyPage>
  );
}
