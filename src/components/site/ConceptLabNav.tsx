import Link from "next/link";

/**
 * "Concept Lab" in the header - deliberately not like the other nav links.
 *
 * A dark pill with a slowly turning red-to-amber light ring, a small flask
 * whose bubbles rise, and a "New" tag. It has to pull the eye without
 * competing with the red "Free Demo" button, so it is charcoal, not red. The
 * ring turns solid red on the lab pages. Motion stops under reduced motion
 * (CSS in globals.css, .lab-nav).
 */

export function FlaskIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`lab-flask ${className}`}>
      <path
        d="M9.5 3h5M10.5 3v5.2L5.6 17.4A2.4 2.4 0 007.7 21h8.6a2.4 2.4 0 002.1-3.6L13.5 8.2V3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M7.3 15h9.4l1.3 2.6a1.3 1.3 0 01-1.2 1.9H7.2A1.3 1.3 0 016 17.6z" fill="#E31E24" />
      <circle className="lab-bubble lab-bubble-1" cx="10.5" cy="16.6" r="0.9" fill="#fff" />
      <circle className="lab-bubble lab-bubble-2" cx="13.2" cy="17.2" r="0.7" fill="#fff" />
      <circle className="lab-bubble lab-bubble-3" cx="12" cy="16" r="0.6" fill="#FCD34D" />
    </svg>
  );
}

export default function ConceptLabNav({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link href={href} className={`lab-nav group/lab ${active ? "is-active" : ""}`} aria-current={active ? "page" : undefined}>
      <span className="lab-nav-inner inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-charcoal py-[calc(0.35rem)] pl-2.5 pr-3.5 text-[length:var(--hdr-nav-fs)] font-semibold text-white transition-[font-size,background-color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/lab:bg-[#2E292A]">
        <FlaskIcon className="h-[1.15em] w-[1.15em] shrink-0" />
        {label}
      </span>
      <span className="absolute -right-1.5 -top-2 rounded-full bg-red px-1.5 py-px text-[9px] font-extrabold uppercase leading-[14px] tracking-wide text-white shadow-red-glow">
        New
      </span>
    </Link>
  );
}
