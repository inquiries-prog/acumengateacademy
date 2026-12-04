import Link from "next/link";
import KindBadge from "@/components/lab/KindBadge";
import LabHeroVisual from "@/components/lab/LabHeroVisual";
import Reveal from "@/components/ui/Reveal";
import type { LabListing } from "@/lib/content";
import { LAB_KINDS, labKind, type LabKind } from "@/lib/labs";

/**
 * Homepage Concept Lab section, after the courses (client, Dec 2026).
 *
 * The strip under the hero already shows lab cards, so this one explains the
 * idea instead: a live lab console on one side (the hub's animated visual -
 * no simulator code loads here) and the three steps of using a lab on the
 * other, then the three kinds of lab. Framed as "see the idea"; the course
 * is where you learn to solve it fast (client: promote, never overtake the
 * coaching).
 */
const STEPS = [
  { n: "01", t: "Move a slider", d: "Change the gain, the discharge or the damping - every input is yours to play with." },
  { n: "02", t: "Watch it respond", d: "Plots, poles and water surfaces update instantly, with each formula worked out using your numbers." },
  { n: "03", t: "Solve real GATE PYQs", d: "Official 2022-2026 questions on the same topic, with the answer key and the first step free." },
];

export default function ConceptLabSection({ labs }: { labs: LabListing[] }) {
  const live = labs.filter((l) => l.status === "live");
  if (live.length === 0) return null;
  const count = (k: LabKind) => live.filter((l) => labKind(l.slug) === k).length;
  const kinds = (["lab", "mission", "workbench"] as LabKind[]).filter((k) => count(k) > 0);

  return (
    <section aria-labelledby="home-lab" data-lab-promo className="relative isolate overflow-hidden bg-[#121011] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid-texture opacity-[0.05]" />
      {/* The section below ("Why Acumen") opens on charcoal with a light sheen and a red glow at its
          top-left. Fade into exactly that, so the two dark sections run together instead of meeting at a seam. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-72 bg-[linear-gradient(180deg,rgba(35,31,32,0)_0%,#2c2829_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-72 bg-[radial-gradient(70%_100%_at_12%_100%,rgba(227,30,36,0.2),transparent_60%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-10 -z-10 h-[32rem] w-[32rem] rounded-full bg-red/20 blur-3xl animate-glow-a" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 bottom-0 -z-10 h-[28rem] w-[28rem] rounded-full bg-amber-400/[0.07] blur-3xl" />

      <div className="container-site relative py-16 md:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/80 ring-1 ring-white/10">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red" aria-hidden="true" />
              How the Concept Lab works
            </p>
            <h2 id="home-lab" className="mt-5 font-display text-[2rem] font-extrabold leading-[1.08] tracking-tight text-white sm:text-display-md">
              Don&apos;t just read the theory.{" "}
              <span className="bg-gradient-to-r from-[#FF5A5F] to-amber-300 bg-clip-text text-transparent">Play with it.</span>
            </h2>
            <p className="mt-4 max-w-lg text-[15.5px] leading-relaxed text-white/65">
              Free simulators for the GATE topics students find hardest to picture. See the idea here - then learn to solve
              it fast with our mentors in class.
            </p>

            <ol className="mt-8 space-y-3">
              {STEPS.map((s) => (
                <li key={s.n} className="flex gap-4 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10">
                  <span className="font-display text-[1.6rem] font-extrabold leading-none text-transparent [-webkit-text-stroke:1.2px_rgba(255,90,95,0.9)]">
                    {s.n}
                  </span>
                  <span>
                    <span className="block font-display text-[15.5px] font-bold text-white">{s.t}</span>
                    <span className="mt-0.5 block text-[13.5px] leading-relaxed text-white/60">{s.d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal variant="scale" delay={120}>
            <div className="px-2 sm:px-8 lg:px-6">
              <LabHeroVisual />
            </div>
          </Reveal>
        </div>

        <Reveal delay={160}>
          <div className="mt-12 grid gap-3 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-stretch">
            {kinds.map((k) => (
              <div key={k} className="flex flex-col gap-2 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10">
                <div className="flex items-center justify-between gap-2">
                  <KindBadge kind={k} />
                  <span className="font-display text-lg font-extrabold text-white">{count(k)}</span>
                </div>
                <p className="text-[13px] leading-snug text-white/60">{LAB_KINDS[k].short}</p>
              </div>
            ))}
            <div className="flex flex-col justify-center gap-2 sm:col-span-3 lg:col-span-1 lg:pl-3">
              <Link href="/lab" className="btn-primary justify-center whitespace-nowrap">
                Open the Concept Lab <span aria-hidden="true">→</span>
              </Link>
              <Link href="/lab#lab-kinds" className="text-center text-[13px] font-semibold text-white/55 underline-offset-4 hover:text-white hover:underline">
                What&apos;s the difference?
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
