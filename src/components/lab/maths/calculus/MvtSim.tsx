"use client";

import { useRef, useState } from "react";
import { powerIntegral, roots } from "@/lib/lab/maths/calculus";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, drawPlaneGrid, fmt, handle, label, plane, pointerXY, type Plane } from "../plane";
import { drawAxes, frame } from "../../plot";

/**
 * Two views:
 *  - Mean value theorems: drag the end-points a, b; every c in (a, b) where
 *    f′(c) equals the chord's slope is found and its tangent drawn. Rolle's
 *    theorem is the case f(a) = f(b). |x| and the step show what goes wrong
 *    when differentiability or continuity fails.
 *  - Improper integrals: ∫₁^∞ dx/xᵖ (converges iff p > 1) and ∫₀¹ dx/xᵖ
 *    (converges iff p < 1), with the area out to a cut-off and its limit.
 */

type FnKey = "cubic" | "para" | "sin" | "abs" | "step";
const FNS: Record<FnKey, { label: string; f: (x: number) => number; df: (x: number) => number; ok: (a: number, b: number) => string | null }> = {
  cubic: { label: "x³/4 − 1.5x + 0.5", f: (x) => x ** 3 / 4 - 1.5 * x + 0.5, df: (x) => 0.75 * x * x - 1.5, ok: () => null },
  para: { label: "2 − x²/2", f: (x) => 2 - (x * x) / 2, df: (x) => -x, ok: () => null },
  sin: { label: "2 sin x", f: (x) => 2 * Math.sin(x), df: (x) => 2 * Math.cos(x), ok: () => null },
  abs: { label: "|x|", f: Math.abs, df: (x) => Math.sign(x), ok: (a, b) => (a < 0 && b > 0 ? "|x| has a corner at x = 0: not differentiable there" : null) },
  step: {
    label: "step: x < 1 → x, else x − 2",
    f: (x) => (x < 1 ? x : x - 2),
    df: () => 1,
    ok: (a, b) => (a < 1 && b >= 1 ? "jump at x = 1: not continuous on [a, b]" : null),
  },
};

type Mode = "mvt" | "imp";
type Imp = "inf" | "zero";

const PRESETS: { key: string; label: string; mode: Mode; fn?: FnKey; a?: number; b?: number; imp?: Imp; p?: number }[] = [
  { key: "lag", label: "Lagrange MVT", mode: "mvt", fn: "cubic", a: 0.5, b: 3 },
  { key: "two", label: "Two c's", mode: "mvt", fn: "cubic", a: -2.6, b: 2.6 },
  { key: "rolle", label: "Rolle (f(a) = f(b))", mode: "mvt", fn: "para", a: -1.5, b: 1.5 },
  { key: "abs", label: "|x| fails", mode: "mvt", fn: "abs", a: -1, b: 2 },
  { key: "step", label: "A jump fails", mode: "mvt", fn: "step", a: -1, b: 2.5 },
  { key: "p2", label: "∫₁^∞ 1/x²", mode: "imp", imp: "inf", p: 2 },
  { key: "p1", label: "∫₁^∞ 1/x", mode: "imp", imp: "inf", p: 1 },
  { key: "half", label: "∫₀¹ 1/√x", mode: "imp", imp: "zero", p: 0.5 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Lagrange: the tangent parallel to the chord",
    body: "If f is continuous on [a, b] and differentiable inside, some c in (a, b) has f′(c) = [f(b) − f(a)]/(b − a): the tangent there is parallel to the chord. Drag a and b on the x-axis and the c's follow.",
    preset: "lag",
  },
  {
    stage: "Basics",
    title: "There can be more than one c",
    body: "The theorem promises at least one c, not exactly one. Stretch the interval over the cubic's bend and two points qualify.",
    preset: "two",
  },
  {
    stage: "Core",
    title: "Rolle's theorem is the flat case",
    body: "When f(a) = f(b) the chord is horizontal, so f′(c) = 0 somewhere in between: a turning point.",
    preset: "rolle",
  },
  {
    stage: "Core",
    title: "No derivative, no guarantee",
    body: "|x| on [−1, 2]: the chord's slope is 1/3, but f′ is only ever −1 or +1. The corner at 0 breaks the hypothesis and the conclusion fails too.",
    preset: "abs",
  },
  {
    stage: "Advanced",
    title: "Improper integrals: the p-test",
    body: "∫₁^∞ dx/xᵖ converges to 1/(p − 1) when p > 1. Push the cut-off b out: for p = 2 the area settles at 1.",
    preset: "p2",
  },
  {
    stage: "Advanced",
    title: "p = 1 is the edge - and near 0 it flips",
    body: "∫₁^∞ dx/x = ln b grows without limit. Near 0 the rule reverses: ∫₀¹ dx/xᵖ converges only when p < 1 (1/√x gives 2).",
    preset: "p1",
  },
];

