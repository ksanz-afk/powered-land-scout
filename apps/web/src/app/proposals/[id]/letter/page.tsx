import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PrintButton } from "@/components/print-button";
import { getCounty, getProposal, getProposals, getSite } from "@/lib/data";
import { miles, money } from "@/lib/format";
import { governingBody, stateName } from "@/lib/places";

export async function generateStaticParams() {
  const proposals = await getProposals();
  return proposals.map((p) => ({ id: p.id }));
}

export async function generateMetadata(props: PageProps<"/proposals/[id]/letter">): Promise<Metadata> {
  const { id } = await props.params;
  const proposal = await getProposal(id);
  return { title: proposal ? `Letter: ${proposal.title}` : "Letter" };
}

const list = (items: string[]) =>
  items.length <= 2 ? items.join(" and ") : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export default async function LetterPage(props: PageProps<"/proposals/[id]/letter">) {
  const { id } = await props.params;
  const proposal = await getProposal(id);
  if (!proposal) notFound();
  const site = await getSite(proposal.site_id);
  const county = site ? await getCounty(site.fips) : undefined;
  if (!site || !county) notFound();
  const e = proposal.economics;
  const issues = e.package.top_issues.filter((i) => e.package.options.some((o) => o.selected && o.category === i.category));
  const firstPowerYear = Math.ceil(proposal.timeline.first_power_month / 12);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Link href={`/proposals/${proposal.id}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Back to proposal
        </Link>
        <PrintButton />
      </div>
      <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200 print:hidden">
        Draft generated from this proposal&rsquo;s data. Figures are planning estimates; review and edit before sending.
      </p>
      <article className="rounded-[28px] bg-white p-10 text-[16px] leading-relaxed shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5 print:p-0 print:shadow-none print:ring-0">
        <p className="text-muted-foreground">[Date]</p>
        <p className="mt-6">
          {governingBody(county.name, county.state)}
          <br />
          {county.name}, {stateName(county.state)}
        </p>
        <p className="mt-6 font-semibold">
          Re: Proposed data center campus at {site.name} ({site.acres?.toLocaleString()} acres)
        </p>
        <p className="mt-6">Dear Commissioners,</p>
        <p className="mt-4">
          We are writing to introduce a proposed {e.it_capacity_mw} MW data center campus at {site.name}, about{" "}
          {miles(site.nearest_substation_km)} from an existing {site.substation_kv} kV substation, and to ask for an
          early conversation with the Court and residents before any filing.
        </p>
        <p className="mt-4">
          We have listened to what {county.name} residents say matters most: {list(issues.map((i) => lower(i.issue)))}.
          The project is built around those concerns. In writing, we would commit to:
        </p>
        <ul className="mt-3 list-disc space-y-1.5 pl-6">
          {proposal.commitments.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p className="mt-4">
          By our planning estimates, the campus would represent about {money(e.capex_musd.total)} of investment,
          roughly {e.jobs.permanent} permanent jobs and {e.jobs.construction_peak.toLocaleString()} construction jobs at
          peak, and about {money(e.annual_musd.local_tax)} a year in local tax revenue before any abatement.
          {e.local_equivalents[0]
            ? ` That is comparable to ${e.local_equivalents[0].value.toLocaleString()} ${e.local_equivalents[0].label}.`
            : ""}{" "}
          The community commitments above total about {money(e.community_investment_musd)} over {e.horizon_years} years.
        </p>
        <p className="mt-4">
          If the project proceeds, first power would come around year {firstPowerYear}, after site control, community
          engagement and interconnection studies. We would welcome the chance to hold a listening session and to put
          these commitments into an enforceable agreement with the county.
        </p>
        <p className="mt-6">Respectfully,</p>
        <p className="mt-10 text-muted-foreground">[Name, title]</p>
        <p className="text-muted-foreground">[Organization]</p>
      </article>
    </div>
  );
}
