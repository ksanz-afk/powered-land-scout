import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Reveal } from "@/components/motion";
import { ProjectPlan } from "@/components/project-plan";
import { PublicRecord } from "@/components/public-record";
import { ScoreTile } from "@/components/score-tile";
import { VerdictCard } from "@/components/verdict-card";
import { getCountySummary } from "@/lib/county-summary";
import { getCounties, getCounty } from "@/lib/data";

export async function generateStaticParams() {
  const counties = await getCounties();
  return counties.map((c) => ({ fips: c.fips }));
}

export async function generateMetadata(props: PageProps<"/derisk/[fips]">): Promise<Metadata> {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  return { title: county ? `Derisk: ${county.name}, ${county.state}` : "Derisk" };
}

export default async function DeriskPage(props: PageProps<"/derisk/[fips]">) {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  if (!county) notFound();
  const summary = await getCountySummary(county);

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <header className="space-y-3">
        <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
          ← Start over
        </Link>
        <p className="text-sm font-medium text-muted-foreground">Derisk a project</p>
        <h1 className="text-5xl font-semibold leading-tight">
          {county.name}, {county.state}
        </h1>
      </header>

      <VerdictCard verdict={summary.verdict} headline={summary.headline} reasons={summary.reasons} />

      <div className="grid gap-6 sm:grid-cols-2">
        <ScoreTile
          title="Energy Score"
          tone="energy"
          score={summary.energy}
          caption="Power and land across the county's best parcels."
          href={`/explore/${fips}/energy`}
        />
        <ScoreTile
          title="Community Sentiment"
          tone="community"
          score={summary.community}
          caption={summary.provisional ? "Provisional, from public reporting." : "How residents talk about data centers."}
          href={`/explore/${fips}/community`}
        />
      </div>

      <ProjectPlan county={county} />

      {county.context?.events?.length ? (
        <Reveal>
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">Latest public record</h2>
            <div className="rounded-[28px] bg-white p-7 ring-1 ring-black/5">
              <PublicRecord events={county.context.events.slice(-2)} />
            </div>
          </section>
        </Reveal>
      ) : null}

      <p className="text-sm text-muted-foreground">
        Want the detail?{" "}
        <Link href={`/explore/${fips}`} className="font-medium text-foreground underline underline-offset-4">
          Explore {county.name}
        </Link>{" "}
        or{" "}
        <Link href={`/compare?a=${fips}&b=${fips === "48221" ? "48441" : "48221"}`} className="font-medium text-foreground underline underline-offset-4">
          compare it with another county
        </Link>
        .
      </p>
    </div>
  );
}
