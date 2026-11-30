import { Panel } from "@/components/section";

const SELC = "https://www.selc.org/news/inside-memphis-fight-against-xai/";
const ITEMS = [
  {
    title: "Air",
    body: (
      <>
        Aerial imaging showed <strong>35 gas turbines</strong> at Colossus in April 2025; the county later permitted 15.
      </>
    ),
  },
  {
    title: "Courts",
    body: (
      <>
        In April 2026 the <strong>NAACP sued xAI under the Clean Air Act</strong> over the turbines.
      </>
    ),
  },
  {
    title: "Next door",
    body: (
      <>
        Mississippi approved <strong>41 turbines</strong> at xAI&rsquo;s second site in Southaven, just across the state
        line, in March 2026.
      </>
    ),
  },
];

/** Sourced local context for Shelby County's Community tab. */
export function ShelbyEvidence() {
  return (
    <Panel title="Air, power and the courts in Memphis">
      <p className="max-w-3xl leading-relaxed">
        xAI&rsquo;s Colossus supercomputer in South Memphis ran on-site gas turbines before it had a permit. Neighbors
        and advocates have pushed back at hearings, in protests and in court.
      </p>
      <div className="mt-5 grid gap-5 sm:grid-cols-3">
        {ITEMS.map((i) => (
          <div key={i.title} className="border-l-2 border-[var(--viz-community)] pl-4">
            <h3 className="font-semibold">{i.title}</h3>
            <p className="mt-1 leading-relaxed">{i.body}</p>
            <a className="mt-2 inline-block text-sm text-muted-foreground underline underline-offset-4" href={SELC} target="_blank" rel="noreferrer">
              SELC · May 2026 ↗
            </a>
          </div>
        ))}
      </div>
    </Panel>
  );
}
