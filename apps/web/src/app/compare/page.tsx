import type { Metadata } from "next";
import Link from "next/link";

import { PublicRecord } from "@/components/public-record";
import { QuadrantChart } from "@/components/quadrant-chart";
import { ScoreTile } from "@/components/score-tile";
import { Panel } from "@/components/section";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { VerdictCard, VerdictPill } from "@/components/verdict-card";
import { getAllCountySummaries } from "@/lib/county-summary";

export const metadata: Metadata = { title: "Compare counties" };

// The featured contrast: a county worth pursuing vs one to hold off on.
const PAIR = ["48441", "48221"];

export default async function ComparePage() {
  const all = await getAllCountySummaries();
  const pair = PAIR.map((f) => all.find((s) => s.county.fips === f)).filter((s) => s !== undefined);
  const plotted = all.filter((s) => s.energy !== null && s.community !== null);

  return (
    <div className="space-y-14">
      <header className="space-y-4">
        <p className="text-sm font-medium text-muted-foreground">Compare</p>
        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.05]">Worth pursuing, or not yet?</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Two Texas counties with strong power. One has a community a good project can win over; the other has already
          rejected a package like it.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-2">
        {pair.map((s) => (
          <div key={s.county.fips} className="space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-semibold">{s.county.name}</h2>
                <p className="text-muted-foreground">{s.county.state}</p>
              </div>
              <Link href={`/explore/${s.county.fips}`} className="text-sm text-muted-foreground hover:text-foreground">
                Explore →
              </Link>
            </div>
            <VerdictCard verdict={s.verdict} headline={s.headline} reasons={s.reasons} />
            <div className="grid gap-4 sm:grid-cols-2">
              <ScoreTile
                title="Energy Score"
                tone="energy"
                score={s.energy}
                caption={s.energy === null ? "Parcels not yet screened." : "Top three parcels."}
              />
              <ScoreTile
                title="Community Sentiment"
                tone="community"
                score={s.community}
                caption={s.provisional ? "Provisional, from public reporting." : "From reviewed public comments."}
              />
            </div>
            {s.topProposal ? (
              <Link
                href={`/proposals/${s.topProposal.id}`}
                className="block rounded-[28px] bg-white p-6 ring-1 ring-black/5 transition hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
              >
                <p className="text-sm text-muted-foreground">Best project · Fit {s.topProposal.community_fit}</p>
                <p className="mt-1 text-lg font-semibold">{s.topProposal.title}</p>
              </Link>
            ) : null}
            {s.county.context?.events?.length ? (
              <Panel title="Public record">
                <PublicRecord events={s.county.context.events} />
              </Panel>
            ) : null}
          </div>
        ))}
      </div>

      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-semibold">All counties</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Energy against community. Top-right is where to go first. Click a county to explore it.
          </p>
        </div>
        <Panel>
          <QuadrantChart
            points={plotted.map((s) => ({
              fips: s.county.fips,
              label: s.county.name.replace(" County", ""),
              energy: s.energy!,
              community: s.community!,
              verdict: s.verdict,
              provisional: s.provisional,
            }))}
          />
        </Panel>
        <Panel title="Table view">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>County</TableHead>
                <TableHead className="text-right">Energy</TableHead>
                <TableHead className="text-right">Community</TableHead>
                <TableHead className="text-right">Best fit</TableHead>
                <TableHead>Verdict</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {all.map((s) => (
                <TableRow key={s.county.fips}>
                  <TableCell>
                    <Link href={`/explore/${s.county.fips}`} className="font-medium hover:underline">
                      {s.county.name}, {s.county.state}
                    </Link>
                    {s.sample ? <span className="ml-2 text-xs text-muted-foreground">sample data</span> : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{s.energy ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.community ?? "—"}
                    {s.provisional ? "*" : ""}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{s.bestFit ?? "—"}</TableCell>
                  <TableCell>
                    <VerdictPill verdict={s.verdict} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="mt-3 text-xs text-muted-foreground">* Provisional, from public reporting.</p>
        </Panel>
      </section>
    </div>
  );
}
