"use client";

import { useMemo, useRef, useState } from "react";
import { WAVES, gibbsOvershoot, partialSum, type WaveKey } from "@/lib/lab/signals";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, useLabAnimation } from "../LabKit";
import { LAB_COLORS, MONO, curve, drawAxes, frame, line, panelTitle, tag } from "../plot";
import { useLabLoad } from "../useLabLoad";

/**
 * Fourier series of standard periodic waves (period 2π): the harmonics as
 * spinning phasors adding up to the partial sum, the partial sum against
 * the true wave, the line spectrum, the Gibbs overshoot at a jump and how
 * much of the signal's power the first N harmonics carry (Parseval).
 * Coefficients are the exact textbook ones (src/lib/lab/signals.ts).
 */

const PRESETS: { key: string; label: string; wave: WaveKey; N: number }[] = [
  { key: "sq1", label: "Square, 1 harmonic", wave: "square", N: 1 },
  { key: "sq9", label: "Square, up to 9th", wave: "square", N: 9 },
  { key: "gibbs", label: "Gibbs: 59 harmonics", wave: "square", N: 59 },
  { key: "tri", label: "Triangle", wave: "triangle", N: 5 },
  { key: "saw", label: "Sawtooth", wave: "sawtooth", N: 15 },
  { key: "half", label: "Half-wave rectified", wave: "halfwave", N: 6 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "A wave is a sum of sinusoids",
    body: "Any periodic signal that meets the Dirichlet conditions is a sum of a DC term and sinusoids at multiples of its fundamental frequency. One harmonic is a rough sine; add more and the shape sharpens.",
    preset: "sq1",
  },
  {
    stage: "Basics",
    title: "Symmetry kills terms",
    body: "An odd wave has only sine terms, an even wave only cosines. A wave with half-wave symmetry, x(t − T/2) = −x(t), has only odd harmonics - the square wave's spectrum has no even bars at all.",
    preset: "sq9",
  },
  {
    stage: "Core",
    title: "Smoothness decides how fast it converges",
    body: "The square wave has jumps, so its harmonics fall as 1/n. The triangle is continuous (only its slope jumps), so they fall as 1/n² - five harmonics already look almost perfect.",
    preset: "tri",
  },
  {
    stage: "Core",
    title: "Parseval: power adds up",
    body: "The average power of the signal equals the DC power plus half the sum of the squared harmonic amplitudes. The 'power captured' readout shows how quickly the first few harmonics carry almost all of it.",
    preset: "sq9",
  },
  {
    stage: "Advanced",
    title: "The Gibbs phenomenon",
    body: "Near a jump the partial sum overshoots by about 9% of the jump, however many harmonics you add - the ripple just gets narrower. Push N up and watch the overshoot settle at 8.95%, not 0.",
    preset: "gibbs",
  },
];

const fmt = (v: number, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : "-");

function power(w: WaveKey) {
  const n = 20000;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const v = WAVES[w].f(((i + 0.5) / n) * 2 * Math.PI);
    s += v * v;
  }
  return s / n;
}

