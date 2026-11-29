import type { CountyEvent } from "@/lib/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const when = (d: string) => {
  const [y, m] = d.split("-");
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : y;
};

export function PublicRecord({ events }: { events: CountyEvent[] }) {
  if (events.length === 0) return null;
  return (
    <ol className="relative space-y-6 border-l border-black/10 pl-6">
      {events.map((e) => (
        <li key={e.date + e.event} className="relative">
          <span className="absolute -left-[31px] top-1.5 size-2.5 rounded-full bg-foreground/70 ring-4 ring-white" aria-hidden />
          <p className="text-sm font-medium text-muted-foreground">{when(e.date)}</p>
          <p className="mt-1 text-[15px] leading-relaxed">{e.event}</p>
          <a href={e.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-muted-foreground underline underline-offset-2">
            {e.source} ↗
          </a>
        </li>
      ))}
    </ol>
  );
}
