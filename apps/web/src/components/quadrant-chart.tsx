import Link from "next/link";

import type { Verdict } from "@/lib/verdict";
import { VERDICT_LABEL } from "@/lib/verdict";

export type QuadrantPoint = {
  fips: string;
  label: string;
  energy: number;
  community: number;
  verdict: Verdict;
  provisional: boolean;
};

const COLOR: Record<Verdict, string> = { pursue: "#0ca30c", conditions: "#eda100", not_now: "#d03b3b" };
const W = 720;
const H = 460;
const PAD = { l: 56, r: 24, t: 24, b: 52 };
const x = (v: number) => PAD.l + (v / 100) * (W - PAD.l - PAD.r);
const y = (v: number) => H - PAD.b - (v / 100) * (H - PAD.t - PAD.b);

/** Energy (x) vs community (y). Quadrant lines at the verdict thresholds. */
export function QuadrantChart({ points }: { points: QuadrantPoint[] }) {
  const quadrants = [
    { text: "Pursue", x: x(85), y: y(92), anchor: "middle" },
    { text: "Find more power", x: x(30), y: y(92), anchor: "middle" },
    { text: "Build trust first", x: x(85), y: y(6), anchor: "middle" },
    { text: "Pass", x: x(30), y: y(6), anchor: "middle" },
  ] as const;

  return (
    <figure className="space-y-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Counties by Energy Score and Community Sentiment">
        <rect x={x(60)} y={y(100)} width={x(100) - x(60)} height={y(50) - y(100)} fill="#f1faf2" rx="10" />
        {[0, 25, 50, 75, 100].map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={y(0)} y2={y(100)} stroke="#eceae6" />
            <line x1={x(0)} x2={x(100)} y1={y(t)} y2={y(t)} stroke="#eceae6" />
            <text x={x(t)} y={H - PAD.b + 18} fontSize="11" fill="#6e6e73" textAnchor="middle">{t}</text>
            <text x={PAD.l - 10} y={y(t) + 4} fontSize="11" fill="#6e6e73" textAnchor="end">{t}</text>
          </g>
        ))}
        <line x1={x(60)} x2={x(60)} y1={y(0)} y2={y(100)} stroke="#b9b8b3" strokeDasharray="4 4" />
        <line x1={x(0)} x2={x(100)} y1={y(50)} y2={y(50)} stroke="#b9b8b3" strokeDasharray="4 4" />
        {quadrants.map((q) => (
          <text key={q.text} x={q.x} y={q.y} fontSize="12" fontWeight="600" fill="#9a9a9f" textAnchor={q.anchor} letterSpacing="0.5">
            {q.text.toUpperCase()}
          </text>
        ))}
        <text x={(x(0) + x(100)) / 2} y={H - 10} fontSize="12" fill="#1d1d1f" textAnchor="middle" fontWeight="600">Energy Score →</text>
        <text x={16} y={(y(0) + y(100)) / 2} fontSize="12" fill="#1d1d1f" textAnchor="middle" fontWeight="600" transform={`rotate(-90 16 ${(y(0) + y(100)) / 2})`}>
          Community Sentiment →
        </text>
        {points.map((p) => (
          <Link key={p.fips} href={`/explore/${p.fips}`}>
            <g>
              <title>{`${p.label}: Energy ${p.energy}, Community ${p.community}${p.provisional ? " (provisional)" : ""}. ${VERDICT_LABEL[p.verdict]}.`}</title>
              <circle cx={x(p.energy)} cy={y(p.community)} r="18" fill="transparent" />
              <circle
                cx={x(p.energy)}
                cy={y(p.community)}
                r="8"
                fill={p.provisional ? "#ffffff" : COLOR[p.verdict]}
                stroke={COLOR[p.verdict]}
                strokeWidth={p.provisional ? 3 : 2}
              />
              <text x={x(p.energy) + 14} y={y(p.community) + 4} fontSize="13" fontWeight="600" fill="#1d1d1f">
                {p.label}
              </text>
            </g>
          </Link>
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        {(Object.keys(COLOR) as Verdict[]).map((v) => (
          <span key={v} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: COLOR[v] }} aria-hidden />
            {VERDICT_LABEL[v]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-2 border-foreground/50 bg-white" aria-hidden />
          Provisional community estimate
        </span>
        <span>Dashed lines: Energy 60, Community 50.</span>
      </figcaption>
    </figure>
  );
}
