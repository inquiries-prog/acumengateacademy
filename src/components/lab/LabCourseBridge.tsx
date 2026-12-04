import Link from "next/link";
import GateCountdown from "@/components/courses/GateCountdown";
import Reveal from "@/components/ui/Reveal";
import LabDemoButton from "./LabDemoButton";

/**
 * "Where this sits in GATE" - shown right after the simulator.
 *
 * Not an ad for the course: it is the honest map of the subject, taken from
 * the course's own syllabus. The topic this lab covers is ticked; the rest of
 * the subject is listed beside it, with its GATE weightage, the countdown to
 * the exam and the next batch if one is scheduled. The student draws the
 * conclusion themselves: one topic down, the rest of the subject to go
 * (client, Dec 2026: motivate the course without selling it directly).
 */
export interface BridgeProps {
  labTitle: string;
  subject: string;
  weightage: string;
  topics: { text: string; covered: boolean }[];
  course: { slug: string; title: string; code: string };
  batch?: { label: string; starts: string } | null;
  examDate: string;
  examLabel: string;
  branchOption?: string;
}

export default function LabCourseBridge(p: BridgeProps) {
  const covered = p.topics.filter((t) => t.covered).length;
  const total = p.topics.length;
  if (total === 0) return null;
  const pct = Math.max(6, Math.round((covered / total) * 100));

  return (
    <section aria-labelledby="where-in-gate" className="pb-14 md:pb-20">
      <div className="container-site">
        <Reveal>
          <div className="overflow-hidden rounded-[1.75rem] bg-[var(--lab-surface)] ring-1 ring-white/10">
            <div className="grid lg:grid-cols-[1.25fr_1fr]">
              {/* ------------------------------------------ the subject map */}
              <div className="p-5 sm:p-7">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">Where this sits in GATE {p.course.code}</p>
                <h2 id="where-in-gate" className="mt-2 font-display text-[1.45rem] font-extrabold leading-tight text-white sm:text-2xl">
                  You&apos;ve just explored {covered === 1 ? "one topic" : `${covered} topics`} of {p.subject}.
                </h2>
                <p className="mt-2 text-[14.5px] leading-relaxed text-white/60">
                  {p.subject} carries <b className="text-white">{p.weightage.replace(/^≈\s*/, "about ")}</b> in GATE {p.course.code}. Here&apos;s the
                  whole subject from the official syllabus:
                </p>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-white/45">
                    <span>Your progress in {p.subject}</span>
                    <span className="text-white/70">
                      {covered} / {total} topics
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-red to-amber-300" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                  {p.topics.map((t) => (
                    <li
                      key={t.text}
                      className={`flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-[13px] leading-snug ring-1 ${
                        t.covered ? "bg-emerald-400/[0.08] text-white ring-emerald-400/30" : "bg-white/[0.02] text-white/50 ring-white/[0.06]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-extrabold ${
                          t.covered ? "bg-emerald-400 text-charcoal" : "ring-1 ring-white/25"
                        }`}
                      >
                        {t.covered ? "✓" : ""}
                      </span>
                      <span>
                        {t.text}
                        {t.covered && <span className="ml-1.5 text-[11px] font-bold text-emerald-300">· this lab</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* ------------------------------------------ the rest, quietly */}
              <div className="relative flex flex-col gap-5 border-t border-white/10 bg-black/20 p-5 sm:p-7 lg:border-l lg:border-t-0">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-red/20 blur-3xl" />
                <div className="relative">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">The rest of {p.subject}</p>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-white/75">
                    {total - covered} more topic{total - covered === 1 ? "" : "s"} - and in the exam, a question on any of them is the same
                    marks. In our {p.course.code} batch a mentor takes you through every one, with the GATE question types for each.
                  </p>
                </div>

                <GateCountdown date={p.examDate} label={p.examLabel} variant="chip" tone="dark" className="relative self-start" />

                {p.batch && (
                  <div className="relative rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/10">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">Next {p.course.code} batch</p>
                    <p className="mt-1 font-display text-[15px] font-bold text-white">{p.batch.label}</p>
                    <p className="text-[13px] text-white/60">Starts {p.batch.starts}</p>
                  </div>
                )}

                <div className="relative mt-auto flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                  <LabDemoButton source={`Concept Lab bridge: ${p.labTitle}`} branch={p.branchOption} />
                  <Link
                    href={`/courses/${p.course.slug}#syllabus`}
                    className="text-center text-sm font-semibold text-white/65 underline-offset-4 hover:text-white hover:underline sm:text-left"
                  >
                    See the full {p.course.code} syllabus →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
