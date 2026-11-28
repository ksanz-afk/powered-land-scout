import type { ProposalTimeline } from "@/lib/types";

/** Gantt-style phases on a year axis. Single hue; the first-power line is labelled. */
export function TimelineChart({ timeline }: { timeline: ProposalTimeline }) {
  const years = Math.ceil(timeline.full_build_month / 12);
  const span = years * 12;
  const pct = (m: number) => `${(m / span) * 100}%`;

  return (
    <div className="space-y-4">
      <div className="relative">
        <div className="grid text-xs text-muted-foreground" style={{ gridTemplateColumns: `repeat(${years}, 1fr)` }}>
          {Array.from({ length: years }).map((_, i) => (
            <span key={i} className="border-l border-black/10 pl-2">
              Year {i + 1}
            </span>
          ))}
        </div>
      </div>
      <ul className="relative space-y-3">
        <div
          className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-[var(--viz-community)]"
          style={{ left: pct(timeline.first_power_month) }}
          aria-hidden
        />
        {timeline.phases.map((p) => (
          <li key={p.phase} title={`${p.phase}: months ${p.start_month}-${p.end_month}`}>
            <p className="mb-1 text-sm">
              {p.phase}
              <span className="ml-2 text-xs text-muted-foreground">
                {p.end_month - p.start_month} months
              </span>
            </p>
            <div className="relative h-2.5 w-full rounded-full bg-[var(--viz-bar-track)]">
              <div
                className="absolute h-full rounded-full bg-[var(--viz-bar)]"
                style={{ left: pct(p.start_month), width: pct(p.end_month - p.start_month) }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        <span className="mr-2 inline-block h-3 border-l-2 border-dashed border-[var(--viz-community)] align-middle" />
        First power around month {timeline.first_power_month} (end of year {Math.ceil(timeline.first_power_month / 12)}).
        Full build around month {timeline.full_build_month} (end of year {Math.ceil(timeline.full_build_month / 12)}).
      </p>
    </div>
  );
}
