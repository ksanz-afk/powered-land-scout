import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ConcernBox } from "@/components/concern-box";
import { readMinutes, topicStyle, TopicTile } from "@/components/learn-topic";
import { getCounties, getCounty, getEducation } from "@/lib/data";
import type { EducationContent } from "@/lib/types";

export async function generateStaticParams() {
  const counties = await getCounties();
  return counties.map((c) => ({ fips: c.fips }));
}

export async function generateMetadata(props: PageProps<"/learn/[fips]">): Promise<Metadata> {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  return { title: county ? `Learning center: ${county.name}` : "Learning center" };
}

const words = (a: EducationContent) => [a.dek ?? a.body, ...(a.sections ?? []).flatMap((s) => s.paragraphs)];

export default async function LearnCountyPage(props: PageProps<"/learn/[fips]">) {
  const { fips } = await props.params;
  const county = await getCounty(fips);
  if (!county) notFound();
  const items = await getEducation(fips);
  const articles = [...items.filter((i) => i.sections?.length), ...items.filter((i) => !i.sections?.length)];
  const [featured, ...rest] = articles;

  return (
    <div className="mx-auto max-w-5xl space-y-14">
      <header className="space-y-3">
        <Link href="/learn" className="text-sm text-muted-foreground hover:text-foreground">
          ← Learn
        </Link>
        <p className="text-sm font-medium text-muted-foreground">
          {county.name}, {county.state}
        </p>
        <h1 className="text-5xl font-semibold leading-tight">Learning center</h1>
        <p className="max-w-2xl text-lg leading-relaxed text-foreground/75">
          Plain-language guides to what a data center would mean here, and a place to ask questions or tell the county
          what you&rsquo;d like to see.
        </p>
      </header>

      {featured ? (
        <section className="space-y-5">
          <ArticleCard fips={fips} item={featured} featured />
          {rest.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((a) => (
                <ArticleCard key={a.id} fips={fips} item={a} />
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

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

function ArticleCard({ fips, item, featured }: { fips: string; item: EducationContent; featured?: boolean }) {
  const t = topicStyle(item.topic);
  const minutes = readMinutes(words(item));
  return (
    <Link
      href={`/learn/${fips}/${item.slug ?? item.id}`}
      className={`group flex h-full rounded-[28px] bg-white shadow-[0_2px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-[0_10px_40px_rgba(0,0,0,0.08)] ${
        featured ? "flex-col gap-6 p-8 sm:flex-row sm:items-center sm:p-10" : "flex-col p-7"
      }`}
    >
      <TopicTile topic={item.topic} size={featured ? "lg" : "md"} />
      <div className={featured ? "flex-1" : "mt-5 flex flex-1 flex-col"}>
        <p className="text-xs font-semibold uppercase tracking-[0.12em]" style={{ color: t.ink }}>
          {t.label} · {minutes} min read
        </p>
        <h2 className={`mt-2 font-semibold leading-snug ${featured ? "text-3xl" : "text-xl"}`}>{item.title}</h2>
        <p className={`mt-2 leading-relaxed text-muted-foreground ${featured ? "max-w-2xl text-[17px]" : "flex-1 text-[15px]"}`}>
          {item.dek ?? item.body}
        </p>
        <p className="mt-4 text-sm font-medium text-foreground/80 transition group-hover:text-foreground">Read →</p>
      </div>
    </Link>
  );
}
