import Link from "next/link";

import { TabNav } from "@/components/tab-nav";
import type { County } from "@/lib/types";

/** Header and the two Learn sub-pages for a county: guides, and a place for residents to speak up. */
export function LearnHeader({ county, intro }: { county: County; intro: string }) {
  return (
    <header className="space-y-5">
      <div className="space-y-3">
        <Link href="/learn" className="text-sm text-muted-foreground hover:text-foreground">
          ← Learn
        </Link>
        <p className="text-sm font-medium text-muted-foreground">
          {county.name}, {county.state}
        </p>
        <h1 className="text-5xl font-semibold leading-tight">{county.name} residents</h1>
        <p className="max-w-2xl text-lg leading-relaxed text-foreground/75">{intro}</p>
      </div>
      <TabNav
        tabs={[
          { href: `/learn/${county.fips}`, label: "Learning center" },
          { href: `/learn/${county.fips}/have-your-say`, label: "Have your say" },
          { href: `/learn/${county.fips}/careers`, label: "Careers" },
        ]}
      />
    </header>
  );
}
