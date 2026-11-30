import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { readMinutes, topicStyle, TopicTile } from "@/components/learn-topic";
import { SampleBadge } from "@/components/score-badge";
import { getCounties, getCounty, getEducation } from "@/lib/data";

export async function generateStaticParams() {
  const counties = await getCounties();
  const params = await Promise.all(
    counties.map(async (c) => (await getEducation(c.fips)).map((e) => ({ fips: c.fips, slug: e.slug ?? e.id }))),
  );
  return params.flat();
}

async function load(fips: string, slug: string) {
  const [county, items] = await Promise.all([getCounty(fips), getEducation(fips)]);
  const item = items.find((e) => (e.slug ?? e.id) === slug);
  return { county, item, items };
}

export async function generateMetadata(props: PageProps<"/learn/[fips]/[slug]">): Promise<Metadata> {
  const { fips, slug } = await props.params;
  const { item } = await load(fips, slug);
  return { title: item?.title ?? "Learn", description: item?.dek };
}

export default async function LearnArticlePage(props: PageProps<"/learn/[fips]/[slug]">) {
  const { fips, slug } = await props.params;
  const { county, item, items } = await load(fips, slug);
  if (!county || !item) notFound();
  const t = topicStyle(item.topic);
  const minutes = readMinutes([item.dek ?? item.body, ...(item.sections ?? []).flatMap((s) => s.paragraphs)]);
  const more = items.filter((e) => e.id !== item.id && e.sections?.length).slice(0, 3);

  return (
    <article className="mx-auto max-w-2xl">
      <Link href={`/learn/${fips}`} className="text-sm text-muted-foreground hover:text-foreground">
        ← {county.name} learning center
      </Link>

      <header className="mt-8 space-y-4">
        <TopicTile topic={item.topic} size="lg" />
        <p className="text-xs font-semibold uppercase tracking-[0.12em]" style={{ color: t.ink }}>
          {t.label} · {minutes} min read
        </p>
        <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">{item.title}</h1>
        {item.dek ? <p className="text-xl leading-relaxed text-foreground/70">{item.dek}</p> : null}
        <SampleBadge show={item.is_sample} />
      </header>

      <div className="mt-10 space-y-9 text-[17px] leading-[1.75] text-foreground/90">
        {item.sections?.length ? (
          item.sections.map((s) => (
            <section key={s.heading} className="space-y-4">
              <h2 className="text-2xl font-semibold leading-snug text-foreground">{s.heading}</h2>
              {s.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </section>
          ))
        ) : (
          <p>{item.body}</p>
        )}
      </div>

      {item.ask?.length ? (
        <aside className="mt-12 rounded-[24px] p-7" style={{ background: t.tint }}>
          <h2 className="text-lg font-semibold">Questions to ask a developer</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-[16px] leading-relaxed">
            {item.ask.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </aside>
      ) : null}

      <footer className="mt-10 border-t border-black/5 pt-6 text-sm text-muted-foreground">
        {item.sources?.length ? (
          <p>
            Sources:{" "}
            {item.sources.map((src, i) => (
              <span key={src.url}>
                {i > 0 ? " · " : null}
                <a href={src.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  {src.label}
                </a>
              </span>
            ))}
          </p>
        ) : null}
        {item.sections?.length ? (
          <p className="mt-2">Figures described as planning estimates come from the project proposed in this county.</p>
        ) : null}
        <p className="mt-4">
          Have a question this doesn&rsquo;t answer?{" "}
          <Link href={`/learn/${fips}/have-your-say`} className="font-medium text-foreground underline underline-offset-4">
            Ask the county
          </Link>
          .
        </p>
      </footer>

      {more.length > 0 ? (
        <nav className="mt-14 space-y-3" aria-label="More guides">
          <h2 className="text-sm font-semibold text-muted-foreground">More guides</h2>
          {more.map((m) => (
            <Link
              key={m.id}
              href={`/learn/${fips}/${m.slug ?? m.id}`}
              className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-black/5 transition hover:bg-black/[0.02]"
            >
              <TopicTile topic={m.topic} />
              <span className="font-medium">{m.title}</span>
              <span className="ml-auto text-muted-foreground" aria-hidden>
                →
              </span>
            </Link>
          ))}
        </nav>
      ) : null}
    </article>
  );
}
