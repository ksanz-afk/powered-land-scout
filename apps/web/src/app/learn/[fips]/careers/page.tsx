import { BadgeCheck, Briefcase, GraduationCap, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LearnHeader } from "@/components/learn-tabs";
import { getCounties, getCounty } from "@/lib/data";

export async function generateStaticParams() {
  const counties = await getCounties();
  return counties.map((c) => ({ fips: c.fips }));
}

export async function generateMetadata(props: PageProps<"/learn/[fips]/careers">): Promise<Metadata> {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  return { title: county ? `Careers: ${county.name}` : "Careers" };
}

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: GraduationCap,
    title: "Training paths",
    body: "Courses and programs at nearby colleges and trade schools that lead into data center work, with time and cost up front.",
  },
  {
    icon: Briefcase,
    title: "Local openings",
    body: "Construction and permanent roles at projects near you, including the hiring commitments developers made to the county.",
  },
  {
    icon: BadgeCheck,
    title: "Apprenticeships and certifications",
    body: "Paid apprenticeships and the industry certifications employers ask for, matched to where you're starting from.",
  },
];

const ROLES = [
  "Data center technician",
  "Electrician",
  "Controls and building systems",
  "HVAC and mechanical",
  "Network technician",
  "Facilities and security",
  "Construction trades",
];

export default async function CareersPage(props: PageProps<"/learn/[fips]/careers">) {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  if (!county) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-12">
      <LearnHeader
        county={county}
        intro="Data centers need people to build and run them. Find the training and jobs that can get you there."
      />

      <section className="relative overflow-hidden rounded-[32px] bg-[#134E4A] px-8 py-12 text-white sm:px-12 sm:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 size-[380px] rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.45),transparent_65%)]"
        />
        <span className="relative inline-flex items-center rounded-full bg-[#E8A33D] px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#3d2a05]">
          Coming soon
        </span>
        <h2 className="relative mt-5 max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">
          Careers in data centers, close to home
        </h2>
        <p className="relative mt-4 max-w-xl text-lg leading-relaxed text-white/80">
          A guide for {county.name} residents who want to break into the industry: what the jobs are, how to train for
          them, and who&rsquo;s hiring nearby.
        </p>
      </section>

      <section className="grid gap-5 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-[28px] bg-white p-7 shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5">
            <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-[#DCEBE8] text-[#1F6F64]" aria-hidden>
              <Icon className="size-5" strokeWidth={1.75} />
            </span>
            <h3 className="mt-5 text-lg font-semibold">{title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground">Roles you&rsquo;ll find here</h3>
        <ul className="flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <li key={r} className="rounded-full bg-white px-4 py-2 text-sm ring-1 ring-black/10">
              {r}
            </li>
          ))}
        </ul>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Many of these roles don&rsquo;t require a four-year degree, but they do require training.
        </p>
      </section>
    </div>
  );
}
