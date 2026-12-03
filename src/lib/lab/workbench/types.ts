/** Shared shapes for the Engineering Workbench (ECE and EE). */

export type Level = "ok" | "warn" | "err";

export interface StageOut {
  level: Level;
  msg: string;
  handoff: string;
  [k: string]: unknown;
}

/** A slider (or a choice) on a stage's control panel. */
export interface ParamSpec<P> {
  key: keyof P & string;
  label: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  /** Discrete choices instead of a slider. */
  options?: { value: string | number; label: string }[];
  digits?: number;
  hint?: string;
}

/** One stage of a workbench: its GATE subject, controls, readouts and the formulas behind them. */
export interface StageMeta<P> {
  subject: string;
  title: string;
  brief: string;
  params: ParamSpec<P>[];
  readouts: (o: StageOut, p: P) => { k: string; v: string; ok?: boolean }[];
  /** The stage's formulas evaluated with the current numbers. */
  formulas: (o: StageOut, p: P) => string[];
  /** Arrow text into the next stage, when a real quantity flows there. */
  link?: string;
}

export interface FaultScenario<P> {
  id: string;
  stage: number;
  title: string;
  /** What the operator sees - the symptom, not the cause. */
  symptom: string;
  set: Partial<P>;
  /** Shown on request: where to look. */
  hint: string;
}

export interface DesignChallenge<P> {
  id: string;
  stage: number;
  title: string;
  brief: string;
  /** Starting point loaded into the workbench. */
  start: Partial<P>;
  /** The target, in words. */
  goal: string;
  check: (out: StageOut[], p: P) => boolean;
}

/** A randomised practice problem (always labelled "Practice", never a PYQ). */
export interface PracticeProblem {
  stage: number;
  title: string;
  prompt: string;
  fields: { label: string; unit: string; answer: number }[];
  steps: string[];
}

export type PracticeGen = (r: () => number) => PracticeProblem;

/** Random helpers for practice generators. */
export const pick = <T,>(r: () => number, xs: T[]) => xs[Math.floor(r() * xs.length)];
export const randStep = (r: () => number, min: number, max: number, step: number) =>
  Math.round((min + Math.floor(r() * (Math.floor((max - min) / step) + 1)) * step) * 1e6) / 1e6;

/** Seeded PRNG (mulberry32), so a practice set can be reproduced in a report. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const fx = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "∞");
