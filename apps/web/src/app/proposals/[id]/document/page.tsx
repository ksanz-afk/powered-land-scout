import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AutoPrint, IssueDate } from "@/components/doc-print";
import { PrintButton } from "@/components/print-button";
import { SitePlan } from "@/components/site-plan";
import { getCounty, getProposal, getProposals, getSite } from "@/lib/data";
import { miles, money, titleCase, waterRiskLabel } from "@/lib/format";

export async function generateStaticParams() {
  const proposals = await getProposals();
  return proposals.map((p) => ({ id: p.id }));
}

export async function generateMetadata(props: PageProps<"/proposals/[id]/document">): Promise<Metadata> {
  const { id } = await props.params;
  const proposal = await getProposal(id);
  return { title: proposal ? `Proposal document: ${proposal.title}` : "Proposal document" };
}

const STATES: Record<string, string> = { TX: "Texas", VA: "Virginia", TN: "Tennessee", WA: "Washington" };
const GOVERNING_BODY: Record<string, string> = {
  TX: "Commissioners Court",
  VA: "Board of Supervisors",
  TN: "County Commission",
  WA: "Board of County Commissioners",
};

const usd = (musd: number) => (musd === 0 ? "—" : money(musd));

export default async function ProposalDocument(props: PageProps<"/proposals/[id]/document">) {
  const { id } = await props.params;
  const proposal = await getProposal(id);
  if (!proposal) notFound();
  const site = await getSite(proposal.site_id);
  const county = site ? await getCounty(site.fips) : undefined;
  if (!site || !county) notFound();

  const e = proposal.economics;
  const t = proposal.timeline;
  const docNo = `PLS-${site.fips}-${site.id.split("-").pop()!.toUpperCase()}-PP`;
  const stateName = STATES[county.state] ?? county.state;
  const body = `${county.name} ${GOVERNING_BODY[county.state] ?? "Board of Commissioners"}`;
  const selected = e.package.options.filter((o) => o.selected);
  const issueFor = (category: string) => e.package.top_issues.find((i) => i.category === category)?.issue;
  const oneTime = selected.reduce((sum, o) => sum + o.upfront_musd, 0);
  const annual = selected.reduce((sum, o) => sum + o.annual_musd, 0);
  const years = (m: number) => `Month ${m} (year ${+(m / 12).toFixed(1)})`;
  const b = site.score_breakdown ?? {};
  const verify = "To be verified";

  // Sample sites carry illustrative values, so no real record is cited for them.
  const src = (record: string) => (site.is_sample ? "Illustrative sample" : record);
  const waterValue = b.water?.known
    ? `${waterRiskLabel(site)} (baseline stress ${b.water.value} of 5)`
    : verify;
  const siteRows: [string, string, string][] = [
    [
      "Parcel",
      site.name,
      src(county.state === "TX" ? "County appraisal district (TxGIO)" : county.state === "TN" ? "City of Memphis tax parcels" : "County parcel records"),
    ],
    ["Site area", `${site.acres?.toLocaleString() ?? "—"} acres`, src("Parcel record")],
    ["Coordinates", `${site.lat.toFixed(5)}, ${site.lng.toFixed(5)}`, src("Parcel centroid")],
    ["Current land use", site.zoning ?? "—", src(county.state === "TX" ? "Appraisal land-use code" : "OpenStreetMap land use")],
    ["Land cover", b.land_suitability?.known ? titleCase(String(b.land_suitability.value)) : verify, src("Land-cover screen")],
    ["Flood hazard", b.hazard?.known ? `${titleCase(String(b.hazard.value))} (outside mapped floodplain)` : verify, src("FEMA NFHL")],
    [
      "Nearest substation",
      site.substation_kv ? `${site.substation_kv} kV, ${miles(site.nearest_substation_km)}` : verify,
      src("OpenStreetMap power data"),
    ],
    [
      "Grid queue congestion",
      b.grid_congestion?.known ? `${b.grid_congestion.value} GW of generation queued in ${county.name}` : verify,
      src(county.state === "TX" ? "ERCOT GIS Report, Oct 2026" : "Interconnection queue"),
    ],
    ["Fiber", site.fiber_km !== null && site.fiber_km !== undefined ? `${miles(site.fiber_km)} to fiber service` : verify, src("FCC National Broadband Map (fiber-served blocks)")],
    ["Water stress", waterValue, src("WRI Aqueduct 4.0")],
  ];

  const keyData: [string, string][] = [
    ["Location", `${county.name}, ${stateName}`],
    ["Parcel", `${site.name} · ${site.acres?.toLocaleString()} acres`],
    ["IT capacity", `${e.it_capacity_mw} MW (Phase 1: ${e.phase1_mw} MW)`],
    ["Interconnection", `${site.substation_kv} kV substation, ${miles(site.nearest_substation_km)}`],
    ["First power", years(t.first_power_month)],
    ["Full build", years(t.full_build_month)],
    ["Estimated investment", money(e.capex_musd.total)],
    ["Community commitments", `${money(e.community_investment_musd)} over ${e.horizon_years} years`],
  ];

  return (
    <div className="doc mx-auto max-w-[8.5in] space-y-6 print:max-w-none print:space-y-0">
      <style>{`
        @page { size: letter; margin: 0.7in 0.65in 0.75in;
          @top-left { content: "${proposal.title.replace(/"/g, "")}"; font: 500 8pt var(--font-sans), sans-serif; color: #555; }
          @top-right { content: "${docNo} · Rev A"; font: 500 8pt var(--font-geist-mono), monospace; color: #555; }
          @bottom-left { content: "Concept design. Not for construction."; font: 500 8pt var(--font-sans), sans-serif; color: #555; }
          @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 500 8pt var(--font-sans), sans-serif; color: #555; }
        }
        @page :first { @top-left { content: none; } @top-right { content: none; } }
      `}</style>
      <Suspense fallback={null}>
        <AutoPrint />
      </Suspense>

      <div className="flex items-center justify-between print:hidden">
        <Link href={`/proposals/${proposal.id}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Back to proposal
        </Link>
        <PrintButton />
      </div>

      {/* Cover */}
      <section className="doc-sheet flex min-h-[10in] flex-col print:min-h-[9.4in] print:break-after-page">
        <div className="flex items-start justify-between border-b-2 border-black pb-3">
          <div>
            <p className="text-[10pt] font-semibold uppercase tracking-[0.18em]">Project proposal</p>
            <p className="mt-0.5 text-[8.5pt] uppercase tracking-[0.14em] text-neutral-500">
              Concept design · Not for construction
            </p>
          </div>
          <p className="font-mono text-[9pt]">{docNo}</p>
        </div>

        <div className="mt-[1.4in]">
          <p className="text-[10pt] uppercase tracking-[0.14em] text-neutral-500">
            {e.it_capacity_mw} MW data center campus
          </p>
          <h1 className="mt-3 text-[28pt] font-semibold leading-[1.1] tracking-tight">{proposal.title}</h1>
          <p className="mt-4 text-[12pt] text-neutral-700">
            {site.name} · {county.name}, {stateName}
          </p>
        </div>

        <table className="doc-table mt-12">
          <tbody>
            {keyData.map(([k, v]) => (
              <tr key={k}>
                <th className="w-[38%]">{k}</th>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-auto grid grid-cols-2 gap-8 pt-10 text-[9pt]">
          <div>
            <p className="doc-label">Submitted to</p>
            <p className="mt-1 font-medium">{body}</p>
            <p>
              {county.name}, {stateName}
            </p>
          </div>
          <div>
            <p className="doc-label">Prepared by</p>
            <p className="mt-1 font-medium">Project developer (to be named)</p>
            <p>Prepared with Powered Land Scout</p>
          </div>
        </div>

        <table className="doc-table doc-grid mt-6 text-[8.5pt]">
          <thead>
            <tr>
              <th className="w-[10%]">Rev</th>
              <th className="w-[22%]">Date</th>
              <th>Description</th>
              <th className="w-[16%]">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>A</td>
              <td>
                <IssueDate />
              </td>
              <td>Issued for discussion with the county and residents</td>
              <td>Draft</td>
            </tr>
          </tbody>
        </table>
        {proposal.is_sample ? (
          <p className="mt-3 text-[8pt] text-neutral-500">Contains sample data for demonstration.</p>
        ) : null}
      </section>

      <section className="doc-sheet space-y-8">
        <DocSection n="1.0" title="Executive summary">
          <p>{proposal.pitch}</p>
          <table className="doc-table doc-grid mt-4">
            <thead>
              <tr>
                <th>Measure</th>
                <th className="text-right">Phase 1</th>
                <th className="text-right">Full campus</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>IT capacity</td>
                <td className="num">{e.phase1_mw} MW</td>
                <td className="num">{e.it_capacity_mw} MW</td>
              </tr>
              <tr>
                <td>Online</td>
                <td className="num">Month {t.first_power_month}</td>
                <td className="num">Month {t.full_build_month}</td>
              </tr>
              <tr>
                <td>Permanent jobs</td>
                <td className="num">{Math.round((e.jobs.permanent * e.phase1_mw) / e.it_capacity_mw)}</td>
                <td className="num">{e.jobs.permanent}</td>
              </tr>
              <tr>
                <td>Local tax per year, before abatements</td>
                <td className="num">{money((e.annual_musd.local_tax * e.phase1_mw) / e.it_capacity_mw)}</td>
                <td className="num">{money(e.annual_musd.local_tax)}</td>
              </tr>
            </tbody>
          </table>
          <p className="doc-note">Phase 1 jobs and tax are scaled from full-campus figures by capacity.</p>
        </DocSection>

        <DocSection n="2.0" title="Site description">
          <table className="doc-table doc-grid">
            <thead>
              <tr>
                <th className="w-[26%]">Item</th>
                <th>Value</th>
                <th className="w-[32%]">Source</th>
              </tr>
            </thead>
            <tbody>
              {siteRows.map(([k, v, src]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td className={v === verify ? "italic text-neutral-500" : undefined}>{v}</td>
                  <td className="text-neutral-600">{src}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {site.is_sample ? (
            <p className="doc-note">
              Site values are illustrative sample data. Confirm against county, FEMA and utility records before use.
            </p>
          ) : null}
        </DocSection>
      </section>

      {/* Drawing sheet */}
      <section className="doc-sheet print:break-before-page">
        <DocSection n="3.0" title="Concept site plan">
          <div className="border-2 border-black">
            <div className="p-4">
              <SitePlan
                variant="drawing"
                mw={e.it_capacity_mw}
                phase1Mw={e.phase1_mw}
                substationKv={site.substation_kv ?? null}
                substationKm={site.nearest_substation_km ?? null}
                categories={selected.map((o) => o.category)}
                commitments={proposal.commitments}
                acres={site.acres ?? null}
                waterHouseholds={e.local_equivalents.find((q) => q.label.includes("water"))?.value ?? null}
              />
            </div>
            <div className="grid grid-cols-[1.4fr_1fr] border-t-2 border-black text-[8.5pt]">
              <div className="border-r border-black p-3">
                <p className="doc-label">General notes</p>
                <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                  <li>Concept layout for discussion. Building count reflects phasing, about {Math.round(e.it_capacity_mw / Math.min(6, Math.max(2, Math.round(e.it_capacity_mw / 50))))} MW per building.</li>
                  <li>Interconnection route and switchyard location subject to utility study.</li>
                  {proposal.commitments.slice(0, 3).map((c) => (
                    <li key={c}>{c}.</li>
                  ))}
                </ol>
              </div>
              <dl className="grid grid-cols-3 [&>*:last-child]:border-b-0">
                <TitleCell label="Project" value={proposal.title} wide />
                <TitleCell label="Drawing" value="Concept site plan" wide />
                <TitleCell label="Sheet" value="C-101" />
                <TitleCell label="Scale" value="NTS" />
                <TitleCell label="Rev" value="A" last />
                <TitleCell label="Document" value={docNo} mono wide />
              </dl>
            </div>
          </div>
        </DocSection>
      </section>

      <section className="doc-sheet space-y-8 print:break-before-page">
        <DocSection n="4.0" title="Community commitments">
          <table className="doc-table doc-grid">
            <thead>
              <tr>
                <th className="w-[6%]">No.</th>
                <th>Commitment</th>
                <th className="w-[24%]">Addresses</th>
                <th className="w-[12%] text-right">One-time</th>
                <th className="w-[12%] text-right">Per year</th>
              </tr>
            </thead>
            <tbody>
              {selected.map((o, i) => (
                <tr key={o.commitment}>
                  <td>C-{i + 1}</td>
                  <td>{o.commitment}</td>
                  <td className="text-neutral-600">{issueFor(o.category) ?? titleCase(o.category)}</td>
                  <td className="num">{usd(o.upfront_musd)}</td>
                  <td className="num">{usd(o.annual_musd)}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td />
                <td>Total</td>
                <td />
                <td className="num">{usd(oneTime)}</td>
                <td className="num">{usd(annual)}</td>
              </tr>
            </tbody>
          </table>
          <p className="doc-note">
            {money(e.community_investment_musd)} over {e.horizon_years} years, {e.community_share_of_revenue_pct}% of
            projected revenue. Planning estimates per commitment.
          </p>
        </DocSection>

        <DocSection n="5.0" title="Project schedule">
          <table className="doc-table doc-grid">
            <thead>
              <tr>
                <th className="w-[34%]">Activity</th>
                <th className="w-[10%] text-right">Start</th>
                <th className="w-[10%] text-right">Finish</th>
                <th>
                  <span className="flex justify-between font-normal text-neutral-500">
                    <span>M0</span>
                    <span>M{t.full_build_month}</span>
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {t.phases.map((ph) => (
                <tr key={ph.phase}>
                  <td>{ph.phase}</td>
                  <td className="num">M{ph.start_month}</td>
                  <td className="num">M{ph.end_month}</td>
                  <td>
                    <div className="relative h-2.5 bg-neutral-100">
                      <div
                        className="absolute inset-y-0 bg-neutral-800"
                        style={{
                          left: `${(ph.start_month / t.full_build_month) * 100}%`,
                          width: `${((ph.end_month - ph.start_month) / t.full_build_month) * 100}%`,
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="doc-note">
            Milestones: first power at month {t.first_power_month}; full build at month {t.full_build_month}. Months
            from site control.
          </p>
        </DocSection>
      </section>

      <section className="doc-sheet space-y-8">
        <DocSection n="6.0" title="Cost estimate">
          <p className="doc-note mt-0">Order-of-magnitude, concept-level estimate. {e.basis}</p>
          <div className="mt-3 grid gap-6 sm:grid-cols-2 print:grid-cols-2">
            <table className="doc-table doc-grid">
              <thead>
                <tr>
                  <th>Capital cost</th>
                  <th className="text-right">USD</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Building and fit-out</td>
                  <td className="num">{money(e.capex_musd.building)}</td>
                </tr>
                <tr>
                  <td>Power infrastructure</td>
                  <td className="num">{money(e.capex_musd.power)}</td>
                </tr>
                <tr>
                  <td>Land</td>
                  <td className="num">{money(e.capex_musd.land)}</td>
                </tr>
                <tr>
                  <td>Community commitments (one-time)</td>
                  <td className="num">{money(e.capex_musd.community)}</td>
                </tr>
                <tr className="font-semibold">
                  <td>Total</td>
                  <td className="num">{money(e.capex_musd.total)}</td>
                </tr>
              </tbody>
            </table>
            <table className="doc-table doc-grid">
              <thead>
                <tr>
                  <th>Annual, at full build</th>
                  <th className="text-right">USD</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Lease revenue</td>
                  <td className="num">{money(e.annual_musd.revenue)}</td>
                </tr>
                <tr>
                  <td>Operating cost</td>
                  <td className="num">{money(e.annual_musd.operating_cost)}</td>
                </tr>
                <tr>
                  <td>Community commitments</td>
                  <td className="num">{money(e.annual_musd.community)}</td>
                </tr>
                <tr>
                  <td>Local tax, before abatements</td>
                  <td className="num">{money(e.annual_musd.local_tax)}</td>
                </tr>
                <tr className="font-semibold">
                  <td>Simple payback</td>
                  <td className="num">{e.payback_years} years</td>
                </tr>
              </tbody>
            </table>
          </div>
        </DocSection>

        <DocSection n="7.0" title="Local economic impact">
          <table className="doc-table doc-grid">
            <tbody>
              <tr>
                <td className="w-[50%]">Construction jobs at peak</td>
                <td className="num">{e.jobs.construction_peak.toLocaleString()}</td>
              </tr>
              <tr>
                <td>Permanent jobs</td>
                <td className="num">{e.jobs.permanent}</td>
              </tr>
              {e.local_equivalents.map((q) => (
                <tr key={q.label}>
                  <td>
                    {titleCase(q.label.split(" ")[0])} {q.label.split(" ").slice(1).join(" ")}
                    <span className="text-neutral-500"> ({q.from})</span>
                  </td>
                  <td className="num">{q.value.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DocSection>
      </section>

      <section className="doc-sheet space-y-8">
        <DocSection n="8.0" title="Risk register">
          <table className="doc-table doc-grid">
            <thead>
              <tr>
                <th className="w-[8%]">ID</th>
                <th className="w-[44%]">Risk</th>
                <th>Mitigation</th>
              </tr>
            </thead>
            <tbody>
              {proposal.risks.map((r, i) => (
                <tr key={r.risk}>
                  <td>R-{i + 1}</td>
                  <td>{r.risk}</td>
                  <td>{/[.!?]$/.test(r.mitigation) ? r.mitigation : `${r.mitigation}.`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DocSection>

        <DocSection n="9.0" title="Basis of estimate">
          <ol className="list-decimal space-y-1 pl-5">
            {e.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ol>
        </DocSection>

        <DocSection n="10.0" title="Qualifications and exclusions">
          <ol className="list-decimal space-y-1 pl-5">
            <li>This is a concept-level planning document, not an offer, bid or binding commitment.</li>
            <li>Costs exclude servers and IT equipment, electricity (passed through to the tenant), financing and tax abatements.</li>
            <li>Capacity, schedule and costs are subject to utility interconnection studies, geotechnical, environmental and title review.</li>
            <li>Items marked &ldquo;To be verified&rdquo; in Section 2.0 have not been confirmed and are scored as neutral.</li>
          </ol>
        </DocSection>
      </section>
    </div>
  );
}

function DocSection({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="break-inside-auto">
      <h2 className="mb-3 flex gap-4 border-b border-black pb-1.5 text-[10.5pt] font-semibold uppercase tracking-[0.12em]">
        <span className="font-mono tracking-normal">{n}</span>
        {title}
      </h2>
      <div className="space-y-2 text-[9.5pt] leading-relaxed">{children}</div>
    </section>
  );
}

function TitleCell({
  label,
  value,
  wide,
  mono,
  last,
}: {
  label: string;
  value: string;
  wide?: boolean;
  mono?: boolean;
  last?: boolean;
}) {
  return (
    <div className={`border-b border-black px-2.5 py-1.5 ${wide ? "col-span-3" : last ? "" : "border-r"}`}>
      <dt className="text-[6.5pt] uppercase tracking-[0.12em] text-neutral-500">{label}</dt>
      <dd className={`text-[8.5pt] font-medium leading-tight ${mono ? "font-mono" : ""}`}>{value}</dd>
    </div>
  );
}
