"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

const STEPS = [
  { path: "/", title: "Start here", body: "Look for land by state, or pick a county if you already have a project in mind. We'll use Taylor County, Texas." },
  { path: "/derisk/48441", title: "Should you build here?", body: "The short answer for Taylor County: what residents care about most, and the project most likely to win their support." },
  { path: "/explore/48441", title: "Where the land is", body: "The county page maps the parcels worth a closer look. The Energy and Community tabs show how each score is built." },
  { path: "/explore/48441/energy", title: "How the land scores", body: "We started with all 72,654 parcels in the county's 2026 tax file and kept eight. Each is scored on substation distance and voltage, size, water, fiber, flood risk and grid queue." },
  { path: "/explore/48441/community", title: "What people are saying", body: "Ten comments from a local Abilene discussion: five for data centers, five against. Water and jobs come up most." },
  { path: "/proposals/prop-48441-33606", title: "A project built around it", body: "The top parcel, with commitments on water and jobs, plus costs, timeline and risks. Change the package, or save it as a PDF." },
  { path: "/compare", title: "Taylor vs. Hood", body: "Hood's power and land score even higher, but residents there have fought data centers at the county and in court. Hood comes back \"Not now.\"" },
  { path: "/texas", title: "Where to look next", body: "Every Texas county, ranked by grid access, with the ones worth analyzing next." },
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
