import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProjectPlan } from "@/components/project-plan";
import { getCounty } from "@/lib/data";

export async function generateMetadata(props: PageProps<"/explore/[fips]/project">): Promise<Metadata> {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  return { title: county ? `Project · ${county.name}` : "Project" };
}

export default async function ProjectPage(props: PageProps<"/explore/[fips]/project">) {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  if (!county) notFound();
  return <ProjectPlan county={county} />;
}
