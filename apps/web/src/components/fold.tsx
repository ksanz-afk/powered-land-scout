"use client";

import { useEffect, type ReactNode } from "react";

/** A "See details" section: closed by default, opens on click, and opens itself for printing. */
export function Fold({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <details className="group rounded-[28px] bg-white shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5 open:shadow-[0_8px_40px_rgba(0,0,0,0.07)]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-7 py-5 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-lg font-semibold">{title}</span>
          {hint ? <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span> : null}
        </span>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black/[0.04] transition group-open:rotate-45" aria-hidden>
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </span>
      </summary>
      <div className="space-y-6 px-7 pb-7">{children}</div>
    </details>
  );
}

/** Opens every <details> before printing so "Save as PDF" includes folded content. */
export function PrintOpensFolds() {
  useEffect(() => {
    const open = () => document.querySelectorAll("details").forEach((d) => d.setAttribute("open", ""));
    window.addEventListener("beforeprint", open);
    return () => window.removeEventListener("beforeprint", open);
  }, []);
  return null;
}
