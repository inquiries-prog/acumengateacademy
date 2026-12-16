"use client";

import { useRef, useState } from "react";
import { TAYLOR, taylorEval } from "@/lib/lab/maths/calculus";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, drawPlaneGrid, fmt, label, plane, pointerXY, type Plane } from "../plane";
import { Select } from "../ui";

/**
 * Taylor series: the degree-N polynomial about x = a against the true
 * function, the error at a probe point you drag, and the interval of
 * convergence |x − a| < R shaded. Coefficients are exact (src/lib/lab/maths/calculus.ts).
 */

const PRESETS: { key: string; label: string; fn: string; N: number; a: number; x: number }[] = [
  { key: "exp1", label: "eˣ, degree 1", fn: "exp", N: 1, a: 0, x: 1 },
  { key: "exp4", label: "eˣ, degree 4", fn: "exp", N: 4, a: 0, x: 1 },
  { key: "sin", label: "sin x: odd powers only", fn: "sin", N: 7, a: 0, x: 2.5 },
  { key: "shift", label: "cos x about a = π/2", fn: "cos", N: 5, a: Math.PI / 2, x: 2 },
  { key: "ln", label: "ln(1 + x): R = 1", fn: "ln", N: 12, a: 0, x: 0.8 },
  { key: "geo", label: "1/(1 − x) beyond R", fn: "geo", N: 15, a: 0, x: -1.4 },
  { key: "atan", label: "tan⁻¹ x: hidden poles", fn: "atan", N: 15, a: 0, x: 1.3 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Degree 1 is the tangent line",
    body: "P₁(x) = f(a) + f′(a)(x − a) is the best straight-line fit at a. Close to a it's good; move the probe away and the error grows.",
    preset: "exp1",
  },
  {
    stage: "Basics",
    title: "Each extra term matches one more derivative",
    body: "Pₙ matches f, f′, f″ … f⁽ⁿ⁾ at a. For eˣ about 0 every coefficient is 1/k!, and degree 4 (five terms) already gives e ≈ 2.7083 against 2.7183.",
    preset: "exp4",
  },
  {
    stage: "Core",
    title: "Symmetry kills terms",
    body: "sin x is odd, so its Maclaurin series has only odd powers: x − x³/3! + x⁵/5! − … (cos x has only even ones). The coefficient list under 'Formulas' shows the zeros.",
    preset: "sin",
  },
  {
    stage: "Core",
    title: "About another centre",
    body: "Expanding about a ≠ 0 uses (x − a)ᵏ and the derivatives at a. cos x about π/2 starts −(x − π/2) + (x − π/2)³/3! - it's −sin(x − π/2) in disguise.",
    preset: "shift",
  },
  {
    stage: "Advanced",
    title: "Radius of convergence",
    body: "ln(1 + x) blows up at x = −1, so its series about 0 converges only for |x| < 1 (and at x = 1). Inside the shaded band more terms help; outside they make things worse.",
    preset: "ln",
  },
  {
    stage: "Advanced",
    title: "A smooth function with R = 1",
    body: "tan⁻¹ x is smooth for every real x, yet its Maclaurin series diverges for |x| > 1. The reason is in the complex plane: 1/(1 + x²) has poles at ±i, distance 1 from 0.",
    preset: "atan",
  },
];

