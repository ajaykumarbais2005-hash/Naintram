import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-3xl mx-auto px-gutter-md md:px-gutter-xl py-section text-center">
      <div className="rounded-lg bg-surface-card p-gutter-xl shadow-soft">
        <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
          404
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mt-gutter-xs">
          This page wandered off
        </h1>
        <p className="font-body text-body-md text-on-surface-muted mt-gutter-md">
          The page you requested does not exist or may have moved.
        </p>
        <div className="mt-gutter-lg">
          <Link
            href="/"
            className="inline-flex rounded-full bg-primary text-on-primary px-gutter-lg py-gutter-sm font-body text-label-lg"
          >
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}
