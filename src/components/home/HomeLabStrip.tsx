import Link from "next/link";
import KindBadge from "@/components/lab/KindBadge";
import LabArt from "@/components/lab/LabArt";
import { FlaskIcon } from "@/components/site/ConceptLabNav";
import type { LabListing } from "@/lib/content";
import { labKind } from "@/lib/labs";

/**
 * A slim Concept Lab strip straight under the hero (client, Dec 2026: the
 * homepage section was too far down for students to find it). Built for a
 * phone first: one line of copy, then lab cards that swipe sideways with
 * snap points; on a laptop they sit in a row. Each card is a real link to
 * its lab, so a student is one tap from a simulator.
 */
const FEATURED = ["root-locus", "hydraulic-jump", "profile-levelling", "second-order-step-response", "ee-workbench", "ece-workbench", "convolution"];

export default function HomeLabStrip({ labs }: { labs: LabListing[] }) {
  const live = labs.filter((l) => l.status === "live");
  if (live.length === 0) return null;
  const bySlug = new Map(live.map((l) => [l.slug, l]));
  const shown = [...FEATURED.map((s) => bySlug.get(s)).filter((l): l is LabListing => !!l), ...live.filter((l) => !FEATURED.includes(l.slug))].slice(0, 5);

  return (
    <section aria-labelledby="lab-strip" data-lab-promo className="relative overflow-hidden bg-[#121011] py-6 text-white sm:py-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid-texture opacity-[0.05]" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-red/25 blur-3xl" />

      <div className="container-site relative">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-red">
              <FlaskIcon className="h-4 w-4 text-white" /> New · Free · Concept Lab
            </p>
            <h2 id="lab-strip" className="mt-1.5 font-display text-[1.15rem] font-extrabold leading-snug text-white sm:text-2xl">
              Try a GATE simulator - no sign-up
            </h2>
          </div>
          <Link
            href="/lab"
            className="hidden shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-charcoal transition-transform hover:-translate-y-0.5 sm:inline-flex"
          >
            All {live.length} labs <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* Phone: a sideways swipe with the next card peeking in, so it's clearly scrollable. */}
        <ul className="no-scrollbar -mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
          {shown.map((l, i) => (
            <li key={l.slug} className={`w-[72%] shrink-0 snap-start sm:w-auto ${i >= 3 ? "sm:hidden lg:block" : ""}`}>
              <Link
                href={`/lab/${l.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white/[0.06] ring-1 ring-white/10 transition-all hover:-translate-y-0.5 hover:ring-red/50"
              >
                <span className="block h-20 overflow-hidden bg-charcoal">
                  <LabArt slug={l.slug} subject={l.subject} />
                </span>
                <span className="flex flex-1 flex-col p-3">
                  <span className="font-display text-[14px] font-bold leading-snug text-white group-hover:text-red">{l.title}</span>
                  <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-2 text-[11px] text-white/55">
                    <KindBadge kind={labKind(l.slug)} className="px-2 text-[9.5px]" />
                    GATE {l.branches.join(" · ")} · {l.minutes} min
                  </span>
                </span>
              </Link>
            </li>
          ))}
          {/* Phone: the last card in the swipe is the way to every lab. */}
          <li className="w-[45%] shrink-0 snap-start sm:hidden">
            <Link
              href="/lab"
              className="flex h-full min-h-[150px] flex-col items-center justify-center gap-2 rounded-2xl bg-red text-center text-sm font-bold text-white"
            >
              <span aria-hidden="true" className="text-2xl">
                →
              </span>
              See all {live.length} labs
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