export default function MvtSim({ tab }: { tab: number }) {
  const [mode, setMode] = useState<Mode>("mvt");
  const [fn, setFn] = useState<FnKey>("cubic");
  const [a, setA] = useState(0.5);
  const [b, setB] = useState(3);
  const [imp, setImp] = useState<Imp>("inf");
  const [p, setP] = useState(2);
  const [cut, setCut] = useState(10);
  const [preset, setPreset] = useState("lag");

  const F = FNS[fn];
  const fa = F.f(a);
  const fb = F.f(b);
  const slope = (fb - fa) / (b - a);
  const broken = F.ok(a, b);
  // For |x| and the step, f′ only takes the values ±1 (or 1): a c exists only if the chord's slope is one of them
  // (then every point of that straight piece qualifies - the midpoint is shown).
  const csAll =
    fn === "abs"
      ? Math.abs(slope - 1) < 1e-9 || Math.abs(slope + 1) < 1e-9
        ? [(a + b) / 2]
        : []
      : fn === "step"
        ? Math.abs(slope - 1) < 1e-9
          ? [(a + b) / 2]
          : []
        : roots((x) => F.df(x) - slope, a + 1e-6, b - 1e-6);

  // Improper integral
  const lo = imp === "inf" ? 1 : 1 / cut;
  const hi = imp === "inf" ? cut : 1;
  const partial = powerIntegral(p, lo, hi);
  const conv = imp === "inf" ? p > 1 : p < 1;
  const limit = imp === "inf" ? (p > 1 ? 1 / (p - 1) : Infinity) : p < 1 ? 1 / (1 - p) : Infinity;

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const drag = useRef<"a" | "b" | null>(null);
  const st = useRef({ mode, F, a, b, fa, fb, slope, csAll, imp, p, lo, hi });
  st.current = { mode, F, a, b, fa, fb, slope, csAll, imp, p, lo, hi };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    ctx.clearRect(0, 0, cw, ch);
    if (s.mode === "mvt") {
      const P = plane(cw, ch, { span: 3.4, cy: 0.4 });
      pl.current = P;
      drawPlaneGrid(ctx, P);
      // The curve
      ctx.save();
      ctx.strokeStyle = C.white;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let prev = NaN;
      for (let px = 0; px <= cw; px += 2) {
        const x = P.invX(px);
        const y = s.F.f(x);
        if (Number.isFinite(prev) && Math.abs(y - prev) > 1) ctx.moveTo(px, P.Y(y));
        else if (px === 0) ctx.moveTo(px, P.Y(y));
        else ctx.lineTo(px, P.Y(y));
        prev = y;
      }
      ctx.stroke();
      ctx.restore();
      // Chord
      ctx.save();
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(P.X(s.a), P.Y(s.fa));
      ctx.lineTo(P.X(s.b), P.Y(s.fb));
      ctx.stroke();
      ctx.restore();
      // Tangents at each c
      for (const c of s.csAll) {
        const fc = s.F.f(c);
        const L = 1.6;
        ctx.save();
        ctx.strokeStyle = C.green;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(P.X(c - L), P.Y(fc - L * s.slope));
        ctx.lineTo(P.X(c + L), P.Y(fc + L * s.slope));
        ctx.stroke();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = "rgba(110,231,183,0.5)";
        ctx.beginPath();
        ctx.moveTo(P.X(c), P.Y(0));
        ctx.lineTo(P.X(c), P.Y(fc));
        ctx.stroke();
        ctx.restore();
        handle(ctx, P.X(c), P.Y(fc), C.green);
        label(ctx, P.X(c), P.Y(0) + 14, `c = ${fmt(c, 2)}`, C.green, "center");
      }
      // End-points (drag on the x-axis)
      for (const [x, y, n] of [
        [s.a, s.fa, "a"],
        [s.b, s.fb, "b"],
      ] as const) {
        ctx.save();
        ctx.setLineDash([2, 4]);
        ctx.strokeStyle = "rgba(124,196,255,0.5)";
        ctx.beginPath();
        ctx.moveTo(P.X(x), P.Y(0));
        ctx.lineTo(P.X(x), P.Y(y));
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(P.X(x), P.Y(y), 4.5, 0, Math.PI * 2);
        ctx.fillStyle = C.blue;
        ctx.fill();
        handle(ctx, P.X(x), P.Y(0), C.amber, n);
      }
      return;
    }
    // Improper integral of x^(−p)
    const inf = s.imp === "inf";
    const x0 = 0;
    const x1 = inf ? Math.min(30, Math.max(6, s.hi * 1.1)) : 1.2;
    const y1 = inf ? 1.3 : 6;
    const fr = frame({ x: 44, y: 16, w: cw - 60, h: ch - 46, x0, x1, y0: 0, y1 });
    drawAxes(ctx, fr, { xLabel: "x", yLabel: `1 / x^${fmt(s.p, 2)}` });
    const g = (x: number) => Math.pow(x, -s.p);
    ctx.save();
    ctx.beginPath();
    ctx.rect(fr.x, fr.y, fr.w, fr.h);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(fr.X(s.lo), fr.Y(0));
    for (let i = 0; i <= 300; i++) {
      const x = s.lo + ((s.hi - s.lo) * i) / 300;
      ctx.lineTo(fr.X(x), fr.Y(Math.min(g(x), y1 * 3)));
    }
    ctx.lineTo(fr.X(s.hi), fr.Y(0));
    ctx.closePath();
    ctx.fillStyle = "rgba(252,211,77,0.25)";
    ctx.fill();
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 1; i <= 600; i++) {
      const x = x0 + ((x1 - x0) * i) / 600;
      const y = Math.min(g(x), y1 * 3);
      if (i === 1) ctx.moveTo(fr.X(x), fr.Y(y));
      else ctx.lineTo(fr.X(x), fr.Y(y));
    }
    ctx.stroke();
    ctx.restore();
    label(ctx, fr.X(inf ? s.hi : s.lo), fr.Y(0) - 12, inf ? `b = ${fmt(s.hi, 1)}` : `ε = ${fmt(s.lo, 3)}`, C.amber, "center");
  });

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (mode !== "mvt" || !P) return;
    const { x, y } = pointerXY(e);
    const da = Math.hypot(x - P.X(a), y - P.Y(0));
    const db = Math.hypot(x - P.X(b), y - P.Y(0));
    // Anywhere near the axis grabs the nearer end-point.
    if (Math.abs(y - P.Y(0)) > 60 && Math.min(da, db) > 40) return;
    drag.current = da <= db ? "a" : "b";
    e.currentTarget.setPointerCapture(e.pointerId);
    onMove(e);
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (!drag.current || !P) return;
    const v = Math.round(P.invX(pointerXY(e).x) * 10) / 10;
    if (drag.current === "a") setA(Math.max(-3.2, Math.min(v, b - 0.3)));
    else setB(Math.min(3.2, Math.max(v, a + 0.3)));
    setPreset("");
  }

  function applyPreset(key: string) {
    const q = PRESETS.find((r) => r.key === key);
    if (!q) return;
    setMode(q.mode);
    if (q.fn) setFn(q.fn);
    if (q.a !== undefined) setA(q.a);
    if (q.b !== undefined) setB(q.b);
    if (q.imp) setImp(q.imp);
    if (q.p !== undefined) setP(q.p);
    setPreset(key);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const isRolle = Math.abs(fa - fb) < 1e-9;
  const story =
    mode === "mvt"
      ? broken
        ? csAll.length
          ? { title: "Hypothesis fails - c exists anyway", body: `${broken}. Here a c happens to exist, but the theorem no longer promises one.`, hot: true }
          : { title: "Hypothesis fails - and so does the conclusion", body: `${broken}. The chord's slope is ${fmt(slope, 3)} but f′ never takes that value in (a, b).`, hot: true }
        : { title: isRolle ? "Rolle's theorem" : "Lagrange's mean value theorem", body: `f is continuous on [${fmt(a, 1)}, ${fmt(b, 1)}] and differentiable inside, so f′(c) = ${fmt(slope, 3)} at ${csAll.map((c) => fmt(c, 3)).join(" and ")}.` }
      : conv
        ? { title: "Converges", body: `${imp === "inf" ? "p > 1" : "p < 1"}: the area approaches ${fmt(limit, 4)} as the ${imp === "inf" ? "cut-off b → ∞" : "lower limit ε → 0"}. So far: ${fmt(partial, 4)}.` }
        : { title: "Diverges", body: `${imp === "inf" ? "p ≤ 1" : "p ≥ 1"}: the area keeps growing (${fmt(partial, 3)} so far) and has no finite limit.`, hot: true };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={mode === "mvt" ? `f(x) = ${F.label} on [${a}, ${b}] with its chord and mean-value points.` : `Area under 1/x^${p}.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drag.current = null)}
          cursor={mode === "mvt" ? "ew-resize" : undefined}
        />
      }
      legend={
        mode === "mvt" ? (
          <>
            <Legend swatch="border-t-2 border-white" label="f(x)" />
            <Legend swatch="border-t-2 border-dashed border-[#7CC4FF]" label="Chord from a to b" />
            <Legend swatch="border-t-2 border-[#6EE7B7]" label="Tangent at c (parallel)" />
            <Legend swatch="border-t-4 border-[#FCD34D]" label="a, b (drag on the axis)" />
          </>
        ) : (
          <>
            <Legend swatch="border-t-2 border-white" label="1/xᵖ" />
            <Legend swatch="border-t-4 border-[#FCD34D]/60" label="Area so far" />
          </>
        )
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/[0.06] p-1 text-xs font-bold">
            {(["mvt", "imp"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setMode(k);
                  setPreset("");
                }}
                className={`rounded-lg px-2 py-1.5 ${mode === k ? "bg-red text-white" : "text-white/65 hover:text-white"}`}
              >
                {k === "mvt" ? "Mean value theorems" : "Improper integrals"}
              </button>
            ))}
          </div>
          {mode === "mvt" ? (
            <>
              <label className="block">
                <span className="text-[13px] font-semibold text-white/85">Function f(x)</span>
                <select
                  value={fn}
                  onChange={(e) => {
                    setFn(e.target.value as FnKey);
                    setPreset("");
                  }}
                  className="mt-2 h-10 w-full rounded-xl bg-white/[0.06] px-3 text-sm text-white ring-1 ring-white/15 focus:outline-none focus:ring-2 focus:ring-red/60 [&>option]:text-charcoal"
                >
                  {(Object.keys(FNS) as FnKey[]).map((k) => (
                    <option key={k} value={k}>
                      {FNS[k].label}
                    </option>
                  ))}
                </select>
              </label>
              <LabSlider label="a" value={a} min={-3.2} max={2.9} step={0.1} display={fmt(a, 1)} onChange={(v) => { setA(Math.min(v, b - 0.3)); setPreset(""); }} />
              <LabSlider label="b" value={b} min={-2.9} max={3.2} step={0.1} display={fmt(b, 1)} onChange={(v) => { setB(Math.max(v, a + 0.3)); setPreset(""); }} />
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/[0.06] p-1 text-xs font-bold">
                {(["inf", "zero"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setImp(k);
                      setPreset("");
                    }}
                    className={`rounded-lg px-2 py-1.5 ${imp === k ? "bg-white/15 text-white" : "text-white/65 hover:text-white"}`}
                  >
                    {k === "inf" ? "∫₁^∞ dx/xᵖ" : "∫₀¹ dx/xᵖ"}
                  </button>
                ))}
              </div>
              <LabSlider label="Power p" value={p} min={0.2} max={3} step={0.05} display={fmt(p, 2)} onChange={(v) => { setP(v); setPreset(""); }} />
              <LabSlider
                label={imp === "inf" ? "Cut-off b (then let b → ∞)" : "Cut-off 1/ε (then let ε → 0)"}
                value={cut}
                min={2}
                max={200}
                step={1}
                display={imp === "inf" ? `b = ${cut}` : `ε = ${fmt(1 / cut, 4)}`}
                onChange={setCut}
              />
            </>
          )}
        </>
      }
      story={story}
      stats={
        mode === "mvt"
          ? [
              { k: "Chord slope", v: fmt(slope, 3) },
              { k: "c in (a, b)", v: csAll.length ? csAll.map((c) => fmt(c, 3)).join(", ") : "none", tone: csAll.length ? "amber" : "red", small: csAll.length > 1 },
              { k: "f′(c)", v: csAll.length ? fmt(F.df(csAll[0]), 3) : "-" },
              { k: "Hypotheses", v: broken ? "Fail" : isRolle ? "Rolle ✓" : "MVT ✓", tone: broken ? "red" : undefined },
            ]
          : [
              { k: imp === "inf" ? `∫₁^${cut}` : `∫_ε^1`, v: fmt(partial, 4) },
              { k: "Limit", v: Number.isFinite(limit) ? fmt(limit, 4) : "∞", tone: conv ? "amber" : "red" },
              { k: "p", v: fmt(p, 2) },
              { k: "Verdict", v: conv ? "Converges" : "Diverges", tone: conv ? undefined : "red" },
            ]
      }
      tour={TOUR}
      formulas={
        mode === "mvt" ? (
          <>
            <p>
              [f(b) − f(a)] / (b − a) = [({fmt(fb, 3)}) − ({fmt(fa, 3)})] / {fmt(b - a, 2)} = <b>{fmt(slope, 4)}</b>
            </p>
            <p>Solve f′(c) = {fmt(slope, 4)} for c in ({fmt(a, 1)}, {fmt(b, 1)}) → <b>{csAll.length ? csAll.map((c) => fmt(c, 4)).join(", ") : "no solution"}</b></p>
            <p className="mt-2 text-white/50">Rolle: f(a) = f(b) ⇒ f′(c) = 0 for some c in (a, b)</p>
            <p className="text-white/50">Cauchy: [f(b) − f(a)]/[g(b) − g(a)] = f′(c)/g′(c)</p>
          </>
        ) : (
          <>
            <p>
              ∫ x^(−p) dx = x^(1−p)/(1 − p) {Math.abs(p - 1) < 1e-9 ? "→ for p = 1 it is ln x" : ""}
            </p>
            <p>
              ∫ from {fmt(lo, 4)} to {fmt(hi, 2)} = <b>{fmt(partial, 5)}</b>
            </p>
            <p>{imp === "inf" ? "∫₁^∞ dx/xᵖ = 1/(p − 1) if p > 1, ∞ if p ≤ 1" : "∫₀¹ dx/xᵖ = 1/(1 − p) if p < 1, ∞ if p ≥ 1"}</p>
            <p className="mt-2 text-white/50">Comparison test: 0 ≤ f ≤ g and ∫g converges ⇒ ∫f converges</p>
          </>
        )
      }
    />
  );
}
