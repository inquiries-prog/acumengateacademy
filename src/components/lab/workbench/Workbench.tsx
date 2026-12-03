"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isCorrect, answerText } from "@/lib/lab/pyq";
import type { StagePyq } from "@/lib/lab/pyqs/ece-workbench";
import { rng, type DesignChallenge, type FaultScenario, type Level, type PracticeGen, type PracticeProblem, type StageMeta, type StageOut } from "@/lib/lab/workbench/types";
import GateCalculator from "../GateCalculator";
import { LabSlider, useLabAnimation } from "../LabKit";
import { useLabUnlock } from "../LabUnlock";
import type { StageDraw } from "./eceDraw";

/**
 * The Engineering Workbench: one connected system in eight stages, each a
 * GATE subject. Shared by the ECE and EE branches - each passes its physics
 * (compute), stage metadata, visuals, faults, design challenges, practice
 * generators and verified PYQs.
 *
 * Modes:
 *   Lab        - change any stage and watch the effect travel down the chain
 *   Fault Lab  - a hidden fault; name the faulty stage, then repair it (unlock)
 *   Challenges - reach a design goal from a given starting point
 *   GATE exam  - timed set of verified PYQs + labelled practice, GATE marking (unlock)
 */

export interface WorkbenchDef<P> {
  slug: string;
  system: string;
  healthy: P;
  compute: (p: P) => StageOut[];
  stages: StageMeta<P>[];
  draw: StageDraw<P>[];
  faults: FaultScenario<P>[];
  challenges: DesignChallenge<P>[];
  practice: PracticeGen[];
  pyqs: StagePyq[];
}

type Mode = "lab" | "fault" | "challenge" | "exam";

interface Progress {
  points: number;
  faults: string[];
  challenges: string[];
  bestExam: { score: number; max: number } | null;
}
const EMPTY: Progress = { points: 0, faults: [], challenges: [], bestExam: null };

const LEVEL_STYLE: Record<Level, { dot: string; chip: string; label: string }> = {
  ok: { dot: "bg-emerald-400", chip: "ring-emerald-300/30", label: "PASS" },
  warn: { dot: "bg-amber-300", chip: "ring-amber-300/40", label: "CHECK" },
  err: { dot: "bg-[#FF5A5F]", chip: "ring-red/50", label: "FAIL" },
};

