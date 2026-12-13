import type { Metadata } from "next";
import { ContactPageClient } from "@/components/ContactPageClient";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Contact",
  description: "Contact the NAINTRAM studio.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactPageClient />;
}
