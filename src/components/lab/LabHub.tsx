"use client";

import Link from "next/link";
import { useState } from "react";
import type { LabListing } from "@/lib/content";
import { LAB_BRANCHES } from "@/lib/labs";
import Reveal from "@/components/ui/Reveal";
import LabArt from "./LabArt";

/** The grid of labs on /lab, with a branch filter. */
export default function LabHub({ labs }: { labs: LabListing[] }) {
  const branches = LAB_BRANCHES.filter((b) => labs.some((l) => l.branches.includes(b.code)));
  const [branch, setBranch] = useState<string>("all");
  const shown = branch === "all" ? labs : labs.filter((l) => l.branches.includes(branch));
  const live = shown.filter((l) => l.status === "live");
  const soon = shown.filter((l) => l.status === "soon");

  return (
    <div>
      <div role="group" aria-label="Filter by branch" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
        {[{ code: "all", label: "All labs" }, ...branches].map((b) => (
          <button
            key={b.code}
            type="button"
            aria-pressed={branch === b.code}
            onClick={() => setBranch(b.code)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              branch === b.code ? "bg-charcoal text-white" : "border border-line bg-white text-charcoal hover:border-red/30 hover:text-red"
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      <div key={branch} className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {live.map((lab, i) => (
          <Reveal key={lab.slug} delay={(i % 3) * 90} distance="lg" className="h-full">
            <LabCard lab={lab} />
          </Reveal>
        ))}
      </div>

      {soon.length > 0 && (
        <>
          <h2 className="mt-16 font-display text-display-sm text-charcoal">Coming next</h2>
          <p className="mt-2 text-[15px] text-body">Being built and checked by our faculty now.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {soon.map((lab, i) => (
              <Reveal key={lab.slug} delay={(i % 3) * 70} className="h-full">
                <LabCard lab={lab} />
              </Reveal>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function LabCard({ lab }: { lab: LabListing }) {
  const live = lab.status === "live";
  const body = (
    <>
      <div className="relative aspect-[32/15] overflow-hidden bg-charcoal">
        <LabArt slug={lab.slug} subject={lab.subject} />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {lab.branches.map((b) => (
            <span key={b} className="rounded-md bg-white/10 px-1.5 py-0.5 font-display text-[10px] font-extrabold text-white ring-1 ring-white/15">
              {b}
            </span>
          ))}
        </div>
        {live && lab.is_new && (
          <span className="absolute right-3 top-3 rounded-full bg-red px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-red-glow">
            New
          </span>
        )}
        {!live && (
          <span className="absolute right-3 top-3 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white/80 ring-1 ring-white/15">
            Coming soon
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-red">{lab.subject}</p>
        <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-charcoal">{lab.title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-body">{lab.tagline}</p>
        {live && (
          <span className="mt-auto inline-flex items-center gap-2 pt-4 text-sm font-bold text-red">
            Open the lab
            <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </span>
        )}
      </div>
    </>
  );

  return live ? (
    <Link
      href={`/lab/${lab.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-card transition-all duration-300 ease-smooth hover:-translate-y-1 hover:shadow-card-hover"
    >
      {body}
    </Link>
  ) : (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-dashed border-line bg-white/60 opacity-80">{body}</div>
  );
}
