import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { ResetPasswordClient } from "@/components/ResetPasswordClient";

export const metadata: Metadata = createPageMetadata({
  title: "Reset Password",
  description: "Set a new NAINTRAM account password.",
  path: "/reset-password",
  noIndex: true,
});

export default function ResetPasswordPage() {
  return <ResetPasswordClient />;
}
