"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function ResetPasswordClient() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setSuccess(true);
      window.setTimeout(() => router.push("/login"), 1200);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-gutter-md py-section">
      <div className="rounded-lg bg-surface-card p-gutter-lg shadow-soft flex flex-col gap-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">
            Reset your password
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted mt-gutter-xs">
            Choose a new password for your NAINTRAM account.
          </p>
        </div>
        {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
        {success && <p role="status" className="font-body text-body-sm text-on-surface">Password updated. Redirecting to login...</p>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-on-surface">New password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={6}
              required
              className="rounded-full border border-outline bg-surface-card px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-on-surface">Confirm password</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={6}
              required
              className="rounded-full border border-outline bg-surface-card px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </label>
          <Button type="submit" variant="primary" size="md" fullWidth disabled={loading || success}>
            {loading ? "Updating..." : "Update password"}
          </Button>
        </form>
        <Link href="/login" className="font-body text-label-md text-on-surface underline text-center">
          Back to login
        </Link>
      </div>
    </div>
  );
}
