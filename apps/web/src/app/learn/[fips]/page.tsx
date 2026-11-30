import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ConcernBox } from "@/components/concern-box";
import { ExplainerArticle } from "@/components/explainer-article";
import { PageHeader } from "@/components/page-header";
import { SampleBadge } from "@/components/score-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCounties, getCounty, getEducation, getSignalsByCounty } from "@/lib/data";
import { titleCase } from "@/lib/format";

export async function generateStaticParams() {
  const counties = await getCounties();
  return counties.map((c) => ({ fips: c.fips }));
}

export async function generateMetadata(props: PageProps<"/learn/[fips]">): Promise<Metadata> {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  return { title: county ? `Learn: ${county.name}` : "Learn" };
}

export default async function LearnCountyPage(props: PageProps<"/learn/[fips]">) {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  if (!county) notFound();
  const [items, signals] = await Promise.all([getEducation(fips), getSignalsByCounty(fips)]);
  const articles = items.filter((i) => i.points?.length);
  const cards = items.filter((i) => !i.points?.length);

  return (
    <div className="space-y-6">
      <PageHeader title={`Learn: ${county.name}, ${county.state}`} description="Explainers for residents and local leaders." />
      {articles.length > 0 ? (
        <>
          <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            Each explainer starts from something residents said about data centers here, then covers what to know and
            what to ask a developer.
          </p>
          <nav className="flex flex-wrap gap-2" aria-label="Explainers">
            {articles.map((a) => (
              <a key={a.id} href={`#${a.id}`} className="rounded-full bg-white px-3.5 py-1.5 text-sm ring-1 ring-black/10 hover:bg-black/[0.04]">
                {a.concern ?? a.title}
              </a>
            ))}
          </nav>
          <div className="space-y-6">
            {articles.map((a) => (
              <ExplainerArticle
                key={a.id}
                item={a}
                signals={(a.responds_to ?? []).flatMap((id) => signals.filter((s) => s.id === id))}
              />
            ))}
          </div>
        </>
      ) : null}
      <ConcernBox
        fips={fips}
        countyName={county.name}
        explainers={items.map(({ id, title, concern, body, topic, keywords }) => ({ id, title, concern, body, topic, keywords }))}
      />
      {cards.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {cards.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <CardDescription>{titleCase(item.topic)}</CardDescription>
                <CardTitle>{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>{item.body}</p>
                <SampleBadge show={item.is_sample} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
