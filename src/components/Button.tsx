import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "icon" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
  className?: string;
}

type ButtonAsButton = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonAsLink = BaseProps & {
  href: string;
  "aria-label"?: string;
};

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-on-accent hover:bg-rose-deep hover:text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-deep",
  secondary:
    "outline outline-1 outline-outline bg-surface-card text-on-surface hover:bg-rose-deep hover:text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-deep",
  outline:
    "bg-surface-card text-on-surface hover:bg-rose-deep hover:text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-deep",
  icon: "w-10 h-10 bg-surface-card text-on-surface hover:bg-rose hover:text-on-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-deep",
  ghost:
    "text-on-primary hover:bg-rose hover:text-on-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-deep",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-gutter-md py-gutter-xs text-label-md",
  md: "px-gutter-lg py-gutter-sm text-label-lg",
  lg: "px-gutter-xl py-gutter-md text-label-lg",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  children,
  className = "",
  ...rest
}: ButtonProps) {
  const baseClasses =
    "clay-pill clay-press inline-flex items-center justify-center gap-gutter-sm font-body font-medium transition-colors duration-state-change ease-state-change disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer";
  const sizeClass = variant === "icon" ? "" : SIZE_CLASSES[size];
  const widthClass = fullWidth ? "w-full" : "";
  const classes = `${baseClasses} ${VARIANT_CLASSES[variant]} ${sizeClass} ${widthClass} ${className}`.trim();

  if ("href" in rest && rest.href) {
    const { href, ...linkRest } = rest;
    return (
      <Link href={href} className={classes} {...linkRest}>
        {children}
      </Link>
    );
  }

  const buttonRest = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button type={buttonRest.type ?? "button"} className={classes} {...buttonRest}>
      {children}
    </button>
  );
}