export default function TaylorSim({ tab }: { tab: number }) {
  const [fk, setFk] = useState("exp");
  const [N, setN] = useState(4);
  const [a, setA] = useState(0);
  const [xp, setXp] = useState(1);
  const [preset, setPreset] = useState("exp4");
  const T = TAYLOR.find((t) => t.key === fk)!;
  const c = T.coeffs(a, N);
  const R = T.R(a);
  const fx = T.f(xp);
  const px = taylorEval(c, a, xp);
  const err = Math.abs(fx - px);
  const inside = Math.abs(xp - a) < R;

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const dragging = useRef(false);
  const st = useRef({ T, c, a, xp, R, fx, px });
  st.current = { T, c, a, xp, R, fx, px };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    const fa0 = s.T.f(s.a);
    const P = plane(cw, ch, { span: 3.2, cy: Number.isFinite(fa0) ? Math.max(-1.5, Math.min(1.5, fa0)) * 0.6 : 0 });
    pl.current = P;
    ctx.clearRect(0, 0, cw, ch);
    if (Number.isFinite(s.R)) {
      ctx.fillStyle = "rgba(110,231,183,0.08)";
      ctx.fillRect(P.X(s.a - s.R), 0, P.X(s.a + s.R) - P.X(s.a - s.R), ch);
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(110,231,183,0.5)";
      for (const e of [s.a - s.R, s.a + s.R]) {
        ctx.beginPath();
        ctx.moveTo(P.X(e), 0);
        ctx.lineTo(P.X(e), ch);
        ctx.stroke();
      }
      ctx.restore();
      label(ctx, P.X(s.a), 16, `|x − a| < R = ${fmt(s.R, 3)}`, C.green, "center");
    }
    drawPlaneGrid(ctx, P);
    const plot = (g: (x: number) => number, col: string, w: number, dash: number[] = []) => {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.setLineDash(dash);
      ctx.beginPath();
      let on = false;
      for (let q = 0; q <= cw; q += 2) {
        const y = g(P.invX(q));
        if (!Number.isFinite(y) || Math.abs(y) > 40) {
          on = false;
          continue;
        }
        if (on) ctx.lineTo(q, P.Y(y));
        else ctx.moveTo(q, P.Y(y));
        on = true;
      }
      ctx.stroke();
      ctx.restore();
    };
    plot(s.T.f, "rgba(255,255,255,0.9)", 2.5);
    plot((x) => taylorEval(s.c, s.a, x), C.red, 2.5);
    // Centre and probe
    const fa = s.T.f(s.a);
    ctx.beginPath();
    ctx.arc(P.X(s.a), P.Y(fa), 5, 0, Math.PI * 2);
    ctx.fillStyle = C.amber;
    ctx.fill();
    label(ctx, P.X(s.a) + 8, P.Y(fa) + 14, "a", C.amber);
    if (Number.isFinite(s.fx)) {
      const yA = Math.max(P.y0 - 1, Math.min(P.y1 + 1, s.px));
      ctx.save();
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(P.X(s.xp), P.Y(s.fx));
      ctx.lineTo(P.X(s.xp), P.Y(yA));
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = "rgba(252,211,77,0.5)";
      ctx.beginPath();
      ctx.moveTo(P.X(s.xp), 0);
      ctx.lineTo(P.X(s.xp), ch);
      ctx.stroke();
      ctx.restore();
      label(ctx, P.X(s.xp) + 8, ch - 18, `x = ${fmt(s.xp, 2)} · error ${fmt(Math.abs(s.fx - s.px), 4)}`, C.amber);
    }
  });

  function probe(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (!P) return;
    setXp(Math.max(-3.5, Math.min(3.5, Math.round(P.invX(pointerXY(e).x) * 20) / 20)));
    setPreset("");
  }
  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setFk(q.fn);
    setN(q.N);
    setA(q.a);
    setXp(q.x);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const base = Math.abs(a) < 1e-9 ? "x" : `(x − ${fmt(a, 3)})`;
  const terms: string[] = [];
  for (let k = 0; k <= Math.min(N, 6); k++) {
    if (Math.abs(c[k]) < 1e-10) continue;
    const pow = k === 0 ? "" : k === 1 ? base : `${base}^${k}`;
    terms.push(`${terms.length ? (c[k] < 0 ? "− " : "+ ") : c[k] < 0 ? "−" : ""}${fmt(Math.abs(c[k]), 4)}${pow ? "·" + pow : ""}`);
  }
  const story = !Number.isFinite(fx)
    ? { title: "Outside the domain", body: `${T.label} isn't defined at x = ${fmt(xp, 2)}.`, hot: true }
    : inside
      ? { title: "Inside the radius of convergence", body: `At x = ${fmt(xp, 2)} the degree-${N} polynomial gives ${fmt(px, 5)} against the true ${fmt(fx, 5)}. Add terms and the error shrinks towards 0. ${T.why}` }
      : { title: "Outside: the series diverges", body: `|x − a| = ${fmt(Math.abs(xp - a), 2)} ≥ R = ${fmt(R, 3)}. Adding terms here makes the polynomial swing further away, not closer. ${T.why}`, hot: true };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={`${T.label} and its degree ${N} Taylor polynomial about ${a}.`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            probe(e);
          }}
          onPointerMove={(e) => dragging.current && probe(e)}
          onPointerUp={() => (dragging.current = false)}
          cursor="ew-resize"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-white" label="f(x)" />
          <Legend swatch="border-t-2 border-[#FF5A5F]" label={`Taylor polynomial, degree ${N}`} />
          <Legend swatch="border-t-4 border-[#FCD34D]" label="Error at the probe (drag)" />
          <Legend swatch="border-t-4 border-[#6EE7B7]/50" label="Converges here" />
        </>
      }
      controls={
        <>
          <Select
            label="Function"
            value={fk}
            options={TAYLOR.map((t) => [t.key, t.label])}
            onChange={(v) => {
              const t = TAYLOR.find((q) => q.key === v)!;
              setFk(v);
              setA(Math.max(t.aMin, Math.min(t.aMax, a)));
              setPreset("");
            }}
          />
          <LabSlider label="Degree n" value={N} min={0} max={20} step={1} display={String(N)} onChange={(v) => { setN(v); setPreset(""); }} />
          <LabSlider label="Centre a" value={a} min={T.aMin} max={T.aMax} step={0.1} display={fmt(a, 2)} onChange={(v) => { setA(v); setPreset(""); }} />
          <LabSlider label="Probe x" value={xp} min={-3.5} max={3.5} step={0.05} display={fmt(xp, 2)} hint="Or drag on the plot." onChange={(v) => { setXp(v); setPreset(""); }} />
        </>
      }
      story={story}
      stats={[
        { k: "f(x)", v: Number.isFinite(fx) ? fmt(fx, 5) : "undefined" },
        { k: `P${N}(x)`, v: fmt(px, 5), tone: "amber" },
        { k: "|Error|", v: Number.isFinite(fx) ? fmt(err, 5) : "-", tone: inside ? undefined : "red" },
        { k: "Radius R", v: Number.isFinite(R) ? fmt(R, 3) : "∞" },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>f(x) = Σ f⁽ᵏ⁾(a)/k! · (x − a)ᵏ</p>
          <p className="break-words">
            P{N}(x) = {terms.join(" ") || "0"}
            {N > 6 ? " + …" : ""}
          </p>
          <p className="mt-2 text-white/50">eˣ = Σ xᵏ/k! · sin x = x − x³/3! + … · cos x = 1 − x²/2! + …</p>
          <p className="text-white/50">ln(1 + x) = x − x²/2 + x³/3 − … (|x| &lt; 1) · 1/(1 − x) = Σ xᵏ (|x| &lt; 1)</p>
          <p className="text-white/50">Remainder: Rₙ = f⁽ⁿ⁺¹⁾(ξ)(x − a)ⁿ⁺¹/(n + 1)! for some ξ between a and x</p>
        </>
      }
    />
  );
}
