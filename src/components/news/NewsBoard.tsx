"use client";

import Link from "next/link";
import { useState } from "react";
import { flushSync } from "react-dom";
import { hand } from "@/components/home/PhotoMarker";
import Reveal from "@/components/ui/Reveal";
import { fits, isJob, JOB_BRANCHES, jobStatus } from "@/lib/jobs";
import type { KeyDate, NewsPost } from "@/lib/types";
import BranchCity from "./BranchCity";
import ExamSky, { Stars } from "./ExamSky";
import JobsBoard from "./JobsBoard";
import NewsCover from "./NewsCover";
import { GROUND, Line, Paper, Picture, Ring, Tape, TILT, TornEdge, Underlined, useToday } from "./pieces";
import { classroomPhoto, labelOf } from "./shared";

/** A post without its body, which the list doesn't need. */
export type NewsItem = Omit<NewsPost, "content"> & { minutes: number };

/** Stories shown per section until that section is chosen. */
const FEW = 6;

/**
 * News & Updates. It opens on an engineer's city at night, with the
 * next dates as stars and a block for each branch that leads to its jobs. Open
 * jobs follow as time-left bars, then the stories: notebook pages, taped-up
 * pictures and photo prints. The tabs narrow the page to one section, and
 * searching replaces it with one list.
 */
