export function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function titleCase(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

import type { Site } from "@/lib/types";

/** Water risk only when the water factor has real data. */
export function waterRiskLabel(site: Site): string {
  const known = site.score_breakdown?.water?.known;
  if (known === false) return "Not sourced";
  return titleCase(site.water_risk);
}
