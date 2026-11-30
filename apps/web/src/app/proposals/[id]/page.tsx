import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BarList } from "@/components/bar-list";
import { PrintButton } from "@/components/print-button";
import { SamplePill } from "@/components/sample-pill";
import { ScoreTile } from "@/components/score-tile";
import { Panel } from "@/components/section";
import { StatGrid } from "@/components/stat-grid";
import { TimelineChart } from "@/components/timeline-chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCounty, getIssues, getProposal, getProposals, getSentiment, getSite } from "@/lib/data";
import { money, pct, titleCase } from "@/lib/format";
import { communityScore } from "@/lib/scores";

export async function generateStaticParams() {
  const proposals = await getProposals();
  return proposals.map((p) => ({ id: p.id }));
}

export async function generateMetadata(props: PageProps<"/proposals/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const proposal = await getProposal(id);
  return { title: proposal?.title ?? "Project proposal" };
}

const clean = (text: string) => text.replace(/^Sample:\s*/, "");

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5 break-inside-avoid">
      <h2 className="flex items-baseline gap-3 text-2xl font-semibold">
        <span className="text-base font-medium text-muted-foreground">{String(n).padStart(2, "0")}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default async function ProposalPage(props: PageProps<"/proposals/[id]">) {
  const { id } = await props.params;
  const proposal = await getProposal(id);
  if (!proposal) notFound();
  const [site, issues] = await Promise.all([getSite(proposal.site_id), getIssues(proposal.issue_ids)]);
  const [county, sentiment] = site
    ? await Promise.all([getCounty(site.fips), getSentiment(site.fips)])
    : [undefined, undefined];
  const e = proposal.economics;
  const t = proposal.timeline;

  return (
    <article className="mx-auto max-w-5xl space-y-14">
      <header className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          {county ? (
            <Link
              href={`/explore/${county.fips}/community`}
              className="text-sm text-muted-foreground transition hover:text-foreground"
            >
              ← {county.name}, {county.state}
            </Link>
          ) : (
            <span />
          )}
          <PrintButton />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="font-medium uppercase tracking-wider">Project proposal</span>
          <span>·</span>
          <span>{titleCase(proposal.status)}</span>
          <SamplePill show={proposal.is_sample} />
        </div>
        <h1 className="text-5xl font-semibold leading-[1.08]">{clean(proposal.title)}</h1>
        <p className="max-w-3xl text-xl leading-relaxed text-foreground/75">{proposal.pitch}</p>
        <dl className="grid gap-x-8 gap-y-4 border-y border-black/10 py-6 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted-foreground">Location</dt>
            <dd className="mt-1 font-medium">
              {county ? `${county.name}, ${county.state}` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Site</dt>
            <dd className="mt-1 font-medium">
              {site ? (
                <Link href={`/sites/${site.id}`} className="hover:underline">
                  {site.name}
                </Link>
              ) : (
                "—"
              )}
              {site?.acres ? <span className="text-muted-foreground"> · {site.acres.toLocaleString()} acres</span> : null}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Capacity</dt>
            <dd className="mt-1 font-medium">
              {e.it_capacity_mw} MW <span className="text-muted-foreground">· Phase 1 {e.phase1_mw} MW</span>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">First power</dt>
            <dd className="mt-1 font-medium">
              Year {Math.ceil(t.first_power_month / 12)}{" "}
              <span className="text-muted-foreground">· full build year {Math.ceil(t.full_build_month / 12)}</span>
            </dd>
          </div>
        </dl>
      </header>

      <Section n={1} title="At a glance">
        <StatGrid
          stats={[
            { label: "Total investment", value: money(e.capex_musd.total), hint: "Building, power, land, community" },
            { label: "Annual revenue", value: money(e.annual_musd.revenue), hint: "Lease at full build" },
            {
              label: "Simple payback",
              value: e.payback_years ? `${e.payback_years} years` : "—",
              hint: "Investment ÷ annual operating income",
            },
            { label: "Local tax", value: `${money(e.annual_musd.local_tax)} / yr`, hint: "Before abatements" },
            {
              label: "Jobs",
              value: `${e.jobs.permanent} permanent`,
              hint: `~${e.jobs.construction_peak.toLocaleString()} construction workers at peak`,
            },
            {
              label: `Community investment, ${e.horizon_years} yr`,
              value: money(e.community_investment_musd),
              hint: `${e.community_share_of_revenue_pct}% of ${e.horizon_years}-year revenue`,
            },
          ]}
        />
        <div className="grid gap-6 lg:grid-cols-3">
          <ScoreTile
            title="Site Score"
            tone="energy"
            score={site?.score ?? null}
            caption={site ? `${site.substation_kv ?? "?"} kV substation ${site.nearest_substation_km ?? "?"} km away` : "—"}
            href={site ? `/sites/${site.id}` : undefined}
          />
          <ScoreTile
            title="Community Sentiment"
            tone="community"
            score={communityScore(sentiment)}
            caption="Where the county stands today."
            href={county ? `/explore/${county.fips}/community` : undefined}
          />
          <ScoreTile
            title="Community Fit"
            tone="community"
            score={proposal.community_fit}
            caption="Share of top resident issues this project answers."
          />
        </div>
      </Section>

      <Section n={2} title="Timeline">
        <Panel>
          <TimelineChart timeline={t} />
        </Panel>
      </Section>

      <Section n={3} title="Financials">
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Investment" subtitle={`${money(e.capex_musd.total)} total, by component`}>
            <BarList
              items={[
                { key: "building", label: "Building and fit-out", value: e.capex_musd.building / e.capex_musd.total, note: money(e.capex_musd.building) },
                { key: "power", label: "Substation and lines", value: e.capex_musd.power / e.capex_musd.total, note: money(e.capex_musd.power) },
                { key: "community", label: "Community commitments (one-time)", value: e.capex_musd.community / e.capex_musd.total, note: money(e.capex_musd.community) },
                { key: "land", label: "Land", value: e.capex_musd.land / e.capex_musd.total, note: money(e.capex_musd.land) },
              ]}
            />
          </Panel>
          <Panel title="Annual operations at full build" subtitle="USD per year">
            <Table>
              <TableBody>
                {[
                  ["Lease revenue", e.annual_musd.revenue, false],
                  ["Operating cost", -e.annual_musd.operating_cost, false],
                  ["Community commitments (ongoing)", -e.annual_musd.community, false],
                  ["Operating income", e.annual_musd.ebitda, true],
                ].map(([label, value, strong]) => (
                  <TableRow key={label as string}>
                    <TableCell className={strong ? "font-semibold" : ""}>{label as string}</TableCell>
                    <TableCell className={`text-right tabular-nums ${strong ? "font-semibold" : ""}`}>
                      {(value as number) < 0 ? `−${money(-(value as number))}` : money(value as number)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        </div>
      </Section>

      <Section n={4} title="Community benefits">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <Panel title="What it addresses" subtitle="Local issues, by how much residents raise them">
            <BarList
              items={issues.map((i) => ({
                key: i.id,
                label: clean(i.issue),
                value: i.salience,
                note: `${titleCase(i.category)} · ${pct(i.salience)}`,
              }))}
              empty="No linked issues."
            />
          </Panel>
          <Panel title="Commitments" subtitle="What the developer would put in writing, with estimated cost">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Commitment</TableHead>
                  <TableHead className="text-right">One-time</TableHead>
                  <TableHead className="text-right">Per year</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {e.commitment_costs.map((c) => (
                  <TableRow key={c.commitment}>
                    <TableCell className="whitespace-normal">{c.commitment}</TableCell>
                    <TableCell className="text-right tabular-nums">{c.upfront_musd ? money(c.upfront_musd) : "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{c.annual_musd ? money(c.annual_musd) : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        </div>
      </Section>

      <Section n={5} title="Why this site and these terms">
        <Panel>
          <ol className="space-y-4">
            {proposal.rationale.map((reason, i) => (
              <li key={reason} className="flex gap-4 text-[15px] leading-relaxed">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-sm font-medium text-muted-foreground">
                  {i + 1}
                </span>
                <span className="pt-0.5">{reason}</span>
              </li>
            ))}
          </ol>
        </Panel>
      </Section>

      <Section n={6} title="Risks and mitigations">
        <Panel>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-1/2">Risk</TableHead>
                <TableHead>Mitigation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {proposal.risks.map((r) => (
                <TableRow key={r.risk}>
                  <TableCell className="whitespace-normal align-top">{r.risk}</TableCell>
                  <TableCell className="whitespace-normal align-top text-foreground/80">{r.mitigation}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      </Section>

      <Section n={7} title="Assumptions">
        <div className="rounded-[28px] bg-black/[0.03] p-7 text-sm leading-relaxed text-foreground/75">
          <p className="font-medium text-foreground">{e.basis}</p>
          <ul className="mt-4 list-disc space-y-2 pl-5">
            {e.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <p className="mt-4">
            Generated by the project proposer from{" "}
            {proposal.is_sample ? "sample" : "real parcel and reviewed community"} data.
          </p>
        </div>
      </Section>
    </article>
  );
}
