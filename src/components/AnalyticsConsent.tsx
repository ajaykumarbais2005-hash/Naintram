"use client";

import { Analytics } from "@vercel/analytics/next";
import { useEffect, useState } from "react";

type ConsentChoice = "accepted" | "declined";

export function AnalyticsConsent() {
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = window.localStorage.getItem("naintram-analytics-consent");
      if (stored === "accepted" || stored === "declined") {
        setChoice(stored);
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const saveChoice = (nextChoice: ConsentChoice) => {
    window.localStorage.setItem("naintram-analytics-consent", nextChoice);
    setChoice(nextChoice);
  };

  if (!ready) return null;

  return (
    <>
      {choice === "accepted" && <Analytics />}
      {choice === null && (
        <div
          role="dialog"
          aria-label="Analytics consent"
          className="fixed bottom-gutter-md left-gutter-md right-gutter-md md:left-auto md:right-gutter-xl md:max-w-md z-50 rounded-lg bg-primary text-on-primary p-gutter-md shadow-soft"
        >
          <p className="font-body text-body-sm">
            We use privacy-friendly Vercel Analytics to understand site performance.
            You can choose whether to allow it.
          </p>
          <div className="mt-gutter-sm flex gap-gutter-sm">
            <button
              type="button"
              onClick={() => saveChoice("accepted")}
              className="rounded-full bg-accent text-on-accent hover:bg-rose-deep hover:text-on-primary px-gutter-md py-gutter-xs font-body text-label-md"
            >
              Allow analytics
            </button>
            <button
              type="button"
              onClick={() => saveChoice("declined")}
              className="rounded-full border border-on-primary px-gutter-md py-gutter-xs font-body text-label-md"
            >
              Decline
            </button>
          </div>
        </div>
      )}
    </>
  );
}
