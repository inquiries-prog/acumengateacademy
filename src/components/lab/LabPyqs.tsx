"use client";

import { useState } from "react";
import { answerText, isCorrect, joinBranches, pyqSummary, type Pyq } from "@/lib/lab/pyq";
import { useLabUnlock } from "./LabUnlock";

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

export default function LabPyqs({ lab, items, topic }: { lab: string; items: Pyq[]; topic?: string }) {
  const { unlocked, request, modal } = useLabUnlock(lab, "solutions");
  const [filter, setFilter] = useState<"all" | "1" | "2">("all");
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
            <PyqCard key={p.id} p={p} unlocked={unlocked} onUnlock={request} />
          ))}
        </ol>
        <p className="mt-6 text-xs text-white/40">
          Questions and answer keys: official GATE papers, gate2027.iitm.ac.in. Solutions by Acumen faculty.
        </p>
      </div>
      {modal}
    </section>
  );
}

function PyqCard({ p, unlocked, onUnlock }: { p: Pyq; unlocked: boolean; onUnlock: () => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const response = p.type === "NAT" ? (value.trim() === "" ? null : Number(value)) : picked.length ? picked : null;
  const correct = checked && isCorrect(p, response);

  function toggle(k: string) {
    setChecked(false);
    setPicked((cur) => (p.type === "MSQ" ? (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]) : [k]));
  }

  function load() {
    if (!p.load) return;
    window.dispatchEvent(new CustomEvent(LAB_LOAD_EVENT, { detail: p.load }));
    document.getElementById("simulator")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <li className="flex flex-col rounded-3xl bg-[var(--lab-surface)] p-5 ring-1 ring-white/10 sm:p-6">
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
          onClick={() => setChecked(true)}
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
