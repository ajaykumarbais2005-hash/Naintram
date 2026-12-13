import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { ForgotPasswordClient } from "@/components/ForgotPasswordClient";

export const metadata: Metadata = createPageMetadata({
  title: "Forgot Password",
  description: "Request a secure NAINTRAM password reset.",
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordPage() {
  return <ForgotPasswordClient />;
}
