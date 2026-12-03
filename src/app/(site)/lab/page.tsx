import Link from "next/link";
import type { Metadata } from "next";
import DemoCtaBand from "@/components/courses/DemoCtaBand";
import LabHeroVisual from "@/components/lab/LabHeroVisual";
import LabHub from "@/components/lab/LabHub";
import WhatsAppLink from "@/components/site/WhatsAppLink";
import Reveal from "@/components/ui/Reveal";
import { getConceptLabs, getPageSeo } from "@/lib/content";

/** Content comes from the database; see the note on the homepage. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/lab");
  return {
    title: seo?.meta_title ? { absolute: seo.meta_title } : "Concept Lab",
    description: seo?.meta_description,
    alternates: { canonical: "/lab" },
  };
}

const STEPS = [
  {
    n: "01",
    title: "Move a slider",
    body: "Change the discharge, a damping ratio, a sampling rate - whatever the topic turns on.",
    icon: (
      <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none" aria-hidden="true">
        <path d="M5 11h22M5 21h22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
        <path d="M5 11h12M5 21h6" stroke="#E31E24" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="17" cy="11" r="3.4" fill="#fff" stroke="#E31E24" strokeWidth="2" />
        <circle cx="11" cy="21" r="3.4" fill="#fff" stroke="#E31E24" strokeWidth="2" />
      </svg>
    ),
  },
  {
    n: "02",
    title: "Watch the physics respond",
    body: "The plot, the water, the poles move instantly - so you see cause and effect, not just a final answer.",
    icon: (
      <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none" aria-hidden="true">
        <path d="M3 22c4 0 5-12 9-12s5 8 8 8 4-5 9-5" stroke="#E31E24" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M3 27h26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
      </svg>
    ),
  },
  {
    n: "03",
    title: "See the formula with your numbers",
    body: "Every result is worked out step by step with the values you set - exactly how you'd solve it in GATE.",
    icon: (
      <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none" aria-hidden="true">
        <rect x="4" y="5" width="24" height="22" rx="4" stroke="currentColor" strokeWidth="2" opacity="0.35" />
        <path d="M9 12h6M12 9v6M18 12h5M9 21l4-4M13 21l-4-4M18 19h5M18 22h5" stroke="#E31E24" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
];

/**
 * The Concept Lab hub (/lab): a dark "lab zone" - hero with a live-looking
 * console, how the labs work, the labs themselves, what's being built, and a
 * way to ask for the next topic.
 */
export default async function LabHubPage() {
  const labs = await getConceptLabs();
  const liveCount = labs.filter((l) => l.status === "live").length;
  const soonCount = labs.filter((l) => l.status === "soon").length;

  return (
    <>
      {/* ------------------------------------------------------------ hero */}
      <section className="relative">
        <div className="container-site grid items-center gap-14 pb-16 pt-12 md:pb-24 md:pt-16 lg:grid-cols-[1.05fr_1fr]">
          <Reveal>
            <p className="eyebrow">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red" aria-hidden="true" />
              Concept Lab
            </p>
            <h1 className="mt-6 text-display-xl">
              See the theory <span className="bg-gradient-to-r from-red via-[#FF6B6F] to-amber-300 bg-clip-text text-transparent">work.</span>
            </h1>
            <p className="lede mt-6 max-w-xl text-base sm:text-lg">
              Interactive simulators for the GATE topics students find hardest to picture. Move a slider and watch the
              physics respond - with every formula worked out using your numbers.
            </p>
            <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 sm:flex sm:max-w-none sm:gap-x-10">
              {[
                [String(liveCount), liveCount === 1 ? "lab live now" : "labs live now"],
                [String(soonCount), "being built"],
                ["₹0", "free, no sign-up"],
              ].map(([v, k]) => (
                <div key={k}>
                  <dd className="font-display text-2xl font-extrabold text-white sm:text-3xl">{v}</dd>
                  <dt className="mt-0.5 text-[10px] font-bold uppercase leading-tight tracking-[0.12em] text-white/45 sm:text-xs">{k}</dt>
                </div>
              ))}
            </dl>
            <a href="#labs" className="btn-primary mt-9">
              Explore the labs
              <span aria-hidden="true">↓</span>
            </a>
          </Reveal>
          <Reveal variant="right" distance="lg" delay={120}>
            <LabHeroVisual />
          </Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------- how it works */}
      <section className="border-y border-white/[0.07] bg-white/[0.02]">
        <div className="container-site grid gap-px py-2 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 100} className="h-full">
              <div className="flex h-full gap-4 px-2 py-8 md:px-6">
                <span className="text-white/80">{s.icon}</span>
                <div>
                  <p className="font-mono text-[11px] font-bold text-red">{s.n}</p>
                  <h3 className="mt-1 font-display text-lg font-bold">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/60">{s.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ labs */}
      <section id="labs" className="section scroll-mt-28">
        <div className="container-site">
          <LabHub labs={labs} />
        </div>
      </section>

      {/* ------------------------------------------------- workbench teaser */}
      <section className="pb-16 md:pb-24">
        <div className="container-site">
          <Reveal distance="lg">
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#241c1d] via-[#1a1617] to-[#121011] p-7 sm:p-10">
              <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-red/20 blur-3xl" />
              <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">New · Engineering Workbench</p>
                  <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">One complete system. Eight GATE subjects.</h2>
                  <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/65">
                    A full ECE receiver and a full EE drive - eight stages each, from device physics to control - that you
                    can tune, break and repair. Find the faulty stage, hit design targets, then sit a timed exam of official
                    GATE questions with the GATE calculator.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <Link href="/lab/ece-workbench" className="btn-primary btn-sm">
                      ECE: Radio receiver →
                    </Link>
                    <Link href="/lab/ee-workbench" className="inline-flex items-center rounded-full bg-white px-4 py-2 text-sm font-bold text-charcoal transition-transform hover:-translate-y-0.5">
                      EE: Variable-speed drive →
                    </Link>
                  </div>
                </div>
                <ul className="grid grid-cols-2 gap-2.5">
                  {["Fault Lab call-outs", "Timed GATE exam mode", "Official PYQs per stage", "Your lab report"].map((t) => (
                    <li key={t} className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white/85">
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* --------------------------------------------------- next topic ask */}
      <section className="pb-6">
        <div className="container-site">
          <Reveal>
            <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-dashed border-white/15 px-6 py-7 sm:flex-row sm:items-center sm:px-8">
              <div>
                <h2 className="font-display text-xl font-bold">Which topic should we build next?</h2>
                <p className="mt-1 text-sm text-white/60">
                  Tell us the concept you wish you could see. The most requested ones get built first.
                </p>
              </div>
              <WhatsAppLink
                message="Hi Acumen! For the Concept Lab, please build a simulator for: "
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-charcoal transition-transform hover:-translate-y-0.5"
              >
                Suggest a topic on WhatsApp →
              </WhatsAppLink>
            </div>
          </Reveal>
        </div>
      </section>

      <DemoCtaBand source="Concept Lab hub" heading="Like learning this way? Try a live class, free." />
    </>
  );
}
