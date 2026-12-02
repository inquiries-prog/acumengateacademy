"use client";

import { useMemo, useRef, useState } from "react";
import { aliasFrequency, sincReconstruct } from "@/lib/lab/signals";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, useLabAnimation } from "../LabKit";
import { LAB_COLORS, curve, drawAxes, frame, line, panelTitle, tag } from "../plot";
import { useLabLoad } from "../useLabLoad";

/**
 * Sampling a sinusoid x(t) = cos(2πf t) at fs: the samples, the ideal (sinc)
 * reconstruction through a low-pass filter with cutoff fs/2, and the
 * spectrum with its replicas at k·fs ± f. Below the Nyquist rate the
 * reconstruction is a different, lower frequency - the alias
 * |f − k·fs| (src/lib/lab/signals.ts).
 */

const PRESETS: { key: string; label: string; f: number; fs: number }[] = [
  { key: "over", label: "Well sampled", f: 10, fs: 60 },
  { key: "nyq", label: "Just above Nyquist", f: 10, fs: 24 },
  { key: "alias", label: "Aliased", f: 10, fs: 13 },
  { key: "wagon", label: "Wagon-wheel effect", f: 39, fs: 40 },
  { key: "ec26", label: "GATE EC 2026 Q.15", f: 50, fs: 40 },
  { key: "ee23", label: "GATE EE 2023 Q.63", f: 120, fs: 200 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Samples are all that survive",
    body: "Sampling keeps only the values at t = nTs. With plenty of samples per cycle, the ideal reconstruction (sinc interpolation through a low-pass filter at fs/2) brings back exactly the original sine.",
    preset: "over",
  },
  {
    stage: "Basics",
    title: "The Nyquist rate",
    body: "A signal whose highest frequency is fm can be recovered from its samples only if fs > 2fm. That minimum, 2fm, is the Nyquist rate. Slide fs down towards 2f and watch the samples thin out.",
    preset: "nyq",
  },
  {
    stage: "Core",
    title: "Below Nyquist: a different sine appears",
    body: "Sample too slowly and the same samples also fit a lower frequency - the alias |f − k·fs|. The reconstruction comes out at that frequency, and nothing in the samples can tell you it's wrong.",
    preset: "alias",
  },
  {
    stage: "Core",
    title: "In the spectrum",
    body: "Sampling copies the spectrum at every multiple of fs. When f > fs/2 a copy (at fs − f, for example) lands inside the reconstruction filter's band - that copy is the alias you hear or see.",
    preset: "alias",
  },
  {
    stage: "Advanced",
    title: "Same samples, different signals",
    body: "GATE EC 2026 Q.15: cos(100πt) (50 Hz) sampled at 40 Hz gives exactly the same samples as cos(20πt) (10 Hz), because 50 − 40 = 10. Every sample of the two signals is equal.",
    preset: "ec26",
  },
];

const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "∞");

