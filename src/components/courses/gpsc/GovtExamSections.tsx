import BranchArt from "@/components/courses/BranchArt";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import type { GovtExamContent } from "@/lib/govt-exam-content";
import GpscPattern from "./GpscPattern";

/**
 * The sections the SSC JE and RRB JE course pages add, in the same visual
 * language as the GPSC page: what the exam is, the posts, the exam pattern,
 * how our classes run, and the official links. Content: govt-exam-content.ts.
 */

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="eyebrow">
      <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" />
      {children}
    </p>
  );
}

function ExternalArrow({ className = "" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
      <path d="M7 13L13 7m0 0H8m5 0v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function GovtAbout({ exam, art }: { exam: GovtExamContent; art: string }) {
  return (
    <section id="about-exam" className="section section-alt scroll-mt-40">
      <div className="container-site grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
        <Reveal variant="left">
          <Eyebrow>About the exam</Eyebrow>
          <h2 className="h-section mt-5">{exam.about.heading}</h2>
          {exam.about.body.map((p) => (
            <p key={p} className="mt-4 text-[15px] leading-relaxed text-body sm:text-base">
              {p}
            </p>
          ))}
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
            {exam.links.map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-red hover:underline"
              >
                {l.label} <ExternalArrow />
              </a>
            ))}
          </div>
        </Reveal>

        <Reveal variant="right" delay={100}>
          <div className="relative isolate overflow-hidden rounded-3xl bg-charcoal bg-dark-sheen p-6 text-white shadow-lifted sm:p-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 w-56 opacity-40">
              <BranchArt code={art} tone="dark" className="w-full" />
            </div>
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-red/30 blur-3xl animate-glow-b" />
            <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">{exam.name} at a glance</p>
            <dl className="relative mt-5 grid grid-cols-2 gap-3">
              {exam.about.facts.map((f, i) => (
                <div
                  key={f.k}
                  className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10 animate-pop"
                  style={{ animationDelay: `${200 + i * 90}ms` }}
                >
                  <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">{f.k}</dt>
                  <dd className="mt-1.5 font-display text-[15px] font-extrabold leading-snug text-white sm:text-base">{f.v}</dd>
                </div>
              ))}
            </dl>
            <p className="relative mt-7 text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">{exam.eligibilityLabel}</p>
            <dl className="relative mt-3 space-y-2.5">
              {exam.eligibility.map((e) => (
                <div key={e.k} className="flex gap-3 text-sm">
                  <dt className="w-[6.25rem] shrink-0 font-bold text-white">{e.k}</dt>
                  <dd className="leading-snug text-white/70">{e.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </div>

      <div className="container-site mt-12">
        <Reveal>
          <p className="text-center text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{exam.employersLabel}</p>
        </Reveal>
        <ul className="mt-4 flex flex-wrap justify-center gap-2.5">
          {exam.employers.map((d, i) => (
            <Reveal as="li" key={d} delay={i * 40} variant="pop">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-charcoal shadow-chip">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-red" />
                {d}
              </span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function GovtPosts({ exam }: { exam: GovtExamContent }) {
  return (
    <section id="posts" className="section scroll-mt-40">
      <div className="container-site">
        <SectionHeading align="center" eyebrow="Posts" title={exam.postsTitle} lede={exam.postsLede} />
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {exam.posts.map((c, i) => {
            const main = i === 0;
            return (
              <Reveal as="li" key={c.name} delay={i * 110} distance="lg" className="h-full">
                <div
                  className={`relative flex h-full flex-col overflow-hidden rounded-3xl border p-6 transition-all duration-300 ease-smooth hover:-translate-y-1 sm:p-7 ${
                    main ? "border-red/40 bg-white shadow-lifted ring-1 ring-red/20" : "border-line bg-white shadow-card"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute right-5 -top-5 font-display text-[8rem] font-extrabold leading-none ${
                      main ? "text-red/[0.08]" : "text-charcoal/[0.05]"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span
                    className={`relative self-start rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide ${
                      main ? "bg-red text-white shadow-red-glow" : "bg-charcoal text-white"
                    }`}
                  >
                    {c.tag}
                  </span>
                  <h3 className="relative mt-4 font-display text-2xl font-extrabold text-charcoal">{c.name}</h3>
                  <p className="relative mt-2 text-[15px] leading-relaxed text-body">{c.summary}</p>
                  <ul className="relative mt-5 space-y-2">
                    {c.points.map((p) => (
                      <li key={p} className="flex items-start gap-2.5 text-sm font-semibold leading-snug text-charcoal">
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-red/10 text-red">
                          <svg width="10" height="10" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path d="M4.5 10.5l3.5 3.5L15.5 6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                  <div className="relative mt-auto pt-6">
                    <p className="rounded-xl bg-offwhite px-3.5 py-2.5 text-xs font-semibold text-charcoal">{c.foot}</p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function GovtExamPattern({ exam }: { exam: GovtExamContent }) {
  return (
    <section id="exam-pattern" className="section section-alt scroll-mt-40">
      <div className="container-site">
        <SectionHeading align="center" eyebrow="Exam pattern" title={exam.patternTitle} lede={exam.patternLede} />
        <div className="mt-10">
          <GpscPattern tracks={exam.tracks} negativeNote={exam.negativeNote} />
        </div>
      </div>
    </section>
  );
}

export function GovtProgram({ exam, alt = false }: { exam: GovtExamContent; alt?: boolean }) {
  return (
    <section id="how-it-works" className={`section scroll-mt-40 ${alt ? "section-alt" : ""}`}>
      <div className="container-site">
        <SectionHeading
          eyebrow={`Our ${exam.name} classes`}
          title="How the course is taught"
          lede="The technical paper that decides your rank, taught by our GATE faculty, with the general sections kept on schedule beside it."
        />
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {exam.program.map((s, i) => (
            <Reveal as="li" key={s.step} delay={i * 90} distance="lg" className="h-full">
              <div className="group relative h-full rounded-3xl border border-line bg-white p-6 shadow-card transition-all duration-300 ease-smooth hover:-translate-y-1 hover:border-red/30 hover:shadow-card-hover">
                <span className="font-display text-4xl font-extrabold text-red/20 transition-colors duration-300 group-hover:text-red">
                  {s.step}
                </span>
                <h3 className="mt-3 text-lg">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-body">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** The official links, for the syllabus section's side column. */
export function GovtOfficialLinks({ exam }: { exam: GovtExamContent }) {
  return (
    <div className="mt-6 rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">Official {exam.name} notices</p>
      <p className="mt-2 text-sm leading-relaxed text-body">
        The syllabus and pattern are set in each year&apos;s official notice. Read the one for your year before you apply.
      </p>
      {exam.links.map((l) => (
        <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm mt-3 w-full">
          {l.label}
          <ExternalArrow />
        </a>
      ))}
    </div>
  );
}
