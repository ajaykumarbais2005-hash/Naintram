import type { ReactNode } from "react";

export function PolicyPage({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="max-w-4xl w-full mx-auto px-gutter-md md:px-gutter-xl py-section">
      <article className="rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft">
        <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
          {eyebrow}
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mt-gutter-xs">
          {title}
        </h1>
        <div className="mt-gutter-lg flex flex-col gap-gutter-lg font-body text-body-md text-on-surface">
          {children}
        </div>
      </article>
    </div>
  );
}
