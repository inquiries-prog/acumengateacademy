"use client";

import { useMemo, useRef, useState } from "react";
import { SIGNALS, convolveAt, overlap, type SignalKey } from "@/lib/lab/signals";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, LabToggle, useLabAnimation } from "../LabKit";
import { LAB_COLORS, curve, drawAxes, frame, line, panelTitle, tag, type Plot } from "../plot";
import { useLabLoad } from "../useLabLoad";

/**
 * Graphical convolution y(t) = ∫ x(τ) h(t − τ) dτ: x(τ) stays put, h is
 * flipped and slid along τ by t, the product's area is shaded and becomes
 * one point of y(t). Students scrub t by dragging either plot, or let it
 * sweep. Exact to the integral (midpoint rule, checked against closed forms
 * in src/lib/lab/signals.ts).
 */

const KEYS = Object.keys(SIGNALS) as SignalKey[];

const PRESETS: { key: string; label: string; x: SignalKey; h: SignalKey }[] = [
  { key: "rect-rect", label: "Rect ∗ rect = triangle", x: "rect2", h: "rect2" },
  { key: "rect-exp", label: "Rect ∗ exponential", x: "rect", h: "exp" },
  { key: "exp-exp", label: "Two exponentials", x: "exp", h: "exp2" },
  { key: "tri-rect", label: "Triangle ∗ rect", x: "tri", h: "rect" },
  { key: "step-exp", label: "Step ∗ e^(−t)", x: "step", h: "exp" },
  { key: "ec22", label: "GATE EC 2022 Q.33", x: "exp", h: "rect2" },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Flip",
    body: "Convolution needs h(t − τ) as a function of τ. That's h flipped about τ = 0 (the faint copy shows the original) and then shifted. Notice the flipped pulse now extends to the left of its leading edge.",
    preset: "rect-rect",
  },
  {
    stage: "Basics",
    title: "Shift, multiply, integrate",
    body: "Changing t slides the flipped h along τ. At each t, multiply x(τ) by h(t − τ) - the shaded region - and its area is y(t). Drag across either plot and watch y(t) build up point by point.",
    preset: "rect-rect",
  },
  {
    stage: "Core",
    title: "Where the output starts and stops",
    body: "y(t) is non-zero only while the two overlap: it starts at (start of x + start of h) and ends at (end of x + end of h). Two width-2 pulses give a triangle of width 4.",
    preset: "tri-rect",
  },
  {
    stage: "Core",
    title: "Area of the output",
    body: "∫ y(t) dt = (∫ x dt) × (∫ h dt), always. It's the quickest way to check an answer - and a GATE favourite (EE 2025 Q.40).",
    preset: "exp-exp",
  },
  {
    stage: "Advanced",
    title: "Long-time behaviour",
    body: "e^(−t)u(t) ∗ [u(t) − u(t−2)] rises, then decays back to 0: once the pulse has passed, only the fading tail of the exponential remains. That's GATE EC 2022 Q.33 - the limit is 0.",
    preset: "ec22",
  },
];

const fmt = (v: number, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : "∞");

function area(k: SignalKey) {
  const S = SIGNALS[k];
  const [a, b] = S.support;
  const n = 4000;
  let s = 0;
  for (let i = 0; i < n; i++) s += S.f(a + ((i + 0.5) * (b - a)) / n);
  return (s * (b - a)) / n;
}

