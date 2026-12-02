"use client";

import Link from "next/link";
import { useState } from "react";
import type { LabListing } from "@/lib/content";
import { LAB_BRANCHES } from "@/lib/labs";
import Reveal from "@/components/ui/Reveal";
import LabArt from "./LabArt";

/**
 * The labs on /lab, with a branch filter. The first live lab is shown as a
 * large feature card; the rest of the live labs follow as a grid, then the
 * ones being built, grouped by subject.
 */
export default function LabHub({ labs }: { labs: LabListing[] }) {
  const branches = LAB_BRANCHES.filter((b) => labs.some((l) => l.branches.includes(b.code)));
  const [branch, setBranch] = useState<string>("all");
  const shown = branch === "all" ? labs : labs.filter((l) => l.branches.includes(branch));
  const live = shown.filter((l) => l.status === "live");
  const [featured, ...rest] = live;
  const soon = shown.filter((l) => l.status === "soon");
  const subjects = Array.from(new Set(soon.map((l) => l.subject)));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">The labs</p>
          <h2 className="mt-2 font-display text-display-sm">Pick a topic and start experimenting</h2>
        </div>
        <div role="group" aria-label="Filter by branch" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          {[{ code: "all", label: "All branches" }, ...branches].map((b) => (
            <button
              key={b.code}
              type="button"
              aria-pressed={branch === b.code}
              onClick={() => setBranch(b.code)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                branch === b.code ? "bg-red text-white shadow-red-glow" : "border border-white/15 bg-white/[0.04] text-white/80 hover:border-red/50 hover:text-white"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div key={branch}>
        {featured ? (
          <Reveal distance="lg" className="mt-8">
            <FeatureCard lab={featured} />
          </Reveal>
        ) : (
          <p className="mt-8 rounded-3xl border border-dashed border-white/15 px-6 py-10 text-center text-sm text-white/60">
            The first lab for this branch is being built - see what&apos;s coming below.
          </p>
        )}

        {rest.length > 0 && (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((lab, i) => (
              <Reveal key={lab.slug} delay={(i % 3) * 90} distance="lg" className="h-full">
                <LabCard lab={lab} />
              </Reveal>
            ))}
          </div>
        )}

        {subjects.length > 0 && (
          <div className="mt-16">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-display-sm">Coming next</h2>
              <p className="text-sm text-white/55">Being built now, and checked by our faculty before they go live.</p>
            </div>
            {subjects.map((subject) => (
              <div key={subject} className="mt-8">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/45">{subject}</p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {soon
                    .filter((l) => l.subject === subject)
                    .map((lab, i) => (
                      <Reveal key={lab.slug} delay={(i % 3) * 70} className="h-full">
                        <SoonCard lab={lab} />
                      </Reveal>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function BranchTags({ lab }: { lab: LabListing }) {
  return (
    <>
      {lab.branches.map((b) => (
        <span key={b} className="rounded-md bg-white/10 px-1.5 py-0.5 font-display text-[10px] font-extrabold text-white ring-1 ring-white/15">
          GATE {b}
        </span>
      ))}
    </>
  );
}

function FeatureCard({ lab }: { lab: LabListing }) {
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
        <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] text-red">Featured · {lab.subject}</p>
        <h3 className="relative mt-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{lab.title}</h3>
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
          Open the lab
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
        <p className="mt-1.5 text-sm leading-relaxed text-white/60">{lab.tagline}</p>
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
        <p className="mt-1 text-[10px] font-extrabold uppercase tracking-wide text-white/35">
          {lab.branches.map((b) => `GATE ${b}`).join(" · ")} · Coming soon
        </p>
      </div>
    </div>
  );
}
