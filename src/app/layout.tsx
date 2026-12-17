import type { Metadata, Viewport } from "next";
import { Playfair_Display, Poppins } from "next/font/google";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { AnalyticsConsent } from "@/components/AnalyticsConsent";
import { Header, HeaderView } from "@/components/Header";
import { WishlistSessionSync } from "@/components/WishlistSessionSync";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";
import { createPageMetadata } from "@/lib/metadata";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  ...createPageMetadata({
    title: "NAINTRAM — Wear it. Glow in it.",
    description:
      "Gender-neutral Indian fashion and botanical cosmetics crafted for every body.",
    path: "/",
  }),
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
      "https://naintram.in"
  ),
  title: {
    default: "NAINTRAM — Wear it. Glow in it.",
    template: "%s — NAINTRAM",
  },
};

export const viewport: Viewport = {
  themeColor: "#381A27",
};

async function HeaderWithSession() {
  const { user } = await getAuthenticatedProfile();
  const isAuthenticated = Boolean(user);
  return (
    <>
      <WishlistSessionSync isAuthenticated={isAuthenticated} />
      <Header isAuthenticated={isAuthenticated} />
    </>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${playfairDisplay.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased">
        <Suspense fallback={<HeaderView />}>
          <HeaderWithSession />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
        <AnalyticsConsent />
      </body>
    </html>
  );
}
