import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Reveal } from "@/components/motion";
import { PublicRecord } from "@/components/public-record";
import { ScoreTile } from "@/components/score-tile";
import { VerdictCard } from "@/components/verdict-card";
import { getCountySummary } from "@/lib/county-summary";
import { getCounties, getCounty, getIssuesByCounty, getSite } from "@/lib/data";
import { money, pct } from "@/lib/format";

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
  const [summary, issues] = await Promise.all([getCountySummary(county), getIssuesByCounty(fips)]);
  const top = summary.topProposal;
  const site = top ? await getSite(top.site_id) : undefined;
  const clean = (t: string) => t.replace(/^Sample:\s*/, "");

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

      {issues.length > 0 ? (
        <Reveal>
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">What residents care about most</h2>
            <ol className="grid gap-3 sm:grid-cols-3">
              {issues.slice(0, 3).map((i, n) => (
                <li key={i.id} className="rounded-[24px] bg-white p-5 ring-1 ring-black/5">
                  <p className="text-sm text-muted-foreground">#{n + 1}</p>
                  <p className="mt-1 text-lg font-semibold leading-snug">{clean(i.issue)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Comes up in {pct(i.salience)} of signals</p>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>
      ) : null}

      {top ? (
        <Reveal>
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">What would earn a yes</h2>
            <div className="rounded-[32px] bg-white p-8 shadow-[0_2px_24px_rgba(0,0,0,0.06)] ring-1 ring-black/5">
              <p className="text-sm text-muted-foreground">
                {site?.name} · {site?.acres?.toLocaleString()} acres · covers {top.community_fit}% of top concerns
              </p>
              <p className="mt-2 text-2xl font-semibold leading-snug">{top.title}</p>
              <ul className="mt-5 space-y-2 text-[15px]">
                {top.commitments.slice(0, 3).map((c) => (
                  <li key={c} className="flex gap-2">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--viz-community)]" aria-hidden />
                    {c}
                  </li>
                ))}
              </ul>
              <dl className="mt-6 grid gap-4 border-t border-black/5 pt-5 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground">Investment</dt>
                  <dd className="mt-1 text-xl font-semibold">{money(top.economics.capex_musd.total)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Community package</dt>
                  <dd className="mt-1 text-xl font-semibold">{money(top.economics.community_investment_musd)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Share of revenue</dt>
                  <dd className="mt-1 text-xl font-semibold">{top.economics.community_share_of_revenue_pct}%</dd>
                </div>
              </dl>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={`/proposals/${top.id}`} className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background hover:opacity-85">
                  View full proposal
                </Link>
                <Link href={`/proposals/${top.id}/letter`} className="rounded-full px-5 py-2 text-sm font-medium ring-1 ring-black/10 hover:bg-black/[0.04]">
                  Draft letter to the county
                </Link>
              </div>
              {summary.verdict === "not_now" ? (
                <p className="mt-5 rounded-2xl bg-[#fbe7e7] px-4 py-3 text-sm text-[#7a2020]">
                  Even a strong package may not be enough here. The verdict above says to rebuild trust first.
                </p>
              ) : null}
            </div>
          </section>
        </Reveal>
      ) : null}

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
