"use client";

import { useRef, useState } from "react";
import { DISTS, intervalProb, type DistKey } from "@/lib/lab/maths/stats";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, LabToggle, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, fmt, label, pointerXY } from "../plane";
import { drawAxes, frame } from "../../plot";
import { Select } from "../ui";

/**
 * Probability distributions: pmf bars or pdf curve with the interval
 * a ≤ X ≤ b shaded (drag its ends on the axis) and P(a ≤ X ≤ b) worked
 * out, the CDF overlaid, mean and variance. For the binomial, the
 * Poisson(np) approximation can be laid on top.
 */

const PRESETS: { key: string; label: string; d: DistKey; p: number[]; a: number; b: number; cmp?: boolean }[] = [
  { key: "coins", label: "10 coins: 4 to 6 heads", d: "binom", p: [10, 0.5], a: 4, b: 6 },
  { key: "pois0", label: "Poisson λ = 2: P(X = 0)", d: "poisson", p: [2], a: 0, b: 0 },
  { key: "approx", label: "Poisson ≈ binomial", d: "binom", p: [40, 0.05], a: 0, b: 2, cmp: true },
  { key: "sigma1", label: "Normal: ±1σ = 68.3%", d: "normal", p: [0, 1], a: -1, b: 1 },
  { key: "sigma2", label: "±2σ = 95.4%", d: "normal", p: [0, 1], a: -2, b: 2 },
  { key: "expo", label: "Exponential: P(X > 1/λ)", d: "exp", p: [1], a: 1, b: 12 },
  { key: "unif", label: "Uniform", d: "uniform", p: [0, 4], a: 1, b: 2.5 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Discrete: probabilities are bar heights",
    body: "Binomial B(n, p) counts successes in n independent trials. For 10 fair coins, P(4 ≤ X ≤ 6) adds three bars: 0.205 + 0.246 + 0.205 = 0.656. Drag the shaded interval's ends along the axis.",
    preset: "coins",
  },
  {
    stage: "Basics",
    title: "Poisson: rare events",
    body: "Poisson(λ) counts events in a fixed interval when they happen at rate λ. P(X = 0) = e^(−λ) = e^(−2) = 0.135. Its mean and variance are both λ.",
    preset: "pois0",
  },
  {
    stage: "Core",
    title: "Poisson approximates the binomial",
    body: "With n large and p small, B(n, p) ≈ Poisson(λ = np). n = 40, p = 0.05 gives λ = 2: the dots (Poisson) sit almost on top of the bars (binomial).",
    preset: "approx",
  },
  {
    stage: "Core",
    title: "Continuous: probability is area",
    body: "For a pdf, P(X = x) = 0 for every single x; probabilities are areas under the curve. For the normal, ±1σ holds 68.3% of the area, whatever μ and σ are - standardise with z = (x − μ)/σ.",
    preset: "sigma1",
  },
  {
    stage: "Advanced",
    title: "The exponential is memoryless",
    body: "P(X > s + t | X > s) = P(X > t) = e^(−λt). Waiting so far doesn't change the future waiting time. P(X > 1/λ) = e^(−1) = 0.368 - the mean is not the median (that's ln 2/λ).",
    preset: "expo",
  },
  {
    stage: "Advanced",
    title: "Uniform: probability = length ÷ width",
    body: "On [a, b] every point is equally likely: P = (interval length)/(b − a). Mean (a + b)/2, variance (b − a)²/12.",
    preset: "unif",
  },
];

