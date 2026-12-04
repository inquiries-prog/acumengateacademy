import Link from "next/link";

/**
 * The hero's door into the Concept Lab (client, Dec 2026). A white card in
 * the same turning red-amber ring as the header's Concept Lab item, with a
 * tiny dark "scope" where a step response draws itself - so it reads as a
 * live tool, not another badge. One tap on a phone; fits a 390px screen.
 */
export default function HeroLabCapsule({ delay = 0, className = "" }: { delay?: number; className?: string }) {
  return (
    <Link
      href="/lab"
      className={`lab-capsule group mt-6 block w-full max-w-[26rem] self-start animate-reveal ${className}`}
      style={{ animationDelay: `${delay}ms` }}
      aria-label="New and free: try the Acumen Concept Lab - interactive GATE simulators"
    >
      <span className="flex items-center gap-3 rounded-[1.27rem] bg-white p-2 pr-3">
        {/* The scope: a second-order step response tracing itself on a dark screen. */}
        <span className="relative grid h-14 w-[4.5rem] shrink-0 place-items-center overflow-hidden rounded-[0.95rem] bg-[#141112]">
          <svg viewBox="0 0 72 56" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <pattern id="cap-grid" width="12" height="12" patternUnits="userSpaceOnUse">
                <path d="M12 0H0V12" fill="none" stroke="rgba(255,255,255,0.07)" />
              </pattern>
            </defs>
            <rect width="72" height="56" fill="url(#cap-grid)" />
            <path d="M6 22H68" stroke="#FCD34D" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
            <path
              className="lab-trace"
              pathLength={1}
              d="M6 46 C14 46 15 12 22 12 C28 12 29 28 34 26 C38 24 40 19 44 21 C48 23 50 23 54 22 L68 22"
              fill="none"
              stroke="#FF5A5F"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[7.5px] font-extrabold uppercase tracking-wider text-white/70">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red" />
            live
          </span>
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-red">
            New · Free · Concept Lab
          </span>
          <span className="mt-0.5 block font-display text-[15px] font-bold leading-snug text-charcoal sm:text-base">
            See GATE topics move - try a live simulator
          </span>
        </span>

        <span
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red text-white shadow-red-glow transition-transform duration-300 group-hover:translate-x-0.5"
        >
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
            <path d="M4 10h12m0 0l-5-5m5 5l-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </span>
    </Link>
  );
}
