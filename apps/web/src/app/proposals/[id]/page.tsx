import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BarList } from "@/components/bar-list";
import { Fold, PrintOpensFolds } from "@/components/fold";
import { CountUp, Reveal } from "@/components/motion";
import { PackageBuilder } from "@/components/package-builder";
import { SatelliteMap } from "@/components/satellite-map";
import { SitePlan } from "@/components/site-plan";
import { SamplePill } from "@/components/sample-pill";
import { ScoreTile } from "@/components/score-tile";
import { Panel } from "@/components/section";
import { StatGrid } from "@/components/stat-grid";
import { TimelineChart } from "@/components/timeline-chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCounty, getProposal, getProposals, getSentiment, getSignalsByCounty, getSite } from "@/lib/data";
import { miles, money, pct, titleCase } from "@/lib/format";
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

const ICONS: Record<string, string> = {
  glance: "M4 13h4v7H4zM10 8h4v12h-4zM16 4h4v16h-4z",
  site: "M12 2l8 4v12l-8 4-8-4V6zM4 6l8 4 8-4M12 10v12",
  voices: "M4 5h16v10H9l-5 4z",
  package: "M5 12l4 4 10-10",
  time: "M12 6v6l4 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
  money: "M12 3v18M16 7H10a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6H8",
  why: "M9 9a3 3 0 1 1 4 2.8c-.6.3-1 .9-1 1.6V15M12 18h.01",
  risk: "M12 3l10 18H2zM12 10v4M12 17h.01",
  notes: "M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4",
};

function Section({ n, icon, title, children }: { n: number; icon: string; title: string; children: React.ReactNode }) {
  return (
    <Reveal>
      <section className="space-y-5 break-inside-avoid">
        <h2 className="flex items-center gap-3 text-2xl font-semibold">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#e3edf9] to-[#d5f0e5]">
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="#1d1d1f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={ICONS[icon]} />
            </svg>
          </span>
          <span className="text-sm font-medium tabular-nums text-muted-foreground">{String(n).padStart(2, "0")}</span>
          {title}
        </h2>
        {children}
      </section>
    </Reveal>
  );
}

const TOPIC_WORDS: Record<string, RegExp> = {
  water: /water|drought|aquifer|lake|gallons|natural resource|\bwells?\b/i,
  jobs: /\bjobs?\b|employ|hir(e|ed|ing)|work(ers|force)?|train|apprentice|career/i,
  housing: /rent|housing|home prices|afford|mortgage/i,
  roads: /road|traffic|truck|highway/i,
  schools: /school|student|teacher/i,
  electricity: /electric|power bill|utility|rates|grid/i,
  noise: /noise|loud|\bhum\b/i,
  taxes: /tax/i,
  health: /pollut|\bair\b|breath|asthma|turbine|emission|smog|lung/i,
  energy_costs: /electric|energy|power|bill|utility|rates|grid/i,
  infrastructure: /road|traffic|truck|highway|grid/i,
};

