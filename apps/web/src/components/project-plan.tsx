import Link from "next/link";

import { Reveal } from "@/components/motion";
import type { Verdict } from "@/lib/verdict";
import type { County } from "@/lib/types";
import { getCountySummary } from "@/lib/county-summary";
import { getIssuesByCounty, getSite } from "@/lib/data";
import { money, pct } from "@/lib/format";

/** Top resident concerns and the project that best answers them. Shared by the county Project tab and the derisk page. */
export async function ProjectPlan({ county }: { county: County }) {
  const [summary, issues] = await Promise.all([getCountySummary(county), getIssuesByCounty(county.fips)]);
  const top = summary.topProposal;
  const site = top ? await getSite(top.site_id) : undefined;
  const clean = (t: string) => t.replace(/^Sample:\s*/, "");
  const verdict: Verdict = summary.verdict;

  if (!top && issues.length === 0) {
    return <p className="text-muted-foreground">No project proposal for this county yet.</p>;
  }

  return (
    <div className="space-y-10">
      {issues.length > 0 ? (
        <Reveal>
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">What residents care about most</h2>
            <ol className="grid gap-3 sm:grid-cols-3">
              {issues.slice(0, 3).map((i, n) => (
                <li key={i.id} className="rounded-[24px] bg-white p-5 ring-1 ring-black/5">
                  <p className="text-sm text-muted-foreground">#{n + 1}</p>
                  <p className="mt-1 text-lg font-semibold leading-snug">{clean(i.issue)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Comes up in {pct(i.salience)} of signals</p>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>
      ) : null}

      {top ? (
        <Reveal>
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">What would earn a yes</h2>
            <div className="rounded-[32px] bg-white p-8 shadow-[0_2px_24px_rgba(0,0,0,0.06)] ring-1 ring-black/5">
              <p className="text-sm text-muted-foreground">
                {site?.name} · {site?.acres?.toLocaleString()} acres · covers {top.community_fit}% of top concerns
              </p>
              <p className="mt-2 text-2xl font-semibold leading-snug">{top.title}</p>
              <ul className="mt-5 space-y-2 text-[15px]">
                {top.commitments.slice(0, 3).map((c) => (
                  <li key={c} className="flex gap-2">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--viz-community)]" aria-hidden />
                    {c}
                  </li>
                ))}
              </ul>
              <dl className="mt-6 grid gap-4 border-t border-black/5 pt-5 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground">Investment</dt>
                  <dd className="mt-1 text-xl font-semibold">{money(top.economics.capex_musd.total)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Community package</dt>
                  <dd className="mt-1 text-xl font-semibold">{money(top.economics.community_investment_musd)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Share of revenue</dt>
                  <dd className="mt-1 text-xl font-semibold">{top.economics.community_share_of_revenue_pct}%</dd>
                </div>
              </dl>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={`/proposals/${top.id}`} className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background hover:opacity-85">
                  View full proposal
                </Link>
                <Link href={`/proposals/${top.id}/letter`} className="rounded-full px-5 py-2 text-sm font-medium ring-1 ring-black/10 hover:bg-black/[0.04]">
                  Draft letter to the county
                </Link>
              </div>
              {verdict === "not_now" ? (
                <p className="mt-5 rounded-2xl bg-[#fbe7e7] px-4 py-3 text-sm text-[#7a2020]">
                  Even a strong package may not be enough here. The verdict above says to rebuild trust first.
                </p>
              ) : null}
            </div>
          </section>
        </Reveal>
      ) : null}

    </div>
  );
}
