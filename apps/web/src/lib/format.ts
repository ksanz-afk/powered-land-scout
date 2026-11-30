export function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function titleCase(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

import type { Site } from "@/lib/types";

/** WRI Aqueduct baseline water stress bands (score 0-5). */
export function waterStressBand(score: number): string {
  if (score < 1) return "Low";
  if (score < 2) return "Low–medium";
  if (score < 3) return "Medium–high";
  if (score < 4) return "High";
  return "Extremely high";
}

/** Water risk only when the water factor has real data; Aqueduct band when the score is known. */
export function waterRiskLabel(site: Site): string {
  const water = site.score_breakdown?.water;
  if (water?.known === false) return "Not sourced";
  if (typeof water?.value === "number") return waterStressBand(water.value);
  return titleCase(site.water_risk);
}

/** Kilometers (as stored) -> "0.6 mi". */
export function miles(km: number | null | undefined): string {
  if (km === null || km === undefined) return "—";
  const mi = km * 0.621371;
  return `${mi < 10 ? mi.toFixed(1) : Math.round(mi).toLocaleString()} mi`;
}

/** USD millions -> "$3.3B", "$504M", "$12.5M", "$300K". */
export function money(musd: number): string {
  if (musd >= 1000) return `$${(musd / 1000).toFixed(1)}B`;
  if (musd >= 100) return `$${Math.round(musd)}M`;
  if (musd >= 1) return `$${musd.toFixed(1)}M`;
  if (musd > 0) return `$${Math.round(musd * 1000)}K`;
  return "$0";
}
