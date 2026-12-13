"use client";

import { useEffect } from "react";

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("NAINTRAM application error:", error);
  }, [error]);

  return (
    <div className="max-w-3xl mx-auto px-gutter-md md:px-gutter-xl py-section text-center">
      <div className="rounded-lg bg-surface-card p-gutter-xl shadow-soft">
        <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
          Something went wrong
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mt-gutter-xs">
          We could not load this page
        </h1>
        <p className="font-body text-body-md text-on-surface-muted mt-gutter-md">
          Please try again. If the problem continues, contact hello@naintram.in.
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-gutter-lg rounded-full bg-primary text-on-primary px-gutter-lg py-gutter-sm font-body text-label-lg cursor-pointer"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
