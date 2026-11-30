import Link from "next/link";

import { Panel } from "@/components/section";
import { StateMap } from "@/components/state-map";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { VerdictPill } from "@/components/verdict-card";
import { getAllCountySummaries } from "@/lib/county-summary";
import { POWER_RAMP as RAMP } from "@/lib/ramp";

export type Row = {
  fips: string;
  name: string;
  power_index: number;
  pop_density: number;
  metro: boolean;
  substations_345kv: number;
  substations_230kv: number;
  substations_115kv: number;
  max_kv: number;
};

export type StateScanData = { state: string; substations: number; counties: Row[] };

/** Statewide grid-access scan for one state: map, analyzed counties, and where to look next. */
export async function StateScan({ abbr, name, data }: { abbr: string; name: string; data: StateScanData }) {
  const rows = data.counties;
  const statewide = data;
  const analyzed = (await getAllCountySummaries()).filter((c) => c.county.state === abbr);
  const explorable = analyzed.map((c) => c.county.fips);
  const rank = (fips: string) => rows.find((r) => r.fips === fips)?.power_index;
  const next = rows.filter((r) => !r.metro && !explorable.includes(r.fips)).slice(0, 15);
  const metros = rows.filter((r) => r.metro).length;

  return (
    <div className="space-y-12">
      <header className="space-y-4">
        <p className="text-sm font-medium text-muted-foreground">Statewide scan</p>
        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.05]">Where is the powered land in {name}?</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Every county ranked on grid access: how many high-voltage substations it has. It&rsquo;s a first screen
          before looking at individual parcels. Darker counties have more.
        </p>
      </header>

      {rows.length === 0 ? (
        <Panel>
          <p className="text-[15px] text-muted-foreground">
            Statewide scan pending: substation data is being collected. Run <code>pipelines/sites/statewide.py</code>.
          </p>
        </Panel>
      ) : (
        <>
          <div className="grid gap-px overflow-hidden rounded-[28px] bg-black/5 ring-1 ring-black/5 sm:grid-cols-3">
            {[
              { k: "Counties screened", v: rows.length.toLocaleString() },
              { k: "Substations mapped", v: statewide.substations.toLocaleString() },
              { k: "Counties analyzed parcel by parcel", v: analyzed.length.toLocaleString() },
            ].map((s) => (
              <div key={s.k} className="bg-white p-6">
                <p className="text-sm text-muted-foreground">{s.k}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight">{s.v}</p>
              </div>
            ))}
          </div>
          <StateMap geojsonUrl={`/data/state_${data.state}_power.geojson`} explorable={explorable} />
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>Grid access</span>
            {RAMP.map(([v, c], i) => (
              <span key={v} className="inline-flex items-center gap-1.5">
                <span className="h-3 w-6 rounded-sm" style={{ background: c }} aria-hidden />
                {i === RAMP.length - 1 ? `${v}+` : `${v}-${RAMP[i + 1][0] - 1}`}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-6 rounded-sm ring-2 ring-[#1d1d1f] ring-inset" aria-hidden />
              Analyzed parcel by parcel
            </span>
          </div>
          <section className="space-y-4">
            <div>
              <h2 className="text-2xl font-semibold">Analyzed so far</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Counties we&rsquo;ve scored parcel by parcel. The Energy Score rates the best actual sites; grid access
                rates the county as a whole.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {analyzed.map((c) => (
                <Link
                  key={c.county.fips}
                  href={`/explore/${c.county.fips}`}
                  className="group rounded-[24px] bg-white p-6 shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5 transition hover:shadow-[0_8px_40px_rgba(0,0,0,0.08)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-lg font-semibold">{c.county.name}</p>
                    <VerdictPill verdict={c.verdict} />
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Energy Score</dt>
                      <dd className="mt-0.5 text-2xl font-semibold tabular-nums">{c.energy ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Grid access</dt>
                      <dd className="mt-0.5 text-2xl font-semibold tabular-nums">{rank(c.county.fips) ?? "—"}</dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-sm font-medium text-foreground/70 group-hover:text-foreground">Explore →</p>
                </Link>
              ))}
            </div>
          </section>
          <Panel
            title="Where to look next"
            subtitle={`Highest grid access among counties we haven't analyzed yet. ${metros} metro cores (over 1,000 people per square mile) are left out: few large open parcels.`}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>County</TableHead>
                  <TableHead className="text-right">Grid access</TableHead>
                  <TableHead className="text-right">345 kV+</TableHead>
                  <TableHead className="text-right">230 kV+</TableHead>
                  <TableHead className="text-right">People / sq mi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {next.map((r) => (
                  <TableRow key={r.fips}>
                    <TableCell>{r.name} County</TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">{r.power_index}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.substations_345kv}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.substations_230kv}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.pop_density.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
          <p className="text-xs text-muted-foreground">
            Grid access ranks counties from 0 to 100 (100 = the most high-voltage substations in {name}, weighted
            toward 345 kV and above), from OpenStreetMap substations (&copy; OpenStreetMap contributors, ODbL). Population
            density from Census 2024 estimates. OpenStreetMap coverage varies by area; this flags where to look, not
            available capacity.
          </p>
        </>
      )}
    </div>
  );
}
