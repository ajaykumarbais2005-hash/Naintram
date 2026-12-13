"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "./Button";

export function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer id="contact" className="bg-primary text-on-primary mt-auto">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl md:py-section">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pb-gutter-xl border-b border-on-surface-muted">
          <div className="md:col-span-5 flex flex-col gap-gutter-md">
            <span className="font-headline text-headline-md tracking-widest text-on-primary">
              NAINTRAM
            </span>
            <p className="font-body text-body-md text-on-primary/90 max-w-sm">
              Wear it. Glow in it. Gender-neutral Indian couture and botanical cosmetics.
            </p>
            <a
              href="mailto:hello@naintram.in"
              className="font-body text-label-lg text-accent hover:underline w-fit"
            >
              hello@naintram.in
            </a>
          </div>

          <div className="md:col-span-3 flex flex-col gap-gutter-sm">
            <span className="font-body text-label-md text-accent uppercase tracking-widest">
              Explore
            </span>
            <Link href="/shop" className="font-body text-body-sm text-on-primary hover:text-accent transition-colors">
              Shop All
            </Link>
            <Link
              href="/products/zari-draped-kurta"
              className="font-body text-body-sm text-on-primary hover:text-accent transition-colors"
            >
              Zari Draped Kurta
            </Link>
            <Link
              href="/shade-finder"
              className="font-body text-body-sm text-on-primary hover:text-accent transition-colors"
            >
              Shade Finder
            </Link>
            <Link href="/about" className="font-body text-body-sm text-on-primary hover:text-accent transition-colors">
              Our Atelier
            </Link>
            <Link href="/orders" className="font-body text-body-sm text-on-primary hover:text-accent transition-colors">
              My Orders
            </Link>
            <Link href="/contact" className="font-body text-body-sm text-on-primary hover:text-accent transition-colors">
              Contact Us
            </Link>
            <Link href="/privacy" className="font-body text-body-sm text-on-primary hover:text-accent transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="font-body text-body-sm text-on-primary hover:text-accent transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link href="/refund-policy" className="font-body text-body-sm text-on-primary hover:text-accent transition-colors">
              Refund Policy
            </Link>
            <Link href="/shipping-policy" className="font-body text-body-sm text-on-primary hover:text-accent transition-colors">
              Shipping Policy
            </Link>
          </div>

          <div className="md:col-span-4 flex flex-col gap-gutter-md">
            <span className="font-body text-label-md text-accent uppercase tracking-widest">
              Join the Journal
            </span>
            <p className="font-body text-body-sm text-on-primary/90">
              Early access to handloom drops and seasonal beauty rituals.
            </p>
            <form className="flex items-center gap-gutter-sm" onSubmit={handleSubscribe}>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (subscribed) setSubscribed(false);
                }}
                placeholder="you@domain.in"
                aria-label="Email address for newsletter"
                required
                className="w-full rounded-full border border-outline bg-surface-card text-on-surface placeholder:text-on-surface-muted px-gutter-md py-gutter-sm font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                className="shrink-0 hover:bg-surface hover:text-on-surface"
              >
                Subscribe
              </Button>
            </form>
            {subscribed && (
              <p role="status" className="font-body text-body-sm text-highlight">
                Welcome to the NAINTRAM Journal.
              </p>
            )}
          </div>
        </div>

        <div className="pt-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <span className="font-body text-body-sm text-on-primary">
            © 2026 NAINTRAM Studio. Crafted in India.
          </span>
          <div className="flex items-center gap-gutter-md">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="NAINTRAM on Instagram"
              className="text-on-primary hover:text-accent transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
              </svg>
            </a>
            <a
              href="https://pinterest.com"
              target="_blank"
              rel="noreferrer"
              aria-label="NAINTRAM on Pinterest"
              className="text-on-primary hover:text-accent transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M8 20l2-7.5M10.5 14c1 .8 2.8.8 3.8-.5 1.2-1.5.8-4.5-1.8-5.2-2.8-.7-5 1.2-4.8 3.7.1 1 .6 1.7 1 2" />
              </svg>
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              aria-label="NAINTRAM on YouTube"
              className="text-on-primary hover:text-accent transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="2" y="5" width="20" height="14" rx="4" />
                <path d="M10 9l5 3-5 3V9z" fill="currentColor" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
