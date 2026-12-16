"use client";

import { useRef, useState } from "react";
import { SERIES } from "@/lib/lab/maths/complex";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, fmt, label } from "../plane";
import { drawAxes, frame, panelTitle } from "../../plot";
import { Select } from "../ui";

/**
 * Sequences, series and convergence tests: the partial sums Sₙ (top) and
 * the terms aₙ (bottom) of six standard series, with the verdict of the
 * test that decides each and the ratio |aₙ₊₁/aₙ| as n grows.
 */

const PRESETS: { key: string; label: string; s: string; p: number; N: number }[] = [
  { key: "geo", label: "Geometric r = 0.6", s: "geo", p: 0.6, N: 25 },
  { key: "geoN", label: "Geometric r = −1", s: "geo", p: -1, N: 25 },
  { key: "harm", label: "Harmonic: terms → 0, sum doesn't", s: "p", p: 1, N: 80 },
  { key: "basel", label: "Σ 1/n² = π²/6", s: "p", p: 2, N: 60 },
  { key: "alt", label: "Alternating harmonic", s: "alt", p: 1, N: 60 },
  { key: "fact", label: "Ratio test at the edge (r ≈ e)", s: "fact", p: 2.7, N: 80 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "A series is the limit of its partial sums",
    body: "Σ aₙ converges if Sₙ = a₁ + … + aₙ settles to a limit. A geometric series with |r| < 1 does: Sₙ → 1/(1 − r) = 2.5 for r = 0.6.",
    preset: "geo",
  },
  {
    stage: "Basics",
    title: "Terms must go to 0 - necessary, not enough",
    body: "If aₙ doesn't tend to 0 the series diverges: with r = −1 the sums jump between 1 and 0 forever. But aₙ → 0 doesn't guarantee convergence…",
    preset: "geoN",
  },
  {
    stage: "Core",
    title: "…the harmonic series diverges",
    body: "Σ 1/n has terms falling to 0, yet Sₙ keeps growing like ln n - slowly, but without limit. The p-test: Σ 1/nᵖ converges only for p > 1.",
    preset: "harm",
  },
  {
    stage: "Core",
    title: "p = 2 converges",
    body: "Σ 1/n² settles at π²/6 ≈ 1.645. Comparison with this and with Σ 1/n decides many GATE series.",
    preset: "basel",
  },
  {
    stage: "Advanced",
    title: "Alternating signs can rescue it",
    body: "1 − 1/2 + 1/3 − … converges (to ln 2) by the Leibniz test: terms alternate, shrink and → 0. Taking absolute values gives the harmonic series, so it is only conditionally convergent.",
    preset: "alt",
  },
  {
    stage: "Advanced",
    title: "The ratio test",
    body: "L = lim |aₙ₊₁/aₙ|: L < 1 converges, L > 1 diverges, L = 1 says nothing (both p-series have L = 1). For Σ n!rⁿ/nⁿ, L = r/e - so r = e is the edge, the radius of convergence of the power series.",
    preset: "fact",
  },
];

