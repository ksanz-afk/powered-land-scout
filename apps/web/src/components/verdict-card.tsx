import { VERDICT_LABEL, type Verdict } from "@/lib/verdict";

// Status colors are reserved for verdicts and always paired with an icon and label.
const STYLE: Record<Verdict, { color: string; bg: string; icon: string }> = {
  pursue: { color: "#0a7f0a", bg: "#e7f6e7", icon: "M5 12l4 4 10-10" },
  conditions: { color: "#9a6400", bg: "#fff4dc", icon: "M12 8v5M12 16h.01" },
  not_now: { color: "#b02f2f", bg: "#fbe7e7", icon: "M7 7l10 10M17 7L7 17" },
};

export function VerdictPill({ verdict }: { verdict: Verdict }) {
  const s = STYLE[verdict];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold" style={{ background: s.bg, color: s.color }}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
        <path d={s.icon} />
      </svg>
      {VERDICT_LABEL[verdict]}
    </span>
  );
}

export function VerdictCard({ verdict, headline, reasons }: { verdict: Verdict; headline: string; reasons: string[] }) {
  return (
    <div className="rounded-[28px] bg-white p-7 shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-[15px] font-medium text-muted-foreground">Verdict</p>
        <VerdictPill verdict={verdict} />
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight">{headline}</p>
      <ul className="mt-4 space-y-2 text-[15px] leading-relaxed text-foreground/80">
        {reasons.map((r) => (
          <li key={r} className="flex gap-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground/30" aria-hidden />
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}
