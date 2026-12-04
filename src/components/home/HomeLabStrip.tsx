import Link from "next/link";
import LabArt from "@/components/lab/LabArt";
import { FlaskIcon } from "@/components/site/ConceptLabNav";
import type { LabListing } from "@/lib/content";
import { labKind, type LabKind } from "@/lib/labs";

/**
 * The Concept Lab "console" straight under the hero (client, Dec 2026: the
 * homepage section was too far down, and most students are on phones).
 *
 * A dark panel floating on the white page inside a slowly turning ring - not
 * a full-bleed band, which merged into the dark carousel below it. Desktop:
 * a headline column beside a row of live lab cards. Phone: the headline,
 * then the cards as a sideways swipe with the next one peeking in, then one
 * full-width button. Every card is a real link to its lab.
 */
const FEATURED = ["root-locus", "hydraulic-jump", "profile-levelling", "second-order-step-response", "ee-workbench", "ece-workbench", "convolution"];

const KIND_TINT: Record<LabKind, { glow: string; label: string; text: string }> = {
  lab: { glow: "rgba(227,30,36,0.38)", label: "Topic lab", text: "text-[#FF8A8D]" },
  mission: { glow: "rgba(56,189,248,0.32)", label: "Mission", text: "text-sky-300" },
  workbench: { glow: "rgba(252,211,77,0.30)", label: "Workbench", text: "text-amber-300" },
};

export default function HomeLabStrip({ labs }: { labs: LabListing[] }) {
  const live = labs.filter((l) => l.status === "live");
  if (live.length === 0) return null;
  const bySlug = new Map(live.map((l) => [l.slug, l]));
  const shown = [
    ...FEATURED.map((s) => bySlug.get(s)).filter((l): l is LabListing => !!l),
    ...live.filter((l) => !FEATURED.includes(l.slug)),
  ].slice(0, 6);
  const branches = [...new Set(live.flatMap((l) => l.branches))].join(" · ");

  return (
    <section aria-labelledby="lab-strip" data-lab-promo className="relative bg-white pb-12 pt-4 sm:pb-16 sm:pt-6">
      <div className="container-site">
        <div className="lab-console">
          <div className="relative overflow-hidden rounded-[calc(2rem-1.5px)] bg-[#121011] text-white">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid-texture opacity-[0.06]" />
            <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-40 h-[26rem] w-[26rem] rounded-full bg-red/25 blur-3xl animate-glow-a" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 right-0 h-[22rem] w-[22rem] rounded-full bg-amber-400/[0.08] blur-3xl" />

            <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[0.78fr_2fr] lg:items-center lg:gap-10 lg:p-10">
              {/* ------------------------------------------- headline */}
              <div>
                <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] py-1 pl-1.5 pr-3 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-white/80 ring-1 ring-white/10">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-red/90">
                    <FlaskIcon className="h-3.5 w-3.5 text-white" />
                  </span>
                  New · Free · Concept Lab
                </p>
                <h2 id="lab-strip" className="mt-4 font-display text-[1.6rem] font-extrabold leading-[1.1] tracking-tight text-white sm:text-[2rem]">
                  See the theory <span className="bg-gradient-to-r from-[#FF5A5F] to-amber-300 bg-clip-text text-transparent">move.</span>
                </h2>
                <p className="mt-3 max-w-sm text-[14.5px] leading-relaxed text-white/65">
                  Drag a slider, watch the graph respond, then solve the real GATE questions on it. No sign-up.
                </p>
                <ul className="mt-5 flex flex-wrap gap-2 text-[11.5px] font-bold text-white/80">
                  <li className="rounded-full bg-white/[0.07] px-3 py-1 ring-1 ring-white/10">{live.length} simulators</li>
                  <li className="rounded-full bg-white/[0.07] px-3 py-1 ring-1 ring-white/10">GATE {branches}</li>
                  <li className="rounded-full bg-white/[0.07] px-3 py-1 ring-1 ring-white/10">Official PYQs</li>
                </ul>
                <Link
                  href="/lab"
                  className="group mt-6 hidden items-center gap-2 rounded-full bg-white py-2.5 pl-5 pr-2.5 text-sm font-bold text-charcoal shadow-lifted transition-transform hover:-translate-y-0.5 lg:inline-flex"
                >
                  Explore all {live.length} labs
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-red text-white transition-transform group-hover:translate-x-0.5">→</span>
                </Link>
              </div>

              {/* ------------------------------------------- live lab cards */}
              <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-0">
                {shown.map((l, i) => {
                  const kind = labKind(l.slug);
                  const tint = KIND_TINT[kind];
                  return (
                    <li key={l.slug} className={`w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-auto ${i >= 3 ? "lg:hidden" : ""}`}>
                      <Link
                        href={`/lab/${l.slug}`}
                        className="group relative flex h-full flex-col overflow-hidden rounded-[1.35rem] bg-white/[0.045] ring-1 ring-white/10 transition-all duration-300 hover:-translate-y-1 hover:bg-white/[0.07] hover:ring-white/25 hover:shadow-[0_24px_50px_-24px_rgba(227,30,36,0.6)]"
                        style={{ "--glow": tint.glow } as React.CSSProperties}
                      >
                        <span className="relative block h-28 overflow-hidden sm:h-32 lg:h-[6.5rem]">
                          <span aria-hidden="true" className="lab-card-glow absolute inset-0 opacity-70 transition-opacity duration-300 group-hover:opacity-100" />
                          <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-[1.06]">
                            <LabArt slug={l.slug} subject={l.subject} />
                          </span>
                          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white/85 backdrop-blur-sm">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red" /> Live
                          </span>
                          <span className="absolute right-2.5 top-2.5 rounded-full bg-black/45 px-2 py-0.5 text-[9.5px] font-bold text-white/80 backdrop-blur-sm">
                            {l.minutes} min
                          </span>
                        </span>
                        <span className="flex flex-1 flex-col gap-1.5 p-3.5">
                          <span className={`text-[9.5px] font-extrabold uppercase tracking-[0.14em] ${tint.text}`}>
                            {tint.label} · GATE {l.branches.join(" · ")}
                          </span>
                          <span className="font-display text-[15px] font-bold leading-snug text-white">{l.title}</span>
                          <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[12px] font-bold text-white/55 transition-colors group-hover:text-white">
                            Open the lab
                            <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
                              →
                            </span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <Link
                href="/lab"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-bold text-charcoal lg:hidden"
              >
                Explore all {live.length} labs <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