export default function FourierSeriesLab() {
  const [wave, setWave] = useState<WaveKey>("square");
  const [N, setN] = useState(9);
  const [preset, setPreset] = useState("sq9");
  const W = WAVES[wave];
  const total = useMemo(() => power(wave), [wave]);
  let captured = W.a0 * W.a0;
  for (let n = 1; n <= N; n++) captured += 0.5 * (W.an(n) ** 2 + W.bn(n) ** 2);
  const gibbs = useMemo(() => (wave === "square" ? gibbsOvershoot(N) : null), [wave, N]);

  useLabLoad((d) => {
    const p = PRESETS[d.preset];
    if (p) applyPreset(p.key);
  });

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef({ wave, N, gibbs });
  st.current = { wave, N, gibbs };
  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, w, h, time) =>
    draw(ctx, w, h, st.current.wave, st.current.N, time, st.current.gibbs),
  );

  function applyPreset(key: string) {
    const p = PRESETS.find((q) => q.key === key);
    if (!p) return;
    setWave(p.wave);
    setN(p.N);
    setPreset(key);
  }

  const terms: string[] = [];
  if (Math.abs(W.a0) > 1e-9) terms.push(fmt(W.a0, 4));
  for (let n = 1; n <= Math.min(N, 5); n++) {
    if (Math.abs(W.an(n)) > 1e-9) terms.push(`${fmt(W.an(n), 4)}·cos ${n}x`);
    if (Math.abs(W.bn(n)) > 1e-9) terms.push(`${fmt(W.bn(n), 4)}·sin ${n}x`);
  }

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      playing={playing}
      onTogglePlay={() => setPlaying(!playing)}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} label={`${W.label} built from ${N} harmonics.`} />}
      legend={
        <>
          <Legend swatch="border-t-2 border-white/60" label="True wave" />
          <Legend swatch="border-t-2 border-[#FF5A5F]" label={`Sum of harmonics 1…${N}`} />
          <Legend swatch="border-t-4 border-[#7CC4FF]" label="Harmonic amplitudes" />
        </>
      }
      controls={
        <>
          <label className="block">
            <span className="text-[13px] font-semibold text-white/85">Waveform (period 2π, amplitude 1)</span>
            <select
              value={wave}
              onChange={(e) => {
                setWave(e.target.value as WaveKey);
                setPreset("");
              }}
              className="mt-2 h-10 w-full rounded-xl bg-white/[0.06] px-3 text-sm text-white ring-1 ring-white/15 focus:outline-none focus:ring-2 focus:ring-red/60 [&>option]:text-charcoal"
            >
              {(Object.keys(WAVES) as WaveKey[]).map((k) => (
                <option key={k} value={k}>
                  {WAVES[k].label}
                </option>
              ))}
            </select>
          </label>
          <LabSlider
            label="Harmonics included, N"
            value={N}
            min={1}
            max={80}
            step={1}
            display={String(N)}
            onChange={(v) => {
              setN(v);
              setPreset("");
            }}
          />
          <div className="grid grid-cols-3 gap-1.5">
            {[
              ["−1", () => setN((v) => Math.max(1, v - 1))],
              ["+1", () => setN((v) => Math.min(80, v + 1))],
              ["Reset", () => setN(1)],
            ].map(([l, fn]) => (
              <button key={l as string} type="button" onClick={fn as () => void} className="rounded-lg bg-white/[0.07] py-2 text-xs font-bold text-white/80 hover:text-white">
                {l as string}
              </button>
            ))}
          </div>
        </>
      }
      story={{ title: W.label, body: W.note, hot: wave === "square" && N > 20 }}
      stats={[
        { k: "Harmonics N", v: String(N) },
        { k: "DC term a₀", v: fmt(W.a0, 4) },
        { k: "Fundamental", v: fmt(Math.hypot(W.an(1), W.bn(1)), 4), sub: "amplitude of n = 1" },
        { k: `Harmonic ${N}`, v: fmt(Math.hypot(W.an(N), W.bn(N)), 4) },
        { k: "Power captured", v: `${fmt((captured / total) * 100, 2)}%`, tone: "amber", sub: `of ${fmt(total, 4)} total` },
        { k: "Gibbs overshoot", v: gibbs !== null ? `${fmt(gibbs * 100, 2)}%` : "no jump", tone: "red", sub: gibbs !== null ? "of the jump; → 8.95%" : undefined },
        { k: "Odd harmonics only?", v: [2, 4, 6].every((n) => Math.abs(W.an(n)) + Math.abs(W.bn(n)) < 1e-12) ? "Yes" : "No" },
        { k: "Fall-off", v: wave === "triangle" ? "1/n²" : wave === "halfwave" ? "1/n²" : "1/n" },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>f(x) = a₀ + Σ [aₙ cos nx + bₙ sin nx]</p>
          <p>a₀ = (1/2π)∫f dx,&nbsp; aₙ = (1/π)∫f cos nx dx,&nbsp; bₙ = (1/π)∫f sin nx dx</p>
          <p className="break-words">
            S<sub>{N}</sub>(x) = <b>{terms.join(" + ") || "0"}</b>
            {N > 5 ? " + …" : ""}
          </p>
          <p>
            Parseval: a₀² + ½Σ(aₙ² + bₙ²) = {fmt(captured, 4)} of P = {fmt(total, 4)}
          </p>
        </>
      }
    />
  );
}

