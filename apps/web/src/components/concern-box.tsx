"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

type Explainer = { id: string; slug: string; title: string; concern?: string; body: string; topic: string; keywords?: string[] };
type Submission = { kind: string; topic: string; message: string; at: string };

const KINDS = ["A concern", "A change I'd like to see", "A project idea"];
const TOPICS = ["Water", "Jobs and training", "Housing", "Roads and traffic", "Schools", "Electricity bills", "Other"];

/** Score explainers against a free-text question by keyword overlap. */
function match(question: string, explainers: Explainer[]) {
  const words = question.toLowerCase().match(/[a-z']+/g) ?? [];
  let best: { e: Explainer; score: number } | null = null;
  for (const e of explainers) {
    const keys = new Set([...(e.keywords ?? []), e.topic.toLowerCase()]);
    const score = words.filter((w) => keys.has(w) || keys.has(w.replace(/s$/, ""))).length;
    if (score > 0 && (!best || score > best.score)) best = { e, score };
  }
  return best?.e ?? null;
}

// Prototype storage: submissions stay in this browser.
const storeKey = (fips: string) => `pls-input-${fips}`;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
function read(fips: string): string {
  try {
    return localStorage.getItem(storeKey(fips)) ?? "[]";
  } catch {
    return "[]";
  }
}

export function ConcernBox({ fips, countyName, explainers }: { fips: string; countyName: string; explainers: Explainer[] }) {
  const [tab, setTab] = useState<"ask" | "share">("ask");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Explainer | null | undefined>(undefined);
  const [kind, setKind] = useState(KINDS[0]);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const raw = useSyncExternalStore(subscribe, () => read(fips), () => "[]");
  const mine: Submission[] = JSON.parse(raw);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    const next = [...mine, { kind, topic, message: message.trim(), at: new Date().toISOString() }];
    try {
      localStorage.setItem(storeKey(fips), JSON.stringify(next));
    } catch {}
    listeners.forEach((l) => l());
    setMessage("");
    setSent(true);
  }

  const tabClass = (t: string) =>
    `rounded-full px-4 py-1.5 text-sm transition ${
      tab === t ? "bg-white font-medium text-foreground shadow-sm" : "text-foreground/60 hover:text-foreground"
    }`;

  return (
    <section id="have-your-say" className="scroll-mt-24 rounded-[32px] bg-white p-8 shadow-[0_2px_24px_rgba(0,0,0,0.06)] ring-1 ring-black/5 sm:p-10">
      <p className="text-sm font-medium text-muted-foreground">For {countyName} residents</p>
      <h2 className="mt-1 text-3xl font-semibold">Ask a question or share a concern</h2>
      <p className="mt-1 max-w-2xl text-[15px] text-muted-foreground">
        Ask about something you&rsquo;re worried about, or tell the county what you&rsquo;d like to see from a project.
      </p>
      <div className="mt-5 inline-flex rounded-full bg-black/[0.04] p-1" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "ask"} className={tabClass("ask")} onClick={() => setTab("ask")}>
          Ask a question
        </button>
        <button type="button" role="tab" aria-selected={tab === "share"} className={tabClass("share")} onClick={() => setTab("share")}>
          Share what you&rsquo;d like to see
        </button>
      </div>

      {tab === "ask" ? (
        <div className="mt-5 space-y-4">
          <form
            className="flex flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              setAnswer(question.trim() ? match(question, explainers) : undefined);
            }}
          >
            <label className="sr-only" htmlFor={`q-${fips}`}>
              Your question
            </label>
            <input
              id={`q-${fips}`}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Will a data center use up our water?"
              className="flex-1 rounded-full bg-black/[0.04] px-5 py-2.5 text-[15px] outline-none ring-1 ring-transparent focus:bg-white focus:ring-black/15"
            />
            <button type="submit" className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background hover:opacity-85">
              Find an answer
            </button>
          </form>
          <div className="flex flex-wrap gap-2">
            {explainers
              .filter((e) => e.concern)
              .map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => {
                    setQuestion(e.concern!);
                    setAnswer(e);
                  }}
                  className="rounded-full px-3 py-1 text-sm ring-1 ring-black/10 hover:bg-black/[0.04]"
                >
                  {e.concern}
                </button>
              ))}
          </div>
          {answer ? (
            <div className="rounded-2xl bg-[var(--viz-community-track)]/60 p-5">
              <p className="text-sm font-medium text-muted-foreground">From the guide &ldquo;{answer.title}&rdquo;</p>
              <p className="mt-2 text-[15px] leading-relaxed">{answer.body}</p>
              <Link href={`/learn/${fips}/${answer.slug}`} className="mt-3 inline-block text-sm font-medium underline underline-offset-4">
                Read the full guide →
              </Link>
            </div>
          ) : answer === null ? (
            <div className="rounded-2xl bg-black/[0.03] p-5 text-[15px]">
              We don&rsquo;t have a guide on that yet.{" "}
              <button type="button" className="font-medium underline underline-offset-4" onClick={() => { setTab("share"); setKind(KINDS[0]); setMessage(question); }}>
                Send it to the county instead
              </button>
              .
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground">Answers come from the guides in the Learning center, not a live chatbot.</p>
        </div>
      ) : (
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="text-muted-foreground">I&rsquo;m sharing</span>
              <select value={kind} onChange={(e) => setKind(e.target.value)} className="w-full rounded-xl bg-black/[0.04] px-3 py-2.5 text-[15px]">
                {KINDS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-muted-foreground">About</span>
              <select value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full rounded-xl bg-black/[0.04] px-3 py-2.5 text-[15px]">
                {TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block space-y-1 text-sm">
            <span className="text-muted-foreground">In your words</span>
            <textarea
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setSent(false);
              }}
              rows={4}
              placeholder="e.g. Any project should repair the roads its trucks use before construction ends."
              className="w-full rounded-2xl bg-black/[0.04] px-4 py-3 text-[15px] outline-none ring-1 ring-transparent focus:bg-white focus:ring-black/15"
            />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background hover:opacity-85">
              Submit
            </button>
            {sent ? <span className="text-sm text-muted-foreground">Thanks. Your note is saved below.</span> : null}
          </div>
          <p className="text-xs text-muted-foreground">
            Prototype: submissions are saved in this browser only. Don&rsquo;t include personal details.
          </p>
          {mine.length > 0 ? (
            <div className="border-t border-black/5 pt-4">
              <h3 className="text-sm font-semibold">Your submissions</h3>
              <ul className="mt-2 space-y-2">
                {mine
                  .slice()
                  .reverse()
                  .map((s) => (
                    <li key={s.at} className="rounded-xl bg-black/[0.03] px-4 py-3 text-sm">
                      <span className="font-medium">{s.kind}</span> · {s.topic}
                      <p className="mt-1 text-foreground/80">{s.message}</p>
                    </li>
                  ))}
              </ul>
            </div>
          ) : null}
        </form>
      )}
    </section>
  );
}
