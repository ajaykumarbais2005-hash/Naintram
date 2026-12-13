"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { SearchIcon } from "@/components/Icons";

interface SearchResult {
  slug: string;
  name: string;
  category: string;
}

export function HeaderSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!response.ok) {
          throw new Error("Search request failed.");
        }
        const data = (await response.json()) as { products?: SearchResult[] };
        setResults(data.products ?? []);
        setError(null);
      } catch (requestError) {
        if (
          requestError instanceof Error &&
          requestError.name === "AbortError"
        ) {
          return;
        }
        setResults([]);
        setError("Unable to search right now.");
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form
      role="search"
      onSubmit={submitSearch}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      className="hidden md:block relative"
    >
      <SearchIcon className="w-[18px] h-[18px] absolute left-gutter-md top-1/2 -translate-y-1/2 text-on-surface-muted pointer-events-none" />
      <input
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          setResults([]);
          setError(null);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search NAINTRAM"
        aria-label="Search products"
        className="w-44 lg:w-56 rounded-full border border-on-primary/30 bg-on-primary text-on-surface placeholder:text-on-surface-muted pl-10 pr-gutter-md py-gutter-sm font-body text-body-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />

      {open && query.trim().length >= 2 && (
        <div className="absolute right-0 top-full mt-gutter-sm w-72 rounded-lg bg-surface-card text-on-surface shadow-soft border border-outline-subtle overflow-hidden">
          {error ? (
            <p role="alert" className="p-gutter-md font-body text-body-sm text-error">
              {error}
            </p>
          ) : results.length === 0 ? (
            <p className="p-gutter-md font-body text-body-sm text-on-surface-muted">
              No matches yet.
            </p>
          ) : (
            <div className="flex flex-col">
              {results.map((result) => (
                <Link
                  key={result.slug}
                  href={`/products/${result.slug}`}
                  onClick={() => setOpen(false)}
                  className="px-gutter-md py-gutter-sm hover:bg-surface-tint"
                >
                  <span className="block font-body text-body-sm text-on-surface">
                    {result.name}
                  </span>
                  <span className="block font-body text-label-sm text-on-surface-muted uppercase">
                    {result.category}
                  </span>
                </Link>
              ))}
              <button
                type="submit"
                className="border-t border-outline-subtle px-gutter-md py-gutter-sm font-body text-label-md text-on-surface hover:bg-surface-tint text-left cursor-pointer"
              >
                View all results for &quot;{query.trim()}&quot;
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
