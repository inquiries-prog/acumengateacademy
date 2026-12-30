"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FlaskIcon } from "./ConceptLabNav";
import { useSiteUI } from "./SiteUI";

/**
 * A small corner card pointing new visitors to the free Concept Lab (client,
 * Dec 2026). Deliberately not a modal (SRS 1.5: no unnecessary pop-ups): it
 * never blocks the page, shows once per visitor after ~10 seconds or a short
 * scroll, and is gone for good once dismissed or once the visitor has opened
 * any lab.
 *
 * It shares the corner with the free-demo card (DemoNudge), so the two take
 * turns: while this one is up it announces itself with LAB_NUDGE_EVENT and
 * the demo card waits.
 */

export const LAB_NUDGE_EVENT = "acumen-lab-nudge";
const DONE_KEY = "acumen-lab-nudge-done";

/** Closing either corner card keeps both away for this long (client, Dec 2026). */
const QUIET_MS = 5 * 60_000;
const QUIET_KEY = "acumen-nudge-quiet-until";
// Also held here, in case the browser blocks storage.
let quietUntil = 0;
let closed = false;

/** Milliseconds until a corner card may show again; 0 if it may now. */
export function quietLeft(): number {
  let until = quietUntil;
  try {
    until = Math.max(until, Number(window.localStorage.getItem(QUIET_KEY)) || 0);
  } catch {
    /* storage blocked */
  }
  return Math.max(0, until - Date.now());
}

export function startQuiet() {
  quietUntil = Date.now() + QUIET_MS;
  try {
    window.localStorage.setItem(QUIET_KEY, String(quietUntil));
  } catch {
    /* storage blocked */
  }
}

function done(): boolean {
  if (closed) return true;
  try {
    return window.localStorage.getItem(DONE_KEY) === "1";
  } catch {
    return false;
  }
}
function markDone() {
  closed = true;
  try {
    window.localStorage.setItem(DONE_KEY, "1");
  } catch {
    /* private window: it just may show again next visit */
  }
}

export default function LabNudge() {
  const { demo, current, chatOpen } = useSiteUI();
  const pathname = usePathname() ?? "";
  const [show, setShow] = useState(false);
  // Hidden while a Concept Lab block ([data-lab-promo]) is on screen - no point pointing at what they're looking at.
  const [promoInView, setPromoInView] = useState(false);
  const busy = demo.open || current !== null || chatOpen || promoInView;
  const skip = pathname.startsWith("/lab") || pathname.startsWith("/enroll") || pathname.startsWith("/admin");

  useEffect(() => {
    // Anyone who has been to a lab already knows about it.
    if (pathname.startsWith("/lab")) markDone();
    if (skip || done()) return;
    // Checked each time: scrolling goes on after the card has been closed.
    const fire = () => {
      if (!done() && quietLeft() === 0) setShow(true);
    };
    const timer = window.setTimeout(fire, 10_000);
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 0.6) fire();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname, skip]);

  useEffect(() => {
    const els = [...document.querySelectorAll("[data-lab-promo]")];
    if (els.length === 0) {
      setPromoInView(false);
      return;
    }
    const inView = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) inView.add(e.target);
        else inView.delete(e.target);
      }
      setPromoInView(inView.size > 0);
    });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  const visible = show && !busy && !skip;

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(LAB_NUDGE_EVENT, { detail: { visible } }));
  }, [visible]);

  function close() {
    setShow(false);
    startQuiet();
    markDone();
  }

  return (
    <div
      role="dialog"
      aria-label="Free Concept Lab"
      aria-hidden={!visible}
      className={`fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-[85] sm:left-5 sm:right-auto sm:w-[360px] lg:bottom-5
                  transition-all duration-500 ease-smooth ${visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"}`}
    >
      <div className="relative overflow-hidden rounded-2xl bg-[#121011] p-3.5 text-white shadow-lifted ring-1 ring-white/10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-red/30 blur-2xl" />
        <button
          type="button"
          onClick={close}
          tabIndex={visible ? 0 : -1}
          aria-label="Dismiss"
          className="absolute right-2 top-2 z-10 grid h-9 w-9 place-items-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white"
        >
          <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <div className="relative flex items-center gap-3 pr-8">
          <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-red/50">
            <FlaskIcon className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-red">New · Free</p>
            <p className="font-display text-[15px] font-bold leading-snug">See GATE topics move</p>
            <p className="mt-0.5 text-[12.5px] leading-snug text-white/65">Interactive simulators with real GATE questions. No sign-up.</p>
          </div>
        </div>
        <div className="relative mt-3 flex gap-2">
          <Link href="/lab" onClick={close} tabIndex={visible ? 0 : -1} className="btn-primary btn-sm flex-1 justify-center">
            Try a lab <span aria-hidden="true">→</span>
          </Link>
          <button
            type="button"
            onClick={close}
            tabIndex={visible ? 0 : -1}
            className="rounded-full px-4 text-sm font-semibold text-white/60 hover:text-white"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