export default function SamplingAliasingLab() {
  const [f, setF] = useState(10);
  const [fs, setFs] = useState(60);
  const [preset, setPreset] = useState("over");
  const fa = aliasFrequency(f, fs);
  const ratio = fs / f;
  const ok = fs > 2 * f;

  useLabLoad((d) => {
    if (d.preset !== undefined) {
      const p = PRESETS[d.preset];
      if (p) return applyPreset(p.key);
    }
    if (d.f) setF(d.f);
    if (d.fs) setFs(d.fs);
    setPreset("");
  });

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef({ f, fs });
  st.current = { f, fs };
  useLabAnimation(wrapRef, canvasRef, (ctx, w, h) => draw(ctx, w, h, st.current.f, st.current.fs));

  function applyPreset(key: string) {
    const p = PRESETS.find((q) => q.key === key);
    if (!p) return;
    setF(p.f);
    setFs(p.fs);
    setPreset(key);
  }

  const story = ok
    ? { title: "Sampled above the Nyquist rate", body: `fs = ${fmt(fs, 0)} Hz is more than 2f = ${fmt(2 * f, 0)} Hz (${fmt(ratio, 1)} samples per cycle), so the ideal low-pass filter recovers the original ${fmt(f, 1)} Hz sine exactly.` }
    : Math.abs(fs - 2 * f) < 1e-9
      ? { title: "Exactly at the Nyquist rate", body: `fs = 2f. For a cosine the samples land on the peaks and it can be recovered, but a sine would be sampled at its zeros - so the theorem asks for fs > 2fm, strictly.`, hot: true }
      : {
          title: "Aliased",
          body: `fs = ${fmt(fs, 0)} Hz is below 2f = ${fmt(2 * f, 0)} Hz. The samples are identical to those of a ${fmt(fa, 2)} Hz sine, so that's what comes out of the reconstruction filter: |f − k·fs| = ${fmt(fa, 2)} Hz.`,
          hot: true,
        };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} label={`${fmt(f, 1)} Hz cosine sampled at ${fmt(fs, 0)} Hz. ${story.body}`} />}
      legend={
        <>
          <Legend swatch="border-t-2 border-white/60" label="x(t) = cos 2πft" />
          <Legend swatch="border-t-4 border-amber-300" label="Samples x(nTs)" />
          <Legend swatch="border-t-2 border-[#FF5A5F]" label="Reconstructed (ideal LPF at fs/2)" />
        </>
      }
      controls={
        <>
          <LabSlider label="Signal frequency f" value={f} min={1} max={150} step={0.5} display={`${fmt(f, 1)} Hz`} onChange={(v) => { setF(v); setPreset(""); }} />
          <LabSlider label="Sampling rate fs" value={fs} min={4} max={300} step={1} display={`${fmt(fs, 0)} Hz`} badge={ok ? "ok" : "aliased"} onChange={(v) => { setFs(v); setPreset(""); }} />
        </>
      }
      story={story}
      stats={[
        { k: "Signal f", v: `${fmt(f, 1)} Hz` },
        { k: "Sampling fs", v: `${fmt(fs, 0)} Hz`, sub: `Ts = ${fmt(1000 / fs, 2)} ms` },
        { k: "Nyquist rate 2f", v: `${fmt(2 * f, 0)} Hz`, tone: "amber" },
        { k: "Folding freq fs/2", v: `${fmt(fs / 2, 1)} Hz` },
        { k: "Samples per cycle", v: fmt(ratio, 2) },
        { k: "Output frequency", v: `${fmt(fa, 2)} Hz`, tone: ok ? undefined : "red", sub: ok ? "original recovered" : "alias" },
        { k: "Status", v: ok ? "No aliasing" : "Aliasing", tone: ok ? undefined : "red" },
        { k: "Nearest replica", v: `${fmt(Math.round(f / fs), 0)}·fs ± f`, small: true },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>Nyquist criterion: fs &gt; 2·fm → {fmt(fs, 0)} {ok ? ">" : "≤"} {fmt(2 * f, 0)} → <b>{ok ? "satisfied" : "violated"}</b></p>
          <p>Sampled spectrum: X(f) repeated at every k·fs (k = 0, ±1, ±2, …)</p>
          <p>
            Alias: f_a = |f − k·fs| with k = round(f/fs) = {Math.round(f / fs)} → |{fmt(f, 1)} − {Math.round(f / fs)}×{fmt(fs, 0)}| ={" "}
            <b className="text-[#FF6B6F]">{fmt(fa, 2)} Hz</b>
          </p>
          <p>Ideal reconstruction: x(t) = Σ x(nTs)·sinc((t − nTs)/Ts)</p>
        </>
      }
    />
  );
}

