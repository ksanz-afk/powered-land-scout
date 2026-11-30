import { Panel } from "@/components/section";

const ITEMS = [
  {
    title: "Water",
    body: (
      <>
        The largest proposal was reported to need about <strong>95 million gallons</strong> to fill its cooling system,
        plus 150,000 gallons a day. A local water utility denied another project&rsquo;s water request.
      </>
    ),
    source: "Texas Tribune · Jun 2, 2026",
    url: "https://www.texastribune.org/2026/06/02/texas-data-centers-hood-county-local-control-rural-water-power/",
  },
  {
    title: "Noise",
    body: (
      <>
        Residents sued the operator of a <strong>bitcoin mine at the Wolf Hollow gas plant</strong> in 2024 over the
        constant roar of its cooling fans.
      </>
    ),
    source: "Earthjustice · Oct 2024",
    url: "https://earthjustice.org/press/2024/granbury-residents-sue-local-bitcoin-mine-over-health-threatening-noise-pollution",
  },
  {
    title: "Local control",
    body: (
      <>
        Commissioners now require <strong>water and power disclosures</strong> and cap buildings at 10% of a property,
        after two moratorium votes failed.
      </>
    ),
    source: "Texas Tribune · Jun 2, 2026",
    url: "https://www.texastribune.org/2026/06/02/texas-data-centers-hood-county-local-control-rural-water-power/",
  },
];

/** Sourced local context for Hood County's Community tab. */
export function HoodEvidence() {
  return (
    <Panel title="Water, noise and local control in Hood County">
      <p className="max-w-3xl leading-relaxed">
        Eight data centers covering more than 7,600 acres have been proposed here. Residents have packed county
        meetings, and the main concerns in coverage are water, noise and how much say the county has.
      </p>
      <div className="mt-5 grid gap-5 sm:grid-cols-3">
        {ITEMS.map((i) => (
          <div key={i.title} className="border-l-2 border-[var(--viz-community)] pl-4">
            <h3 className="font-semibold">{i.title}</h3>
            <p className="mt-1 leading-relaxed">{i.body}</p>
            <a
              className="mt-2 inline-block text-sm text-muted-foreground underline underline-offset-4"
              href={i.url}
              target="_blank"
              rel="noreferrer"
            >
              {i.source} ↗
            </a>
          </div>
        ))}
      </div>
    </Panel>
  );
}
