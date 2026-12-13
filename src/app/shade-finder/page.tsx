"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/Button";
import { BagIcon } from "@/components/Icons";
import { getProductBySlug } from "@/data/catalog";
import { useCartStore } from "@/store/useCartStore";

const DEPTH_OPTIONS = [
  { id: "Fair", label: "Fair", hex: "#F2D6C3" },
  { id: "Light-Medium", label: "Light-Med", hex: "#DDA984" },
  { id: "Medium-Tan", label: "Med-Tan", hex: "#B67D56" },
  { id: "Deep", label: "Deep", hex: "#704329" },
] as const;

const UNDERTONE_OPTIONS = ["Warm Golden", "Neutral Olive", "Cool Rose"] as const;

const LIP_OPTIONS = [
  { id: "Clay", label: "Clay (Warm Terracotta)", hex: "#B4654A" },
  { id: "Rose", label: "Rose (Soft Berry)", hex: "#C96A7A" },
  { id: "Nude", label: "Nude (Sheer Caramel)", hex: "#D7A88E" },
] as const;

const SHADE_MAP: Record<string, string> = {
  "Fair|Warm Golden": "01 Ivory Silk",
  "Fair|Neutral Olive": "01 Ivory Silk",
  "Fair|Cool Rose": "02 Petal Dew",
  "Light-Medium|Warm Golden": "03 Warm Honey",
  "Light-Medium|Neutral Olive": "04 Sand Olive",
  "Light-Medium|Cool Rose": "04 Sand Olive",
  "Medium-Tan|Warm Golden": "05 Golden Tan",
  "Medium-Tan|Neutral Olive": "06 Toasted Almond",
  "Medium-Tan|Cool Rose": "06 Toasted Almond",
  "Deep|Warm Golden": "07 Rich Amber",
  "Deep|Neutral Olive": "08 Deep Espresso",
  "Deep|Cool Rose": "08 Deep Espresso",
};

export default function ShadeFinderPage() {
  const addItem = useCartStore((s) => s.addItem);
  const [depth, setDepth] = useState<string>("Light-Medium");
  const [tone, setTone] = useState<string>("Warm Golden");
  const [lip, setLip] = useState<string>("Clay");
  const [duoFeedback, setDuoFeedback] = useState<string | null>(null);

  const matchedFoundation = SHADE_MAP[`${depth}|${tone}`] ?? "03 Warm Honey";

  const handleAddMatchedDuo = () => {
    const foundationProduct = getProductBySlug("skin-tint-serum-foundation");
    const lipProduct = getProductBySlug("nain-tinted-lip-balm-spf-15");

    if (foundationProduct) {
      addItem(foundationProduct, matchedFoundation, 1);
    }
    if (lipProduct) {
      addItem(lipProduct, lip, 1);
    }

    setDuoFeedback("Matched Duo Added");
    window.setTimeout(() => setDuoFeedback(null), 1500);
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl">
      <div className="flex flex-col gap-gutter-xs pb-gutter-xl">
        <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
          The Glow Ritual · Shade Match
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Find Your Shade
        </h1>
        <p className="font-body text-body-md text-on-surface-muted max-w-2xl">
          Three quick choices to match your Indian skin undertone with our Skin Tint Serum
          Foundation and Nain Tinted Lip Balm SPF 15.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pb-section items-start">
        {/* Left: 3-Step Quiz */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <section className="rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-highlight text-on-highlight px-gutter-sm py-gutter-xs font-body text-label-md">
                Step 1 of 3
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">Skin Depth</span>
            </div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Which skin depth is closest to yours?
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
              {DEPTH_OPTIONS.map((item) => {
                const selected = depth === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDepth(item.id)}
                    className={`rounded-lg p-gutter-md flex flex-col items-center gap-gutter-xs transition-colors cursor-pointer ${
                      selected
                        ? "bg-primary text-on-primary"
                        : "border border-outline bg-transparent text-on-surface hover:bg-surface-tint"
                    }`}
                  >
                    <span
                      className={`w-10 h-10 rounded-full border ${
                        selected ? "border-surface-card" : "border-outline-subtle"
                      }`}
                      style={{ backgroundColor: item.hex }}
                    />
                    <span className="font-body text-label-lg">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-highlight text-on-highlight px-gutter-sm py-gutter-xs font-body text-label-md">
                Step 2 of 3
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">Undertone</span>
            </div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              How does your skin react to sun &amp; jewellery?
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              {UNDERTONE_OPTIONS.map((option) => {
                const selected = tone === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setTone(option)}
                    className={`rounded-full px-gutter-md py-gutter-sm font-body text-label-lg transition-colors cursor-pointer ${
                      selected
                        ? "bg-primary text-on-primary"
                        : "border border-outline bg-transparent text-on-surface hover:bg-surface-tint"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-highlight text-on-highlight px-gutter-sm py-gutter-xs font-body text-label-md">
                Step 3 of 3
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">
                Lip Tint Preference
              </span>
            </div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Pick your everyday Nain Lip Balm mood
            </h2>
            <div className="flex flex-wrap gap-gutter-sm">
              {LIP_OPTIONS.map((item) => {
                const selected = lip === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLip(item.id)}
                    className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-lg py-gutter-sm font-body text-label-lg transition-colors cursor-pointer ${
                      selected
                        ? "bg-primary text-on-primary"
                        : "border border-outline bg-transparent text-on-surface hover:bg-surface-tint"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full border ${
                        selected ? "border-surface-card" : "border-outline-subtle"
                      }`}
                      style={{ backgroundColor: item.hex }}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Live Shade Match Result */}
        <aside className="lg:col-span-5 rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft flex flex-col gap-gutter-lg sticky top-28">
          <div className="flex items-center justify-between">
            <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
              Your Personal Match
            </span>
            <span className="rounded-full bg-highlight text-on-highlight px-gutter-sm py-gutter-xs font-body text-label-md">
              98% Match
            </span>
          </div>

          <div className="rounded-lg bg-surface-tint p-gutter-md flex items-center gap-gutter-md">
            <Image
              src="/images/prod_foundation_tint.jpg"
              alt="Skin Tint Serum Foundation"
              width={80}
              height={80}
              sizes="80px"
              loading="lazy"
              className="w-20 h-20 object-cover rounded-md shrink-0"
            />
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface-muted">
                Skin Tint Serum Foundation
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface">
                Shade {matchedFoundation}
              </h3>
              <span className="font-body text-body-sm text-on-surface tabular-nums">₹799</span>
            </div>
          </div>

          <div className="rounded-lg bg-surface-tint p-gutter-md flex items-center gap-gutter-md">
            <Image
              src="/images/prod_tint_apricot.jpg"
              alt="Nain Tinted Lip Balm SPF 15"
              width={80}
              height={80}
              sizes="80px"
              loading="lazy"
              className="w-20 h-20 object-cover rounded-md shrink-0"
            />
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface-muted">
                Nain Tinted Lip Balm SPF 15
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface">Shade · {lip}</h3>
              <span className="font-body text-body-sm text-on-surface tabular-nums">₹349</span>
            </div>
          </div>

          <Button type="button" variant="primary" size="lg" fullWidth onClick={handleAddMatchedDuo}>
            <BagIcon className="w-5 h-5" />
            <span>{duoFeedback ?? "Add Matched Duo — ₹1,148"}</span>
          </Button>

          <Link
            href="/products/nain-tinted-lip-balm-spf-15"
            className="text-center font-body text-label-lg text-on-surface underline hover:text-on-surface-muted"
          >
            View Lip Balm Details
          </Link>
        </aside>
      </div>
    </div>
  );
}
