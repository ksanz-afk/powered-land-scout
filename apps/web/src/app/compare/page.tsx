import type { Metadata } from "next";
import Link from "next/link";

import { CompareColumns } from "@/components/compare-columns";
import { Fold } from "@/components/fold";
import { QuadrantChart } from "@/components/quadrant-chart";
import { Panel } from "@/components/section";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { VerdictPill } from "@/components/verdict-card";
import { getAllCountySummaries } from "@/lib/county-summary";

export const metadata: Metadata = { title: "Compare counties" };

// The featured contrast: a county worth pursuing vs one to hold off on.
const PAIR = ["48441", "48221"];

export default async function ComparePage() {
  const all = await getAllCountySummaries();
  const plotted = all.filter((s) => s.energy !== null && s.community !== null);

  return (
    <div className="space-y-14">
      <header className="space-y-4">
        <p className="text-sm font-medium text-muted-foreground">Compare</p>
        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.05]">Worth pursuing, or not yet?</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Pick any two counties. Start with Taylor and Hood: the same power, but one community a good project can win
          over, and one that has already rejected a package like it.
        </p>
      </header>

      <CompareColumns
        defaultA={PAIR[0]}
        defaultB={PAIR[1]}
        items={all.map((s) => ({
          fips: s.county.fips,
          name: s.county.name,
          state: s.county.state,
          energy: s.energy,
          community: s.community,
          provisional: s.provisional,
          sample: s.sample,
          verdict: s.verdict,
          headline: s.headline,
          reasons: s.reasons,
          topProposal: s.topProposal
            ? { id: s.topProposal.id, title: s.topProposal.title, fit: s.topProposal.community_fit }
            : null,
          events: s.county.context?.events ?? [],
        }))}
      />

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
        <Fold title="Table view" hint="Every county's scores and verdict">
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
        </Fold>
      </section>
    </div>
  );
}
