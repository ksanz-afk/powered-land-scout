import Link from "next/link";

import { Reveal } from "@/components/motion";
import { StartChoices } from "@/components/start-choices";
import { getCounties } from "@/lib/data";

export default async function HomePage() {
  const counties = await getCounties();
  const options = counties.map(({ fips, name, state }) => ({ fips, name, state }));

  return (
    <div className="space-y-16 pb-10">
      <section className="relative flex flex-col items-center pt-10 text-center">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-20 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(42,120,214,0.14),rgba(27,175,122,0.08)_45%,transparent_70%)]"
        />
        <p className="relative text-sm font-medium text-muted-foreground">Powered land for data centers</p>
        <h1 className="relative mt-4 max-w-3xl text-5xl font-semibold leading-[1.05] sm:text-6xl">
          What would you like to do?
        </h1>
        <p className="relative mt-5 max-w-xl text-lg text-muted-foreground">
          Find land with the power a data center needs, or check whether a project you have in mind can win local support.
        </p>
      </section>

      <Reveal>
        <StartChoices counties={options} />
      </Reveal>

      <p className="text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/?tour=0" className="font-medium text-foreground underline underline-offset-4">
          Take the 2-minute tour
        </Link>{" "}
        or{" "}
        <Link href="/compare" className="font-medium text-foreground underline underline-offset-4">
          compare two counties
        </Link>
        .
      </p>
    </div>
  );
}
