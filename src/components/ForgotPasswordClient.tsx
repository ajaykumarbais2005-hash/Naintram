"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function ForgotPasswordClient() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setMessage(
        "If an account exists for that email, a password reset link has been sent."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-gutter-md py-section">
      <div className="rounded-lg bg-surface-card p-gutter-lg shadow-soft flex flex-col gap-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">
            Forgot your password?
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted mt-gutter-xs">
            Enter your email and we will send you a secure reset link.
          </p>
        </div>
        {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
        {message && <p role="status" className="font-body text-body-sm text-on-surface">{message}</p>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-on-surface">Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              className="rounded-full border border-outline bg-surface-card px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </label>
          <Button type="submit" variant="primary" size="md" fullWidth disabled={loading}>
            {loading ? "Sending..." : "Send reset link"}
          </Button>
        </form>
        <Link href="/login" className="font-body text-label-md text-on-surface underline text-center">
          Back to login
        </Link>
      </div>
    </div>
  );
}
