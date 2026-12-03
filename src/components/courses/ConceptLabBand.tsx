import Link from "next/link";
import KindBadge from "@/components/lab/KindBadge";
import LabArt from "@/components/lab/LabArt";
import Reveal from "@/components/ui/Reveal";
import type { LabListing } from "@/lib/content";
import { labKind } from "@/lib/labs";

/**
 * A compact Concept Lab block for the course pages. Deliberately a
 * supporting act, not a rival to the course: one dark panel, a few labs, and
 * copy that frames the lab as "see the idea" and the course as "learn to
 * solve it" (client, Dec 2026: promote the labs without overtaking the
 * coaching).
 */
export default function ConceptLabBand({
  labs,
  heading,
  lede,
}: {
  labs: LabListing[];
  heading: string;
  lede: string;
}) {
  if (labs.length === 0) return null;
  const shown = labs.slice(0, 4);

  return (
    <Reveal>
      <div className="relative overflow-hidden rounded-[2rem] bg-[#121011] p-6 text-white sm:p-8 lg:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid-texture opacity-[0.05]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-red/20 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">⚗ Free · Concept Lab</p>
            <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight text-white sm:text-[1.7rem]">{heading}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-white/65">{lede}</p>
            <Link
              href="/lab"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-charcoal transition-transform hover:-translate-y-0.5"
            >
              See all labs <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {shown.map((l) => (
              <li key={l.slug}>
                <Link
                  href={`/lab/${l.slug}`}
                  className="group flex h-full items-center gap-3 rounded-2xl bg-white/[0.05] p-2.5 pr-4 ring-1 ring-white/10 transition-all hover:-translate-y-0.5 hover:ring-red/40"
                >
                  <span className="block h-14 w-24 shrink-0 overflow-hidden rounded-xl bg-charcoal">
                    <LabArt slug={l.slug} subject={l.subject} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-[14px] font-bold leading-snug text-white group-hover:text-red">
                      {l.title}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-white/50">
                      <KindBadge kind={labKind(l.slug)} className="px-2 text-[9.5px]" />
                      {l.minutes} min
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Reveal>
  );
}
