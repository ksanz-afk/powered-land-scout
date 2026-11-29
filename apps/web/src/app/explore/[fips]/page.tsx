import type { Metadata } from "next";
import Link from "next/link";

import { SampleBadge, ScoreBadge } from "@/components/score-badge";
import { ScoreTile } from "@/components/score-tile";
import { SitesMap } from "@/components/sites-map";
import { VerdictCard } from "@/components/verdict-card";
import { getCountySummary } from "@/lib/county-summary";
import { getCounty, getProposalsByCounty, getSentiment, getSitesByCounty } from "@/lib/data";
import { communityScore, energyScore } from "@/lib/scores";

export async function generateMetadata(props: PageProps<"/explore/[fips]">): Promise<Metadata> {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  return { title: county ? `${county.name}, ${county.state}` : "Explore" };
}

export default async function CountyOverviewPage(props: PageProps<"/explore/[fips]">) {
  const { fips } = await props.params;
  const [sites, sentiment, proposals] = await Promise.all([
    getSitesByCounty(fips),
    getSentiment(fips),
    getProposalsByCounty(fips),
  ]);
  const county = (await getCounty(fips))!;
  const summary = await getCountySummary(county);
  const energy = energyScore(sites);
  const community = communityScore(sentiment);

  return (
    <div className="space-y-8">
      <VerdictCard verdict={summary.verdict} headline={summary.headline} reasons={summary.reasons} />
      <div className="grid gap-6 md:grid-cols-2">
        <ScoreTile
          title="Energy Score"
          tone="energy"
          score={energy}
          caption="Power, land, fiber, water and zoning across the county's best parcels."
          href={`/explore/${fips}/energy`}
        />
        <ScoreTile
          title="Community Sentiment Score"
          tone="community"
          score={community}
          caption={
            summary.provisional
              ? "Provisional, from public reporting; pending reviewed comments. 50 is balanced."
              : "How residents talk about data centers. 50 is balanced."
          }
          href={`/explore/${fips}/community`}
        />
      </div>


      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 className="text-2xl font-semibold">Available parcels</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {sites.length} candidate {sites.length === 1 ? "parcel" : "parcels"} that pass the site filters
            </p>
          </div>
          <Link href={`/explore/${fips}/energy`} className="text-sm text-muted-foreground hover:text-foreground">
            Energy details →
          </Link>
        </div>
        {sites.length > 0 ? <SitesMap sites={sites} height={380} /> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          {sites.slice(0, 3).map((site) => (
            <Link
              key={site.id}
              href={`/sites/${site.id}`}
              className="flex items-center justify-between gap-4 rounded-3xl bg-white p-5 ring-1 ring-black/5 transition hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{site.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {site.acres ?? "?"} acres · {site.substation_kv ?? "?"} kV substation ·{" "}
                  {site.nearest_substation_km ?? "?"} km
                </p>
                <div className="mt-2">
                  <SampleBadge show={site.is_sample} />
                </div>
              </div>
              <ScoreBadge score={site.score} />
            </Link>
          ))}
        </div>
      </section>



      {proposals.length > 0 ? (
        <Link
          href={`/proposals/${[...proposals].sort((x, y) => y.community_fit - x.community_fit)[0].id}`}
          className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-white p-7 ring-1 ring-black/5 transition hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
        >
          <span>
            <span className="block text-sm text-muted-foreground">Best project</span>
            <span className="mt-1 block text-xl font-semibold">
              {[...proposals].sort((x, y) => y.community_fit - x.community_fit)[0].title}
            </span>
          </span>
          <span className="text-sm font-medium">View proposal →</span>
        </Link>
      ) : null}
    </div>
  );
}