export default function ConvolutionLab() {
  const [x, setX] = useState<SignalKey>("rect2");
  const [h, setH] = useState<SignalKey>("rect2");
  const [preset, setPreset] = useState("rect-rect");
  const [t, setT] = useState(1.25);
  const [ghost, setGhost] = useState(true);

  const X = SIGNALS[x];
  const Hs = SIGNALS[h];
  const tMin = X.support[0] + Hs.support[0] - 1;
  const tMax = Math.min(X.support[1] + Hs.support[1] + 1, 8);
  const y = useMemo(() => {
    const N = 360;
    return Array.from({ length: N + 1 }, (_, i) => {
      const tt = tMin + ((tMax - tMin) * i) / N;
      return { x: tt, y: convolveAt(x, h, tt, 400) };
    });
  }, [x, h, tMin, tMax]);
  const yNow = convolveAt(x, h, t);
  const ov = overlap(x, h, t);
  const ax = useMemo(() => area(x), [x]);
  const ah = useMemo(() => area(h), [h]);

  useLabLoad((d) => {
    const p = PRESETS[d.preset];
    if (p) applyPreset(p.key);
  });

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const plots = useRef<{ top: Plot; bot: Plot } | null>(null);
  const st = useRef({ x, h, t, y, ghost, tMin, tMax, sweeping: false });
  st.current = { ...st.current, x, h, t, y, ghost, tMin, tMax };
  const dragging = useRef(false);

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, w, hh, _time, dt) => {
    const s = st.current;
    if (dt && s.sweeping) {
      let nt = s.t + dt * ((s.tMax - s.tMin) / 6);
      if (nt > s.tMax) nt = s.tMin;
      s.t = nt;
      setT(nt);
    }
    plots.current = draw(ctx, w, hh, s);
  });
  st.current.sweeping = playing && !dragging.current;

  function applyPreset(key: string) {
    const p = PRESETS.find((q) => q.key === key);
    if (!p) return;
    setX(p.x);
    setH(p.h);
    setPreset(key);
    setT(SIGNALS[p.x].support[0] + SIGNALS[p.h].support[0] + 0.5);
  }

  function scrub(e: React.PointerEvent<HTMLCanvasElement>) {
    const p = plots.current;
    if (!p) return;
    const r = e.currentTarget.getBoundingClientRect();
    const v = p.bot.invX(e.clientX - r.left);
    setT(Math.min(Math.max(v, tMin), tMax));
  }

  const yStart = X.support[0] + Hs.support[0];
  const yEnd = X.support[1] + Hs.support[1];

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      playing={playing}
      onTogglePlay={() => setPlaying(!playing)}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={`Convolution of ${X.label} and ${Hs.label}. At t = ${fmt(t, 2)}, y(t) = ${fmt(yNow)}.`}
          cursor="ew-resize"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            scrub(e);
          }}
          onPointerMove={(e) => dragging.current && scrub(e)}
          onPointerUp={() => (dragging.current = false)}
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-[#7CC4FF]" label="x(τ)" />
          <Legend swatch="border-t-2 border-[#FF5A5F]" label="h(t − τ)" />
          <Legend swatch="border-t-4 border-amber-300/60" label="Product area = y(t)" />
          <span className="ml-auto">
            <LabToggle label="Show unflipped h(τ)" checked={ghost} onChange={setGhost} />
          </span>
        </>
      }
      controls={
        <>
          <p className="font-mono text-[12px] font-semibold text-white/60">y(t) = ∫ x(τ) h(t − τ) dτ</p>
          <SignalPick label="Input x(t)" value={x} onChange={(v) => { setX(v); setPreset(""); }} />
          <SignalPick label="Impulse response h(t)" value={h} onChange={(v) => { setH(v); setPreset(""); }} />
          <LabSlider label="Shift t" value={t} min={tMin} max={tMax} step={0.01} display={`${fmt(t, 2)} s`} hint="Or drag across the plots" onChange={(v) => { setT(v); setPlaying(false); }} />
        </>
      }
      story={{
        title: ov ? `Overlap from τ = ${fmt(ov[0], 2)} to ${fmt(ov[1], 2)}` : "No overlap",
        body: ov
          ? `At t = ${fmt(t, 2)} the flipped h overlaps x between τ = ${fmt(ov[0], 2)} and ${fmt(ov[1], 2)}. The area of their product there is y(${fmt(t, 2)}) = ${fmt(yNow)}.`
          : `At t = ${fmt(t, 2)} the flipped h doesn't overlap x at all, so y(t) = 0. Slide t to between ${fmt(yStart, 1)} and ${yEnd > 15 ? "∞" : fmt(yEnd, 1)}.`,
        hot: Boolean(ov),
      }}
      stats={[
        { k: "Shift t", v: `${fmt(t, 2)} s` },
        { k: "y(t) now", v: fmt(yNow), tone: "amber" },
        { k: "Peak of y", v: fmt(Math.max(...y.map((p) => p.y))) },
        { k: "y non-zero from", v: `${fmt(yStart, 1)} to ${yEnd > 15 ? "∞" : fmt(yEnd, 1)}`, small: true },
        { k: "∫x dt", v: fmt(ax) },
        { k: "∫h dt", v: fmt(ah) },
        { k: "∫y dt = ∫x·∫h", v: yEnd > 15 ? "∞" : fmt(ax * ah), tone: "red" },
        { k: "Overlap", v: ov ? `[${fmt(ov[0], 2)}, ${fmt(ov[1], 2)}]` : "none", small: true },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>1. Flip: h(τ) → h(−τ)</p>
          <p>2. Shift: h(−τ) → h(t − τ) (t = {fmt(t, 2)})</p>
          <p>3. Multiply: x(τ)·h(t − τ), non-zero for τ ∈ {ov ? `[${fmt(ov[0], 2)}, ${fmt(ov[1], 2)}]` : "∅"}</p>
          <p>
            4. Integrate: y({fmt(t, 2)}) = ∫ x(τ)h(t − τ) dτ = <b className="text-amber-300">{fmt(yNow, 4)}</b>
          </p>
          <p>Support: start = {fmt(X.support[0], 1)} + {fmt(Hs.support[0], 1)}, end = {fmt(X.support[1], 1)} + {fmt(Hs.support[1], 1)}</p>
          <p>Area check: ∫y = ∫x × ∫h = {fmt(ax)} × {fmt(ah)} = {yEnd > 15 ? "∞" : fmt(ax * ah)}</p>
        </>
      }
    />
  );
}

