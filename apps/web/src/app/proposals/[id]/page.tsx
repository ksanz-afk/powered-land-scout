import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Reveal } from "@/components/motion";
import { SatelliteMap } from "@/components/satellite-map";
import { PrintButton } from "@/components/print-button";
import { SamplePill } from "@/components/sample-pill";
import { getCounty, getProposal, getProposals, getSignalsByCounty, getSite } from "@/lib/data";
import { money, titleCase } from "@/lib/format";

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

export default async function ProposalPage(props: PageProps<"/proposals/[id]">) {
  const { id } = await props.params;
  const proposal = await getProposal(id);
  if (!proposal) notFound();
  const site = await getSite(proposal.site_id);
  const county = site ? await getCounty(site.fips) : undefined;
  const e = proposal.economics;
  const t = proposal.timeline;
  const signals = site ? (await getSignalsByCounty(site.fips)).filter((x) => !x.is_sample) : [];
  const selected = e.package.options.filter((o) => o.selected);
  const voices = signals
    .map((sig) => ({ sig, answer: selected.find((o) => o.category === sig.topic)?.commitment }))
    .sort((a, b) => Number(!!b.answer) - Number(!!a.answer) || Number(b.sig.stance_on_dc === "oppose") - Number(a.sig.stance_on_dc === "oppose"))
    .slice(0, 2);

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
            <PrintButton />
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

      <Reveal>
        <dl className="grid gap-px overflow-hidden rounded-[28px] bg-black/5 ring-1 ring-black/5 sm:grid-cols-4">
          {[
            { k: "Investment", v: money(e.capex_musd.total) },
            { k: "Permanent jobs", v: `${e.jobs.permanent}` },
            { k: "Community package", v: money(e.community_investment_musd) },
            { k: "First power", v: `Year ${Math.ceil(t.first_power_month / 12)}` },
          ].map((x) => (
            <div key={x.k} className="bg-white p-6">
              <dt className="text-sm text-muted-foreground">{x.k}</dt>
              <dd className="mt-2 text-3xl font-semibold tracking-tight">{x.v}</dd>
            </div>
          ))}
        </dl>
      </Reveal>

      {site ? (
        <Reveal>
          <SatelliteMap
            parcel={{ lat: site.lat, lng: site.lng }}
            substation={
              site.substation_lat != null && site.substation_lng != null
                ? { lat: site.substation_lat, lng: site.substation_lng }
                : null
            }
            label={site.name}
            height={380}
          />
        </Reveal>
      ) : null}

      <Reveal>
        <section className="space-y-5">
          <h2 className="text-2xl font-semibold">What residents want, and what we commit</h2>
          {voices.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {voices.map(({ sig, answer }) => (
                <figure key={sig.id} className="rounded-[28px] bg-white p-6 ring-1 ring-black/5">
                  <blockquote className="text-lg leading-snug">&ldquo;{sig.excerpt}&rdquo;</blockquote>
                  {answer ? (
                    <figcaption className="mt-3 text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">We commit to:</span> {answer}
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          ) : null}
          <ul className="divide-y divide-black/5 rounded-[28px] bg-white px-6 ring-1 ring-black/5">
            {e.commitment_costs.map((c) => (
              <li key={c.commitment} className="flex items-center justify-between gap-4 py-4 text-[15px]">
                <span>{c.commitment}</span>
                <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                  {[c.upfront_musd ? money(c.upfront_musd) : null, c.annual_musd ? `${money(c.annual_musd)}/yr` : null]
                    .filter(Boolean)
                    .join(" + ") || "No added cost"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      <p className="text-sm text-muted-foreground">
        Figures are planning estimates, not quotes. First power around year {Math.ceil(t.first_power_month / 12)}, full build
        around year {Math.ceil(t.full_build_month / 12)}.
      </p>
    </article>
  );
}