export default function NewsBoard({ posts, dates, today: builtOn }: { posts: NewsItem[]; dates: KeyDate[]; today: string }) {
  const today = useToday(builtOn);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState("");
  const [branch, setBranch] = useState("");
  const term = query.trim().toLowerCase();

  const jobs = posts.filter(isJob);
  const articles = posts.filter((p) => !isJob(p));
  const top = articles.find((p) => p.featured);
  const of = (...keys: string[]) => articles.filter((p) => keys.includes(p.category));
  const guides = of("psu");

  const sections = [
    { id: "jobs", title: "Jobs", items: guides, count: jobs.filter((j) => jobStatus(j, today).open).length },
    { id: "gate", title: "GATE exam", items: of("gate") },
    { id: "industry", title: "Industry & Tech", items: of("industry") },
    { id: "acumen", title: "Acumen news", items: of("results", "acumen") },
  ]
    .filter((s) => s.items.length > 0 || (s.id === "jobs" && jobs.length > 0))
    .map((s) => ({ ...s, count: s.count ?? s.items.length }));
  const only = sections.find((s) => s.id === chosen);
  const showJobs = sections.some((s) => s.id === "jobs") && (!only || only.id === "jobs");
  const lists = sections.filter((s) => s.id !== "jobs");

  const choose = (id: string) => {
    setQuery("");
    setChosen(id);
  };

  const openJobs = jobs.filter((j) => jobStatus(j, today).open);
  const jobCounts = Object.fromEntries(
    JOB_BRANCHES.map((b) => [b.value, openJobs.filter((j) => fits(j, { branch: b.value, level: "" })).length]),
  );
  const showJobsFor = (value: string) => {
    // The jobs may be hidden by a tab or a search, so show them before scrolling.
    flushSync(() => {
      setQuery("");
      setBranch(value);
      if (chosen !== "jobs") setChosen("");
    });
    document.getElementById("jobs")?.scrollIntoView();
  };

  const found = term
    ? posts.filter((p) => `${p.title} ${p.excerpt} ${p.job_org} ${labelOf(p)}`.toLowerCase().includes(term))
    : [];

  return (
    <>
      <header className="relative isolate overflow-hidden bg-charcoal text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#231F20,transparent_7rem),radial-gradient(75%_46%_at_50%_92%,rgba(227,30,36,0.42),transparent),radial-gradient(50%_60%_at_85%_10%,rgba(163,45,45,0.35),transparent)]">
          <Stars />
        </div>
        <div className="container-site grid gap-10 pt-10 md:pt-12 lg:grid-cols-[1fr_30rem] lg:gap-8">
          <div className="flex flex-col justify-center">
            <h1 className="max-w-[13ch] text-[2.4rem] leading-[1.06] text-white sm:text-6xl">
              What&apos;s{" "}
              <span className="relative mx-1.5 inline-block">
                new
                <Ring className="-inset-x-3 -inset-y-1 h-[calc(100%+8px)] w-[calc(100%+24px)]" />
              </span>{" "}
              for GATE students
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-white/80 sm:text-lg">
              PSU jobs you can apply for, exam dates and the stories worth your time.
            </p>
            <label className="relative mt-6 block max-w-md">
              <span className="sr-only">Search the news</span>
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search, e.g. BARC" className="field !min-h-12 !bg-white !pl-11 shadow-card" />
            </label>
            <div role="group" aria-label="Sections" className="mt-6 flex flex-wrap gap-2">
              {[{ id: "", title: "Everything", count: 0 }, ...sections].map((s) => {
                const on = !term && chosen === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => choose(s.id)}
                    className={`min-h-11 rounded-full px-4 text-[15px] font-semibold transition-colors ${
                      on ? "bg-white text-charcoal" : "border border-white/25 bg-white/[0.07] text-white hover:bg-white/20"
                    }`}
                  >
                    {s.title}
                    {s.count > 0 && <span className="ml-1.5 tabular-nums opacity-75">{s.count}</span>}
                  </button>
                );
              })}
            </div>
          </div>
          <ExamSky dates={dates} today={today} />
        </div>
        {jobs.length > 0 && (
          <div className="container-site pb-8 pt-10 lg:pt-8">
            <BranchCity counts={jobCounts} value={branch} onPick={showJobsFor} />
          </div>
        )}
      </header>

      {term ? (
        <section aria-label="Search results" className="container-site pb-16 pt-20">
          <p role="status" className="text-base font-semibold text-charcoal">
            {found.length} {found.length === 1 ? "result" : "results"} for &ldquo;{query.trim()}&rdquo;
          </p>
          <ul className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {found.map((p) => (
              <li key={p.id} className="flex">
                <Picture post={p} today={today} label={isJob(p) ? `Job, ${jobStatus(p, today).label.toLowerCase()}` : labelOf(p)} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          {showJobs && (
            <section id="jobs" aria-labelledby="jobs-title" className="relative scroll-mt-16 overflow-x-clip bg-charcoal pb-20 pt-12 text-white md:pt-14">
              {!only && <TornEdge className="-bottom-px text-white" flip />}
              <div className="container-site relative">
                <h2 id="jobs-title" className="text-[1.75rem] text-white sm:text-4xl">
                  Apply before it&apos;s <Underlined>gone</Underlined>
                </h2>
                {jobs.length > 0 && <JobsBoard jobs={jobs} today={today} branch={branch} onBranch={setBranch} />}
                {guides.length > 0 && (
                  <ul className="mt-8 grid gap-x-12 border-t border-white/15 pt-3 md:grid-cols-2">
                    {guides.slice(0, only ? undefined : 2).map((p) => (
                      <li key={p.id}>
                        <Link href={`/news/${p.slug}`} className="group flex items-start gap-3 py-3">
                          <span className={`${hand.className} shrink-0 text-2xl leading-6 text-white`}>read this</span>
                          <span className="text-[15px] font-semibold leading-6 text-white/85 underline decoration-white/30 underline-offset-4 group-hover:text-white group-hover:decoration-white">
                            {p.title}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {!only && top && (
            <section aria-label="Top story" className="container-site pt-14 md:pt-16">
              <Link href={`/news/${top.slug}`} className="group grid items-center rounded-3xl bg-red-sheen shadow-red-glow md:grid-cols-[1fr_1.25fr]">
                <span className="relative mx-5 -mt-5 block -rotate-2 bg-white p-3 pb-4 shadow-lifted transition-transform duration-500 ease-smooth group-hover:rotate-0 sm:mx-8 md:-my-5">
                  <Tape />
                  <NewsCover category={top.category} coverUrl={top.cover_url} alt="" sizes="(max-width: 768px) 100vw, 500px" className="aspect-[16/9]" />
                </span>
                <span className="flex flex-col justify-center p-6 text-white sm:p-9">
                  <span className={`${hand.className} text-2xl leading-none`}>top story</span>
                  <span className="mt-2 block text-balance font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-[1.75rem]">{top.title}</span>
                  {top.excerpt && <span className="mt-3 line-clamp-2 text-[15px] leading-relaxed text-white/90">{top.excerpt}</span>}
                  <span className="mt-4 text-sm font-bold underline decoration-white/50 underline-offset-4 group-hover:decoration-white">Read it in {top.minutes} min</span>
                </span>
              </Link>
            </section>
          )}

          {lists
            .filter((s) => !only || s.id === only.id)
            .map((s) => {
              const items = only ? s.items : s.items.filter((p) => p !== top || s.items.length === 1).slice(0, FEW);
              const dark = s.id === "industry";
              const hung = s.id === "acumen";
              return (
                <section
                  key={s.id}
                  id={s.id}
                  aria-labelledby={`${s.id}-title`}
                  className={`relative scroll-mt-16 overflow-x-clip ${only ? "pb-16 pt-14" : dark ? "pb-20 pt-14 md:pt-16" : "pb-20 pt-12 md:pt-14"} ${GROUND[s.id] ?? ""} ${
                    s.id === "gate" && !only ? "mt-16" : ""
                  }`}
                >
                  {only ? !dark && <TornEdge className="-top-px rotate-180 text-charcoal" /> : dark && <TornEdge className="-top-px rotate-180 text-offwhite" />}
                  {dark && !only && <TornEdge className="-bottom-px text-white" flip />}
                  <div className="container-site relative">
                    <div className="flex items-baseline justify-between gap-4">
                      <h2 id={`${s.id}-title`} className={`text-[1.75rem] sm:text-4xl ${dark ? "text-white" : "text-charcoal"}`}>
                        <Underlined>{s.title}</Underlined>
                      </h2>
                      {!only && s.items.length > FEW && (
                        <button
                          type="button"
                          onClick={() => {
                            choose(s.id);
                            window.scrollTo({ top: 0 });
                          }}
                          className={`min-h-11 text-[15px] font-semibold underline underline-offset-4 ${dark ? "text-white" : "text-red"}`}
                        >
                          See all {s.items.length}
                        </button>
                      )}
                    </div>
                    {hung && <Line />}
                    <ul className={`relative ${hung ? "mt-14" : "mt-9"} grid gap-x-8 gap-y-10 sm:grid-cols-2 ${items.length > 2 ? "lg:grid-cols-3" : ""}`}>
                      {items.map((p, i) => (
                        <Reveal key={p.id} as="li" delay={(i % 3) * 90} className="flex">
                          {s.id === "gate" ? (
                            <Paper post={p} today={today} n={i} />
                          ) : s.id === "industry" ? (
                            <Picture post={p} today={today} tilt={TILT[(i + 1) % 3]} taped />
                          ) : (
                            <Picture post={p} today={today} tilt={TILT[i % 3]} photo={classroomPhoto(p.slug, posts)} hung />
                          )}
                        </Reveal>
                      ))}
                    </ul>
                  </div>
                </section>
              );
            })}
        </>
      )}
    </>
  );
}
