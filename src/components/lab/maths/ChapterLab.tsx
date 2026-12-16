"use client";

import { useEffect, useState, type ComponentType } from "react";
import { useLabLoad } from "../useLabLoad";

/**
 * One Engineering Mathematics chapter: its simulators as tabs above the lab.
 *
 * Every tab stays mounted (hidden when not chosen), so a student's settings
 * survive switching tabs, and a hidden tab's canvas isn't animated - the
 * lab's animation loop only runs while its canvas is on screen. The chosen
 * tab is kept in the address (#sim-<key>) so a link can open a given
 * simulator, and a PYQ's "Load into the lab" can switch tabs ({ tab: i }).
 */

export interface ChapterTab {
  key: string;
  /** Short name for the tab strip, e.g. "Eigenvalues". */
  label: string;
  /** One line under the tab strip saying what this simulator shows. */
  blurb: string;
  Component: ComponentType<{ tab: number }>;
}

export default function ChapterLab({ tabs }: { tabs: ChapterTab[] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const m = /^#sim-(.+)$/.exec(window.location.hash);
    const i = m ? tabs.findIndex((t) => t.key === m[1]) : -1;
    if (i >= 0) setActive(i);
  }, [tabs]);

  useLabLoad((d) => {
    if (typeof d.tab === "number" && tabs[d.tab]) choose(d.tab, false);
  });

  function choose(i: number, push = true) {
    setActive(i);
    if (push) history.replaceState(null, "", `#sim-${tabs[i].key}`);
  }

  return (
    <div>
      <div role="tablist" aria-label="Simulators in this chapter" className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
        {tabs.map((t, i) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={i === active}
            aria-controls={`sim-panel-${t.key}`}
            onClick={() => choose(i)}
            className={`group flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-left text-sm font-bold ring-1 transition-colors ${
              i === active ? "bg-red text-white ring-red shadow-red-glow" : "bg-white/[0.05] text-white/70 ring-white/10 hover:bg-white/[0.09] hover:text-white"
            }`}
          >
            <span
              className={`grid h-6 w-6 place-items-center rounded-full font-mono text-[11px] ${i === active ? "bg-white/20" : "bg-white/10 text-white/60"}`}
            >
              {i + 1}
            </span>
            {t.label}
          </button>
        ))}
      </div>
      <p className="mb-4 text-sm text-white/60">{tabs[active].blurb}</p>
      {tabs.map((t, i) => (
        <div key={t.key} id={`sim-panel-${t.key}`} role="tabpanel" hidden={i !== active}>
          <t.Component tab={i} />
        </div>
      ))}
    </div>
  );
}

/** A tab's own "Load into the lab": runs only for loads aimed at this tab. */
export function useTabLoad(tab: number, apply: (values: Record<string, number>) => void) {
  useLabLoad((d) => {
    if ((d.tab ?? 0) === tab) apply(d);
  });
}
