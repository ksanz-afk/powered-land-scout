// County verdict: whether to pursue a project here now. Plain rules over the
// Energy Score, Community Sentiment, best Community Fit and the public record,
// so every verdict can be explained in a sentence.

import type { County } from "@/lib/types";

export type Verdict = "pursue" | "conditions" | "not_now";

export const VERDICT_LABEL: Record<Verdict, string> = {
  pursue: "Pursue",
  conditions: "Pursue with conditions",
  not_now: "Not now",
};

const FLAG_TEXT: Record<string, string> = {
  organized_opposition: "organized opposition",
  litigation: "active litigation",
  moratorium_votes: "moratorium votes",
  permits_denied: "permits denied",
};

export function countyVerdict({
  county,
  energy,
  community,
  bestFit,
}: {
  county: County;
  energy: number | null;
  community: number | null;
  bestFit: number | null;
}): { verdict: Verdict; headline: string; reasons: string[] } {
  const flags = county.context?.flags ?? [];
  const reasons: string[] = [];
  const flagList = flags.map((f) => FLAG_TEXT[f] ?? f).join(", ");

  if (flags.length >= 2 && (community === null || community < 45)) {
    reasons.push("Rebuild trust before proposing: a benefits package alone is unlikely to change minds.");
    reasons.push(`Public record shows ${flagList}.`);
    if (community !== null) reasons.push(`Community sentiment is ${community} of 100.`);
    reasons.push("Lead with enforceable commitments on what residents have fought over.");
    return { verdict: "not_now", headline: "Expect organized opposition", reasons };
  }
  if (energy !== null && energy < 60) {
    reasons.push(`Energy Score is ${energy}: power is the constraint here.`);
    return { verdict: "not_now", headline: "Not enough powered land", reasons };
  }
  if (community !== null && community < 40) {
    reasons.push(`Community sentiment is ${community} of 100, with opposition well ahead of support.`);
    reasons.push("Start with listening sessions and a written benefits agreement before site control.");
    return { verdict: "not_now", headline: "Opposition outweighs support today", reasons };
  }
  if (energy !== null) reasons.push(`Energy Score ${energy}: ${energy >= 75 ? "strong" : "workable"} powered land.`);
  if (community !== null) reasons.push(`Community sentiment ${community}: ${community >= 50 ? "balanced or supportive" : "leaning opposed"}.`);
  if (bestFit !== null) reasons.push(`Best project covers ${bestFit}% of what residents care about most.`);
  if (energy !== null && energy >= 70 && community !== null && community >= 50 && (bestFit ?? 0) >= 70) {
    return { verdict: "pursue", headline: "Strong site, and residents' top concerns can be met", reasons };
  }
  if (flags.length) reasons.push(`Watch the public record: ${flagList}.`);
  return { verdict: "conditions", headline: "Workable site; commitments need to match local concerns", reasons };
}
