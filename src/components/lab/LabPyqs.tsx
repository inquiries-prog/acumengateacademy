"use client";

import { useEffect, useRef, useState } from "react";
import { answerText, isCorrect, joinBranches, pyqSummary, type Pyq } from "@/lib/lab/pyq";
import { useBranchOption } from "./LabBranch";
import LabDemoButton from "./LabDemoButton";
import { useLabUnlock } from "./LabUnlock";
import { GA_EVENTS, track } from "@/lib/track";

/**
 * "GATE questions on this topic" under a lab: real previous-year questions
 * with the official answer key. Answering and checking is open to everyone,
 * and so are the answer and the first solution step (client decision, Dec
 * 2026: they sit in a closed <details> so they're in the HTML for Google
 * without spoiling the question). The rest of the working unlocks with name +
 * phone (useLabUnlock). A question that maps onto the simulator can load its
 * values into it.
 */

export const LAB_LOAD_EVENT = "acumen-lab-load";

export default function LabPyqs({
  lab,
  items,
  topic,
  demoBranch: fixedDemoBranch,
  demoBranchByPaper,
}: {
  lab: string;
  items: Pyq[];
  topic?: string;
  /** The lab's branch as a demo-form option, so "try a free class" opens with it picked. */
  demoBranch?: string;
  /** Multi-branch labs: the demo-form option per GATE paper code, matched to the visitor's branch. */
  demoBranchByPaper?: Record<string, string>;
}) {
  const demoBranch = useBranchOption(demoBranchByPaper, fixedDemoBranch);
  const { unlocked, request, modal } = useLabUnlock(lab, "solutions");
  const [filter, setFilter] = useState<"all" | "1" | "2">("all");
  // First checked attempt per question: right or wrong, and the time taken against GATE's pace.
  const [results, setResults] = useState<Record<string, { correct: boolean; secs: number; marks: number }>>({});
  if (items.length === 0) return null;
  const sum = pyqSummary(items);
  const span = sum.from === sum.to ? String(sum.from) : `${sum.from}–${sum.to}`;
  const shown = items.filter((p) => filter === "all" || String(p.marks) === filter).sort((a, b) => b.year - a.year);

  return (
    <section id="pyqs" className="scroll-mt-28 border-t border-white/[0.07] py-14 md:py-20">
      <div className="container-site">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">Previous-year questions</p>
            <h2 className="mt-2 font-display text-display-sm">
              GATE {joinBranches(sum.branches)} questions on {topic ?? "this topic"}
            </h2>
            <p className="mt-2 text-[15px] text-white/60">
              {sum.count} official questions from GATE {span} papers. Answer them, check against the official key, and
              see the answer with the first step of the solution. {unlocked ? "Full solutions are unlocked." : "The full working is free with one quick step."}
            </p>
          </div>
          <div role="group" aria-label="Marks" className="flex gap-2">
            {(
              [
                ["all", "All"],
                ["1", "1 mark"],
                ["2", "2 marks"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
                className={`rounded-xl px-3.5 py-2 text-sm font-bold ${
                  filter === k ? "bg-white text-charcoal" : "bg-white/[0.06] text-white/75 ring-1 ring-white/10 hover:text-white"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <ol className="mt-8 grid gap-4 lg:grid-cols-2">
          {shown.map((p) => (
            <PyqCard
              key={p.id}
              p={p}
              unlocked={unlocked}
              onUnlock={request}
              onResult={(correct, secs) => setResults((r) => (r[p.id] ? r : { ...r, [p.id]: { correct, secs, marks: p.marks } }))}
            />
          ))}
        </ol>
        <ScoreCard results={results} total={items.length} lab={lab} demoBranch={demoBranch} />

        <p className="mt-6 text-xs text-white/40">
          Questions and answer keys: official GATE papers, gate2027.iitm.ac.in. Solutions by Acumen faculty.
        </p>
      </div>
      {modal}
    </section>
  );
}

/** GATE pace: 180 minutes for 100 marks, so about 1.8 minutes per mark. */
const SECS_PER_MARK = 108;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

function PyqCard({
  p,
  unlocked,
  onUnlock,
  onResult,
}: {
  p: Pyq;
  unlocked: boolean;
  onUnlock: () => void;
  onResult: (correct: boolean, secs: number) => void;
}) {
  // The clock starts when the question is mostly on screen (so reading time counts, as in the exam),
  // or at the student's first move if that comes first.
  const started = useRef<number | null>(null);
  const cardRef = useRef<HTMLLIElement>(null);
  const [took, setTook] = useState<number | null>(null);
  const start = () => {
    if (started.current === null) started.current = Date.now();
  };
  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          start();
          io.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const [picked, setPicked] = useState<string[]>([]);
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const response = p.type === "NAT" ? (value.trim() === "" ? null : Number(value)) : picked.length ? picked : null;
  const correct = checked && isCorrect(p, response);

  function toggle(k: string) {
    start();
    setChecked(false);
    setPicked((cur) => (p.type === "MSQ" ? (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]) : [k]));
  }

  function load() {
    if (!p.load) return;
    window.dispatchEvent(new CustomEvent(LAB_LOAD_EVENT, { detail: p.load }));
    document.getElementById("simulator")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <li ref={cardRef} className="flex flex-col rounded-3xl bg-[var(--lab-surface)] p-5 ring-1 ring-white/10 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
        <span className="rounded-full bg-red/15 px-2.5 py-1 text-[#FF8A8D] ring-1 ring-red/25">{p.source}</span>
        <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-white/70">{p.type}</span>
        <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-white/70">
          {p.marks} mark{p.marks === 1 ? "" : "s"}
        </span>
      </div>
      <p className="mt-4 text-[15px] leading-relaxed text-white/85">{p.question}</p>

      {p.options ? (
        <div className="mt-4 grid gap-2">
          {p.type === "MSQ" && <p className="text-[11px] font-semibold text-white/45">Select every correct option.</p>}
          {p.options.map((o) => {
            const on = picked.includes(o.key);
            const isAns = "letters" in p.answer && p.answer.letters.includes(o.key);
            const state = checked ? (isAns ? "right" : on ? "wrong" : "idle") : on ? "on" : "idle";
            return (
              <button
                key={o.key}
                type="button"
                onClick={() => toggle(o.key)}
                aria-pressed={on}
                className={`flex items-start gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                  state === "right"
                    ? "bg-emerald-400/15 text-emerald-100 ring-1 ring-emerald-300/40"
                    : state === "wrong"
                      ? "bg-red/15 text-[#FFB3B5] ring-1 ring-red/40"
                      : state === "on"
                        ? "bg-white/[0.12] text-white ring-1 ring-white/30"
                        : "bg-white/[0.04] text-white/80 ring-1 ring-white/10 hover:bg-white/[0.07]"
                }`}
              >
                <span className="font-mono font-bold">({o.key})</span>
                <span>{o.text}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <label className="mt-4 flex items-center gap-3">
          <span className="text-sm font-semibold text-white/60">Your answer</span>
          <input
            value={value}
            onChange={(e) => {
              start();
              setValue(e.target.value);
              setChecked(false);
            }}
            inputMode="decimal"
            placeholder="e.g. 4.55"
            className="h-11 w-36 rounded-xl bg-white/[0.06] px-3 font-mono text-white ring-1 ring-white/15 placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-red/60"
          />
          {"unit" in p.answer && p.answer.unit && <span className="text-sm text-white/50">{p.answer.unit}</span>}
        </label>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={response === null || (p.type === "NAT" && Number.isNaN(response as number))}
          onClick={() => {
            setChecked(true);
            if (took === null && started.current !== null) {
              const secs = (Date.now() - started.current) / 1000;
              setTook(secs);
              onResult(isCorrect(p, response), secs);
              track(GA_EVENTS.labPyqAttempt, { correct: isCorrect(p, response) });
            }
          }}
          className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-charcoal transition-opacity disabled:opacity-35"
        >
          Check answer
        </button>
        <button
          type="button"
          onClick={() => (unlocked ? setShowSolution((v) => !v) : onUnlock())}
          className="rounded-xl bg-white/[0.06] px-4 py-2 text-sm font-bold text-white/85 ring-1 ring-white/15 hover:text-white"
        >
          {unlocked ? (showSolution ? "Hide full solution" : "Full step-by-step solution") : "🔒 Full step-by-step solution"}
        </button>
        {p.load && (
          <button type="button" onClick={load} className="rounded-xl px-2 py-2 text-sm font-bold text-red hover:underline">
            {p.loadLabel ?? "Try it in the lab"} →
          </button>
        )}
      </div>

      {checked && (
        <p
          role="status"
          className={`mt-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
            correct ? "bg-emerald-400/10 text-emerald-200" : "bg-red/10 text-[#FFB3B5]"
          }`}
        >
          {correct ? "Correct! " : "Not quite. "}Official answer key: {answerText(p)}
          {took !== null && (
            <span className="mt-1 block text-[12px] font-medium text-white/55">
              ⏱ First try in {mmss(took)} (from when the question came on screen) · GATE pace for a {p.marks}-mark question is about {mmss(p.marks * SECS_PER_MARK)}
              {took > p.marks * SECS_PER_MARK ? " - over time." : " - inside it."}
            </span>
          )}
        </p>
      )}

      {/* Public: the answer and the first step. Closed by default so it doesn't spoil the question. */}
      <details className="group mt-4 rounded-2xl bg-white/[0.03] ring-1 ring-white/10 open:bg-black/20">
        <summary className="cursor-pointer list-none px-4 py-3 text-sm font-bold text-white/75 hover:text-white [&::-webkit-details-marker]:hidden">
          <span className="mr-2 inline-block text-red transition-transform group-open:rotate-90">▸</span>
          Answer &amp; first step
        </summary>
        <div className="px-4 pb-4 text-[13.5px] leading-relaxed">
          <p className="font-semibold text-emerald-200">Official answer key: {answerText(p)}</p>
          {p.solution[0] && (
            <p className="mt-2 font-mono text-[13px] text-white/80">
              <span className="text-red">1.</span> {p.solution[0]}
            </p>
          )}
          {p.solution.length > 1 && !(unlocked && showSolution) && (
            <p className="mt-2 text-xs text-white/45">
              + {p.solution.length - 1} more step{p.solution.length - 1 === 1 ? "" : "s"} in the full solution.
            </p>
          )}
        </div>
      </details>

      {unlocked && showSolution && (
        <ol className="mt-4 space-y-2 rounded-2xl bg-black/25 p-4 font-mono text-[13px] leading-relaxed text-white/80 ring-1 ring-white/10 animate-reveal">
          {p.solution.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="shrink-0 text-red">{i + 1}.</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

/**
 * The running score under the questions, with a quiet word about class once
 * the student has tried a few: the ones they missed, or the speed, is what
 * the batch is for. Never shown before the first attempt.
 */
function ScoreCard({
  results,
  total,
  lab,
  demoBranch,
}: {
  results: Record<string, { correct: boolean; secs: number; marks: number }>;
  total: number;
  lab: string;
  demoBranch?: string;
}) {
  const done = Object.values(results);
  if (done.length === 0) return null;
  const right = done.filter((r) => r.correct).length;
  const slow = done.filter((r) => r.secs > r.marks * SECS_PER_MARK).length;
  const message =
    done.length < 2
      ? "Keep going - the score builds as you answer."
      : right < done.length
        ? "The ones you missed are exactly the patterns our mentors drill in class - each GATE question type, and the fast way to it."
        : slow > 0
          ? "All correct - but the exam is also a race. Getting these inside GATE pace, every time, is what class practice is for."
          : "All correct and inside GATE pace. A free class will show you how far the rest of the syllabus goes the same way.";

  return (
    <div className="mt-6 flex flex-col gap-4 rounded-3xl bg-[var(--lab-surface)] p-5 ring-1 ring-white/10 animate-reveal sm:flex-row sm:items-center sm:p-6">
      <div className="flex shrink-0 items-center gap-4">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-black/30 ring-1 ring-white/10">
          <span className="font-display text-xl font-extrabold text-white">
            {right}
            <span className="text-sm text-white/45">/{done.length}</span>
          </span>
        </div>
        <div className="sm:hidden">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">Your score</p>
          <p className="text-sm text-white/70">
            {done.length} of {total} tried
          </p>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="hidden text-[11px] font-bold uppercase tracking-[0.14em] text-white/45 sm:block">
          Your score · {done.length} of {total} tried{slow > 0 ? ` · ${slow} over GATE pace` : ""}
        </p>
        <p className="mt-1 text-[14.5px] leading-relaxed text-white/75">{message}</p>
      </div>
      {done.length >= 2 && (
        <LabDemoButton source={`Concept Lab PYQs: ${lab}`} branch={demoBranch} className="shrink-0" />
      )}
    </div>
  );
}
