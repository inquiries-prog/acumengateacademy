"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { LabListing } from "@/lib/content";
import { LAB_BRANCHES, LAB_LEVELS, labKind, type LabLevel } from "@/lib/labs";
import { rememberLabBranch } from "./LabBranch";
import KindBadge from "./KindBadge";
import Reveal from "@/components/ui/Reveal";
import LabArt from "./LabArt";

/**
 * The topic labs on /lab, organised so a student only sees what they're
 * ready for. (Hardware missions and workbenches have their own sections on
 * the hub - client, Dec 2026 - and only turn up here as "also matches" when a
 * search finds them.)
 *
 *  - a one-time "Where are you?" picker (remembered on the device) that opens
 *    the matching level;
 *  - level tabs (Beginner first), each with a count;
 *  - search across titles, subjects and key terms, plus branch and subject
 *    filters and a "quickest first" sort - all working inside the level.
 *    A search looks across every level.
 *
 * Live labs come first; labs still being built follow as "coming next".
 */

type LevelTab = LabLevel | "all";
const STORE_KEY = "acumen-lab-level";

const LEVEL_STYLE: Record<LabLevel, string> = {
  beginner: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/25",
  intermediate: "bg-amber-300/15 text-amber-200 ring-amber-200/25",
  advanced: "bg-red/20 text-[#FF8A8D] ring-red/30",
};