function draw(ctx: CanvasRenderingContext2D, W: number, H: number, f: number, fs: number) {
  ctx.clearRect(0, 0, W, H);
  const fa = aliasFrequency(f, fs);
  const Ts = 1 / fs;
  // Show a few cycles of whichever is slower: the signal or its alias.
  const span = Math.min(Math.max(3 / Math.max(Math.min(f, fa || f), 0.5), 6 * Ts), 1.5);
  const topH = H * 0.6;
  const p = frame({ x: 40, y: 24, w: W - 56, h: topH - 50, x0: 0, x1: span, y0: -1.35, y1: 1.35 });
  panelTitle(ctx, 14, 6, "Time domain");
  drawAxes(ctx, p, { xLabel: "t (s)", yStep: 0.5 });

  const M = 900;
  const ts = Array.from({ length: M + 1 }, (_, i) => (span * i) / M);
  curve(ctx, p, ts.map((t) => ({ x: t, y: Math.cos(2 * Math.PI * f * t) })), "rgba(255,255,255,0.4)", 1.3);
  // samples, with a margin either side so the sinc sum is accurate inside the window
  const pad = 80;
  const n0 = -pad;
  const n1 = Math.ceil(span / Ts) + pad;
  const samples = Array.from({ length: n1 - n0 + 1 }, (_, i) => {
    const t = (n0 + i) * Ts;
    return { t, v: Math.cos(2 * Math.PI * f * t) };
  });
  curve(ctx, p, ts.map((t) => ({ x: t, y: sincReconstruct(samples, Ts, t) })), LAB_COLORS.red, 2.4);
  ctx.strokeStyle = "rgba(252,211,77,0.75)";
  ctx.lineWidth = 1.4;
  for (const s of samples) {
    if (s.t < 0 || s.t > span) continue;
    line(ctx, p.X(s.t), p.Y(0), p.X(s.t), p.Y(s.v));
    ctx.beginPath();
    ctx.arc(p.X(s.t), p.Y(s.v), 3.6, 0, Math.PI * 2);
    ctx.fillStyle = LAB_COLORS.amber;
    ctx.fill();
  }

  // ------------------------------------------------ spectrum
  const fmax = Math.max(2.4 * fs, 1.3 * f);
  const sp = frame({ x: 40, y: topH + 22, w: W - 56, h: H - topH - 50, x0: 0, x1: fmax, y0: 0, y1: 1.3 });
  panelTitle(ctx, 14, topH + 4, "Spectrum of the sampled signal: original (white), replicas at |k·fs ± f| (blue), inside the filter (red)");
  drawAxes(ctx, sp, { xLabel: "Hz", yStep: 0.5 });
  // reconstruction filter
  ctx.fillStyle = "rgba(110,231,183,0.08)";
  ctx.fillRect(sp.X(0), sp.Y(1.15), sp.X(fs / 2) - sp.X(0), sp.Y(0) - sp.Y(1.15));
  ctx.strokeStyle = "rgba(110,231,183,0.6)";
  ctx.setLineDash([4, 4]);
  line(ctx, sp.X(fs / 2), sp.Y(0), sp.X(fs / 2), sp.Y(1.15));
  ctx.setLineDash([]);
  tag(ctx, sp.X(fs / 2), sp.Y(1.15) - 10, `LPF cutoff fs/2 = ${(fs / 2).toFixed(1)} Hz`, LAB_COLORS.green, { w: W, h: H });
  // One-sided spectrum: a replica at k·fs − f that is negative shows up mirrored at |k·fs − f|.
  const lines: { x: number; orig: boolean }[] = [];
  for (let k = 0; k * fs <= fmax + f; k++) {
    for (const raw of [k * fs - f, k * fs + f]) {
      const x = Math.abs(raw);
      if (x <= fmax && !lines.some((l) => Math.abs(l.x - x) < 1e-9)) lines.push({ x, orig: k === 0 });
    }
  }
  for (const l of lines) {
    const inBand = l.x <= fs / 2 + 1e-9;
    ctx.strokeStyle = l.orig || Math.abs(l.x - f) < 1e-9 ? "#fff" : inBand ? LAB_COLORS.red : "rgba(124,196,255,0.6)";
    ctx.lineWidth = inBand ? 3 : 2;
    line(ctx, sp.X(l.x), sp.Y(0), sp.X(l.x), sp.Y(1));
    ctx.beginPath();
    ctx.arc(sp.X(l.x), sp.Y(1), 3.5, 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle as string;
    ctx.fill();
  }
  if (fa < fs / 2 && Math.abs(fa - f) > 1e-9) tag(ctx, sp.X(fa), sp.Y(1) - 14, `alias ${fa.toFixed(2)} Hz`, LAB_COLORS.red, { w: W, h: H }, true);
  else tag(ctx, sp.X(f), sp.Y(1) - 14, `f = ${f.toFixed(1)} Hz`, "#fff", { w: W, h: H });
}
