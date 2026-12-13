"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { MailIcon, MapPinIcon } from "@/components/Icons";

export function ContactPageClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, website }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to send your message.");
        return;
      }
      setSubmitted(true);
      setName("");
      setEmail("");
      setMessage("");
      setWebsite("");
    } catch {
      setError("Unable to send your message.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl w-full mx-auto px-gutter-md md:px-gutter-xl py-section">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
            Get in Touch
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            We&apos;d love to hear from you
          </h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Questions on sizing, shade matching, or wholesale? Write to our studio team—we reply
            within one business day.
          </p>
          <div className="rounded-lg bg-surface-card p-gutter-lg shadow-soft flex flex-col gap-gutter-sm mt-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <MailIcon className="w-5 h-5 text-on-surface shrink-0" />
              <a href="mailto:hello@naintram.in" className="font-body text-label-lg text-on-surface underline">
                hello@naintram.in
              </a>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <MapPinIcon className="w-5 h-5 text-on-surface shrink-0" />
              <span className="font-body text-body-sm text-on-surface-muted">
                Bandra West, Mumbai &amp; C-Scheme, Jaipur
              </span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-7 rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft">
          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
            <div className="absolute left-[-9999px]" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </label>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface">Name</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your full name"
                required
                className="w-full rounded-full border border-outline bg-surface-card text-on-surface px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface">Email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@domain.in"
                required
                className="w-full rounded-full border border-outline bg-surface-card text-on-surface px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface">Message</span>
              <textarea
                rows={4}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="How can we help?"
                required
                className="w-full rounded-lg border border-outline bg-surface-card text-on-surface px-gutter-md py-gutter-sm font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <div className="flex flex-wrap items-center gap-gutter-md">
              <Button type="submit" variant="primary" size="md" className="px-gutter-xl" disabled={loading}>
                {loading ? "Sending..." : "Send Message"}
              </Button>
              {submitted && (
                <span role="status" className="font-body text-body-sm text-on-surface font-medium">
                  Thank you—our studio team has received your note.
                </span>
              )}
              {error && (
                <span role="alert" className="font-body text-body-sm text-error">
                  {error}
                </span>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
