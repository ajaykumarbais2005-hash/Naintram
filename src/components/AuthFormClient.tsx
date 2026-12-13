"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { getSafeRedirect } from "@/lib/auth-redirect";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function AuthFormClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeRedirect = getSafeRedirect(searchParams.get("redirect"));
  const urlError = searchParams.get("error");

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    urlError === "auth_callback_failed"
      ? "Could not verify your email link. Please sign in again."
      : urlError === "signout_failed"
        ? "Could not sign out. Please try again."
        : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const supabaseReady = isSupabaseConfigured();

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!supabaseReady) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMsg(data.error ?? "Unable to sign in.");
        return;
      }

      router.push(safeRedirect);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!supabaseReady) {
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            safeRedirect
          )}`,
          data: {
            name: name.trim(),
            phone: phone.trim() || null,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (data.session) {
        router.push(safeRedirect);
        router.refresh();
      } else {
        setSuccessMsg(
          "Account created. Check your inbox to confirm your email address before signing in."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center px-gutter-md md:px-gutter-xl py-section">
      <div className="w-full max-w-md rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft flex flex-col gap-gutter-lg">
        <div className="text-center">
          <h1 className="font-headline text-headline-md text-on-surface">Welcome to NAINTRAM</h1>
          <p className="font-body text-body-sm text-on-surface-muted mt-gutter-xs">
            Wear it. Glow in it.
          </p>
        </div>

        {/* Two Tabs: Login / Sign Up */}
        <div
          className="grid grid-cols-2 gap-gutter-xs rounded-full bg-surface-tint p-gutter-xs"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => {
              setMode("login");
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`rounded-full py-gutter-xs font-body text-label-lg transition-colors cursor-pointer ${
              mode === "login"
                ? "bg-highlight text-on-highlight"
                : "bg-transparent text-on-surface"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            onClick={() => {
              setMode("signup");
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`rounded-full py-gutter-xs font-body text-label-lg transition-colors cursor-pointer ${
              mode === "signup"
                ? "bg-highlight text-on-highlight"
                : "bg-transparent text-on-surface"
            }`}
          >
            Sign Up
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-md border border-error bg-error/10 px-gutter-md py-gutter-sm font-body text-body-sm text-error"
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="rounded-md bg-highlight/20 px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface"
          >
            {successMsg}
          </div>
        )}

        {!supabaseReady && (
          <p className="font-body text-body-sm text-on-surface-muted text-center">
            Authentication is disabled in demo mode.
          </p>
        )}

        {mode === "login" ? (
          <form className="flex flex-col gap-gutter-md" onSubmit={handleLogin}>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.in"
                autoComplete="email"
                required
                className="w-full rounded-full border border-outline bg-surface-card text-on-surface placeholder:text-on-surface-muted px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface">Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className="w-full rounded-full border border-outline bg-surface-card text-on-surface placeholder:text-on-surface-muted px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="font-body text-label-md text-on-surface underline hover:text-on-surface-muted"
              >
                Forgot your password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              disabled={!supabaseReady || loading}
            >
              {loading ? "Signing in..." : "Login"}
            </Button>
          </form>
        ) : (
          <form className="flex flex-col gap-gutter-md" onSubmit={handleSignUp}>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface">Full Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                autoComplete="name"
                required
                className="w-full rounded-full border border-outline bg-surface-card text-on-surface placeholder:text-on-surface-muted px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface">Phone (optional)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98204 51290"
                autoComplete="tel"
                className="w-full rounded-full border border-outline bg-surface-card text-on-surface placeholder:text-on-surface-muted px-gutter-md py-gutter-sm font-body text-body-md tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.in"
                autoComplete="email"
                required
                className="w-full rounded-full border border-outline bg-surface-card text-on-surface placeholder:text-on-surface-muted px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface">Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password (min 6 characters)"
                autoComplete="new-password"
                minLength={6}
                required
                className="w-full rounded-full border border-outline bg-surface-card text-on-surface placeholder:text-on-surface-muted px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              disabled={!supabaseReady || loading}
            >
              {loading ? "Creating account..." : "Create Account"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
