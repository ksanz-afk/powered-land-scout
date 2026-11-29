"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Fold } from "@/components/fold";
import { PublicRecord } from "@/components/public-record";
import { ScoreTile } from "@/components/score-tile";
import { VerdictCard } from "@/components/verdict-card";
import type { CountyEvent } from "@/lib/types";
import type { Verdict } from "@/lib/verdict";

export type CompareItem = {
  fips: string;
  name: string;
  state: string;
  energy: number | null;
  community: number | null;
  provisional: boolean;
  sample: boolean;
  verdict: Verdict;
  headline: string;
  reasons: string[];
  topProposal: { id: string; title: string; fit: number } | null;
  events: CountyEvent[];
};

const PRESETS: { label: string; a: string; b: string }[] = [
  { label: "Taylor vs Hood", a: "48441", b: "48221" },
  { label: "Taylor vs Shelby", a: "48441", b: "47157" },
  { label: "Grant vs Loudoun", a: "53025", b: "51107" },
];

function Column({ item }: { item: CompareItem }) {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold">{item.name}</h2>
          <p className="text-muted-foreground">
            {item.state}
            {item.sample ? " · sample data" : ""}
          </p>
        </div>
        <Link href={`/explore/${item.fips}`} className="text-sm text-muted-foreground hover:text-foreground">
          Explore →
        </Link>
      </div>
      <VerdictCard verdict={item.verdict} headline={item.headline} reasons={item.reasons} />
      <div className="grid gap-4 sm:grid-cols-2">
        <ScoreTile
          title="Energy Score"
          tone="energy"
          score={item.energy}
          caption={item.energy === null ? "Parcels not yet screened." : "Top three parcels."}
        />
        <ScoreTile
          title="Community Sentiment"
          tone="community"
          score={item.community}
          caption={
            item.community === null
              ? "Not yet analyzed."
              : item.provisional
                ? "Provisional, from public reporting."
                : item.sample
                  ? "Sample estimate."
                  : "From reviewed public comments."
          }
        />
      </div>
      {item.topProposal ? (
        <Link
          href={`/proposals/${item.topProposal.id}`}
          className="block rounded-[28px] bg-white p-6 ring-1 ring-black/5 transition hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
        >
          <p className="text-sm text-muted-foreground">Best project · Fit {item.topProposal.fit}</p>
          <p className="mt-1 text-lg font-semibold">{item.topProposal.title}</p>
        </Link>
      ) : null}
      {item.events.length ? (
        <Fold title="Public record" hint={`${item.events.length} documented events`}>
          <PublicRecord events={item.events} />
        </Fold>
      ) : null}
    </div>
  );
}

export function CompareColumns({ items, defaultA, defaultB }: { items: CompareItem[]; defaultA: string; defaultB: string }) {
  const [a, setA] = useState(defaultA);
  const [b, setB] = useState(defaultB);
  const valid = (f: string | null) => (f && items.some((i) => i.fips === f) ? f : null);

  // Read a shared link (?a=&b=) once, then keep the URL in step with the selection.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const qa = valid(q.get("a"));
    const qb = valid(q.get("b"));
    queueMicrotask(() => {
      if (qa) setA(qa);
      if (qb) setB(qb);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("a", a);
    url.searchParams.set("b", b);
    window.history.replaceState(null, "", url);
  }, [a, b]);

  const left = items.find((i) => i.fips === a)!;
  const right = items.find((i) => i.fips === b)!;
  const select = (value: string, onChange: (v: string) => void, other: string, label: string) => (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 rounded-full border border-black/10 bg-white px-4 pr-10 text-[15px] font-medium shadow-sm outline-none focus:border-black/30"
      >
        {items.map((i) => (
          <option key={i.fips} value={i.fips} disabled={i.fips === other}>
            {i.name}, {i.state}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end gap-4 rounded-[28px] bg-white p-5 shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5">
        {select(a, setA, b, "Compare")}
        <button
          type="button"
          onClick={() => {
            setA(b);
            setB(a);
          }}
          className="mb-1 flex size-9 items-center justify-center rounded-full ring-1 ring-black/10 transition hover:bg-black/[0.04]"
          aria-label="Swap counties"
          title="Swap"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M7 7h12l-3-3M17 17H5l3 3" />
          </svg>
        </button>
        {select(b, setB, a, "with")}
        <div className="ml-auto flex flex-wrap gap-2">
          {PRESETS.filter((p) => valid(p.a) && valid(p.b)).map((p) => {
            const active = p.a === a && p.b === b;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setA(p.a);
                  setB(p.b);
                }}
                className={`rounded-full px-3.5 py-1.5 text-sm ${
                  active ? "bg-foreground text-background" : "ring-1 ring-black/10 hover:bg-black/[0.04]"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <Column key={left.fips} item={left} />
        <Column key={right.fips} item={right} />
      </div>
    </div>
  );
}
