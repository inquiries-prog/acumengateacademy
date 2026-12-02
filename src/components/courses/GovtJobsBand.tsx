import Link from "next/link";
import BranchArt from "@/components/courses/BranchArt";
import Reveal from "@/components/ui/Reveal";
import { govtExamFor } from "@/lib/govt-exams";
import type { Course } from "@/lib/types";

/**
 * "Government jobs" on /courses: GPSC, SSC JE and RRB JE as one dark band,
 * so they read as a different kind of course from the light GATE cards above.
 * Each card links to its course page and straight to its exam pattern.
 */
export default function GovtJobsBand({ courses }: { courses: Course[] }) {
  if (courses.length === 0) return null;
  return (
    <div className="relative isolate overflow-hidden rounded-[2rem] bg-charcoal bg-dark-sheen p-6 text-white shadow-lifted sm:p-10">
      <div aria-hidden="true" className="grid-texture pointer-events-none absolute inset-0 opacity-[0.05]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-red/35 blur-3xl animate-glow-b" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-red/20 blur-3xl" />

      <Reveal className="relative max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 ring-1 ring-white/15">
          <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" />
          Government jobs
        </p>
        <h3 className="mt-4 font-display text-2xl font-extrabold leading-tight text-white sm:text-4xl">
          A permanent engineering post, in the state, the centre or the railways
        </h3>
        <p className="mt-3 text-[15px] leading-relaxed text-white/70">
          GPSC for Gujarat state service, SSC JE for central government departments and RRB JE for Indian Railways. Same
          faculty as our GATE courses for the technical paper, plus the general sections each exam adds.
        </p>
      </Reveal>

      <ul className={`relative mt-8 grid gap-4 ${courses.length >= 3 ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
        {courses.map((course, i) => {
          const exam = govtExamFor(course);
          return (
            <Reveal as="li" key={course.id} delay={i * 110} distance="lg" className="h-full">
              <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white/[0.06] ring-1 ring-white/10 transition-all duration-500 ease-smooth hover:-translate-y-1.5 hover:bg-white/[0.09] hover:ring-red/60 max-lg:flex-row">
                <div className="relative aspect-[16/9] overflow-hidden max-lg:aspect-auto max-lg:w-[120px] max-lg:shrink-0">
                  <BranchArt
                    code={exam.art}
                    tone="dark"
                    className="absolute inset-0 h-full w-full p-3 transition-transform duration-700 ease-smooth group-hover:scale-[1.07] max-lg:p-1.5 max-lg:pt-7"
                  />
                  <span className="absolute left-4 top-4 rounded-xl bg-red px-2.5 py-1 font-display text-sm font-extrabold tracking-wide text-white shadow-red-glow max-lg:left-2.5 max-lg:top-2.5 max-lg:rounded-lg max-lg:px-2 max-lg:text-[11px]">
                    {exam.code}
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col p-6 max-lg:p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">{exam.scope}</p>
                  <h4 className="mt-1.5 font-display text-xl font-extrabold leading-snug text-white max-lg:text-base">
                    <Link href={`/courses/${course.slug}`} className="after:absolute after:inset-0 after:z-[1]">
                      {course.title}
                    </Link>
                  </h4>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-white/65 max-lg:line-clamp-2 max-lg:text-[13px]">
                    {course.tagline}
                  </p>
                  <p className="mt-3 text-xs font-semibold text-white/80">{exam.posts}</p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                      Explore {exam.code}
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-white/10 transition-all duration-300 group-hover:translate-x-1 group-hover:bg-red">
                        <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                          <path d="M4 10h11m0 0l-4.5-4.5M15 10l-4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </span>
                    <Link
                      href={`/courses/${course.slug}#exam-pattern`}
                      className="relative z-[2] rounded-full border border-white/20 px-3 py-1.5 text-xs font-bold text-white/85 transition-colors hover:border-red hover:text-white max-sm:hidden"
                    >
                      Exam pattern
                    </Link>
                  </div>
                </div>
              </article>
            </Reveal>
          );
        })}
      </ul>
    </div>
  );
}