export function LevelBadge({ level, className = "" }: { level: LabLevel; className?: string }) {
  const label = LAB_LEVELS.find((l) => l.key === level)?.label ?? level;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ring-1 ${LEVEL_STYLE[level]} ${className}`}>
      <LevelBars level={level} />
      {label}
    </span>
  );
}

/** One, two or three filled bars - readable without colour. */
function LevelBars({ level }: { level: LabLevel }) {
  const n = level === "beginner" ? 1 : level === "intermediate" ? 2 : 3;
  return (
    <span aria-hidden="true" className="inline-flex items-end gap-[2px]">
      {[1, 2, 3].map((i) => (
        <span key={i} className={`w-[3px] rounded-sm bg-current ${i <= n ? "" : "opacity-25"}`} style={{ height: 3 + i * 2 }} />
      ))}
    </span>
  );
}

function matches(lab: LabListing, query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const hay = [lab.title, lab.tagline, lab.subject, lab.intro, ...lab.branches, ...lab.keywords, ...lab.terms]
    .join(" ")
    .toLowerCase();
  return words.every((w) => hay.includes(w));
}

export default function LabHub({ labs, others = [] }: { labs: LabListing[]; others?: LabListing[] }) {
  const [level, setLevel] = useState<LevelTab>("beginner");
  const [picked, setPicked] = useState<boolean | null>(null); // null until the device has been read
  const [query, setQuery] = useState("");
  const [branch, setBranch] = useState("all");
  const [subject, setSubject] = useState("all");
  const [sort, setSort] = useState<"order" | "quick">("order");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORE_KEY);
    } catch {
      /* private mode: just ask */
    }
    if (saved && LAB_LEVELS.some((l) => l.key === saved)) {
      setLevel(saved as LabLevel);
      setPicked(true);
    } else setPicked(false);
  }, []);

  function choose(l: LabLevel, fromPicker = false) {
    setLevel(l);
    setPicked(true);
    // "Exam-ready" from the first-visit picker goes straight to the workbenches.
    if (fromPicker && l === "advanced") {
      requestAnimationFrame(() => document.getElementById("workbenches")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
    try {
      window.localStorage.setItem(STORE_KEY, l);
    } catch {
      /* not remembered - fine */
    }
  }

  const branches = LAB_BRANCHES.filter((b) => labs.some((l) => l.branches.includes(b.code)));
  const subjects = Array.from(new Set(labs.map((l) => l.subject))).sort();

  // Everything except the level, so each tab can show its count.
  const filtered = useMemo(
    () =>
      labs.filter(
        (l) =>
          matches(l, query) &&
          (branch === "all" || l.branches.includes(branch)) &&
          (subject === "all" || l.subject === subject),
      ),
    [labs, query, branch, subject],
  );
  const searching = query.trim().length > 0;
  // A search can hit a mission or workbench topic (e.g. "smith chart"): point there too.
  const also = searching ? others.filter((l) => l.status === "live" && matches(l, query)) : [];
  const inLevel = filtered.filter((l) => searching || level === "all" || l.level === level);
  const sorted = [...inLevel].sort((a, b) => (sort === "quick" ? a.minutes - b.minutes : a.sort_order - b.sort_order));
  const live = sorted.filter((l) => l.status === "live");
  const soon = sorted.filter((l) => l.status === "soon");
  const countFor = (t: LevelTab) => filtered.filter((l) => t === "all" || l.level === t).length;
  const anyFilter = searching || branch !== "all" || subject !== "all";
  const clear = () => {
    setQuery("");
    setBranch("all");
    setSubject("all");
  };

  const tabs: { key: LevelTab; label: string; who: string }[] = [
    ...LAB_LEVELS.map((l) => ({ key: l.key as LevelTab, label: l.label, who: l.who })),
    { key: "all", label: "All levels", who: "Everything" },
  ];

  return (
    <div>
      <KindBadge kind="lab" className="px-3 py-1 text-[11px]" />
      <h2 className="mt-3 font-display text-display-sm">Topic labs: one GATE topic at a time</h2>
      <p className="mt-2 max-w-2xl text-[15px] text-white/60">
        Pick your level, or search for a topic. Each lab takes 10-20 minutes and ends with official GATE questions.
      </p>

      {/* ---------------------------------------- one-time level picker */}
      {picked === false && (
        <div className="mt-6 animate-reveal rounded-3xl bg-[var(--lab-surface)] p-5 ring-1 ring-white/10 sm:p-6">
          <p className="font-display text-lg font-bold text-white">Where are you with this subject?</p>
          <p className="mt-1 text-sm text-white/55">We&apos;ll open the labs that fit. You can change it any time.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {LAB_LEVELS.map((l) => (
              <button
                key={l.key}
                type="button"
                onClick={() => choose(l.key, true)}
                className="rounded-2xl bg-white/[0.04] p-3.5 text-left ring-1 ring-white/10 transition-all hover:-translate-y-0.5 hover:bg-white/[0.07] hover:ring-red/40 sm:p-4"
              >
                <LevelBadge level={l.key} />
                <p className="mt-2 font-display text-base font-bold text-white sm:mt-3">{l.who}</p>
                <p className="mt-0.5 hidden text-[13px] text-white/55 sm:block">
                  {l.key === "advanced" ? "Go to the workbenches and the timed GATE exam." : l.hint}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ---------------------------------------- level tabs */}
      <div role="tablist" aria-label="Level" className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0">
        {tabs.map((t) => {
          const on = !searching && level === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => (t.key === "all" ? setLevel("all") : choose(t.key as LabLevel))}
              className={`flex shrink-0 items-center gap-3 rounded-2xl px-4 py-2.5 text-left transition-all ${
                on ? "bg-white text-charcoal shadow-lifted" : "bg-white/[0.04] text-white/75 ring-1 ring-white/10 hover:text-white hover:ring-white/25"
              }`}
            >
              <span>
                <span className="block text-sm font-bold">{t.label}</span>
                <span className={`block text-[11px] ${on ? "text-charcoal/55" : "text-white/40"}`}>{t.who}</span>
              </span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${on ? "bg-red text-white" : "bg-white/10 text-white/70"}`}>
                {countFor(t.key)}
              </span>
            </button>
          );
        })}
      </div>

      {/* ---------------------------------------- search + filters */}
      <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/[0.08] lg:flex-row lg:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search the labs</span>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40">
            <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="2" />
            <path d="M14 14l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a topic - froude, bode, aliasing…"
            className="h-11 w-full rounded-xl bg-white/[0.06] pl-10 pr-3 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-red/60"
          />
        </label>
        <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 lg:mx-0 lg:px-0">
          {[{ code: "all", label: "All branches" }, ...branches].map((b) => (
            <button
              key={b.code}
              type="button"
              aria-pressed={branch === b.code}
              onClick={() => {
                setBranch(b.code);
                if (b.code !== "all") rememberLabBranch(b.code);
              }}
              className={`h-11 shrink-0 rounded-xl px-3.5 text-sm font-bold transition-colors ${
                branch === b.code ? "bg-red text-white" : "bg-white/[0.06] text-white/75 ring-1 ring-white/10 hover:text-white"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 lg:flex lg:shrink-0">
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-label="Subject"
            className="h-11 rounded-xl bg-white/[0.06] px-3 text-sm font-semibold text-white ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-red/60 lg:w-48 [&>option]:text-charcoal"
          >
            <option value="all">All subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as "order" | "quick")}
            aria-label="Sort"
            className="h-11 rounded-xl bg-white/[0.06] px-3 text-sm font-semibold text-white ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-red/60 lg:w-48 [&>option]:text-charcoal"
          >
            <option value="order">Recommended order</option>
            <option value="quick">Quickest first</option>
          </select>
        </div>
      </div>

      {/* ---------------------------------------- status line */}
      <p className="mt-4 text-sm text-white/55" aria-live="polite">
        {searching ? (
          <>
            {inLevel.length} result{inLevel.length === 1 ? "" : "s"} for <b className="text-white">“{query.trim()}”</b>, across all levels
          </>
        ) : (
          <>
            Showing <b className="text-white">{level === "all" ? "all levels" : LAB_LEVELS.find((l) => l.key === level)?.label}</b>
            {" · "}
            {live.length} live, {soon.length} coming
          </>
        )}
        {anyFilter && (
          <button type="button" onClick={clear} className="ml-3 font-semibold text-red hover:underline">
            Clear filters
          </button>
        )}
      </p>

      {also.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-amber-300/[0.07] px-4 py-3 ring-1 ring-amber-300/20">
          <span className="text-sm text-white/70">Also covered in:</span>
          {also.map((l) => (
            <Link
              key={l.slug}
              href={`/lab/${l.slug}`}
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5 text-sm font-bold text-white ring-1 ring-white/15 hover:ring-red/50"
            >
              <KindBadge kind={labKind(l.slug)} className="px-2 text-[9.5px]" />
              {l.title} →
            </Link>
          ))}
        </div>
      )}

      <div key={`${level}-${branch}-${subject}-${sort}-${searching}`}>
        {live.length === 1 && (
          <Reveal distance="lg" className="mt-6">
            <FeatureCard lab={live[0]} />
          </Reveal>
        )}
        {live.length > 1 && (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {live.map((lab, i) => (
              <Reveal key={lab.slug} delay={(i % 3) * 90} distance="lg" className="h-full">
                <LabCard lab={lab} />
              </Reveal>
            ))}
          </div>
        )}

        {live.length === 0 && !searching && level !== "all" && (() => {
          // Nothing live at this level yet: point to the nearest level that has something to try.
          const next = LAB_LEVELS.map((l) => ({ ...l, n: filtered.filter((x) => x.level === l.key && x.status === "live").length })).find(
            (l) => l.n > 0,
          );
          return next ? (
            <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl bg-red/[0.08] px-5 py-4 ring-1 ring-red/25 sm:flex-row sm:items-center">
              <p className="text-sm text-white/80">
                Nothing live at this level yet. {next.n} lab{next.n === 1 ? " is" : "s are"} ready at <b className="text-white">{next.label}</b>.
              </p>
              <button type="button" onClick={() => choose(next.key)} className="btn-primary btn-sm">
                Show {next.label} labs →
              </button>
            </div>
          ) : null;
        })()}

        {soon.length > 0 && (
          <div className={live.length ? "mt-12" : "mt-6"}>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/45">
              Coming next{level !== "all" && !searching ? " at this level" : ""} · checked by our faculty before they go live
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {soon.map((lab, i) => (
                <Reveal key={lab.slug} delay={(i % 3) * 70} className="h-full">
                  <SoonCard lab={lab} />
                </Reveal>
              ))}
            </div>
          </div>
        )}

        {live.length === 0 && soon.length === 0 && also.length === 0 && (
          <div className="mt-6 rounded-3xl border border-dashed border-white/15 px-6 py-12 text-center">
            <p className="font-display text-lg font-bold text-white">No labs match that yet</p>
            <p className="mt-1 text-sm text-white/55">Try another word, or look across every level.</p>
            <button
              type="button"
              onClick={() => {
                clear();
                setLevel("all");
              }}
              className="btn-primary btn-sm mt-5"
            >
              Show all labs
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Meta({ lab }: { lab: LabListing }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <KindBadge kind={labKind(lab.slug)} />
      <LevelBadge level={lab.level} />
      <span className="text-[11px] font-semibold text-white/50">⏱ {lab.minutes} min</span>
      {lab.gate_note && <span className="text-[11px] font-semibold text-amber-200/80">★ {lab.gate_note}</span>}
    </div>
  );
}

function BranchTags({ lab }: { lab: LabListing }) {
  const cls = "rounded-md bg-white/10 px-1.5 py-0.5 font-display text-[10px] font-extrabold text-white ring-1 ring-white/15";
  // Engineering Maths labs serve up to six branches: one compact chip instead of a row that runs under "New".
  if (lab.branches.length > 3)
    return (
      <span className={cls} title={lab.branches.map((b) => `GATE ${b}`).join(", ")}>
        GATE {lab.branches.join(" · ")}
      </span>
    );
  return (
    <>
      {lab.branches.map((b) => (
        <span key={b} className={cls}>
          GATE {b}
        </span>
      ))}
    </>
  );
}

export function FeatureCard({ lab }: { lab: LabListing }) {
  return (
    <Link
      href={`/lab/${lab.slug}`}
      className="group grid overflow-hidden rounded-[2rem] bg-[var(--lab-surface)] text-white shadow-[0_30px_80px_-30px_rgba(227,30,36,0.35)] ring-1 ring-white/10 transition-all duration-500 ease-smooth hover:-translate-y-1 hover:ring-red/40 lg:grid-cols-[1.15fr_1fr]"
    >
      <div className="relative min-h-[220px] overflow-hidden border-white/10 bg-charcoal lg:border-r">
        <div className="absolute inset-0 flex items-center transition-transform duration-700 ease-smooth group-hover:scale-[1.03]">
          <LabArt slug={lab.slug} subject={lab.subject} />
        </div>
        <div className="absolute left-4 top-4 flex gap-1.5">
          <BranchTags lab={lab} />
        </div>
        {lab.is_new && (
          <span className="absolute right-4 top-4 rounded-full bg-red px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-red-glow">
            New
          </span>
        )}
      </div>
      <div className="relative flex flex-col p-6 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-red/25 blur-3xl" />
        <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] text-red">{lab.subject}</p>
        <h3 className="relative mt-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{lab.title}</h3>
        <div className="relative mt-3">
          <Meta lab={lab} />
        </div>
        <p className="relative mt-3 text-[15px] leading-relaxed text-white/70">{lab.tagline}</p>
        {lab.explore && lab.explore.length > 0 && (
          <ul className="relative mt-5 space-y-2.5">
            {lab.explore.map((e) => (
              <li key={e} className="flex items-start gap-2.5 text-sm text-white/85">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-red/20 text-red">
                  <svg width="10" height="10" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M4.5 10.5l3.5 3.5L15.5 6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                {e}
              </li>
            ))}
          </ul>
        )}
        <span className="btn-primary relative mt-7 self-start">
          {labKind(lab.slug) === "workbench" ? "Open the workbench" : labKind(lab.slug) === "mission" ? "Start the missions" : "Open the lab"}
          <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
            →
          </span>
        </span>
      </div>
    </Link>
  );
}

function LabCard({ lab }: { lab: LabListing }) {
  return (
    <Link
      href={`/lab/${lab.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl bg-[var(--lab-surface)] ring-1 ring-white/10 transition-all duration-300 ease-smooth hover:-translate-y-1 hover:ring-red/40"
    >
      <div className="relative aspect-[32/15] overflow-hidden bg-charcoal">
        <LabArt slug={lab.slug} subject={lab.subject} />
        <div className="absolute left-3 top-3 flex gap-1.5">
          <BranchTags lab={lab} />
        </div>
        {lab.is_new && (
          <span className="absolute right-3 top-3 rounded-full bg-red px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-red-glow">
            New
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-red">{lab.subject}</p>
        <h3 className="mt-1.5 font-display text-lg font-bold leading-snug">{lab.title}</h3>
        <div className="mt-2">
          <Meta lab={lab} />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-white/60">{lab.tagline}</p>
        <span className="mt-auto inline-flex items-center gap-2 pt-4 text-sm font-bold text-red">
          Open the lab <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
        </span>
      </div>
    </Link>
  );
}

function SoonCard({ lab }: { lab: LabListing }) {
  return (
    <div className="flex h-full items-center gap-4 rounded-2xl bg-white/[0.03] p-3 pr-4 ring-1 ring-white/[0.08]">
      <div className="h-16 w-28 shrink-0 overflow-hidden rounded-xl bg-charcoal opacity-80">
        <LabArt slug={lab.slug} subject={lab.subject} />
      </div>
      <div className="min-w-0">
        <p className="font-display text-[15px] font-bold leading-snug text-white">{lab.title}</p>
        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-white/55">{lab.tagline}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <LevelBadge level={lab.level} />
          <span className="text-[10px] font-extrabold uppercase tracking-wide text-white/35">
            {lab.branches.map((b) => `GATE ${b}`).join(" · ")} · Coming soon
          </span>
        </div>
      </div>
    </div>
  );
}
