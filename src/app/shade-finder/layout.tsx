import type { Metadata } from "next";
import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Shade Finder",
  description: "Find your NAINTRAM skin tint and lip shade.",
  path: "/shade-finder",
});

export default function ShadeFinderLayout({ children }: { children: ReactNode }) {
  return children;
}
