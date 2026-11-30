"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

/** Opens the print dialog once fonts are ready when the URL has ?print=1. */
export function AutoPrint() {
  const params = useSearchParams();
  const wanted = params.get("print") === "1";
  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) setTimeout(() => window.print(), 300);
    });
    return () => {
      cancelled = true;
    };
  }, [wanted]);
  return null;
}

const noop = () => () => {};
const today = () => new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

/** Today's date, filled in on the client so the page can stay prerendered. */
export function IssueDate() {
  const date = useSyncExternalStore(noop, today, () => "");
  return <>{date || "—"}</>;
}
