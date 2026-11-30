"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Option = { fips: string; name: string; state: string };

const card =
  "flex h-full flex-col rounded-[32px] bg-white p-8 text-left shadow-[0_2px_24px_rgba(0,0,0,0.06)] ring-1 ring-black/5";
const select =
  "h-12 rounded-full border border-black/10 bg-white px-5 pr-10 text-[16px] font-medium shadow-sm outline-none focus:border-black/30";

export function StartChoices({ counties }: { counties: Option[] }) {
  const router = useRouter();
  const [state, setState] = useState("TX");
  const [fips, setFips] = useState(counties.find((c) => c.fips === "48441")?.fips ?? counties[0]?.fips);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className={card}>
        <span className="flex size-11 items-center justify-center rounded-2xl bg-[#e3edf9]" aria-hidden>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="#1d1d1f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
          </svg>
        </span>
        <h2 className="mt-6 text-2xl font-semibold">Find powered land</h2>
        <p className="mt-2 flex-1 text-[15px] leading-relaxed text-muted-foreground">
          Start from a state, see where the high-voltage power is, and drill into counties and parcels.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <select value={state} onChange={(e) => setState(e.target.value)} className={select} aria-label="State">
            <option value="TX">Texas</option>
            <option value="TN">Tennessee</option>
            <option value="" disabled>
              More states coming
            </option>
          </select>
          <button
            type="button"
            onClick={() => router.push(state === "TN" ? "/tennessee" : "/texas")}
            className="h-12 rounded-full bg-foreground px-6 text-[15px] font-medium text-background transition hover:opacity-85"
          >
            Explore →
          </button>
        </div>
      </div>

      <div className={card}>
        <span className="flex size-11 items-center justify-center rounded-2xl bg-[#d5f0e5]" aria-hidden>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="#1d1d1f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </span>
        <h2 className="mt-6 text-2xl font-semibold">Derisk a project</h2>
        <p className="mt-2 flex-1 text-[15px] leading-relaxed text-muted-foreground">
          Already have a place in mind? See whether it will fly, what residents care about, and what would earn a yes.
        </p>
        <form
          className="mt-6 flex flex-wrap items-center gap-3 text-[16px]"
          onSubmit={(e) => {
            e.preventDefault();
            if (fips) router.push(`/derisk/${fips}`);
          }}
        >
          <span className="text-muted-foreground">I want to derisk a project in</span>
          <select value={fips} onChange={(e) => setFips(e.target.value)} className={select} aria-label="County">
            {counties.map((c) => (
              <option key={c.fips} value={c.fips}>
                {c.name}, {c.state}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-12 rounded-full bg-foreground px-6 text-[15px] font-medium text-background transition hover:opacity-85"
          >
            Go →
          </button>
        </form>
      </div>
    </div>
  );
}
