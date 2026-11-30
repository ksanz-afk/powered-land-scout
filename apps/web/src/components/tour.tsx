"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

const STEPS = [
  { path: "/", title: "Two ways in", body: "Find powered land from a state map, or derisk a project you already have in mind. We'll follow Taylor County, Texas." },
  { path: "/derisk/48441", title: "Will it fly?", body: "A verdict, two scores, what residents care about, and the project that would earn a yes, on one page." },
  { path: "/explore/48441", title: "A verdict and two scores", body: "Energy Score for the land and power, Community Sentiment for the people, and a plain-language verdict." },
  { path: "/explore/48441/energy", title: "Real parcels, real substations", body: "Eight parcels screened from 72,654 in the state's 2026 file, scored on substation distance, voltage, size and flood risk." },
  { path: "/explore/48441/community", title: "Real resident voices", body: "Reviewed comments from Abilene: split 50/50, with water and jobs on top." },
  { path: "/proposals/prop-48441-33606", title: "A costed project proposal", body: "The best parcel paired with what residents care about, with costs, timeline and risks. Try shaping the package." },
  { path: "/compare", title: "Worth pursuing, or not yet?", body: "Hood County has power as strong as Taylor's, but its record of opposition says: rebuild trust first." },
  { path: "/texas", title: "The whole state", body: "All 254 Texas counties screened for powered land: where to look next." },
];

export function Tour() {
  const pathname = usePathname();
  const params = useSearchParams();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const t = params.get("tour");
  const n = t === null ? null : Number(t);
  const key = `${pathname}?${t}`;
  const step =
    n !== null && Number.isInteger(n) && n >= 0 && n < STEPS.length && STEPS[n].path === pathname && dismissed !== key
      ? n
      : null;

  if (step === null) return null;
  const s = STEPS[step];
  const next = STEPS[step + 1];
  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-[24px] bg-foreground p-5 text-background shadow-[0_20px_60px_rgba(0,0,0,0.25)] print:hidden" role="dialog" aria-label="Guided tour">
      <div className="flex items-center justify-between text-xs opacity-70">
        <span>
          Tour · {step + 1} of {STEPS.length}
        </span>
        <button type="button" className="underline underline-offset-2" onClick={() => setDismissed(key)}>
          Exit
        </button>
      </div>
      <p className="mt-2 text-lg font-semibold">{s.title}</p>
      <p className="mt-1 text-sm opacity-80">{s.body}</p>
      <div className="mt-4 flex justify-end gap-2">
        {step > 0 ? (
          <Link href={`${STEPS[step - 1].path}?tour=${step - 1}`} className="rounded-full px-4 py-1.5 text-sm opacity-80 hover:opacity-100">
            Back
          </Link>
        ) : null}
        {next ? (
          <Link href={`${next.path}?tour=${step + 1}`} className="rounded-full bg-background px-4 py-1.5 text-sm font-medium text-foreground">
            Next
          </Link>
        ) : (
          <Link href="/" className="rounded-full bg-background px-4 py-1.5 text-sm font-medium text-foreground">
            Finish
          </Link>
        )}
      </div>
    </div>
  );
}
