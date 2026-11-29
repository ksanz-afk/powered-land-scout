"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Progressive enhancement: everything renders in its final state on the server,
// so content is visible without JavaScript, in print, and to crawlers. Once the
// page runs, elements below the fold are reset and animate when scrolled to.

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Calls `onEnter` once the element is in view. Returns the ref. */
function useEnter<T extends Element>(onEnter: () => void) {
  const ref = useRef<T>(null);
  const cb = useRef(onEnter);
  useEffect(() => {
    cb.current = onEnter;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          cb.current();
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

/** Counts up to `value` when scrolled into view; shows the final value until then. */
export function CountUp({ value, format }: { value: number; format?: "int" | "decimal" }) {
  const [shown, setShown] = useState(value);
  const ref = useEnter<HTMLSpanElement>(() => {
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now; // first frame's own timestamp, so elapsed time is never negative
      const t = Math.max(0, Math.min(1, (now - start) / 900));
      setShown(value * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // Safety net: if animation frames are paused, still land on the final value.
    setTimeout(() => setShown(value), 1100);
  });
  const fmt = (n: number) => (format === "decimal" ? n.toFixed(1) : Math.round(n).toLocaleString());
  return (
    <span ref={ref} aria-label={fmt(value)}>
      <span aria-hidden>{fmt(shown)}</span>
    </span>
  );
}

/** A bar that grows to `percent` when scrolled into view; full width until JS runs. */
export function GrowBar({ percent, color, className = "" }: { percent: number; color: string; className?: string }) {
  const target = Math.max(0, Math.min(100, percent));
  const [width, setWidth] = useState(target);
  const [animate, setAnimate] = useState(false);
  const ref = useEnter<HTMLDivElement>(() => {
    setAnimate(false);
    setWidth(0);
    // A short timeout (not rAF) so the bar always reaches its target, even in background tabs.
    setTimeout(() => {
      setAnimate(true);
      setWidth(target);
    }, 40);
  });
  return (
    <div
      ref={ref}
      className={`h-full rounded-full ${animate ? "transition-[width] duration-1000 ease-out" : ""} ${className}`}
      style={{ width: `${width}%`, background: color }}
    />
  );
}

/** Fades content up when scrolled into view; visible until JS runs and for anything already on screen. */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"static" | "hidden" | "shown">("static");
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already visible: leave it
    queueMicrotask(() => setState("hidden"));
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("shown");
          io.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const cls =
    state === "hidden"
      ? "translate-y-3 opacity-0"
      : state === "shown"
        ? "translate-y-0 opacity-100 transition duration-700 ease-out"
        : "";
  return (
    <div ref={ref} className={`reveal ${cls} ${className}`}>
      {children}
    </div>
  );
}
