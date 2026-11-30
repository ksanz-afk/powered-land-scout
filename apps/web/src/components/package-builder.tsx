"use client";

import { useMemo, useState } from "react";

import { money } from "@/lib/format";
import type { PackageOption, ProposalPackage } from "@/lib/types";

const CATEGORY: Record<string, string> = {
  water: "Water",
  infrastructure: "Roads",
  education: "Schools",
  jobs: "Jobs",
  energy_costs: "Electricity costs",
  health: "Air and health",
  environment: "Environment",
  housing: "Housing",
  public_safety: "Public safety",
  other: "Other",
};
const label = (cat: string) => (cat.startsWith("concern:") ? `Concern: ${cat.slice(8)}` : CATEGORY[cat] ?? cat);

export function PackageBuilder({ pkg, horizonYears }: { pkg: ProposalPackage; horizonYears: number }) {
  const [selected, setSelected] = useState(() => new Set(pkg.options.filter((o) => o.selected).map((o) => o.commitment)));

  const stats = useMemo(() => {
    const chosen = pkg.options.filter((o) => selected.has(o.commitment));
    const upfront = chosen.reduce((s, o) => s + o.upfront_musd, 0);
    const annual = chosen.reduce((s, o) => s + o.annual_musd, 0);
    const cats = new Set(chosen.map((o) => o.category));
    const total = pkg.top_issues.reduce((s, i) => s + i.salience, 0);
    const covered = pkg.top_issues.filter((i) => cats.has(i.category));
    const fit = total ? Math.round((100 * covered.reduce((s, i) => s + i.salience, 0)) / total) : 0;
    const income = pkg.base.revenue_musd - pkg.base.operating_cost_musd - annual;
    const payback = income > 0 ? (pkg.base.capex_ex_community_musd + upfront) / income : null;
    const tenYear = upfront + annual * horizonYears;
    const share = pkg.base.revenue_musd ? (100 * tenYear) / (pkg.base.revenue_musd * horizonYears) : 0;
    return { upfront, annual, fit, covered: new Set(covered.map((i) => i.category)), payback, tenYear, share };
  }, [selected, pkg, horizonYears]);

  const groups = useMemo(() => {
    const map = new Map<string, PackageOption[]>();
    for (const o of pkg.options) map.set(o.category, [...(map.get(o.category) ?? []), o]);
    return [...map.entries()];
  }, [pkg.options]);

  const toggle = (c: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return next;
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6 rounded-[28px] bg-white p-7 shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5">
        {groups.map(([cat, options]) => (
          <fieldset key={cat}>
            <legend className="mb-2 text-sm font-medium text-muted-foreground">{label(cat)}</legend>
            <div className="space-y-2">
              {options.map((o) => {
                const on = selected.has(o.commitment);
                return (
                  <label
                    key={o.commitment}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl p-3 transition ${
                      on ? "bg-[var(--viz-community-track)]" : "bg-black/[0.03] hover:bg-black/[0.05]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggle(o.commitment)}
                      className="mt-1 size-4 accent-[var(--viz-community)]"
                    />
                    <span className="flex-1 text-[15px] leading-snug">{o.commitment}</span>
                    <span className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                      {o.upfront_musd ? money(o.upfront_musd) : ""}
                      {o.upfront_musd && o.annual_musd ? " + " : ""}
                      {o.annual_musd ? `${money(o.annual_musd)}/yr` : ""}
                      {!o.upfront_musd && !o.annual_musd ? (o.cost_note ?? "No added cost") : ""}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <div className="rounded-[28px] bg-white p-7 shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5">
          <p className="text-[15px] font-medium text-muted-foreground">Project Community Fit</p>
          <p className="mt-3 text-6xl font-semibold tracking-tight">{stats.fit}</p>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--viz-community-track)]">
            <div
              className="h-full rounded-full bg-[var(--viz-community)] transition-[width] duration-500 ease-out"
              style={{ width: `${stats.fit}%` }}
            />
          </div>
          <ul className="mt-5 space-y-2 text-sm">
            {pkg.top_issues.map((i) => {
              const ok = stats.covered.has(i.category);
              return (
                <li key={i.category} className="flex items-center justify-between gap-3">
                  <span className={ok ? "" : "text-muted-foreground"}>{i.issue}</span>
                  <span className={`text-xs font-medium ${ok ? "text-[var(--viz-community)]" : "text-muted-foreground"}`}>
                    {ok ? "Covered" : "Not covered"}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[28px] bg-black/5 ring-1 ring-black/5">
          {[
            { k: `${horizonYears}-year cost`, v: money(stats.tenYear) },
            { k: "Share of revenue", v: `${stats.share.toFixed(1)}%` },
            { k: "Simple payback", v: stats.payback ? `${stats.payback.toFixed(1)} yrs` : "—" },
            { k: "Ongoing per year", v: money(stats.annual) },
          ].map((s) => (
            <div key={s.k} className="bg-white p-5">
              <dt className="text-xs text-muted-foreground">{s.k}</dt>
              <dd className="mt-1 text-xl font-semibold tracking-tight">{s.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
