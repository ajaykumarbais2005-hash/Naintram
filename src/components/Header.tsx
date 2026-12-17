"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import {
  BagIcon,
  CloseIcon,
  HeartIcon,
  MenuIcon,
  NaintramMark,
  PersonIcon,
  SearchIcon,
} from "./Icons";
import { HeaderSearch } from "./HeaderSearch";

const NAV_ITEMS = [
  { href: "/shop", label: "Shop" },
  { href: "/shade-finder", label: "Shade Finder" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Header({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const pathname = usePathname();
  return <HeaderView pathname={pathname} isAuthenticated={isAuthenticated} />;
}

export function HeaderView({
  pathname = "/",
  isAuthenticated = false,
}: {
  pathname?: string;
  isAuthenticated?: boolean;
}) {
  const cartItems = useCartStore((s) => s.items);
  const cartHydrated = useCartStore((s) => s.hasHydrated);
  const wishlistItems = useWishlistStore((s) => s.items);
  const wishlistHydrated = useWishlistStore((s) => s.hasHydrated);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const cartCount = cartHydrated
    ? cartItems.reduce((sum, item) => sum + item.quantity, 0)
    : 0;
  const wishlistCount = wishlistHydrated ? wishlistItems.length : 0;

  return (
    <header className="sticky top-0 z-40 bg-primary text-on-primary">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-gutter-xl h-16 md:h-20 flex items-center justify-between gap-gutter-sm md:gap-gutter-lg">
        <div className="flex items-center gap-gutter-xs md:gap-gutter-sm">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Toggle navigation menu"}
            aria-expanded={mobileMenuOpen}
            className="clay-pill clay-press md:hidden inline-flex items-center justify-center w-9 h-9 text-on-primary hover:bg-rose hover:text-on-accent transition-colors duration-state-change ease-state-change"
          >
            {mobileMenuOpen ? (
              <CloseIcon className="w-5 h-5" />
            ) : (
              <MenuIcon className="w-5 h-5" />
            )}
          </button>

          <Link
            href="/"
            className="flex items-center gap-gutter-xs md:gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-deep rounded-full px-gutter-xs"
          >
            <NaintramMark className="w-6 h-4 md:w-[30px] md:h-[22px] text-accent" />
            <span className="font-headline text-title-md md:text-headline-sm tracking-widest text-on-primary">
              NAINTRAM
            </span>
          </Link>
        </div>

        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-gutter-xl">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href === "/shop" && pathname.startsWith("/products"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`font-body text-label-lg transition-colors duration-state-change ease-state-change ${
                  active
                    ? "text-accent border-b-2 border-highlight pb-1"
                    : "text-on-primary hover:text-accent"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-gutter-xs md:gap-gutter-sm">
          <HeaderSearch />
          <Link
            href="/search"
            aria-label="Search catalog"
            className="clay-pill clay-press md:hidden inline-flex items-center justify-center w-9 h-9 text-on-primary hover:bg-rose hover:text-on-accent transition-colors duration-state-change ease-state-change"
          >
            <SearchIcon className="w-[19px] h-[19px]" />
          </Link>

          <Link
            href="/wishlist"
            aria-label={`Saved items (${wishlistCount})`}
            className={`clay-pill clay-press inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 transition-colors duration-state-change ease-state-change ${
              pathname === "/wishlist"
                ? "text-accent"
                : "text-on-primary hover:bg-rose hover:text-on-accent"
            }`}
          >
            <HeartIcon filled={pathname === "/wishlist"} className="w-[19px] h-[19px]" />
          </Link>

          <Link
            href="/cart"
            aria-label={`Shopping bag with ${cartCount} items`}
            className={`clay-pill clay-press relative inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 transition-colors duration-state-change ease-state-change ${
              pathname === "/cart"
                ? "text-accent"
                : "text-on-primary hover:bg-rose hover:text-on-accent"
            }`}
          >
            <BagIcon className="w-[19px] h-[19px]" />
            <span
              role="status"
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-highlight text-on-highlight"
            >
              <span className="font-body text-label-md tabular-nums">{cartCount}</span>
            </span>
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                href="/orders"
                aria-label="Account"
                className={`clay-pill clay-press inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 transition-colors duration-state-change ease-state-change ${
                  pathname === "/orders" || pathname === "/admin"
                    ? "text-accent"
                    : "text-on-primary hover:bg-rose hover:text-on-accent"
                }`}
              >
                <PersonIcon className="w-[19px] h-[19px]" />
              </Link>
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="font-body text-label-md text-on-primary hover:text-accent transition-colors cursor-pointer"
                >
                  Logout
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              aria-label="Account sign in"
              className={`clay-pill clay-press inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 transition-colors duration-state-change ease-state-change ${
                pathname === "/login"
                  ? "text-accent"
                  : "text-on-primary hover:bg-rose hover:text-on-accent"
              }`}
            >
              <PersonIcon className="w-[19px] h-[19px]" />
            </Link>
          )}
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden px-gutter-md pb-gutter-md border-t border-on-surface-muted flex flex-col gap-gutter-xs pt-gutter-sm bg-primary"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`font-body text-label-lg py-gutter-xs ${
                  active ? "text-accent" : "text-on-primary hover:text-accent"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/orders"
            onClick={() => setMobileMenuOpen(false)}
            className="font-body text-label-lg py-gutter-xs text-on-primary hover:text-accent"
          >
            My Orders
          </Link>
          {isAuthenticated && (
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="font-body text-label-lg py-gutter-xs text-on-primary hover:text-accent cursor-pointer"
              >
                Logout
              </button>
            </form>
          )}
        </nav>
      )}
    </header>
  );
}