function SignalPick({ label, value, onChange }: { label: string; value: SignalKey; onChange: (v: SignalKey) => void }) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-white/85">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as SignalKey)}
        className="mt-2 h-10 w-full rounded-xl bg-white/[0.06] px-3 text-sm text-white ring-1 ring-white/15 focus:outline-none focus:ring-2 focus:ring-red/60 [&>option]:text-charcoal"
      >
        {KEYS.map((k) => (
          <option key={k} value={k}>
            {SIGNALS[k].label}
          </option>
        ))}
      </select>
    </label>
  );
}

type DS = { x: SignalKey; h: SignalKey; t: number; y: { x: number; y: number }[]; ghost: boolean; tMin: number; tMax: number };

function draw(ctx: CanvasRenderingContext2D, W: number, H: number, s: DS) {
  ctx.clearRect(0, 0, W, H);
  const X = SIGNALS[s.x];
  const Hs = SIGNALS[s.h];
  const lo = Math.min(s.tMin - Hs.support[1], X.support[0] - 1, -1.5);
  const hi = Math.max(s.tMax, X.support[1] + 1);
  const span: [number, number] = [Math.max(lo, -6), Math.min(hi, 9)];
  const half = H / 2;

  // ----------------------------------------------- τ axis
  const top = frame({ x: 40, y: 24, w: W - 56, h: half - 52, x0: span[0], x1: span[1], y0: -0.15, y1: 1.3 });
  panelTitle(ctx, 14, 6, "τ-axis: x(τ) fixed, h(t − τ) flipped and shifted");
  drawAxes(ctx, top, { xLabel: "τ", yStep: 0.5 });
  const N = 600;
  const tau = (i: number) => span[0] + ((span[1] - span[0]) * i) / N;
  // product area
  const ov = overlap(s.x, s.h, s.t);
  if (ov) {
    ctx.beginPath();
    ctx.moveTo(top.X(ov[0]), top.Y(0));
    for (let i = 0; i <= 200; i++) {
      const tt = ov[0] + ((ov[1] - ov[0]) * i) / 200;
      ctx.lineTo(top.X(tt), top.Y(X.f(tt) * Hs.f(s.t - tt)));
    }
    ctx.lineTo(top.X(ov[1]), top.Y(0));
    ctx.closePath();
    ctx.fillStyle = "rgba(252,211,77,0.32)";
    ctx.fill();
  }
  if (s.ghost) curve(ctx, top, Array.from({ length: N + 1 }, (_, i) => ({ x: tau(i), y: Hs.f(tau(i)) })), "rgba(255,90,95,0.3)", 1.5, [4, 4]);
  curve(ctx, top, Array.from({ length: N + 1 }, (_, i) => ({ x: tau(i), y: X.f(tau(i)) })), LAB_COLORS.blue, 2.6);
  curve(ctx, top, Array.from({ length: N + 1 }, (_, i) => ({ x: tau(i), y: Hs.f(s.t - tau(i)) })), LAB_COLORS.red, 2.6);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.setLineDash([3, 3]);
  line(ctx, top.X(s.t), top.y, top.X(s.t), top.y + top.h);
  ctx.setLineDash([]);
  tag(ctx, top.X(s.t), top.y + 8, `τ = t = ${s.t.toFixed(2)}`, "#fff", { w: W, h: H });

  // ----------------------------------------------- output
  const yMax = Math.max(0.5, ...s.y.map((p) => p.y)) * 1.2;
  const bot = frame({ x: 40, y: half + 20, w: W - 56, h: half - 48, x0: span[0], x1: span[1], y0: -yMax * 0.08, y1: yMax });
  panelTitle(ctx, 14, half + 2, "Output y(t) = (x ∗ h)(t) - drag here to scrub t");
  drawAxes(ctx, bot, { xLabel: "t" });
  curve(ctx, bot, s.y, "rgba(110,231,183,0.25)", 2);
  curve(ctx, bot, s.y.filter((p) => p.x <= s.t), LAB_COLORS.green, 2.8);
  const yNow = convolveAt(s.x, s.h, s.t);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.setLineDash([3, 3]);
  line(ctx, bot.X(s.t), bot.y, bot.X(s.t), bot.y + bot.h);
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(bot.X(s.t), bot.Y(yNow), 5.5, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  tag(ctx, bot.X(s.t) + 50, bot.Y(yNow) - 14, `y = ${yNow.toFixed(3)}`, LAB_COLORS.amber, { w: W, h: H });
  return { top, bot };
}
