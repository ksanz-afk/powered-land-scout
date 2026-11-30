import type { CommunitySignal, EducationContent } from "@/lib/types";

const STANCE: Record<string, { label: string; color: string }> = {
  support: { label: "Supportive", color: "var(--viz-community)" },
  oppose: { label: "Opposed", color: "var(--viz-oppose)" },
  neutral: { label: "Neutral", color: "#9a9a9f" },
};

/** A county explainer that answers a resident concern, quoting the comments it responds to. */
export function ExplainerArticle({ item, signals }: { item: EducationContent; signals: CommunitySignal[] }) {
  return (
    <article id={item.id} className="scroll-mt-24 rounded-[28px] bg-white p-7 shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5 sm:p-9">
      {item.concern ? <p className="text-sm font-medium text-muted-foreground">Residents ask: {item.concern}</p> : null}
      <h2 className="mt-1 text-2xl font-semibold">{item.title}</h2>
      <p className="mt-3 max-w-3xl text-[16px] leading-relaxed">{item.body}</p>

      {signals.length > 0 ? (
        <div className="mt-6">
          <h3 className="text-sm font-semibold">What residents said</h3>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {signals.map((s) => {
              const stance = STANCE[s.stance_on_dc] ?? STANCE.neutral;
              return (
                <li key={s.id} className="border-l-[3px] pl-3.5" style={{ borderColor: stance.color }}>
                  <p className="flex items-center gap-1 text-xs font-semibold text-foreground/80">
                    <span className="size-1.5 rounded-full" style={{ background: stance.color }} aria-hidden />
                    {stance.label}
                  </p>
                  <blockquote className="mt-1 text-[15px] leading-relaxed">&ldquo;{s.quotes_by_topic?.[item.topic] ?? s.quote ?? s.excerpt}&rdquo;</blockquote>
                  {s.source_url ? (
                    <a href={s.source_url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-muted-foreground underline underline-offset-2">
                      Original comment ↗
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold">What to know</h3>
          <ul className="mt-2 space-y-2 text-[15px] leading-relaxed">
            {item.points?.map((p) => (
              <li key={p} className="flex gap-2">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-[var(--viz-energy)]" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </div>
        {item.ask?.length ? (
          <div className="rounded-2xl bg-black/[0.03] p-5">
            <h3 className="text-sm font-semibold">Questions to ask a developer</h3>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed">
              {item.ask.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>

      {item.sources?.length ? (
        <p className="mt-5 text-xs text-muted-foreground">
          Sources:{" "}
          {item.sources.map((src, i) => (
            <span key={src.url}>
              {i > 0 ? " · " : null}
              <a href={src.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {src.label}
              </a>
            </span>
          ))}
          . Figures labeled &ldquo;planning estimate&rdquo; come from this county&rsquo;s project proposal.
        </p>
      ) : (
        <p className="mt-5 text-xs text-muted-foreground">Figures labeled &ldquo;planning estimate&rdquo; come from this county&rsquo;s project proposal.</p>
      )}
    </article>
  );
}
