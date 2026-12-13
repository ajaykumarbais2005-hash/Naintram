import type { Metadata } from "next";
import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Saved Edit",
  description: "View your saved NAINTRAM products.",
  path: "/wishlist",
  noIndex: true,
});

export default function WishlistLayout({ children }: { children: ReactNode }) {
  return children;
}
