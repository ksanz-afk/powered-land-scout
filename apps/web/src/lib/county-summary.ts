import { getCounties, getProposalsByCounty, getSentiment, getSitesByCounty } from "@/lib/data";
import { communityScore, energyScore } from "@/lib/scores";
import type { County } from "@/lib/types";
import { countyVerdict } from "@/lib/verdict";

export type CountySummary = Awaited<ReturnType<typeof summarize>>;

async function summarize(county: County) {
  const [sites, sentiment, proposals] = await Promise.all([
    getSitesByCounty(county.fips),
    getSentiment(county.fips),
    getProposalsByCounty(county.fips),
  ]);
  const energy = energyScore(sites);
  const community = communityScore(sentiment);
  const bestFit = proposals.length ? Math.max(...proposals.map((p) => p.community_fit)) : null;
  const provisional = Boolean(sentiment?.basis?.toLowerCase().startsWith("provisional"));
  const sample = Boolean(sentiment?.is_sample) || sites.some((s) => s.is_sample);
  return {
    county,
    energy,
    community,
    bestFit,
    provisional,
    sample,
    topProposal: [...proposals].sort((a, b) => b.community_fit - a.community_fit)[0],
    ...countyVerdict({ county, energy, community, bestFit }),
  };
}

export async function getCountySummary(county: County) {
  return summarize(county);
}

export async function getAllCountySummaries() {
  const counties = await getCounties();
  return Promise.all(counties.map(summarize));
}