export default function SeriesSim({ tab }: { tab: number }) {
  const [sk, setSk] = useState("geo");
  const [p, setP] = useState(0.6);
  const [N, setN] = useState(25);
  const [preset, setPreset] = useState("geo");
  const S = SERIES.find((q) => q.key === sk)!;
  const terms = Array.from({ length: N + 1 }, (_, i) => S.term(i + 1, p));
  const sums: number[] = [];
  let acc = 0;
  for (let i = 0; i < N; i++) {
    acc += terms[i];
    sums.push(acc);
  }
  const v = S.verdict(p);
  const ratioN = Math.abs(terms[N - 1]) > 1e-300 ? Math.abs(terms[N] / terms[N - 1]) : NaN;
  const L = S.L(p);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef({ terms, sums, N, v });
  st.current = { terms, sums, N, v };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    ctx.clearRect(0, 0, cw, ch);
    const h1 = Math.round(ch * 0.55);
    const fin = s.sums.filter(Number.isFinite);
    let lo = Math.min(0, ...fin);
    let hi = Math.max(0, ...fin, s.v.sum ?? 0);
    if (hi - lo < 1e-6) hi = lo + 1;
    const pad = (hi - lo) * 0.12;
    lo -= pad;
    hi += pad;
    const f1 = frame({ x: 50, y: 22, w: cw - 66, h: h1 - 42, x0: 0.5, x1: s.N + 0.5, y0: lo, y1: hi });
    drawAxes(ctx, f1, { yLabel: "Sₙ" });
    panelTitle(ctx, 50, 6, "PARTIAL SUMS Sₙ");
    if (s.v.sum !== undefined && Number.isFinite(s.v.sum)) {
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = C.green;
      ctx.beginPath();
      ctx.moveTo(f1.x, f1.Y(s.v.sum));
      ctx.lineTo(f1.x + f1.w, f1.Y(s.v.sum));
      ctx.stroke();
      ctx.restore();
      label(ctx, f1.x + f1.w - 6, f1.Y(s.v.sum) - 12, `limit ${fmt(s.v.sum, 4)}`, C.green, "right");
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(f1.x, f1.y, f1.w, f1.h);
    ctx.clip();
    ctx.strokeStyle = s.v.conv ? C.blue : C.red;
    ctx.lineWidth = 2;
    ctx.beginPath();
    s.sums.forEach((y, i) => (i ? ctx.lineTo(f1.X(i + 1), f1.Y(y)) : ctx.moveTo(f1.X(i + 1), f1.Y(y))));
    ctx.stroke();
    ctx.fillStyle = s.v.conv ? C.blue : C.red;
    s.sums.forEach((y, i) => ctx.fillRect(f1.X(i + 1) - 1.5, f1.Y(y) - 1.5, 3, 3));
    ctx.restore();
    // Terms
    const tv = s.terms.slice(0, s.N).filter(Number.isFinite);
    const tm = Math.max(1e-9, ...tv.map(Math.abs));
    const f2 = frame({ x: 50, y: h1 + 18, w: cw - 66, h: ch - h1 - 44, x0: 0.5, x1: s.N + 0.5, y0: Math.min(0, ...tv) - tm * 0.1, y1: Math.max(0, ...tv) + tm * 0.1 });
    drawAxes(ctx, f2, { yLabel: "aₙ", xLabel: "n" });
    panelTitle(ctx, 50, h1 + 2, "TERMS aₙ");
    const bw = Math.max(1.5, (f2.w / s.N) * 0.6);
    s.terms.slice(0, s.N).forEach((a, i) => {
      if (!Number.isFinite(a)) return;
      const x = f2.X(i + 1) - bw / 2;
      ctx.fillStyle = a >= 0 ? C.amber : C.violet;
      ctx.fillRect(x, Math.min(f2.Y(a), f2.Y(0)), bw, Math.abs(f2.Y(a) - f2.Y(0)));
    });
  });

  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setSk(q.s);
    setP(q.p);
    setN(q.N);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const story = v.conv
    ? { title: v.abs === false ? "Conditionally convergent" : "Convergent", body: `${v.test}. ${v.sum !== undefined ? `Sum = ${fmt(v.sum, 5)}; after ${N} terms Sₙ = ${fmt(sums[N - 1], 5)}.` : `After ${N} terms Sₙ = ${fmt(sums[N - 1], 5)}.`}` }
    : { title: "Divergent", body: `${v.test}. After ${N} terms Sₙ = ${fmt(sums[N - 1], 4)} - and it never settles.`, hot: true };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} className="h-[440px] sm:h-[440px] lg:h-auto lg:min-h-[460px] lg:flex-1" label={`${S.label} with ${S.param.label} = ${p}, first ${N} terms.`} />}
      legend={
        <>
          <Legend swatch="border-t-2 border-[#7CC4FF]" label="Sₙ (converging)" />
          <Legend swatch="border-t-2 border-[#FF5A5F]" label="Sₙ (diverging)" />
          <Legend swatch="border-t-4 border-[#FCD34D]" label="aₙ > 0" />
          <Legend swatch="border-t-4 border-[#C4B5FD]" label="aₙ < 0" />
        </>
      }
      controls={
        <>
          <Select
            label="Series"
            value={sk}
            options={SERIES.map((q) => [q.key, q.label])}
            onChange={(val) => {
              const q = SERIES.find((r) => r.key === val)!;
              setSk(val);
              setP(q.param.init);
              setPreset("");
            }}
          />
          <LabSlider label={S.param.label} value={p} min={S.param.min} max={S.param.max} step={S.param.step} display={fmt(p, 2)} onChange={(val) => { setP(val); setPreset(""); }} />
          <LabSlider label="Terms shown, n" value={N} min={5} max={120} step={1} display={String(N)} onChange={(val) => { setN(val); setPreset(""); }} />
        </>
      }
      story={story}
      stats={[
        { k: `S${N}`, v: fmt(sums[N - 1], 5), tone: "amber" },
        { k: `a${N}`, v: fmt(terms[N - 1], 5) },
        { k: `|a${N + 1}/a${N}|`, v: Number.isFinite(ratioN) ? fmt(ratioN, 4) : "-", sub: `limit L = ${fmt(L, 3)}` },
        { k: "Verdict", v: v.conv ? (v.abs === false ? "Conditional" : "Converges") : "Diverges", tone: v.conv ? undefined : "red" },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>
            {S.label}, {S.param.label} = {fmt(p, 2)}
          </p>
          <p>Test: <b>{v.test}</b></p>
          <p className="mt-2 text-white/50">nth-term test: aₙ ↛ 0 ⇒ diverges · p-test: Σ 1/nᵖ converges ⇔ p &gt; 1</p>
          <p className="text-white/50">Ratio: L = lim|aₙ₊₁/aₙ| · Root: L = lim|aₙ|^(1/n) · L &lt; 1 converge, L &gt; 1 diverge, L = 1 no decision</p>
          <p className="text-white/50">Power series Σ cₙ(z − z₀)ⁿ: R = 1 / lim|cₙ₊₁/cₙ| (converges for |z − z₀| &lt; R)</p>
        </>
      }
    />
  );
}
