import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { Suspense } from "react";
import { AuthFormClient } from "@/components/AuthFormClient";

export const metadata: Metadata = createPageMetadata({
  title: "Login & Sign Up",
  description: "Sign in or create your NAINTRAM account.",
  path: "/login",
  noIndex: true,
});

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-gutter-xl py-section font-body text-body-md text-on-surface-muted text-center">
          Loading sign-in form...
        </div>
      }
    >
      <AuthFormClient />
    </Suspense>
  );
}
