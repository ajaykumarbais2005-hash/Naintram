"use client";

import { useCallback, useEffect, useRef } from "react";
import { Button } from "./Button";
import { PondRippleBackground } from "./PondRippleBackground";

function ClayScene() {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      <div className="clay-object clay-eclipse" data-side="left" />
      <div className="clay-object clay-crescent" data-side="right" />
      <div className="clay-object clay-tee" data-side="left" />
      <div className="clay-object clay-balm" data-side="right" />
      <div className="clay-object clay-serum" data-side="left" />
      <div className="clay-object clay-tote" data-side="right" />
      <div className="clay-object clay-teal-blob" data-side="left" />
      <div
        className="clay-object clay-teal-blob clay-teal-blob--small"
        data-side="right"
      />
    </div>
  );
}

export function ClayRevealHero() {
  const heroRef = useRef<HTMLDivElement>(null);
  const targetXRef = useRef(0);
  const targetYRef = useRef(0);
  const currentXRef = useRef(0);
  const currentYRef = useRef(0);
  const pointerActiveRef = useRef(false);

  const updateClayFrame = useCallback((now: number) => {
    const hero = heroRef.current;
    if (!hero) return;

    if (!pointerActiveRef.current) {
      targetXRef.current = Math.sin(now * 0.00024) * 0.55;
      targetYRef.current = Math.cos(now * 0.00031) * 0.24;
    }

    currentXRef.current +=
      (targetXRef.current - currentXRef.current) * 0.12;
    currentYRef.current +=
      (targetYRef.current - currentYRef.current) * 0.12;

    const sceneY = currentXRef.current * 25;
    const sceneX = currentYRef.current * -8;
    hero.style.setProperty("--mx", `${(currentXRef.current + 1) * 50}%`);
    hero.style.setProperty("--my", `${(currentYRef.current + 1) * 50}%`);
    hero.style.setProperty("--scene-x", `${sceneX}deg`);
    hero.style.setProperty("--scene-y", `${sceneY}deg`);
    hero.style.setProperty("--object-y-left", `${sceneY * -0.65}deg`);
    hero.style.setProperty("--object-y-right", `${sceneY * 0.65}deg`);
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const setPointerTarget = (event: PointerEvent) => {
      const rect = hero.getBoundingClientRect();
      targetXRef.current = Math.max(
        -1,
        Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1)
      );
      targetYRef.current = Math.max(
        -1,
        Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1)
      );
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointerActiveRef.current = true;
      setPointerTarget(event);
    };

    const handlePointerDown = (event: PointerEvent) => {
      pointerActiveRef.current = true;
      setPointerTarget(event);
    };

    const handlePointerUp = () => {
      pointerActiveRef.current = false;
    };

    const handlePointerLeave = () => {
      pointerActiveRef.current = false;
    };

    const resetScene = () => {
      hero.style.setProperty("--mx", "50%");
      hero.style.setProperty("--my", "50%");
      hero.style.setProperty("--scene-x", "0deg");
      hero.style.setProperty("--scene-y", "0deg");
      hero.style.setProperty("--object-y-left", "0deg");
      hero.style.setProperty("--object-y-right", "0deg");
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) resetScene();
    };

    hero.addEventListener("pointermove", handlePointerMove);
    hero.addEventListener("pointerdown", handlePointerDown);
    hero.addEventListener("pointerup", handlePointerUp);
    hero.addEventListener("pointercancel", handlePointerUp);
    hero.addEventListener("pointerleave", handlePointerLeave);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      hero.removeEventListener("pointermove", handlePointerMove);
      hero.removeEventListener("pointerdown", handlePointerDown);
      hero.removeEventListener("pointerup", handlePointerUp);
      hero.removeEventListener("pointercancel", handlePointerUp);
      hero.removeEventListener("pointerleave", handlePointerLeave);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <section className="max-w-7xl mx-auto px-gutter-md md:px-gutter-xl pt-gutter-lg md:pt-gutter-xl pb-gutter-xl md:pb-section">
      <div
        ref={heroRef}
        className="clay-reveal clay grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg md:gap-gutter-xl items-center p-gutter-md md:p-gutter-xl"
        style={{ background: "transparent" }}
      >
        <PondRippleBackground
          targetRef={heroRef}
          onFrame={updateClayFrame}
        />
        <div className="relative z-10 lg:col-span-5 flex flex-col gap-gutter-md md:gap-gutter-lg">
          <span className="inline-flex items-center gap-gutter-xs w-fit clay-pill bg-highlight text-on-highlight px-gutter-md py-gutter-xs">
            <span className="font-body text-label-md">New Season</span>
          </span>
          <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
            Wear it. Glow in it.
          </h1>
          <p className="font-body text-body-md md:text-body-lg text-on-surface-muted max-w-prose text-pretty">
            Unisex fashion and skincare, made for every body.
          </p>
          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
            <Button href="/shop" variant="primary" size="lg">
              Shop Now
            </Button>
            <Button href="/shade-finder" variant="secondary" size="lg">
              Find Your Shade
            </Button>
          </div>
        </div>

        <div
          className="relative z-[1] lg:col-span-7 h-80 sm:h-[420px] lg:h-[500px]"
          aria-label="Interactive clay fashion and beauty scene"
        >
          <div className="clay-reveal__stage">
            <div className="clay-reveal__scene clay-reveal__scene--dim">
              <ClayScene />
            </div>
            <div className="clay-reveal__scene clay-reveal__scene--bright">
              <ClayScene />
            </div>
          </div>
          <div className="clay-reveal__spotlight" />
          <div className="clay-reveal__centre-line" />
        </div>
      </div>
    </section>
  );
}
