"use client";

import { useMemo, useRef, useState } from "react";
import { SHAPES, sineCoeffs } from "@/lib/lab/maths/ode";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, fmt, label } from "../plane";
import { drawAxes, frame, panelTitle } from "../../plot";
import { Segmented, Select } from "../ui";

/**
 * The 1-D heat equation uₜ = α uₓₓ and wave equation uₜₜ = c² uₓₓ on
 * 0 ≤ x ≤ 1 with u = 0 at both ends, solved by separation of variables:
 * u = Σ Bₙ sin nπx · Tₙ(t), Tₙ = e^(−α n²π² t) (heat) or cos nπct (wave,
 * starting from rest). The bars show each mode's amplitude right now.
 */

type Eq = "heat" | "wave";
const PRESETS: { key: string; label: string; eq: Eq; shape: string; k: number; N: number }[] = [
  { key: "mode", label: "One mode decays", eq: "heat", shape: "mode2", k: 0.05, N: 10 },
  { key: "heat", label: "Heat: pluck smooths out", eq: "heat", shape: "pluck", k: 0.05, N: 25 },
  { key: "pulse", label: "Heat: square pulse", eq: "heat", shape: "pulse", k: 0.05, N: 35 },
  { key: "wave", label: "Wave: plucked string", eq: "wave", shape: "pluck", k: 0.5, N: 25 },
  { key: "wave4", label: "Wave: off-centre pluck", eq: "wave", shape: "pluck4", k: 0.5, N: 35 },
  { key: "two", label: "Wave: two modes", eq: "wave", shape: "two", k: 0.5, N: 5 },
  { key: "gate", label: "Heat: sin πx, α = 1/π²", eq: "heat", shape: "mode1", k: 1 / (Math.PI * Math.PI), N: 5 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Separation of variables",
    body: "Try u = X(x)T(t). The ends being held at 0 force X = sin nπx, n = 1, 2, 3 … - the modes. A single mode keeps its shape and only changes size.",
    preset: "mode",
  },
  {
    stage: "Basics",
    title: "Any start is a sum of modes",
    body: "Expand the initial shape as a Fourier sine series, Bₙ = 2∫₀¹ f(x) sin nπx dx. A pluck at the middle has only odd modes - the bars for even n are empty.",
    preset: "heat",
  },
  {
    stage: "Core",
    title: "Heat: high modes die first",
    body: "In the heat equation mode n decays as e^(−α n²π² t). Mode 3 dies 9 times faster than mode 1, so corners and jumps smooth out almost at once and the bar chart collapses to n = 1.",
    preset: "pulse",
  },
  {
    stage: "Core",
    title: "Wave: modes oscillate forever",
    body: "In the wave equation each mode swings as cos nπct, with no decay. The string returns to its starting shape every period 2/c.",
    preset: "wave",
  },
  {
    stage: "Advanced",
    title: "Where you pluck decides the harmonics",
    body: "Plucked at x = 0.25, every 4th mode is missing (sin(nπ/4) = 0 for n = 4, 8 …). The pluck point is a node of those modes.",
    preset: "wave4",
  },
  {
    stage: "Advanced",
    title: "Two modes, two frequencies",
    body: "sin πx + 0.5 sin 3πx: mode 3 swings three times as fast, so the shape keeps changing - yet it's exactly periodic, because 3 is a whole multiple of 1.",
    preset: "two",
  },
];

