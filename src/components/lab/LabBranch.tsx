"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * The visitor's own GATE branch, for labs that serve several branches (the
 * Engineering Mathematics chapters): the course bridge and the "learn it
 * properly" box then point at that branch's course. Remembered on the device
 * - set by the branch picker here, the hub's branch filter, or simply
 * visiting a course page.
 */

const KEY = "acumen-lab-branch";
const EVENT = "acumen-lab-branch";

export function rememberLabBranch(code: string) {
  try {
    window.localStorage.setItem(KEY, code);
  } catch {
    /* private mode: just don't remember */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: code }));
}

/** The remembered branch if it is one of `codes`, else the first of them. */
function useLabBranch(codes: string[]) {
  const [code, setCode] = useState(codes[0]);
  useEffect(() => {
    const pick = (c: string | null) => setCode(c && codes.includes(c) ? c : codes[0]);
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(KEY);
    } catch {
      /* ignore */
    }
    pick(saved);
    const on = (e: Event) => pick((e as CustomEvent<string>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [codes]);
  return code;
}

/**
 * The demo-form branch for the visitor's branch: `byPaper` maps GATE paper
 * codes to the form's branch option; without it (single-branch labs) the
 * fallback is used as is.
 */
export function useBranchOption(byPaper: Record<string, string> | undefined, fallback: string | undefined) {
  const key = byPaper ? Object.keys(byPaper).join(",") : "";
  const codes = useMemo(() => (key ? key.split(",") : []), [key]);
  const code = useLabBranch(codes);
  return (byPaper && code && byPaper[code]) || fallback;
}

/** Shows the child for the visitor's branch; the others stay in the page (hidden) for search engines. */
export function BranchView({ codes, children }: { codes: string[]; children: ReactNode[] }) {
  const code = useLabBranch(codes);
  return (
    <>
      {codes.map((c, i) => (
        <div key={c} hidden={c !== code}>
          {children[i]}
        </div>
      ))}
    </>
  );
}

export function BranchPicker({ options }: { options: { code: string; label: string }[] }) {
  const codes = options.map((o) => o.code);
  const code = useLabBranch(codes);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">Your GATE paper</span>
      {options.map((o) => (
        <button
          key={o.code}
          type="button"
          aria-pressed={o.code === code}
          onClick={() => rememberLabBranch(o.code)}
          title={o.label}
          className={`rounded-full px-3 py-1 text-xs font-bold ring-1 transition-colors ${
            o.code === code ? "bg-red text-white ring-red" : "bg-white/[0.06] text-white/70 ring-white/10 hover:text-white"
          }`}
        >
          {o.code}
        </button>
      ))}
    </div>
  );
}

/** Drop-in for server pages (e.g. a course page) that should remember the visitor's branch. */
export function RememberBranch({ code }: { code: string }) {
  useEffect(() => {
    if (code) rememberLabBranch(code);
  }, [code]);
  return null;
}
