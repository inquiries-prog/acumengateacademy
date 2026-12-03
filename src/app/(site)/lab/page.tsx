import Link from "next/link";
import type { Metadata } from "next";
import DemoCtaBand from "@/components/courses/DemoCtaBand";
import LabHeroVisual from "@/components/lab/LabHeroVisual";
import KindBadge from "@/components/lab/KindBadge";
import LabHub from "@/components/lab/LabHub";
import WhatsAppLink from "@/components/site/WhatsAppLink";
import Reveal from "@/components/ui/Reveal";
import { getConceptLabs, getPageSeo, type LabListing as LabListingLike } from "@/lib/content";
import { LAB_KINDS, LAB_SEO, labKind, type LabKind } from "@/lib/labs";
import { PYQS } from "@/lib/lab/pyqs";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/**
 * Questions students (and Google) ask about the Concept Lab. Shown on the hub
 * and sent as FAQPage data, so the wording must stay true to how the lab works.
 */
const FAQ: { q: string; a: string }[] = [
  {
    q: "What is the Acumen Concept Lab?",
    a: "A set of free, interactive simulators for GATE topics that are hard to picture from a textbook - root locus, Bode and Nyquist plots, convolution, sampling, the hydraulic jump and more. You change the inputs and watch the result respond, with every formula worked out using your numbers. Each lab also has the theory, common GATE traps and official previous-year questions on that topic.",
  },
  {
    q: "Is it free? Do I need to sign up?",
    a: "Yes, it's free and there's no sign-up to use the simulators, the theory and the previous-year questions - including the official answer and the first step of each solution. A few extras (the full step-by-step solutions, the GATE exam mode, the fault lab and the downloadable lab report) unlock when you enter your name and phone number. There is no payment.",
  },
  {
    q: "Which GATE papers does it cover?",
    a: "Right now Electrical (EE), Electronics & Communication (EC) and Civil (CE): control systems, signals and systems, electronics, machines, power systems and open-channel flow. More topics are being added - you can suggest one on WhatsApp.",
  },
  {
    q: "Are the previous-year questions real GATE questions?",
    a: "Yes. They are taken from the official GATE 2022-2026 question papers and answer keys published by the organising IIT, and every answer has been re-solved and checked against the official key. Randomised questions in the workbench exam mode are clearly labelled \"Practice\" so they're never confused with real papers.",
  },
  {
    q: "Where should I start?",
    a: "Pick your level when you open the Concept Lab. If you're new to a subject, start with a Beginner lab such as Second-Order Step Response or Sampling & Aliasing; if you're revising, the Engineering Workbenches join eight GATE subjects into one system and end with a timed exam.",
  },
  {
    q: "Does it work on a phone?",
    a: "Yes - every lab works by touch and re-lays itself out for a phone screen. A laptop with a mouse or trackpad gives you the most room for the plots.",
  },
];

/** Groups for the always-visible list of every lab (what Google crawls from the hub). */
function groupLabs(labs: LabListingLike[]) {
  const groups = new Map<string, LabListingLike[]>();
  for (const l of labs.filter((x) => x.status === "live")) {
    const kind = labKind(l.slug);
    const key = kind === "lab" ? l.subject : LAB_KINDS[kind].plural;
    groups.set(key, [...(groups.get(key) ?? []), l]);
  }
  return [...groups.entries()];
}