export default function PdeSim({ tab }: { tab: number }) {
  const [eq, setEq] = useState<Eq>("heat");
  const [shapeKey, setShapeKey] = useState("mode2");
  const [k, setK] = useState(0.05);
  const [N, setN] = useState(10);
  const [preset, setPreset] = useState("mode");
  const shape = SHAPES.find((s) => s.key === shapeKey)!;
  const B = useMemo(() => sineCoeffs(shape.f, 40), [shape]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const t0 = useRef(0);
  const now = useRef(0);
  const tNow = useRef(0);
  const st = useRef({ eq, shape, k, N, B });
  st.current = { eq, shape, k, N, B };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    const s = st.current;
    now.current = time;
    // Slow the clock for heat so the decay can be watched; loop the heat run after it has settled.
    const speed = s.eq === "heat" ? 0.12 : 0.6;
    let t = (time - t0.current) * speed;
    if (s.eq === "heat" && t > 2.2 / (s.k * Math.PI * Math.PI)) {
      t0.current = time;
      t = 0;
    }
    tNow.current = t;
    ctx.clearRect(0, 0, cw, ch);
    const top = Math.round(ch * 0.62);
    const fr = frame({ x: 44, y: 18, w: cw - 60, h: top - 40, x0: 0, x1: 1, y0: -1.3, y1: 1.3 });
    drawAxes(ctx, fr, { xLabel: "x", yLabel: "u(x, t)", xStep: 0.25 });
    const T = (n: number) => (s.eq === "heat" ? Math.exp(-s.k * n * n * Math.PI * Math.PI * t) : Math.cos(n * Math.PI * s.k * t));
    const u = (x: number) => {
      let v = 0;
      for (let n = 1; n <= s.N; n++) v += s.B[n - 1] * Math.sin(n * Math.PI * x) * T(n);
      return v;
    };
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const x = i / 200;
      if (i) ctx.lineTo(fr.X(x), fr.Y(s.shape.f(x)));
      else ctx.moveTo(fr.X(x), fr.Y(s.shape.f(x)));
    }
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = s.eq === "heat" ? C.red : C.blue;
    ctx.lineWidth = 3;
    ctx.beginPath();
    let peak = 0;
    for (let i = 0; i <= 240; i++) {
      const x = i / 240;
      const v = u(x);
      peak = Math.max(peak, Math.abs(v));
      if (i) ctx.lineTo(fr.X(x), fr.Y(v));
      else ctx.moveTo(fr.X(x), fr.Y(v));
    }
    ctx.stroke();
    ctx.restore();
    for (const x of [0, 1]) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(fr.X(x) - 3, fr.Y(0) - 10, 6, 20);
    }
    label(ctx, fr.x + 8, fr.y + 10, `t = ${t.toFixed(2)}   peak |u| = ${peak.toFixed(3)}`, C.amber);
    // Mode bars
    const by = top + 6;
    const bh = ch - by - 26;
    panelTitle(ctx, 44, by, "MODE AMPLITUDES |Bₙ Tₙ(t)|");
    const bw = (cw - 60) / s.N;
    const maxB = Math.max(...s.B.slice(0, s.N).map(Math.abs), 1e-9);
    for (let n = 1; n <= s.N; n++) {
      const a0 = Math.abs(s.B[n - 1]);
      const a = Math.abs(s.B[n - 1] * T(n));
      const x = 44 + (n - 1) * bw + bw * 0.15;
      const hh0 = (a0 / maxB) * (bh - 18);
      const hh = (a / maxB) * (bh - 18);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(x, by + bh - hh0, bw * 0.7, hh0);
      ctx.fillStyle = s.eq === "heat" ? C.red : C.blue;
      ctx.fillRect(x, by + bh - hh, bw * 0.7, hh);
      if (s.N <= 20 || n % 5 === 0 || n === 1) {
        ctx.fillStyle = C.tick;
        ctx.font = "600 9px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(String(n), x + bw * 0.35, by + bh + 12);
      }
    }
  });

  function restart() {
    t0.current = now.current;
  }
  function applyPreset(key: string) {
    const q = PRESETS.find((r) => r.key === key);
    if (!q) return;
    setEq(q.eq);
    setShapeKey(q.shape);
    setK(q.k);
    setN(q.N);
    setPreset(key);
    restart();
    setPlaying(true);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const nonzero = B.slice(0, N)
    .map((b, i) => [i + 1, b] as const)
    .filter(([, b]) => Math.abs(b) > 1e-6)
    .slice(0, 4);
  const story =
    eq === "heat"
      ? { title: "Heat: smoothing and decay", body: `Mode n fades as e^(−${fmt(k, 3)}·n²π²·t). The slowest, n = 1, has time constant 1/(απ²) = ${fmt(1 / (k * Math.PI * Math.PI), 2)}; by then mode 3 is down to e^(−9) ≈ 0.0001 of itself.` }
      : { title: "Wave: standing waves", body: `Each mode oscillates as cos(nπ·${fmt(k, 2)}·t) without losing energy. The whole string repeats every 2/c = ${fmt(2 / k, 2)} time units.` };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      playing={playing}
      onTogglePlay={() => setPlaying(!playing)}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} className="h-[420px] sm:h-[440px] lg:h-auto lg:min-h-[460px] lg:flex-1" label={`${eq === "heat" ? "Heat" : "Wave"} equation from ${shape.label}.`} />}
      legend={
        <>
          <Legend swatch="border-t-2 border-dashed border-white/40" label="u(x, 0)" />
          <Legend swatch={`border-t-2 ${eq === "heat" ? "border-[#FF5A5F]" : "border-[#7CC4FF]"}`} label="u(x, t) now" />
          <Legend swatch="border-t-4 border-white/20" label="Bₙ at t = 0" />
        </>
      }
      controls={
        <>
          <Segmented value={eq} options={[["heat", "Heat uₜ = αuₓₓ"], ["wave", "Wave uₜₜ = c²uₓₓ"]]} onChange={(v) => { setEq(v); setK(v === "heat" ? 0.05 : 0.5); setPreset(""); restart(); }} />
          <Select label="Initial shape u(x, 0)" value={shapeKey} options={SHAPES.map((s) => [s.key, s.label])} onChange={(v) => { setShapeKey(v); setPreset(""); restart(); }} />
          <LabSlider
            label={eq === "heat" ? "Diffusivity α" : "Wave speed c"}
            value={k}
            min={eq === "heat" ? 0.01 : 0.1}
            max={eq === "heat" ? 0.2 : 1.5}
            step={eq === "heat" ? 0.01 : 0.05}
            display={fmt(k, 2)}
            onChange={(v) => { setK(v); setPreset(""); }}
          />
          <LabSlider label="Modes in the sum, N" value={N} min={1} max={40} step={1} display={String(N)} onChange={(v) => { setN(v); setPreset(""); }} />
          <button type="button" onClick={restart} className="rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-bold text-white/80 hover:bg-white/[0.12]">
            ↺ Restart from t = 0
          </button>
        </>
      }
      story={story}
      stats={[
        { k: "B₁", v: fmt(B[0], 4) },
        { k: "B₂", v: fmt(B[1], 4) },
        { k: "B₃", v: fmt(B[2], 4) },
        eq === "heat" ? { k: "Time constant (n = 1)", v: fmt(1 / (k * Math.PI * Math.PI), 2) } : { k: "Period 2/c", v: fmt(2 / k, 3) },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>u(x, t) = Σ Bₙ sin(nπx) · {eq === "heat" ? "e^(−α n²π² t)" : "cos(nπct)"} (L = 1, u = 0 at x = 0, 1)</p>
          <p>Bₙ = 2∫₀¹ u(x, 0) sin(nπx) dx</p>
          <p>
            Here: {nonzero.map(([n, b]) => `B${n} = ${fmt(b, 4)}`).join(", ")}
            {nonzero.length === 4 ? ", …" : ""}
          </p>
          <p className="mt-2 text-white/50">Length L: sin(nπx/L), heat e^(−α(nπ/L)²t), wave cos(nπct/L), period 2L/c</p>
          <p className="text-white/50">Wave from rest with initial velocity g(x): add Σ Cₙ sin(nπx/L) sin(nπct/L)</p>
        </>
      }
    />
  );
}
