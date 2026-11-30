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

/** USD millions -> "$3.3B", "$504M", "$12.5M", "$300K". */
export function money(musd: number): string {
  if (musd >= 1000) return `$${(musd / 1000).toFixed(1)}B`;
  if (musd >= 100) return `$${Math.round(musd)}M`;
  if (musd >= 1) return `$${musd.toFixed(1)}M`;
  if (musd > 0) return `$${Math.round(musd * 1000)}K`;
  return "$0";
}