export default function Workbench<P extends object>({ def }: { def: WorkbenchDef<P> }) {
  const [params, setParams] = useState<P>(def.healthy);
  const [stage, setStage] = useState(0);
  const [mode, setMode] = useState<Mode>("lab");
  const [calc, setCalc] = useState(false);
  const [report, setReport] = useState(false);
  const [progress, setProgress] = useState<Progress>(EMPTY);
  const storeKey = `acumen-wb-${def.slug}`;

  const faultUnlock = useLabUnlock(def.slug, "fault");
  const examUnlock = useLabUnlock(def.slug, "exam");
  const reportUnlock = useLabUnlock(def.slug, "report");

  // Points and history for this device (a convenience - nothing depends on it).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storeKey);
      if (raw) setProgress({ ...EMPTY, ...JSON.parse(raw) });
    } catch {
      /* private window */
    }
  }, [storeKey]);
  const award = (fn: (p: Progress) => Progress) =>
    setProgress((prev) => {
      const next = fn(prev);
      try {
        window.localStorage.setItem(storeKey, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

  const out = useMemo(() => def.compute(params), [def, params]);
  const set = (patch: Partial<P>) => setParams((p) => ({ ...p, ...patch }));

  // ---------------------------------------------------------------- fault lab
  const [fault, setFault] = useState<FaultScenario<P> | null>(null);
  const [guess, setGuess] = useState<{ stage: number; tries: number; found: boolean }>({ stage: -1, tries: 0, found: false });
  const [faultFixed, setFaultFixed] = useState(false);
  const [showFaultHint, setShowFaultHint] = useState(false);
  const allOk = out.every((s) => s.level === "ok");

  function startFault(f: FaultScenario<P>) {
    setFault(f);
    setParams({ ...def.healthy, ...f.set });
    setGuess({ stage: -1, tries: 0, found: false });
    setFaultFixed(false);
    setShowFaultHint(false);
    setStage(0);
  }
  function makeGuess(i: number) {
    if (!fault || guess.found) return;
    const found = i === fault.stage;
    setGuess((g) => ({ stage: i, tries: g.tries + 1, found }));
    if (found) {
      setStage(i);
      award((p) => ({ ...p, points: p.points + (guess.tries === 0 ? 20 : 5) }));
    }
  }
  useEffect(() => {
    if (mode === "fault" && fault && guess.found && allOk && !faultFixed) {
      setFaultFixed(true);
      award((p) => ({ ...p, points: p.points + 30, faults: p.faults.includes(fault.id) ? p.faults : [...p.faults, fault.id] }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, fault, guess.found, allOk, faultFixed]);
  const hideStatus = mode === "fault" && fault !== null && !guess.found;

  // ---------------------------------------------------------------- challenges
  const [challenge, setChallenge] = useState<DesignChallenge<P> | null>(null);
  const challengeMet = challenge ? challenge.check(out, params) : false;
  useEffect(() => {
    if (mode === "challenge" && challenge && challengeMet && !progress.challenges.includes(challenge.id)) {
      award((p) => ({ ...p, points: p.points + 25, challenges: [...p.challenges, challenge.id] }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, challenge, challengeMet]);

  function switchMode(m: Mode) {
    if (m === "fault" && !faultUnlock.unlocked) return faultUnlock.request();
    if (m === "exam" && !examUnlock.unlocked) return examUnlock.request();
    setMode(m);
    setFault(null);
    setChallenge(null);
    if (m !== "exam") setParams(def.healthy);
  }

  const meta = def.stages[stage];
  const o = out[stage];

  return (
    <div className="overflow-hidden rounded-[1.75rem] bg-charcoal text-white shadow-[0_40px_120px_-40px_rgba(227,30,36,0.45)] ring-1 ring-white/10">
      {/* ------------------------------------------------ toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-3 sm:px-5">
        <div role="tablist" aria-label="Workbench mode" className="flex flex-wrap gap-1.5">
          {(
            [
              ["lab", "Lab", false],
              ["fault", "Fault Lab", !faultUnlock.unlocked],
              ["challenge", "Design challenges", false],
              ["exam", "GATE exam", !examUnlock.unlocked],
            ] as const
          ).map(([k, l, locked]) => (
            <button
              key={k}
              role="tab"
              aria-selected={mode === k}
              type="button"
              onClick={() => switchMode(k)}
              className={`rounded-full px-3.5 py-2 text-xs font-bold sm:text-[13px] ${mode === k ? "bg-red text-white shadow-red-glow" : "bg-white/[0.07] text-white/75 hover:text-white"}`}
            >
              {locked ? "🔒 " : ""}
              {l}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="hidden rounded-full bg-amber-300/15 px-3 py-1.5 text-xs font-bold text-amber-200 sm:inline" title="Points on this device">
            ★ {progress.points}
          </span>
          <button type="button" onClick={() => setCalc((v) => !v)} aria-pressed={calc} className="rounded-full bg-white/[0.07] px-3 py-2 text-xs font-bold text-white/80 hover:text-white">
            🧮 Calculator
          </button>
          {mode !== "exam" && (
            <button type="button" onClick={() => (reportUnlock.unlocked ? setReport(true) : reportUnlock.request())} className="rounded-full bg-white/[0.07] px-3 py-2 text-xs font-bold text-white/80 hover:text-white">
              {reportUnlock.unlocked ? "📄 Report" : "🔒 Report"}
            </button>
          )}
        </div>
      </div>

      {mode === "exam" ? (
        <ExamMode def={def} stage={stage} onPoints={(score, max) => award((p) => ({ ...p, points: p.points + Math.max(0, Math.round(score)), bestExam: score > 0 && (!p.bestExam || score / max > p.bestExam.score / p.bestExam.max) ? { score, max } : p.bestExam }))} />
      ) : (
        <>
          {/* ------------------------------------------------ mode banners */}
          {mode === "fault" && (
            <FaultBanner
              faults={def.faults}
              fault={fault}
              solved={progress.faults}
              onPick={startFault}
              guess={guess}
              fixed={faultFixed}
              stageNames={def.stages.map((s) => s.subject)}
              onGuess={makeGuess}
              hint={showFaultHint}
              onHint={() => setShowFaultHint(true)}
            />
          )}
          {mode === "challenge" && (
            <ChallengeBanner
              list={def.challenges}
              current={challenge}
              met={challengeMet}
              done={progress.challenges}
              stageNames={def.stages.map((s) => s.subject)}
              onPick={(c) => {
                setChallenge(c);
                setParams({ ...def.healthy, ...c.start });
                setStage(c.stage);
              }}
            />
          )}

          {/* ------------------------------------------------ the chain */}
          <ol className="flex gap-1.5 overflow-x-auto border-b border-white/10 px-3 py-3 sm:px-5" aria-label="System stages">
            {def.stages.map((s, i) => {
              const lv = LEVEL_STYLE[out[i].level];
              return (
                <li key={i} className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStage(i)}
                    aria-current={stage === i ? "step" : undefined}
                    className={`w-[8.6rem] rounded-xl px-2.5 py-2 text-left ring-1 transition-colors ${stage === i ? "bg-white/[0.12] ring-white/40" : `bg-white/[0.04] hover:bg-white/[0.08] ${hideStatus ? "ring-white/10" : lv.chip}`}`}
                  >
                    <span className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-white/45">Stage {i + 1}</span>
                      <span aria-label={hideStatus ? "status hidden" : lv.label} className={`h-2 w-2 rounded-full ${hideStatus ? "bg-white/25" : lv.dot}`} />
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] font-bold">{s.subject}</span>
                    <span className="mt-0.5 block truncate font-mono text-[10.5px] text-white/55">{hideStatus ? "· · ·" : out[i].handoff}</span>
                  </button>
                  {i < def.stages.length - 1 && (
                    <span aria-hidden="true" className={`text-sm ${def.stages[i].link ? "text-red" : "text-white/20"}`} title={def.stages[i].link}>
                      →
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          {/* ------------------------------------------------ stage */}
          <div className="grid lg:grid-cols-[1.45fr_1fr]">
            <section className="border-white/10 p-4 sm:p-5 lg:border-r">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-red">
                Stage {stage + 1} · {meta.subject}
              </p>
              <h3 className="mt-1 font-display text-lg font-extrabold sm:text-xl">{meta.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-white/65">{meta.brief}</p>
              <StageCanvas key={`${def.slug}-${stage}`} draw={def.draw[stage]} o={o} p={params} label={meta.title} />
              {!hideStatus && (
                <p
                  role="status"
                  className={`mt-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold ring-1 ${
                    o.level === "ok" ? "bg-emerald-400/10 text-emerald-100 ring-emerald-300/25" : o.level === "warn" ? "bg-amber-300/10 text-amber-100 ring-amber-300/30" : "bg-red/15 text-[#FFD0D1] ring-red/40"
                  }`}
                >
                  {o.msg}
                </p>
              )}
              <div className="mt-3 rounded-xl bg-black/25 p-3 ring-1 ring-white/10">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/45">Formulas, with your numbers</p>
                <ul className="mt-1.5 space-y-1 font-mono text-[11.5px] leading-relaxed text-white/75">
                  {meta.formulas(o, params).map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
              {meta.link && (
                <p className="mt-2 text-[11.5px] text-white/45">
                  <span className="font-bold text-red">→</span> Feeds the next stages: {meta.link}
                </p>
              )}
            </section>

            <section className="p-4 sm:p-5">
              <div className="space-y-4">
                {meta.params.map((ps) =>
                  ps.options ? (
                    <div key={ps.key}>
                      <p className="text-[13px] font-semibold text-white/85">{ps.label}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {ps.options.map((op) => (
                          <button
                            key={String(op.value)}
                            type="button"
                            aria-pressed={params[ps.key] === op.value}
                            onClick={() => set({ [ps.key]: op.value } as Partial<P>)}
                            className={`rounded-full px-3 py-1.5 text-xs font-bold ${params[ps.key] === op.value ? "bg-red text-white" : "bg-white/[0.07] text-white/70 hover:text-white"}`}
                          >
                            {op.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <LabSlider
                      key={ps.key}
                      label={ps.label}
                      value={params[ps.key] as number}
                      min={ps.min!}
                      max={ps.max!}
                      step={ps.step!}
                      display={`${(params[ps.key] as number).toFixed(ps.digits ?? 2)}${ps.unit ? ` ${ps.unit}` : ""}`}
                      hint={ps.hint}
                      onChange={(v) => set({ [ps.key]: v } as Partial<P>)}
                    />
                  ),
                )}
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {meta.readouts(o, params).map((r) => (
                  <div key={r.k} className="rounded-xl bg-white/[0.04] p-2.5 ring-1 ring-white/10">
                    <dt className="text-[10.5px] font-bold text-white/50">{r.k}</dt>
                    <dd className={`mt-0.5 font-mono text-[13px] font-bold ${r.ok === undefined || hideStatus ? "text-white" : r.ok ? "text-emerald-300" : "text-[#FF8A8D]"}`}>{r.v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => (fault ? startFault(fault) : setParams(challenge ? { ...def.healthy, ...challenge.start } : def.healthy))} className="rounded-full bg-white/[0.07] px-3.5 py-2 text-xs font-bold text-white/75 hover:text-white">
                  ↺ {fault ? "Restart fault" : challenge ? "Restart challenge" : "Reset to healthy"}
                </button>
                {mode === "lab" && (
                  <span className={`text-xs font-semibold ${allOk ? "text-emerald-300" : "text-white/55"}`}>
                    {allOk ? "✓ Every stage passes" : `${out.filter((s) => s.level !== "ok").length} stage(s) need attention`}
                  </span>
                )}
              </div>
              <StagePyqCount pyqs={def.pyqs} stage={stage} />
            </section>
          </div>
        </>
      )}

      {calc && createPortal(<GateCalculator onClose={() => setCalc(false)} />, document.body)}
      {faultUnlock.modal}
      {examUnlock.modal}
      {reportUnlock.modal}
      {report && reportUnlock.unlocked && createPortal(<Report def={def} out={out} params={params} progress={progress} onClose={() => setReport(false)} />, document.body)}
    </div>
  );
}

// ======================================================================

function StageCanvas<P>({ draw, o, p, label }: { draw: StageDraw<P>; o: StageOut; p: P; label: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ref = useRef({ draw, o, p });
  ref.current = { draw, o, p };
  useLabAnimation(wrapRef, canvasRef, (ctx, w, h, t) => {
    ctx.clearRect(0, 0, w, h);
    ref.current.draw(ctx, w, h, ref.current.o, ref.current.p, t);
  });
  return (
    <div ref={wrapRef} className="relative mt-4 h-[260px] w-full overflow-hidden rounded-2xl bg-black/30 ring-1 ring-white/10 sm:h-[320px]">
      <canvas ref={canvasRef} role="img" aria-label={label} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

function StagePyqCount({ pyqs, stage }: { pyqs: StagePyq[]; stage: number }) {
  const n = pyqs.filter((q) => q.stage === stage).length;
  if (!n) return null;
  return (
    <p className="mt-4 rounded-xl bg-white/[0.04] px-3 py-2 text-[12px] text-white/60 ring-1 ring-white/10">
      📝 {n} official GATE PYQ{n > 1 ? "s" : ""} on this stage - in <b className="text-white/85">GATE exam</b> mode and in the list below the workbench.
    </p>
  );
}

// ------------------------------------------------------------------ fault lab

function FaultBanner<P>({
  faults,
  fault,
  solved,
  onPick,
  guess,
  fixed,
  stageNames,
  onGuess,
  hint,
  onHint,
}: {
  faults: FaultScenario<P>[];
  fault: FaultScenario<P> | null;
  solved: string[];
  onPick: (f: FaultScenario<P>) => void;
  guess: { stage: number; tries: number; found: boolean };
  fixed: boolean;
  stageNames: string[];
  onGuess: (i: number) => void;
  hint: boolean;
  onHint: () => void;
}) {
  return (
    <div className="border-b border-white/10 bg-red/[0.06] px-4 py-4 sm:px-5">
      {!fault ? (
        <>
          <p className="text-sm font-bold">Pick a call-out. Something in the system is broken - find the stage, then fix it.</p>
          <p className="mt-1 text-xs text-white/55">Stage statuses stay hidden until you name the faulty stage. +20 for a first-time diagnosis, +30 for the repair.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {faults.map((f, i) => (
              <button key={f.id} type="button" onClick={() => onPick(f)} className="rounded-2xl bg-white/[0.05] p-3 text-left ring-1 ring-white/10 hover:bg-white/[0.09]">
                <span className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-white/45">
                  Call-out {i + 1}
                  {solved.includes(f.id) && <span className="text-emerald-300">✓ solved</span>}
                </span>
                <span className="mt-1 block text-[13px] font-bold">{f.title}</span>
                <span className="mt-1 block text-[11.5px] leading-snug text-white/60">{f.symptom}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-red">Call-out · {fault.title}</p>
            <p className="mt-1 text-[14px] font-semibold">&ldquo;{fault.symptom}&rdquo;</p>
          </div>
          {!guess.found ? (
            <div>
              <p className="text-xs text-white/60">
                Explore the stages (sliders work, statuses are hidden). Which stage is the root cause?
                {guess.tries > 0 && <span className="ml-1 font-bold text-[#FF8A8D]">Not {stageNames[guess.stage]} - look again ({guess.tries} tr{guess.tries > 1 ? "ies" : "y"}).</span>}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {stageNames.map((n, i) => (
                  <button key={i} type="button" onClick={() => onGuess(i)} className="rounded-full bg-white/[0.08] px-3 py-1.5 text-[11.5px] font-bold text-white/80 hover:bg-white/[0.15]">
                    {i + 1}. {n}
                  </button>
                ))}
                {!hint ? (
                  <button type="button" onClick={onHint} className="rounded-full px-3 py-1.5 text-[11.5px] font-bold text-amber-200/80 hover:text-amber-200">
                    💡 Hint
                  </button>
                ) : (
                  <span className="text-[12px] text-amber-100/80">💡 {fault.hint}</span>
                )}
              </div>
            </div>
          ) : fixed ? (
            <p className="rounded-xl bg-emerald-400/15 px-3 py-2 text-sm font-bold text-emerald-100">✓ Fault cleared - every stage passes. +30 points. Pick another call-out below the stages, or switch mode.</p>
          ) : (
            <p className="rounded-xl bg-amber-300/10 px-3 py-2 text-[13px] font-semibold text-amber-100">
              ✓ Correct - it&apos;s stage {fault.stage + 1}, {stageNames[fault.stage]}. Statuses are back on. Now repair it until every stage passes.
              <span className="block text-xs font-normal text-amber-100/70">Hint: {fault.hint}</span>
            </p>
          )}
          {(fixed || guess.found) && (
            <div className="flex flex-wrap gap-1.5">
              {faults
                .filter((f) => f.id !== fault.id)
                .map((f) => (
                  <button key={f.id} type="button" onClick={() => onPick(f)} className="rounded-full bg-white/[0.06] px-3 py-1 text-[11px] font-bold text-white/65 hover:text-white">
                    {solved.includes(f.id) ? "✓ " : ""}
                    {f.title}
                  </button>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ challenges

function ChallengeBanner<P>({
  list,
  current,
  met,
  done,
  stageNames,
  onPick,
}: {
  list: DesignChallenge<P>[];
  current: DesignChallenge<P> | null;
  met: boolean;
  done: string[];
  stageNames: string[];
  onPick: (c: DesignChallenge<P>) => void;
}) {
  return (
    <div className="border-b border-white/10 bg-sky-400/[0.05] px-4 py-4 sm:px-5">
      {current && (
        <div className={`mb-3 rounded-2xl p-3.5 ring-1 ${met ? "bg-emerald-400/15 ring-emerald-300/40" : "bg-white/[0.05] ring-white/15"}`}>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-200">
            Design challenge · Stage {current.stage + 1} · {stageNames[current.stage]}
          </p>
          <p className="mt-1 text-[14px] font-bold">{current.title}</p>
          <p className="mt-0.5 text-[12.5px] text-white/70">{current.brief}</p>
          <p className={`mt-2 text-[13px] font-bold ${met ? "text-emerald-200" : "text-white/85"}`}>
            {met ? "✓ Goal reached: " : "Goal: "}
            {current.goal}
            {met && done.includes(current.id) ? " · +25 points" : ""}
          </p>
        </div>
      )}
      <p className="text-xs text-white/55">Design challenges are practice targets built on the GATE ideas of each stage - not previous-year questions. +25 points each.</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {list.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onPick(c)}
            aria-pressed={current?.id === c.id}
            className={`rounded-full px-3 py-1.5 text-[11.5px] font-bold ${current?.id === c.id ? "bg-sky-400/25 text-white ring-1 ring-sky-300/50" : "bg-white/[0.06] text-white/70 hover:text-white"}`}
          >
            {done.includes(c.id) ? "✓ " : ""}
            {c.stage + 1}. {c.title}
          </button>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ exam

type ExamQ = { kind: "pyq"; q: StagePyq } | { kind: "practice"; q: PracticeProblem; marks: 2 };
type Resp = string[] | number | (number | null)[] | null;

function shuffle<T>(xs: T[], r: () => number) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const practiceOk = (q: PracticeProblem, v: (number | null)[]) =>
  q.fields.every((f, i) => {
    const x = v[i];
    if (x === null || x === undefined || !Number.isFinite(x)) return false;
    return Math.abs(x - f.answer) <= Math.max(Math.abs(f.answer) * 0.02, 1e-3);
  });

function ExamMode<P>({ def, stage, onPoints }: { def: WorkbenchDef<P>; stage: number; onPoints: (score: number, max: number) => void }) {
  const [scope, setScope] = useState<"stage" | "all">("all");
  const [count, setCount] = useState(10);
  const [qs, setQs] = useState<ExamQ[] | null>(null);
  const [resp, setResp] = useState<Resp[]>([]);
  const [idx, setIdx] = useState(0);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(0);
  const [done, setDone] = useState(false);

  const maxMarks = qs ? qs.reduce((s, q) => s + (q.kind === "pyq" ? q.q.marks : q.marks), 0) : 0;

  function start() {
    const seed = Date.now() % 1e9;
    const r = rng(seed);
    const pool = def.pyqs.filter((q) => scope === "all" || q.stage === stage);
    const nP = Math.min(pool.length, Math.round(count * 0.6));
    const picked: ExamQ[] = shuffle(pool, r).slice(0, nP).map((q) => ({ kind: "pyq" as const, q }));
    const gens = def.practice.map((g, i) => ({ g, i })).filter(({ i }) => scope === "all" || i === stage);
    while (picked.length < count && gens.length) {
      const { g } = gens[Math.floor(r() * gens.length)];
      picked.push({ kind: "practice", q: g(r), marks: 2 });
    }
    const list = shuffle(picked, r);
    const marks = list.reduce((s, q) => s + (q.kind === "pyq" ? q.q.marks : q.marks), 0);
    setQs(list);
    setResp(list.map(() => null));
    setIdx(0);
    setDone(false);
    setEndAt(Date.now() + marks * 1.8 * 60 * 1000); // GATE pace: 180 min for 100 marks
    setNow(Date.now());
  }

  useEffect(() => {
    if (!qs || done) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [qs, done]);

  const left = Math.max(0, endAt - now);
  useEffect(() => {
    if (qs && !done && endAt && left === 0) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  function grade(q: ExamQ, r: Resp): number {
    if (q.kind === "practice") return Array.isArray(r) && practiceOk(q.q, r as (number | null)[]) ? q.marks : 0;
    const p = q.q;
    if (r === null || (Array.isArray(r) && r.length === 0)) return 0;
    const ok = isCorrect(p, r as string[] | number);
    if (ok) return p.marks;
    return p.type === "MCQ" ? -p.marks / 3 : 0; // GATE: negative marks only for MCQs
  }
  const score = qs ? qs.reduce((s, q, i) => s + grade(q, resp[i]), 0) : 0;

  function finish() {
    if (!qs || done) return;
    setDone(true);
    onPoints(score, maxMarks);
  }

  if (!qs) {
    const pool = def.pyqs.filter((q) => scope === "all" || q.stage === stage).length;
    return (
      <div className="p-5 sm:p-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-red">GATE exam mode</p>
        <h3 className="mt-1 font-display text-xl font-extrabold">A timed set, marked like GATE</h3>
        <ul className="mt-3 space-y-1 text-[13px] text-white/70">
          <li>• Official PYQs (verified against the official answer keys) mixed with randomised practice problems - each is labelled.</li>
          <li>• MCQ: −⅓ mark for a wrong 1-mark answer, −⅔ for a 2-mark one. MSQ and NAT: no negative marking.</li>
          <li>• Time: 1.8 minutes per mark (GATE&apos;s 180 minutes for 100 marks). Practice answers are accepted within ±2%.</li>
          <li>• Use the calculator from the toolbar - like the real exam&apos;s virtual calculator.</li>
        </ul>
        <div className="mt-5 flex flex-wrap items-end gap-4">
          <div>
            <p className="text-xs font-bold text-white/70">Topics</p>
            <div className="mt-1.5 flex gap-1.5">
              {(
                [
                  ["all", "Whole system"],
                  ["stage", `Stage ${stage + 1} only`],
                ] as const
              ).map(([k, l]) => (
                <button key={k} type="button" onClick={() => setScope(k)} aria-pressed={scope === k} className={`rounded-full px-3 py-1.5 text-xs font-bold ${scope === k ? "bg-red" : "bg-white/[0.07] text-white/70"}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-white/70">Questions</p>
            <div className="mt-1.5 flex gap-1.5">
              {[5, 10, 15].map((n) => (
                <button key={n} type="button" onClick={() => setCount(n)} aria-pressed={count === n} className={`rounded-full px-3 py-1.5 text-xs font-bold ${count === n ? "bg-red" : "bg-white/[0.07] text-white/70"}`}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <button type="button" onClick={start} className="btn-primary btn-sm">
            Start exam →
          </button>
        </div>
        <p className="mt-3 text-xs text-white/45">{pool} official PYQs available for this selection; practice problems fill the rest.</p>
      </div>
    );
  }

  const q = qs[idx];
  const mm = Math.floor(left / 60000), ss = Math.floor((left % 60000) / 1000);
  return (
    <div className="grid lg:grid-cols-[1fr_15rem]">
      <section className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">
            Question {idx + 1} of {qs.length} ·{" "}
            {q.kind === "pyq" ? (
              <span className="text-emerald-300">Official PYQ · {q.q.source}</span>
            ) : (
              <span className="text-sky-200">Practice · {def.stages[q.q.stage].subject}</span>
            )}{" "}
            · {q.kind === "pyq" ? `${q.q.type}, ${q.q.marks} mark${q.q.marks > 1 ? "s" : ""}` : "NAT, 2 marks"}
          </p>
          {!done && (
            <span className={`rounded-full px-3 py-1 font-mono text-sm font-bold ${left < 60000 ? "bg-red text-white" : "bg-white/[0.08]"}`} aria-live="off">
              ⏱ {mm}:{String(ss).padStart(2, "0")}
            </span>
          )}
        </div>

        {q.kind === "pyq" ? (
          <PyqItem q={q.q} r={resp[idx]} done={done} onChange={(r) => setResp((x) => x.map((v, i) => (i === idx ? r : v)))} />
        ) : (
          <PracticeItem q={q.q} r={resp[idx] as (number | null)[] | null} done={done} onChange={(r) => setResp((x) => x.map((v, i) => (i === idx ? r : v)))} />
        )}

        {done && (
          <p className={`mt-3 text-sm font-bold ${grade(q, resp[idx]) > 0 ? "text-emerald-300" : grade(q, resp[idx]) < 0 ? "text-[#FF8A8D]" : "text-white/60"}`}>
            {grade(q, resp[idx]) > 0 ? "✓ Correct" : resp[idx] === null ? "Not attempted" : "✗ Incorrect"} · {grade(q, resp[idx]) >= 0 ? "+" : ""}
            {grade(q, resp[idx]).toFixed(2)} marks
          </p>
        )}
        {done && (
          <div className="mt-3 rounded-xl bg-black/25 p-3.5 ring-1 ring-white/10">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">
              Answer: {q.kind === "pyq" ? answerText(q.q) : q.q.fields.map((f) => `${f.label} = ${Number(f.answer.toPrecision(4))}${f.unit ? " " + f.unit : ""}`).join(", ")}
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-white/75">
              {(q.kind === "pyq" ? q.q.solution : q.q.steps).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)} className="rounded-full bg-white/[0.07] px-4 py-2 text-xs font-bold disabled:opacity-40">
            ← Previous
          </button>
          <button type="button" disabled={idx === qs.length - 1} onClick={() => setIdx((i) => i + 1)} className="rounded-full bg-white/[0.07] px-4 py-2 text-xs font-bold disabled:opacity-40">
            Next →
          </button>
          {!done ? (
            <button type="button" onClick={finish} className="btn-primary btn-sm ml-auto">
              Submit exam
            </button>
          ) : (
            <button type="button" onClick={() => setQs(null)} className="btn-primary btn-sm ml-auto">
              New exam
            </button>
          )}
        </div>
      </section>

      <aside className="border-white/10 p-4 sm:p-5 lg:border-l">
        {done && (
          <div className="mb-4 rounded-2xl bg-white/[0.06] p-4 text-center ring-1 ring-white/15">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">Your score</p>
            <p className="mt-1 font-display text-3xl font-extrabold">
              {score.toFixed(2)} <span className="text-base text-white/50">/ {maxMarks}</span>
            </p>
          </div>
        )}
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">Question palette</p>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {qs.map((qq, i) => {
            const answered = resp[i] !== null && !(Array.isArray(resp[i]) && (resp[i] as unknown[]).every((v) => v === null || v === undefined));
            const g = done ? grade(qq, resp[i]) : 0;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setIdx(i)}
                aria-current={i === idx}
                className={`h-9 rounded-lg text-xs font-bold ring-1 ${i === idx ? "ring-white" : "ring-white/10"} ${
                  done ? (g > 0 ? "bg-emerald-500/70" : g < 0 ? "bg-red/80" : "bg-white/10") : answered ? "bg-emerald-500/60" : "bg-white/[0.06]"
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[11px] text-white/45">Green: answered{done ? " correctly; red: wrong (MCQ negative marks applied)" : ""}.</p>
      </aside>
    </div>
  );
}

function PyqItem({ q, r, done, onChange }: { q: StagePyq; r: Resp; done: boolean; onChange: (r: Resp) => void }) {
  const sel = Array.isArray(r) ? (r as string[]) : [];
  return (
    <div className="mt-3">
      <p className="text-[14.5px] leading-relaxed text-white/90">{q.question}</p>
      {q.options ? (
        <div className="mt-3 grid gap-2">
          {q.options.map((op) => {
            const on = sel.includes(op.key);
            const right = done && "letters" in q.answer && q.answer.letters.includes(op.key);
            return (
              <button
                key={op.key}
                type="button"
                disabled={done}
                onClick={() => onChange(q.type === "MSQ" ? (on ? sel.filter((k) => k !== op.key) : [...sel, op.key]) : [op.key])}
                className={`flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] ring-1 ${
                  right ? "bg-emerald-400/15 ring-emerald-300/50" : on ? "bg-white/[0.12] ring-white/40" : "bg-white/[0.04] ring-white/10 hover:bg-white/[0.08]"
                }`}
              >
                <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center ${q.type === "MSQ" ? "rounded" : "rounded-full"} text-[10px] font-extrabold ring-1 ${on ? "bg-red ring-red" : "ring-white/30"}`}>{op.key}</span>
                {op.text}
              </button>
            );
          })}
          {q.type === "MSQ" && <p className="text-[11px] text-white/45">Select every correct option.</p>}
        </div>
      ) : (
        <label className="mt-3 block max-w-xs">
          <span className="text-xs font-bold text-white/60">Your answer{"unit" in q.answer && q.answer.unit ? ` (${q.answer.unit})` : ""}</span>
          <input
            type="number"
            inputMode="decimal"
            step="any"
            disabled={done}
            value={typeof r === "number" ? r : ""}
            onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
            className="mt-1 w-full rounded-xl bg-white/[0.07] px-3.5 py-2.5 font-mono text-white ring-1 ring-white/15 focus:outline-none focus:ring-red"
          />
        </label>
      )}
    </div>
  );
}

function PracticeItem({ q, r, done, onChange }: { q: PracticeProblem; r: (number | null)[] | null; done: boolean; onChange: (r: Resp) => void }) {
  const vals = r ?? q.fields.map(() => null);
  return (
    <div className="mt-3">
      <p className="text-[13px] font-bold text-sky-200">{q.title}</p>
      <p className="mt-1 text-[14.5px] leading-relaxed text-white/90">{q.prompt}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {q.fields.map((f, i) => (
          <label key={i} className="block">
            <span className="text-xs font-bold text-white/60">
              {f.label}
              {f.unit ? ` (${f.unit})` : ""}
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              disabled={done}
              value={vals[i] ?? ""}
              onChange={(e) => onChange(vals.map((v, j) => (j === i ? (e.target.value === "" ? null : Number(e.target.value)) : v)))}
              className="mt-1 w-full rounded-xl bg-white/[0.07] px-3.5 py-2.5 font-mono text-white ring-1 ring-white/15 focus:outline-none focus:ring-red"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ report

function Report<P>({ def, out, params, progress, onClose }: { def: WorkbenchDef<P>; out: StageOut[]; params: P; progress: Progress; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.documentElement.classList.add("printing-report");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => {
      document.documentElement.classList.remove("printing-report");
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  const date = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="fixed inset-0 z-[140] grid place-items-center overflow-y-auto bg-black/70 p-4 print:static print:block print:bg-white print:p-0" onMouseDown={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Workbench report"
        onMouseDown={(e) => e.stopPropagation()}
        className="lab-light lab-report w-full max-w-3xl rounded-3xl bg-white p-6 text-charcoal shadow-lifted outline-none sm:p-8 print:max-w-none print:rounded-none print:shadow-none"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">Acumen GATE Academy · Concept Lab</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold">{def.system} - workbench report</h2>
            <p className="mt-1 text-sm text-charcoal/60">{date}</p>
          </div>
          <div className="flex gap-2 print:hidden">
            <button type="button" onClick={() => window.print()} className="btn-primary btn-sm">
              Print / save PDF
            </button>
            <button type="button" onClick={onClose} className="rounded-full bg-charcoal/[0.06] px-4 py-2 text-xs font-bold">
              Close
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Points", String(progress.points)],
            ["Faults repaired", `${progress.faults.length} / ${def.faults.length}`],
            ["Challenges met", `${progress.challenges.length} / ${def.challenges.length}`],
            ["Best exam", progress.bestExam ? `${progress.bestExam.score.toFixed(1)} / ${progress.bestExam.max}` : "-"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-charcoal/[0.04] p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-charcoal/50">{k}</p>
              <p className="mt-0.5 font-mono text-lg font-bold">{v}</p>
            </div>
          ))}
        </div>

        <h3 className="mt-6 font-display text-lg font-bold">System state</h3>
        <table className="mt-2 w-full text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-charcoal/15 text-[10.5px] uppercase tracking-wide text-charcoal/50">
              <th className="py-1.5 pr-2">Stage</th>
              <th className="py-1.5 pr-2">Settings</th>
              <th className="py-1.5">Result</th>
            </tr>
          </thead>
          <tbody>
            {def.stages.map((s, i) => (
              <tr key={i} className="border-b border-charcoal/10 align-top">
                <td className="py-2 pr-2 font-semibold">
                  {i + 1}. {s.subject}
                  <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold ${out[i].level === "ok" ? "bg-emerald-100 text-emerald-800" : out[i].level === "warn" ? "bg-amber-100 text-amber-800" : "bg-red/10 text-red"}`}>
                    {LEVEL_STYLE[out[i].level].label}
                  </span>
                </td>
                <td className="py-2 pr-2 font-mono text-[11px] text-charcoal/70">
                  {s.params
                    .map((ps) =>
                      ps.options
                        ? `${ps.label}: ${ps.options.find((op) => op.value === params[ps.key])?.label ?? String(params[ps.key])}`
                        : `${ps.key} ${(params[ps.key] as number).toFixed(ps.digits ?? 2)}${ps.unit ? " " + ps.unit : ""}`,
                    )
                    .join(" · ")}
                </td>
                <td className="py-2 text-charcoal/80">{out[i].msg}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {(progress.faults.length > 0 || progress.challenges.length > 0) && (
          <>
            <h3 className="mt-6 font-display text-lg font-bold">Completed</h3>
            <ul className="mt-2 grid gap-1 text-[12.5px] sm:grid-cols-2">
              {def.faults
                .filter((f) => progress.faults.includes(f.id))
                .map((f) => (
                  <li key={f.id}>🔧 Fault: {f.title} (stage {f.stage + 1})</li>
                ))}
              {def.challenges
                .filter((c) => progress.challenges.includes(c.id))
                .map((c) => (
                  <li key={c.id}>🎯 Challenge: {c.title}</li>
                ))}
            </ul>
          </>
        )}
        <p className="mt-6 text-[11px] text-charcoal/50">Generated by the Acumen Concept Lab. Every number above is computed from the stage equations shown in the lab.</p>
      </div>
    </div>
  );
}
