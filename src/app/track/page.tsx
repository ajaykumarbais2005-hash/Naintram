import type { Metadata } from "next";
import { TrackOrderClient } from "@/components/TrackOrderClient";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Track Order",
  description: "Track your NAINTRAM order with your order ID and phone number.",
  path: "/track",
});

export default function TrackPage() {
  return <TrackOrderClient />;
}