/** Content comes from the database; see the note on the homepage. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/lab");
  return {
    title: seo?.meta_title ? { absolute: seo.meta_title } : "Concept Lab",
    description: seo?.meta_description,
    alternates: { canonical: "/lab" },
    openGraph: {
      type: "website",
      url: "/lab",
      title: "Acumen Concept Lab - free interactive GATE simulators",
      description: seo?.meta_description,
      siteName: "Acumen Gate Academy",
    },
    twitter: { card: "summary_large_image", title: "Acumen Concept Lab - free interactive GATE simulators", description: seo?.meta_description },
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

      {/* ------------------------------------------- what's what in here */}
      <section aria-labelledby="lab-kinds" className="section">
        <div className="container-site">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" />
              New here?
            </p>
            <h2 id="lab-kinds" className="mt-5 font-display text-display-sm">Lab, mission or workbench?</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/60">
              The Concept Lab has three kinds of simulator. They all use the same GATE formulas you learn in class - they
              differ in how much they cover at once.
            </p>
          </div>
          <div className="mt-9 grid gap-4 lg:grid-cols-3">
            {(Object.keys(LAB_KINDS) as LabKind[]).map((k, i) => {
              const kind = LAB_KINDS[k];
              const examples = labs.filter((l) => l.status === "live" && labKind(l.slug) === k);
              return (
                <Reveal key={k} delay={i * 90} className="h-full">
                  <div className="flex h-full flex-col rounded-3xl bg-[var(--lab-surface)] p-6 ring-1 ring-white/10">
                    <div className="flex items-center justify-between gap-3">
                      <KindBadge kind={k} className="px-3 py-1 text-[11px]" />
                      <span className="text-xs font-semibold text-white/45">⏱ {kind.time}</span>
                    </div>
                    <h3 className="mt-4 font-display text-xl font-bold">{kind.short}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/65">{kind.what}</p>
                    <ul className="mt-4 space-y-1.5 text-sm text-white/80">
                      {kind.gets.map((g) => (
                        <li key={g} className="flex gap-2">
                          <span className="text-red" aria-hidden="true">✓</span>
                          {g}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 rounded-xl bg-white/[0.04] px-3.5 py-2.5 text-[13px] leading-snug text-white/60">
                      <b className="text-white/85">Best for:</b> {kind.best}
                    </p>
                    {examples.length > 0 && (
                      <p className="mt-auto pt-4 text-[13px] text-white/50">
                        Try:{" "}
                        {examples.slice(0, 3).map((l, j) => (
                          <span key={l.slug}>
                            {j > 0 && " · "}
                            <Link href={`/lab/${l.slug}`} className="font-bold text-red hover:underline">
                              {l.title.split(":")[0]}
                            </Link>
                          </span>
                        ))}
                      </p>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </div>
          <p className="mt-6 text-sm text-white/50">
            <b className="text-white/75">Using it with your coaching:</b> open the topic lab after the class on that topic,
            and the workbench exam when you revise. The labs show the idea; your mentor teaches you to solve GATE questions
            on it fast.
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------ labs */}
      <section id="labs" className="section scroll-mt-28">
        <div className="container-site">
          <LabHub labs={labs} />
        </div>
      </section>

      {/* ------------------------------------------ every lab, by subject */}
      {/* Always in the HTML: the interactive hub above shows one level at a
          time, so this is how Google (and anyone scanning) reaches every lab. */}
      <section aria-labelledby="all-labs" className="pb-16 md:pb-20">
        <div className="container-site">
          <h2 id="all-labs" className="font-display text-display-sm">Every lab, by subject</h2>
          <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {groupLabs(labs).map(([subject, list]) => (
              <div key={subject}>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-red">{subject}</h3>
                <ul className="mt-3 space-y-3">
                  {list.map((l) => (
                    <li key={l.slug}>
                      <Link href={`/lab/${l.slug}`} className="group block">
                        <span className="font-display text-[15px] font-bold text-white group-hover:text-red">{l.title}</span>
                        <span className="mt-0.5 block text-[13px] leading-snug text-white/50">
                          GATE {l.branches.join(", ")} · {l.level[0].toUpperCase() + l.level.slice(1)} · {l.minutes} min
                          {PYQS[l.slug]?.length ? ` · ${PYQS[l.slug].length} PYQs` : ""}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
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

      {/* ------------------------------------------------------------- FAQ */}
      <section aria-labelledby="lab-faq" className="section">
        <div className="container-site grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" />
              Questions
            </p>
            <h2 id="lab-faq" className="mt-5 font-display text-display-sm">About the Concept Lab</h2>
          </div>
          <div className="space-y-2.5">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-2xl bg-white/[0.04] ring-1 ring-white/10 open:bg-white/[0.06]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-display text-[15px] font-bold text-white [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-xl text-red transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="px-5 pb-5 text-[14.5px] leading-relaxed text-white/65">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <DemoCtaBand source="Concept Lab hub" heading="Like learning this way? Try a live class, free." />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              "@id": `${siteUrl}/lab#page`,
              url: `${siteUrl}/lab`,
              name: "Acumen Concept Lab",
              description: "Free interactive GATE simulators with official previous-year questions.",
              isAccessibleForFree: true,
              inLanguage: "en",
              publisher: { "@type": "EducationalOrganization", name: "Acumen Gate Academy", url: siteUrl },
              mainEntity: {
                "@type": "ItemList",
                itemListElement: labs
                  .filter((l) => l.status === "live")
                  .map((l, i) => ({
                    "@type": "ListItem",
                    position: i + 1,
                    url: `${siteUrl}/lab/${l.slug}`,
                    name: LAB_SEO[l.slug]?.title ?? l.title,
                  })),
              },
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
                { "@type": "ListItem", position: 2, name: "Concept Lab", item: `${siteUrl}/lab` },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ]),
        }}
      />
    </>
  );
}

