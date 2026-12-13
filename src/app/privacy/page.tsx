import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = createPageMetadata({
  title: "Privacy Policy",
  description: "Read the NAINTRAM privacy policy.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <PolicyPage eyebrow="Legal" title="Privacy Policy">
      <p>Last updated: December 2026</p>
      <section>
        <h2 className="font-headline text-title-md">Information we collect</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          We collect account details, delivery information, order history, and
          payment references needed to fulfil your purchases. Payment card data
          is processed by Razorpay and is not stored by NAINTRAM.
        </p>
      </section>
      <section>
        <h2 className="font-headline text-title-md">How we use information</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          Information is used to provide services, process and deliver orders,
          prevent fraud, respond to support requests, and meet applicable Indian
          legal obligations. We do not sell personal information.
        </p>
      </section>
      <section>
        <h2 className="font-headline text-title-md">Your choices</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          You may request access, correction, or deletion of your account data by
          emailing hello@naintram.in. We may retain records where required for
          tax, accounting, dispute resolution, or fraud prevention.
        </p>
      </section>
      <section>
        <h2 className="font-headline text-title-md">Contact</h2>
        <p className="mt-gutter-xs text-on-surface-muted">
          For privacy questions, contact hello@naintram.in.
        </p>
      </section>
    </PolicyPage>
  );
}