export default async function ProposalPage(props: PageProps<"/proposals/[id]">) {
  const { id } = await props.params;
  const proposal = await getProposal(id);
  if (!proposal) notFound();
  const site = await getSite(proposal.site_id);
  const [county, sentiment] = site
    ? await Promise.all([getCounty(site.fips), getSentiment(site.fips)])
    : [undefined, undefined];
  const e = proposal.economics;
  const t = proposal.timeline;
  const signals = site ? (await getSignalsByCounty(site.fips)).filter((x) => !x.is_sample) : [];
  const selected = e.package.options.filter((o) => o.selected);
  let counter = 0;
  const next = () => ++counter;
  // Only pair a quote with a commitment when the quote's own words raise that topic;
  // the topic tag covers the whole comment, which the short excerpt may not show.
  const voices: { sig: (typeof signals)[number]; answer: string[]; line: string }[] = [];
  for (const sig of [...signals].sort((a, b) => Number(b.stance_on_dc === "oppose") - Number(a.stance_on_dc === "oppose"))) {
    const matches = selected.filter((o) => o.category === sig.topic).map((o) => o.commitment);
    const answer = matches.length ? matches : undefined;
    const words = TOPIC_WORDS[sig.topic];
    const line = sig.quotes_by_topic?.[sig.topic] ?? sig.quote ?? sig.excerpt;
    if (!answer || !words?.test(line) || voices.some((v) => v.sig.topic === sig.topic)) continue;
    voices.push({ sig, answer, line });
    if (voices.length === 2) break;
  }

  return (
    <article className="mx-auto max-w-5xl space-y-14">
      <header className="relative space-y-6 overflow-hidden rounded-[36px] bg-white px-6 py-8 shadow-[0_2px_30px_rgba(0,0,0,0.05)] ring-1 ring-black/5 sm:px-10 sm:py-10 print:rounded-none print:px-0 print:shadow-none print:ring-0">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-[radial-gradient(circle,rgba(42,120,214,0.18),transparent_65%)] print:hidden"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 left-1/3 size-[380px] rounded-full bg-[radial-gradient(circle,rgba(27,175,122,0.16),transparent_65%)] print:hidden"
        />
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
          <div className="flex items-center gap-2">
            <Link
              href={`/proposals/${proposal.id}/letter`}
              className="rounded-full px-4 py-1.5 text-sm font-medium ring-1 ring-black/10 transition hover:bg-black/[0.04]"
            >
              Draft letter to the county
            </Link>
            <a
              href={`/proposals/${proposal.id}/document?print=1`}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-foreground px-4 py-1.5 text-sm font-medium text-background transition hover:opacity-85"
            >
              Save as PDF
            </a>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="font-medium uppercase tracking-wider">Project proposal</span>
          <span>·</span>
          <span>{titleCase(proposal.status)}</span>
          <SamplePill show={proposal.is_sample} />
        </div>
        <h1 className="relative text-5xl font-semibold leading-[1.08]">{clean(proposal.title)}</h1>
        <p className="max-w-3xl text-xl leading-relaxed text-foreground/75">{proposal.pitch}</p>
        <dl className="relative grid gap-x-8 gap-y-4 border-t border-black/10 pt-6 text-sm sm:grid-cols-4">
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

      <PrintOpensFolds />
      <Reveal>
        <dl className="grid gap-px overflow-hidden rounded-[28px] bg-black/5 ring-1 ring-black/5 sm:grid-cols-3">
          {[
            { k: "Total investment", v: money(e.capex_musd.total), h: `${e.it_capacity_mw} MW campus` },
            { k: "Jobs", v: `${e.jobs.permanent} permanent`, h: `~${e.jobs.construction_peak.toLocaleString()} during construction` },
            { k: "Community package", v: money(e.community_investment_musd), h: `${e.community_share_of_revenue_pct}% of ${e.horizon_years}-year revenue` },
          ].map((x) => (
            <div key={x.k} className="bg-white p-6">
              <dt className="text-sm text-muted-foreground">{x.k}</dt>
              <dd className="mt-2 text-3xl font-semibold tracking-tight">{x.v}</dd>
              <dd className="mt-1 text-xs text-muted-foreground">{x.h}</dd>
            </div>
          ))}
        </dl>
      </Reveal>

      <Section n={next()} icon="site" title="The site">

        {site ? (
          <SatelliteMap
            parcel={{ lat: site.lat, lng: site.lng }}
            substation={
              site.substation_lat != null && site.substation_lng != null
                ? { lat: site.substation_lat, lng: site.substation_lng }
                : null
            }
            label={site.name}
          />
        ) : null}
      </Section>

      <Section n={next()} icon="voices" title="What residents want, and what we commit">
        {voices.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {voices.map(({ sig, answer, line }) => (
              <figure key={sig.id} className="flex flex-col rounded-[28px] bg-white p-7 shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5">
                <blockquote className="flex-1 text-xl leading-snug">&ldquo;{line}&rdquo;</blockquote>
                <figcaption className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="size-2 rounded-full"
                      style={{ background: sig.stance_on_dc === "oppose" ? "var(--viz-oppose)" : "var(--viz-community)" }}
                      aria-hidden
                    />
                    {sig.stance_on_dc === "oppose" ? "Opposed" : sig.stance_on_dc === "support" ? "Supportive" : "Neutral"}
                  </span>
                  <span>· {sig.source.split(" · ")[0]}</span>
                  {sig.source_url ? (
                    <a href={sig.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                      Original ↗
                    </a>
                  ) : null}
                </figcaption>
                {answer ? (
                  <p className="mt-4 rounded-2xl bg-[var(--viz-community-track)] px-4 py-3 text-sm">
                    <span className="font-medium">This project answers with:</span> {answer.join("; ")}
                  </p>
                ) : null}
              </figure>
            ))}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <Panel title="What it addresses" subtitle="Local issues, by how much residents raise them">
            <BarList
              items={e.package.top_issues
                .filter((i) => selected.some((o) => o.category === i.category))
                .map((i) => ({
                  key: i.category,
                  label: i.issue,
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

      <div className="space-y-4">
        <Fold title="Site plan" hint="Concept layout: phases, substation link, cooling, community features">

          <SitePlan
            mw={e.it_capacity_mw}
            phase1Mw={e.phase1_mw}
            substationKv={site?.substation_kv ?? null}
            substationKm={site?.nearest_substation_km ?? null}
            categories={selected.map((o) => o.category)}
            commitments={proposal.commitments}
            acres={site?.acres ?? null}
            firstPowerMonth={t.first_power_month}
            fullBuildMonth={t.full_build_month}
            permanentJobs={e.jobs.permanent}
            localTaxMusd={e.annual_musd.local_tax}
            waterHouseholds={e.local_equivalents.find((q) => q.label.includes("water"))?.value ?? null}
          />
                </Fold>
        <Fold title="Customize a package" hint="Toggle commitments and see fit, cost and payback change">
          <PackageBuilder pkg={e.package} horizonYears={e.horizon_years} />
        </Fold>
        <Fold title="Numbers at a glance" hint="Revenue, payback, local tax, what it means locally, scores">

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
        {e.local_equivalents.length > 0 ? (
          <div className="rounded-[28px] bg-gradient-to-br from-[#f4f8fd] to-[#f1faf5] p-7 ring-1 ring-black/5">
            <p className="text-sm font-medium text-muted-foreground">What it means locally</p>
            <div className={`mt-4 grid gap-6 ${e.local_equivalents.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
              {e.local_equivalents.map((q) => (
                <div key={q.label}>
                  <p className="text-4xl font-semibold tracking-tight">
                    <CountUp value={q.value} />
                  </p>
                  <p className="mt-1 text-[15px]">{q.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">From {q.from}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <div className="grid gap-6 lg:grid-cols-3">
          <ScoreTile
            title="Site Score"
            tone="energy"
            score={site?.score ?? null}
            caption={site ? `${site.substation_kv ?? "?"} kV substation ${miles(site.nearest_substation_km)} away` : "—"}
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
            title="Project Community Fit"
            tone="community"
            score={proposal.community_fit}
            caption="Share of top resident issues this project answers."
          />
        </div>
              </Fold>
        <Fold title="Timeline" hint={`First power around year ${Math.ceil(t.first_power_month / 12)}`}>

        <Panel>
          <TimelineChart timeline={t} />
        </Panel>
              </Fold>
        <Fold title="Financials" hint={`${money(e.capex_musd.total)} investment · ${money(e.annual_musd.revenue)} a year`}>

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
              </Fold>
        <Fold title="Why this site, risks and assumptions" hint="The reasoning, what could go wrong, and every assumption">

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
              </Fold>
      </div>
    </article>
  );
}
