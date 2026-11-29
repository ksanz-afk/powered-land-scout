import type { Metadata } from "next";
import Link from "next/link";

import { Panel } from "@/components/section";
import { StateMap } from "@/components/state-map";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCounties } from "@/lib/data";
import statewide from "@/data/fixtures/state_48_power.json";
import { POWER_RAMP as RAMP } from "@/lib/ramp";

export const metadata: Metadata = { title: "Texas power scan" };

type Row = { fips: string; name: string; power_index: number; substations_345kv: number; substations_230kv: number; substations_115kv: number; max_kv: number };

export default async function TexasPage() {
  const rows = statewide.counties as Row[];
  const explorable = (await getCounties()).map((c) => c.fips);
  const strong = rows.filter((r) => r.power_index >= 60).length;

  return (
    <div className="space-y-12">
      <header className="space-y-4">
        <p className="text-sm font-medium text-muted-foreground">Statewide scan</p>
        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.05]">Where is the powered land in Texas?</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          All 254 counties screened for high-voltage substations, the first filter before any parcel work. Darker
          counties have more 345 kV and 230 kV substations.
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
              { k: "Substations analyzed", v: statewide.substations.toLocaleString() },
              { k: "Counties with strong power (60+)", v: strong.toLocaleString() },
            ].map((s) => (
              <div key={s.k} className="bg-white p-6">
                <p className="text-sm text-muted-foreground">{s.k}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight">{s.v}</p>
              </div>
            ))}
          </div>
          <StateMap geojsonUrl="/data/state_48_power.geojson" explorable={explorable} />
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>Power index</span>
            {RAMP.map(([v, c], i) => (
              <span key={v} className="inline-flex items-center gap-1.5">
                <span className="h-3 w-6 rounded-sm" style={{ background: c }} aria-hidden />
                {i === RAMP.length - 1 ? `${v}+` : `${v}-${RAMP[i + 1][0] - 1}`}
              </span>
            ))}
          </div>
          <Panel title="Top counties" subtitle="Highest power index. Explorable counties link to their full analysis.">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>County</TableHead>
                  <TableHead className="text-right">Power index</TableHead>
                  <TableHead className="text-right">345 kV+</TableHead>
                  <TableHead className="text-right">230 kV+</TableHead>
                  <TableHead className="text-right">115 kV+</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice(0, 15).map((r) => (
                  <TableRow key={r.fips}>
                    <TableCell>
                      {explorable.includes(r.fips) ? (
                        <Link href={`/explore/${r.fips}`} className="font-medium hover:underline">
                          {r.name} County →
                        </Link>
                      ) : (
                        `${r.name} County`
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">{r.power_index}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.substations_345kv}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.substations_230kv}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.substations_115kv}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
          <p className="text-xs text-muted-foreground">
            Screening index from OpenStreetMap substations (&copy; OpenStreetMap contributors, ODbL) and US Census
            county boundaries. Coverage in OpenStreetMap varies by area; this flags where to look, not available capacity.
          </p>
        </>
      )}
    </div>
  );
}
