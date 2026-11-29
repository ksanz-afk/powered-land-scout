import Link from "next/link";

import { CountySearch } from "@/components/county-search";
import { HomeMap } from "@/components/home-map";
import { Reveal } from "@/components/motion";
import { getCounties, getSites } from "@/lib/data";
import { energyScore } from "@/lib/scores";

const STEPS = [
  {
    n: "01",
    title: "Find powered land",
    body: "Every large parcel scored on substation distance and voltage, size, fiber, water and land use.",
    icon: "M13 2 4 14h7l-1 8 9-12h-7z",
  },
  {
    n: "02",
    title: "Hear the community",
    body: "What residents say about data centers, and the local issues they care about most.",
    icon: "M4 5h16v10H9l-5 4z",
  },
  {
    n: "03",
    title: "Propose a project that fits",
    body: "A costed proposal pairing the best parcel with commitments on those issues, with timeline and risks.",
    icon: "M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4",
  },
];

export default async function HomePage() {
  const [counties, sites] = await Promise.all([getCounties(), getSites()]);
  const options = counties.map(({ fips, name, state }) => ({ fips, name, state }));
  const pins = counties.map((c) => ({
    fips: c.fips,
    name: c.name,
    state: c.state,
    lat: c.lat,
    lng: c.lng,
    energy: energyScore(sites.filter((s) => s.fips === c.fips)),
  }));

  return (
    <div className="space-y-24 pb-10">
      <section className="relative flex flex-col items-center pt-10 text-center">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-20 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(42,120,214,0.14),rgba(27,175,122,0.08)_45%,transparent_70%)]"
        />
        <p className="relative text-sm font-medium text-muted-foreground">Powered land for data centers</p>
        <h1 className="relative mt-4 max-w-3xl text-5xl font-semibold leading-[1.05] sm:text-6xl">
          Where would you like to explore?
        </h1>
        <p className="relative mt-5 max-w-xl text-lg text-muted-foreground">
          See the power, land and parcels a county offers, how its residents feel, and the projects that could
          earn their support.
        </p>
        <div className="relative mt-12 w-full max-w-2xl">
          <CountySearch counties={options} />
        </div>
        <Link
          href="/?tour=0"
          className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition hover:opacity-85"
        >
          Take the 2-minute tour →
        </Link>
      </section>

      <Reveal>
        <HomeMap counties={pins} />
      </Reveal>

      <Reveal>
        <Link
          href="/texas"
          className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-gradient-to-br from-[#f4f8fd] to-[#f1faf5] p-7 ring-1 ring-black/5 transition hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
        >
          <span>
            <span className="block text-xl font-semibold">See all 254 Texas counties</span>
            <span className="mt-1 block text-[15px] text-muted-foreground">A statewide scan of where the powered land is.</span>
          </span>
          <span className="text-sm font-medium">Open the map →</span>
        </Link>
      </Reveal>

      <section className="space-y-10">
        <Reveal>
          <h2 className="text-center text-3xl font-semibold">How it works</h2>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <Reveal key={step.n}>
              <div className="h-full rounded-[28px] bg-white p-7 shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#e3edf9] to-[#d5f0e5]">
                    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="#1d1d1f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d={step.icon} />
                    </svg>
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">{step.n}</span>
                </div>
                <h3 className="mt-5 text-xl font-semibold">{step.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-foreground/75">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
