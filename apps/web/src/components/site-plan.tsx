/**
 * Concept site plan, generated from a proposal: campus phases, the substation
 * connection, and the commitments that have a physical footprint. Illustrative,
 * not to scale.
 */

import { miles } from "@/lib/format";

type Props = {
  mw: number;
  phase1Mw: number;
  substationKv: number | null;
  substationKm: number | null;
  categories: string[]; // commitment categories in the package
  commitments: string[];
  acres?: number | null;
  firstPowerMonth?: number;
  fullBuildMonth?: number;
  permanentJobs?: number;
  localTaxMusd?: number;
  waterHouseholds?: number | null;
  /** "drawing": plan and legend only, for the printed proposal's drawing sheet. */
  variant?: "web" | "drawing";
};

// Same campus density the proposer uses (pipelines/proposer/economics.json).
const MW_PER_ACRE = 0.75;

const INK = "#1d1d1f";
const MUTED = "#6e6e73";
const BLUE = "#C9831F"; // power
const GREEN = "#1F6F64";

export function SitePlan({
  mw,
  phase1Mw,
  substationKv,
  substationKm,
  categories,
  commitments,
  acres,
  firstPowerMonth,
  fullBuildMonth,
  permanentJobs,
  localTaxMusd,
  waterHouseholds,
  variant = "web",
}: Props) {
  const has = (cat: string) => categories.includes(cat);
  const mentions = (word: string) => commitments.some((c) => c.toLowerCase().includes(word));
  const total = Math.min(6, Math.max(2, Math.round(mw / 50)));
  const phase1 = Math.max(1, Math.min(total, Math.round((phase1Mw / mw) * total)));
  const buffer = mentions("sound wall") || mentions("buffer");
  const coolingLoop = mentions("closed-loop");
  const perBlock = Math.round(mw / total);
  const campusAcres = Math.round(mw / MW_PER_ACRE / 10) * 10;
  const openAcres = acres ? Math.max(0, Math.round(acres - campusAcres)) : null;
  const share = phase1Mw / mw;
  const years = (m?: number) => (m === undefined ? null : `${+(m / 12).toFixed(1)} years`);
  const phases = [
    {
      name: "Phase 1",
      mw: phase1Mw,
      when: years(firstPowerMonth),
      jobs: permanentJobs !== undefined ? Math.round(permanentJobs * share) : null,
      tax: localTaxMusd !== undefined ? localTaxMusd * share : null,
      built: true,
    },
    ...(mw > phase1Mw
      ? [{ name: "Full campus", mw, when: years(fullBuildMonth), jobs: permanentJobs ?? null, tax: localTaxMusd ?? null, built: false }]
      : []),
  ];

  const features: { label: string; show: boolean }[] = [
    { label: "Public water-use dashboard", show: mentions("water-use dashboard") },
    { label: "Training center with local colleges", show: has("jobs") },
    { label: "School technical program", show: has("education") },
    { label: "Workforce housing fund", show: has("housing") },
    { label: "Emissions controls and stack monitoring", show: mentions("emission controls") },
    { label: "Fenceline air monitoring", show: mentions("fenceline") },
    { label: "Local emissions offset fund", show: mentions("offset fund") },
    { label: "Fire and EMS support", show: has("public_safety") },
    { label: "Habitat restoration", show: mentions("habitat") },
  ].filter((f) => f.show);

  return (
    <figure className="space-y-3">
      <svg viewBox="0 0 800 440" className="w-full" role="img" aria-label="Concept site plan">
        <defs>
          <pattern id="grass" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="10" stroke="#dfe9da" strokeWidth="2" />
          </pattern>
        </defs>

        {/* Parcel */}
        <rect x="20" y="40" width="560" height="340" rx="28" fill="#f2f6ef" />
        <rect x="20" y="40" width="560" height="340" rx="28" fill="url(#grass)" />
        <rect x="20" y="40" width="560" height="340" rx="28" fill="none" stroke="#b9cdb2" strokeWidth="2" strokeDasharray="8 6" />
        <text x="40" y="70" fontSize="13" fill={MUTED} fontWeight="600" letterSpacing="1">
          PARCEL{acres ? ` · ${acres.toLocaleString()} ACRES` : ""}
        </text>

        {/* Buffer */}
        {buffer ? (
          <g>
            <rect x="34" y="84" width="34" height="282" rx="17" fill="#cfe7d6" />
            <text x="51" y="225" fontSize="11" fill={GREEN} fontWeight="600" textAnchor="middle" transform="rotate(-90 51 225)">
              Landscaped buffer · sound wall
            </text>
          </g>
        ) : null}

        {/* Campus buildings */}
        {Array.from({ length: total }).map((_, i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const x = 120 + col * 135;
          const y = 120 + row * 110;
          const built = i < phase1;
          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width="115"
                height="78"
                rx="10"
                fill={built ? INK : "#ffffff"}
                stroke={built ? INK : "#9a9a9f"}
                strokeWidth="2"
                strokeDasharray={built ? undefined : "6 5"}
              />
              {built
                ? [0, 1, 2].map((k) => (
                    <rect key={k} x={x + 14 + k * 32} y={y + 18} width="22" height="42" rx="4" fill="#3a3a3f" />
                  ))
                : (
                  <text x={x + 57.5} y={y + 44} fontSize="11" fill="#9a9a9f" fontWeight="600" textAnchor="middle">
                    Phase 2
                  </text>
                )}
            </g>
          );
        })}
        <text x="120" y="108" fontSize="12" fill={INK} fontWeight="600">
          Phase 1 · {phase1Mw} MW
        </text>
        {mw > phase1Mw ? (
          <text x={120 + (phase1 % 3) * 135} y={phase1 < 3 ? 108 : 222} fontSize="12" fill={MUTED} fontWeight="600">
            Phase 2 · +{mw - phase1Mw} MW
          </text>
        ) : null}

        {/* Cooling */}
        {coolingLoop ? (
          <g transform="translate(150 348)">
            <circle r="22" fill="#DCEBE8" />
            <path d="M-9 -4 a10 10 0 0 1 17 -4 M9 4 a10 10 0 0 1 -17 4" stroke={GREEN} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M8 -12 l1 5 -5 0 M-8 12 l-1 -5 5 0" stroke={GREEN} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <text x="30" y="5" fontSize="12" fill={GREEN} fontWeight="600">
              Closed-loop cooling{waterHouseholds ? ` · saves water for ~${waterHouseholds.toLocaleString()} homes` : ""}
            </text>
          </g>
        ) : null}

        {/* Road */}
        {has("infrastructure") ? (
          <g>
            <rect x="20" y="398" width="560" height="22" rx="11" fill="#d9d8d4" />
            <line x1="40" y1="409" x2="560" y2="409" stroke="#ffffff" strokeWidth="2" strokeDasharray="14 10" />
            <text x="300" y="434" fontSize="11" fill={MUTED} fontWeight="600" textAnchor="middle">
              County road fund · resurfacing and intersection upgrades
            </text>
          </g>
        ) : null}

        {/* Substation and connection */}
        <path d="M 560 160 C 620 160, 630 90, 690 90" stroke={BLUE} strokeWidth="3" fill="none" strokeDasharray="7 6" />
        <g transform="translate(700 64)">
          <rect x="0" y="0" width="64" height="52" rx="10" fill="#FBEBD0" stroke={BLUE} strokeWidth="2" />
          <path d="M34 10 l-10 18 h9 l-4 14 l12 -20 h-9 z" fill={BLUE} />
        </g>
        <text x="732" y="140" fontSize="12" fill={BLUE} fontWeight="600" textAnchor="middle">Substation</text>
        <text x="732" y="156" fontSize="11" fill={MUTED} textAnchor="middle">
          {substationKv ?? "?"} kV{substationKm !== null ? ` · ${miles(substationKm)}` : ""}
        </text>
        <rect x="535" y="150" width="20" height="20" rx="4" fill={BLUE} />
        <text x="545" y="190" fontSize="10" fill={MUTED} textAnchor="middle">switchyard</text>

      </svg>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[3px] bg-[#1d1d1f]" aria-hidden /> Built in Phase 1
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[3px] border border-dashed border-[#9a9a9f] bg-white" aria-hidden /> Reserved for Phase 2
        </span>
        <span>Each block ≈ {perBlock} MW</span>
        {openAcres !== null ? (
          <span>
            Campus uses ≈{campusAcres.toLocaleString()} of {acres!.toLocaleString()} acres; ≈{openAcres.toLocaleString()} stay open
          </span>
        ) : null}
      </div>
      {variant === "web" ? (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            {phases.map((ph) => (
              <div key={ph.name} className="rounded-2xl bg-black/[0.03] px-4 py-3">
                <dt className="text-sm font-semibold">
                  {ph.name} · {ph.mw} MW{ph.when ? <span className="font-normal text-muted-foreground"> · online in {ph.when}</span> : null}
                </dt>
                <dd className="mt-1 text-sm text-muted-foreground">
                  {[
                    ph.jobs !== null ? `${ph.jobs} permanent jobs` : null,
                    ph.tax !== null ? `≈$${ph.tax.toFixed(1)}M local tax a year` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </dd>
              </div>
            ))}
          </dl>
          {features.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {features.map((f) => (
                <li
                  key={f.label}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--viz-community-track)] px-3 py-1 text-sm"
                >
                  <span className="size-1.5 rounded-full bg-[var(--viz-community)]" aria-hidden />
                  {f.label}
                </li>
              ))}
            </ul>
          ) : null}
          <figcaption className="text-xs text-muted-foreground">
            Concept plan generated from this proposal. Illustrative, not to scale. Jobs and tax scale with capacity, before abatements.
          </figcaption>
        </>
      ) : null}
    </figure>
  );
}