export default function DistributionsSim({ tab }: { tab: number }) {
  const [dk, setDk] = useState<DistKey>("binom");
  const [p, setP] = useState<number[]>([10, 0.5]);
  const [ab, setAb] = useState<[number, number]>([4, 6]);
  const [cdf, setCdf] = useState(false);
  const [cmp, setCmp] = useState(false);
  const [preset, setPreset] = useState("coins");
  const D = DISTS.find((q) => q.key === dk)!;
  const [lo, hi] = [Math.min(ab[0], ab[1]), Math.max(ab[0], ab[1])];
  const prob = intervalProb(D, p, lo, hi);
  const mean = D.mean(p);
  const vr = D.variance(p);
  const pois = DISTS.find((q) => q.key === "poisson")!;

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fr0 = useRef<ReturnType<typeof frame> | null>(null);
  const drag = useRef<0 | 1 | null>(null);
  const st = useRef({ D, p, lo, hi, cdf, cmp, mean });
  st.current = { D, p, lo, hi, cdf, cmp, mean };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    ctx.clearRect(0, 0, cw, ch);
    const [r0, r1] = s.D.range(s.p);
    const x0 = s.D.discrete ? r0 - 0.6 : r0;
    const x1 = s.D.discrete ? r1 + 0.6 : r1;
    let ymax = 0;
    if (s.D.discrete) for (let k = r0; k <= r1; k++) ymax = Math.max(ymax, s.D.f(k, s.p));
    else for (let i = 0; i <= 300; i++) ymax = Math.max(ymax, s.D.f(x0 + ((x1 - x0) * i) / 300, s.p));
    ymax = Math.max(ymax * 1.18, 0.05);
    const fr = frame({ x: 48, y: 18, w: cw - 64, h: ch - 52, x0, x1, y0: 0, y1: ymax });
    fr0.current = fr;
    drawAxes(ctx, fr, { yLabel: s.D.discrete ? "P(X = k)" : "f(x)", xLabel: s.D.discrete ? "k" : "x", xStep: s.D.discrete ? Math.max(1, Math.ceil((r1 - r0) / 12)) : undefined });
    if (s.D.discrete) {
      const bw = Math.max(3, Math.min(34, (fr.w / (r1 - r0 + 1.2)) * 0.7));
      for (let k = r0; k <= r1; k++) {
        const v = s.D.f(k, s.p);
        const inside = k >= Math.ceil(s.lo) && k <= Math.floor(s.hi);
        ctx.fillStyle = inside ? "rgba(252,211,77,0.85)" : "rgba(124,196,255,0.45)";
        ctx.fillRect(fr.X(k) - bw / 2, fr.Y(v), bw, fr.Y(0) - fr.Y(v));
      }
      if (s.cmp && s.D.key === "binom") {
        const lam = s.p[0] * s.p[1];
        ctx.fillStyle = C.red;
        for (let k = r0; k <= r1; k++) {
          const v = pois.f(k, [lam]);
          ctx.beginPath();
          ctx.arc(fr.X(k), fr.Y(v), 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.rect(fr.x, fr.y, fr.w, fr.h);
      ctx.clip();
      const a = Math.max(s.lo, x0);
      const b = Math.min(s.hi, x1);
      if (b > a) {
        ctx.beginPath();
        ctx.moveTo(fr.X(a), fr.Y(0));
        for (let i = 0; i <= 200; i++) {
          const x = a + ((b - a) * i) / 200;
          ctx.lineTo(fr.X(x), fr.Y(s.D.f(x, s.p)));
        }
        ctx.lineTo(fr.X(b), fr.Y(0));
        ctx.closePath();
        ctx.fillStyle = "rgba(252,211,77,0.4)";
        ctx.fill();
      }
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 400; i++) {
        const x = x0 + ((x1 - x0) * i) / 400;
        const y = s.D.f(x, s.p);
        if (i) ctx.lineTo(fr.X(x), fr.Y(y));
        else ctx.moveTo(fr.X(x), fr.Y(y));
      }
      ctx.stroke();
      ctx.restore();
    }
    if (s.cdf) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 400; i++) {
        const x = x0 + ((x1 - x0) * i) / 400;
        const y = s.D.cdf(x, s.p) * ymax * 0.85;
        if (i) ctx.lineTo(fr.X(x), fr.Y(y));
        else ctx.moveTo(fr.X(x), fr.Y(y));
      }
      ctx.stroke();
      ctx.restore();
      label(ctx, fr.x + fr.w - 4, fr.Y(ymax * 0.85) - 10, "CDF (1 at this height)", C.muted, "right");
    }
    // Mean marker and interval handles
    ctx.save();
    ctx.strokeStyle = C.red;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(fr.X(s.mean), fr.y);
    ctx.lineTo(fr.X(s.mean), fr.Y(0));
    ctx.stroke();
    ctx.restore();
    label(ctx, fr.X(s.mean), fr.y + 8, `mean ${fmt(s.mean, 3)}`, C.red, "center");
    for (const v of [s.lo, s.hi]) {
      const x = fr.X(Math.max(x0, Math.min(x1, v)));
      ctx.fillStyle = C.amber;
      ctx.beginPath();
      ctx.moveTo(x, fr.Y(0) + 2);
      ctx.lineTo(x - 7, fr.Y(0) + 14);
      ctx.lineTo(x + 7, fr.Y(0) + 14);
      ctx.closePath();
      ctx.fill();
    }
  });

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const fr = fr0.current;
    if (!fr) return;
    const { x } = pointerXY(e);
    const v = fr.invX(x);
    drag.current = Math.abs(v - lo) <= Math.abs(v - hi) ? 0 : 1;
    e.currentTarget.setPointerCapture(e.pointerId);
    onMove(e);
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const fr = fr0.current;
    if (drag.current === null || !fr) return;
    let v = fr.invX(pointerXY(e).x);
    v = D.discrete ? Math.round(v) : Math.round(v * 20) / 20;
    const next: [number, number] = drag.current === 0 ? [v, hi] : [lo, v];
    setAb(next);
    setPreset("");
  }
  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setDk(q.d);
    setP(q.p);
    setAb([q.a, q.b]);
    setCmp(!!q.cmp);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
    if (typeof d.dist === "number" && DISTS[d.dist]) {
      const q = DISTS[d.dist];
      setDk(q.key);
      setP(q.params.map((r, i) => (typeof d[`p${i}`] === "number" ? d[`p${i}`] : r.init)));
      setAb([d.a ?? 0, d.b ?? 0]);
      setCmp(false);
      setPreset("");
    }
  });

  const rangeText = D.discrete ? (lo === hi ? `P(X = ${lo})` : `P(${lo} ≤ X ≤ ${hi})`) : `P(${fmt(lo, 2)} ≤ X ≤ ${fmt(hi, 2)})`;
  const story = {
    title: rangeText + ` = ${fmt(prob, 4)}`,
    body: D.discrete
      ? `Add the bars from ${lo} to ${hi}. ${D.label}: mean ${fmt(mean, 3)}, variance ${fmt(vr, 3)}.`
      : `The shaded area under the pdf. ${D.label}: mean ${fmt(mean, 3)}, variance ${fmt(vr, 3)}${D.key === "normal" ? `; in z-units the interval is ${fmt((lo - p[0]) / p[1], 2)} to ${fmt((hi - p[0]) / p[1], 2)}` : ""}.`,
  };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={`${D.label} with ${rangeText} shaded.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drag.current = null)}
          cursor="ew-resize"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-4 border-[#FCD34D]" label="a ≤ X ≤ b (drag the ends)" />
          <Legend swatch="border-t-2 border-dashed border-[#FF5A5F]" label="Mean" />
          {cdf && <Legend swatch="border-t-2 border-dashed border-white/60" label="CDF" />}
          {cmp && dk === "binom" && <Legend swatch="border-t-4 border-dotted border-[#FF5A5F]" label="Poisson(np)" />}
        </>
      }
      controls={
        <>
          <Select
            label="Distribution"
            value={dk}
            options={DISTS.map((q) => [q.key, q.label])}
            onChange={(v) => {
              const q = DISTS.find((r) => r.key === v)!;
              setDk(q.key);
              const np = q.params.map((r) => r.init);
              setP(np);
              const m = q.mean(np);
              setAb(q.discrete ? [Math.round(m) - 1, Math.round(m) + 1] : [m - 1, m + 1]);
              setPreset("");
            }}
          />
          {D.params.map((q, i) => (
            <LabSlider
              key={q.key}
              label={q.label}
              value={p[i]}
              min={q.min}
              max={q.max}
              step={q.step}
              display={fmt(p[i], 2)}
              onChange={(v) => {
                const n = [...p];
                n[i] = v;
                setP(n);
                setPreset("");
              }}
            />
          ))}
          <div className="grid grid-cols-2 gap-3">
            <LabSlider label="a" value={lo} min={D.range(p)[0] - 1} max={D.range(p)[1]} step={D.discrete ? 1 : 0.05} display={fmt(lo, 2)} onChange={(v) => { setAb([v, hi]); setPreset(""); }} />
            <LabSlider label="b" value={hi} min={D.range(p)[0]} max={D.range(p)[1] + (D.discrete ? 0 : 8)} step={D.discrete ? 1 : 0.05} display={fmt(hi, 2)} onChange={(v) => { setAb([lo, v]); setPreset(""); }} />
          </div>
          <div className="flex flex-wrap gap-4">
            <LabToggle label="Show CDF" checked={cdf} onChange={setCdf} />
            {dk === "binom" && <LabToggle label="Compare Poisson(np)" checked={cmp} onChange={setCmp} />}
          </div>
        </>
      }
      story={story}
      stats={[
        { k: rangeText, v: fmt(prob, 4), tone: "amber", small: true },
        { k: "Mean E[X]", v: fmt(mean, 4) },
        { k: "Variance", v: fmt(vr, 4) },
        { k: "Std dev", v: fmt(Math.sqrt(vr), 4) },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>{D.formula}</p>
          <p>
            {rangeText} = <b>{fmt(prob, 5)}</b>
            {D.discrete ? " (sum of the bars)" : " = F(b) − F(a)"}
          </p>
          <p className="mt-2 text-white/50">Binomial: np, np(1 − p) · Poisson: λ, λ · Geometric: 1/p, (1 − p)/p²</p>
          <p className="text-white/50">Uniform: (a + b)/2, (b − a)²/12 · Exponential: 1/λ, 1/λ² · Normal: μ, σ²</p>
          <p className="text-white/50">Normal: Z = (X − μ)/σ ~ N(0, 1); 68.3% / 95.4% / 99.7% within 1, 2, 3σ</p>
        </>
      }
    />
  );
}
