import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ConcernBox } from "@/components/concern-box";
import { LearnHeader } from "@/components/learn-tabs";
import { getCounties, getCounty, getEducation } from "@/lib/data";

export async function generateStaticParams() {
  const counties = await getCounties();
  return counties.map((c) => ({ fips: c.fips }));
}

export async function generateMetadata(props: PageProps<"/learn/[fips]/have-your-say">): Promise<Metadata> {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  return { title: county ? `Have your say: ${county.name}` : "Have your say" };
}

export default async function HaveYourSayPage(props: PageProps<"/learn/[fips]/have-your-say">) {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  if (!county) notFound();
  const items = await getEducation(fips);

  return (
    <div className="mx-auto max-w-5xl space-y-12">
      <LearnHeader
        county={county}
        intro="Ask a question about a data center here, or tell the county what you'd want from one: a concern, a change, or an idea."
      />
      <ConcernBox
        fips={fips}
        countyName={county.name}
        explainers={items.map(({ id, slug, title, concern, dek, body, topic, keywords }) => ({
          id,
          slug: slug ?? id,
          title,
          concern,
          body: dek ?? body,
          topic,
          keywords,
        }))}
      />
    </div>
  );
}