function draw(ctx: CanvasRenderingContext2D, W: number, H: number, wave: WaveKey, N: number, time: number, gibbs: number | null) {
  ctx.clearRect(0, 0, W, H);
  const Wv = WAVES[wave];
  const wide = W >= 640;
  const topH = H * 0.64;

  // ------------------------------------------------ phasors (epicycles)
  const cw = wide ? Math.min(W * 0.3, topH) : 0;
  const theta = time * 1.2;
  if (wide) {
    panelTitle(ctx, 14, 6, "Harmonics as spinning phasors");
    const amps: { r: number; n: number; ph: number }[] = [];
    for (let n = 1; n <= N; n++) {
      const a = Wv.an(n);
      const b = Wv.bn(n);
      const r = Math.hypot(a, b);
      if (r > 1e-9) amps.push({ r, n, ph: Math.atan2(a, b) });
    }
    const totalR = amps.reduce((s, a) => s + a.r, 0) + Math.abs(Wv.a0);
    const scale = (cw * 0.42) / Math.max(totalR, 0.5);
    let cx = cw * 0.5 + 10;
    let cy = topH * 0.5 + Wv.a0 * -scale;
    for (const a of amps.slice(0, 40)) {
      const r = a.r * scale;
      ctx.strokeStyle = "rgba(124,196,255,0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      const ang = a.n * theta + a.ph;
      const nx = cx + r * Math.cos(ang);
      const ny = cy - r * Math.sin(ang);
      ctx.strokeStyle = "rgba(124,196,255,0.8)";
      line(ctx, cx, cy, nx, ny);
      cx = nx;
      cy = ny;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fillStyle = LAB_COLORS.red;
    ctx.fill();
  }

  // ------------------------------------------------ time plot
  const p = frame({ x: cw + 46, y: 24, w: W - cw - 62, h: topH - 50, x0: 0, x1: 4 * Math.PI, y0: -1.45, y1: 1.45 });
  if (!wide) panelTitle(ctx, 14, 6, "Partial sum vs the true wave");
  drawAxes(ctx, p, { xStep: Math.PI, xFmt: (v) => (v === 0 ? "0" : `${Math.round(v / Math.PI)}π`), xLabel: "x" });
  const M = 1200;
  const xs = Array.from({ length: M + 1 }, (_, i) => (4 * Math.PI * i) / M);
  curve(ctx, p, xs.map((x) => ({ x, y: Wv.f(x) })), "rgba(255,255,255,0.45)", 1.6);
  curve(ctx, p, xs.map((x) => ({ x, y: partialSum(wave, x, N) })), LAB_COLORS.red, 2.4);
  // the phasor's current value, on the curve
  const xNow = (theta % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  const yNow = partialSum(wave, xNow, N);
  if (wide) {
    ctx.beginPath();
    ctx.arc(p.X(xNow), p.Y(yNow), 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
  }
  if (wave === "square" && gibbs !== null) {
    const ov = gibbs;
    // mark the peak of the ripple right after the jump at x = 0
    let best = 0;
    let bx = 0;
    for (let i = 1; i < 800; i++) {
      const x = (Math.PI * i) / 800;
      const v = partialSum("square", x, N);
      if (v > best) {
        best = v;
        bx = x;
      }
    }
    tag(ctx, p.X(bx) + 60, p.Y(best) - 6, `overshoot ${(ov * 100).toFixed(2)}% of jump`, LAB_COLORS.amber, { w: W, h: H });
  }

  // ------------------------------------------------ spectrum
  const K = Math.min(Math.max(N, 9), 25);
  const sp = frame({ x: 46, y: topH + 20, w: W - 62, h: H - topH - 46, x0: -0.5, x1: K + 0.5, y0: 0, y1: Math.max(Math.abs(Wv.a0), ...Array.from({ length: K }, (_, i) => Math.hypot(Wv.an(i + 1), Wv.bn(i + 1)))) * 1.2 });
  panelTitle(ctx, 14, topH + 2, "Line spectrum: amplitude of each harmonic n");
  drawAxes(ctx, sp, { xStep: K > 15 ? 5 : 1 });
  const bw = Math.max(3, (sp.w / (K + 1)) * 0.45);
  for (let n = 0; n <= K; n++) {
    const a = n === 0 ? Math.abs(Wv.a0) : Math.hypot(Wv.an(n), Wv.bn(n));
    if (a < 1e-9) continue;
    ctx.fillStyle = n <= N ? LAB_COLORS.blue : "rgba(124,196,255,0.2)";
    ctx.beginPath();
    ctx.roundRect(sp.X(n) - bw / 2, sp.Y(a), bw, sp.Y(0) - sp.Y(a), [3, 3, 0, 0]);
    ctx.fill();
  }
  ctx.font = MONO;
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.textAlign = "right";
  ctx.fillText(`bright = included (n ≤ ${N})`, sp.x + sp.w, sp.y + 4);
}
