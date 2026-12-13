import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = createPageMetadata({
  title: "Terms & Conditions",
  description: "Read the NAINTRAM terms and conditions.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <PolicyPage eyebrow="Legal" title="Terms & Conditions">
      <p>Last updated: December 2026</p>
      <section>
        <h2 className="font-headline text-title-md">Using our store</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          By placing an order, you confirm that the information supplied is
          accurate and that you are legally able to enter into a purchase
          agreement. Product colours may vary slightly due to screen settings
          and handcrafted production.
        </p>
      </section>
      <section>
        <h2 className="font-headline text-title-md">Orders and pricing</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          Prices are displayed in INR and include applicable taxes unless stated
          otherwise. We may cancel orders where pricing, stock, fraud, or
          address verification issues are identified, with any payment refund
          handled to the original method.
        </p>
      </section>
      <section>
        <h2 className="font-headline text-title-md">Returns and shipping</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          Purchases are subject to our refund and shipping policies. Cosmetics
          cannot be returned after opening for hygiene reasons.
        </p>
      </section>
      <section>
        <h2 className="font-headline text-title-md">Contact</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          Questions about these terms can be sent to hello@naintram.in.
        </p>
      </section>
    </PolicyPage>
  );
}
