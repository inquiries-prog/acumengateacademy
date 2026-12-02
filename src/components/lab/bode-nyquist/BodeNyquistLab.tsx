"use client";

import { useMemo, useRef, useState } from "react";
import { asymptoticDb, closedLoopRoots, freqAt, margins, type BodeSystem } from "@/lib/lab/control";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, LabToggle, useLabAnimation } from "../LabKit";
import { LAB_COLORS, MONO, curve, drawAxes, frame, line, panelTitle, tag } from "../plot";
import { useLabLoad } from "../useLabLoad";

/**
 * Bode and Nyquist plots of an open loop in the form GATE writes it:
 *   L(s) = K · (1 + s/z) · e^(−sτ) / [ s^N · (1 + s/p₁)(1 + s/p₂) ]
 * Exact magnitude and phase, the straight-line asymptotes drawn by hand,
 * gain and phase margins marked on both plots, and the Nyquist plot with
 * the −1 point. Stability is cross-checked against the closed-loop poles
 * when there's no delay (src/lib/lab/control.ts).
 */

type Cfg = { K: number; type: number; p1: number | null; p2: number | null; z: number | null; delay: number };

const PRESETS: { key: string; label: string; cfg: Cfg }[] = [
  { key: "type1", label: "Type 1, two poles", cfg: { K: 1, type: 1, p1: 1, p2: 2, z: null, delay: 0 } },
  { key: "unstable", label: "Gain too high", cfg: { K: 4, type: 1, p1: 1, p2: 2, z: null, delay: 0 } },
  { key: "lead", label: "Add a zero (lead)", cfg: { K: 4, type: 1, p1: 1, p2: 2, z: 0.8, delay: 0 } },
  { key: "delay", label: "With a time delay", cfg: { K: 1, type: 1, p1: 2, p2: null, z: null, delay: 0.5 } },
  { key: "type0", label: "Type 0", cfg: { K: 10, type: 0, p1: 1, p2: 10, z: null, delay: 0 } },
  { key: "ee25", label: "GATE EE 2025 Q.65", cfg: { K: 14.142, type: 1, p1: 10, p2: 10, z: 10, delay: 0 } },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Reading a Bode plot",
    body: "Magnitude in dB and phase in degrees against log ω. Each pole bends the magnitude down by 20 dB/decade and the phase by −90°; each zero does the opposite. The dashed lines are the straight-line asymptotes you draw by hand.",
    preset: "type1",
  },
  {
    stage: "Core",
    title: "Gain crossover and phase margin",
    body: "At the gain crossover ωgc the magnitude is 0 dB. The phase margin is how far the phase is above −180° there: PM = 180° + ∠L(jωgc). More PM means a better-damped closed loop.",
    preset: "type1",
  },
  {
    stage: "Core",
    title: "Phase crossover and gain margin",
    body: "At the phase crossover ωpc the phase is −180°. The gain margin is how much gain you can add before instability: GM = −|L(jωpc)| in dB. Turn K up until GM reaches 0.",
    preset: "unstable",
  },
  {
    stage: "Core",
    title: "The Nyquist plot says the same thing",
    body: "The Nyquist plot is L(jω) drawn in the complex plane. For an open loop with no right-half-plane poles, the closed loop is stable when the plot does not encircle −1. Gain margin and phase margin are distances from −1.",
    preset: "unstable",
  },
  {
    stage: "Advanced",
    title: "A time delay only adds phase lag",
    body: "e^(−sτ) has magnitude 1 at every frequency but adds −ωτ radians of phase, so the magnitude plot is unchanged while the phase keeps falling - margins shrink and the Nyquist plot spirals into the origin.",
    preset: "delay",
  },
  {
    stage: "Advanced",
    title: "Designing for a phase margin",
    body: "GATE EE 2025 Q.65: a (1 + K_D s) zero at the crossover adds +45° of phase. With K_D = 0.1 the zero sits at 10 rad/s and the margin is exactly 45°.",
    preset: "ee25",
  },
];

const fmt = (v: number | null | undefined, d = 2) => (v == null ? "-" : !Number.isFinite(v) ? "∞" : v.toFixed(d));

function toSystem(cfg: Cfg): BodeSystem {
  return {
    K: cfg.K,
    type: cfg.type,
    poles: [cfg.p1, cfg.p2].filter((x): x is number => x !== null),
    zeros: cfg.z !== null ? [cfg.z] : [],
    delay: cfg.delay,
  };
}

const logT = (v: number, lo: number, hi: number) => Math.log(v / lo) / Math.log(hi / lo);
const logV = (t: number, lo: number, hi: number) => lo * Math.pow(hi / lo, t);

export default function BodeNyquistLab() {
  const [cfg, setCfg] = useState<Cfg>(PRESETS[0].cfg);
  const [preset, setPreset] = useState("type1");
  const [showAsym, setShowAsym] = useState(true);
  const sys = useMemo(() => toSystem(cfg), [cfg]);
  const mg = useMemo(() => margins(sys), [sys]);
  const roots = useMemo(() => closedLoopRoots(sys), [sys]);
  const stableByRoots = roots ? roots.every((r) => r.re < -1e-6) : null;
  const stableByMargins = (mg.gmDb === null || mg.gmDb > 0) && (mg.pm === null || mg.pm > 0);
  const stable = stableByRoots ?? stableByMargins;

  useLabLoad((d) => {
    const p = PRESETS[d.preset];
    if (p) applyPreset(p.key);
  });

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef({ sys, mg, showAsym, stable });
  st.current = { sys, mg, showAsym, stable };
  useLabAnimation(wrapRef, canvasRef, (ctx, w, h) => draw(ctx, w, h, st.current));

  function applyPreset(key: string) {
    const p = PRESETS.find((x) => x.key === key);
    if (!p) return;
    setCfg(p.cfg);
    setPreset(key);
  }
  const set = (patch: Partial<Cfg>) => {
    setCfg((c) => ({ ...c, ...patch }));
    setPreset("");
  };

  const tf = `L(s) = ${fmt(cfg.K, cfg.K % 1 ? 2 : 0)}${cfg.z ? `(1 + s/${fmt(cfg.z, 1)})` : ""}${cfg.delay ? `·e^(−${fmt(cfg.delay, 2)}s)` : ""} / [${cfg.type ? `s${cfg.type > 1 ? "²" : ""}` : ""}${cfg.p1 ? `(1 + s/${fmt(cfg.p1, 1)})` : ""}${cfg.p2 ? `(1 + s/${fmt(cfg.p2, 1)})` : ""}${!cfg.type && !cfg.p1 && !cfg.p2 ? "1" : ""}]`;

  const story = stable
    ? {
        title: "Stable closed loop",
        body: `Phase margin ${fmt(mg.pm, 1)}° and gain margin ${fmt(mg.gmDb, 1)} dB are both positive, so with unity negative feedback the loop is stable. ${
          mg.gmDb !== null && Number.isFinite(mg.gmDb) ? `You could raise the gain by ${fmt(Math.pow(10, mg.gmDb / 20), 2)}× before it goes unstable.` : "The phase never reaches −180°, so no amount of gain makes it unstable."
        }`,
      }
    : {
        title: "Unstable closed loop",
        body: `${mg.gmDb !== null && mg.gmDb < 0 ? `The gain margin is negative (${fmt(mg.gmDb, 1)} dB): ` : ""}the Nyquist plot encircles −1, so the closed loop has poles in the right half-plane.`,
        hot: true,
      };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} label={`Bode and Nyquist plots of ${tf}. ${story.body}`} className="h-[560px] sm:h-[600px] lg:h-auto lg:min-h-[620px] lg:flex-1" />}
      legend={
        <>
          <Legend swatch="border-t-2 border-[#FF5A5F]" label="Exact" />
          <Legend swatch="border-t-2 border-dashed border-white/70" label="Asymptotes" />
          <Legend swatch="border-t-2 border-amber-300" label="Margins" />
          <span className="ml-auto">
            <LabToggle label="Asymptotes" checked={showAsym} onChange={setShowAsym} />
          </span>
        </>
      }
      controls={
        <>
          <p className="break-words font-mono text-[12px] font-semibold text-white/70">{tf}</p>
          <LabSlider label="Gain K" value={logT(cfg.K, 0.1, 100)} min={0} max={1} step={0.002} display={fmt(cfg.K, 2)} onChange={(t) => set({ K: Math.round(logV(t, 0.1, 100) * 100) / 100 })} />
          <div>
            <p className="text-[13px] font-semibold text-white/85">Integrators (type)</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((n) => (
                <button key={n} type="button" aria-pressed={cfg.type === n} onClick={() => set({ type: n })} className={`rounded-lg py-2 text-xs font-bold ${cfg.type === n ? "bg-red text-white" : "bg-white/[0.07] text-white/75"}`}>
                  {n === 0 ? "None" : n === 1 ? "1/s" : "1/s²"}
                </button>
              ))}
            </div>
          </div>
          <Corner label="Pole p₁" value={cfg.p1} onChange={(v) => set({ p1: v })} />
          <Corner label="Pole p₂" value={cfg.p2} onChange={(v) => set({ p2: v })} />
          <Corner label="Zero z" value={cfg.z} onChange={(v) => set({ z: v })} />
          <LabSlider label="Time delay τ" value={cfg.delay} min={0} max={1} step={0.01} display={`${fmt(cfg.delay, 2)} s`} onChange={(v) => set({ delay: v })} />
        </>
      }
      story={story}
      stats={[
        { k: "Gain crossover ωgc", v: mg.wgc ? `${fmt(mg.wgc, 3)} rad/s` : "none" },
        { k: "Phase margin", v: mg.pm !== null ? `${fmt(mg.pm, 1)}°` : "-", tone: "amber" },
        { k: "Phase crossover ωpc", v: mg.wpc ? `${fmt(mg.wpc, 3)} rad/s` : "none" },
        { k: "Gain margin", v: mg.gmDb !== null ? `${fmt(mg.gmDb, 2)} dB` : "-", tone: "amber" },
        { k: "Type / error const.", v: cfg.type === 0 ? `Kp = ${fmt(cfg.K, 2)}` : cfg.type === 1 ? `Kv = ${fmt(cfg.K, 2)}` : `Ka = ${fmt(cfg.K, 2)}`, sub: cfg.type === 0 ? `step ess = ${fmt(1 / (1 + cfg.K), 3)}` : cfg.type === 1 ? `ramp ess = ${fmt(1 / cfg.K, 3)}` : "zero ramp error" },
        { k: "Closed loop", v: stable ? "Stable" : "Unstable", tone: stable ? undefined : "red", sub: roots ? "checked with closed-loop poles" : "from margins (delay)" },
        { k: "Low-freq slope", v: `${-20 * cfg.type} dB/dec` },
        { k: "High-freq slope", v: `${-20 * (cfg.type + (cfg.p1 ? 1 : 0) + (cfg.p2 ? 1 : 0) - (cfg.z ? 1 : 0))} dB/dec` },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>|L(jω)| = K·√(1 + ω²/z²) / [ω^N·√(1 + ω²/p₁²)·√(1 + ω²/p₂²)]</p>
          <p>∠L(jω) = −N·90° + tan⁻¹(ω/z) − tan⁻¹(ω/p₁) − tan⁻¹(ω/p₂) − ωτ·(180/π)</p>
          {mg.wgc && (
            <p>
              |L(jωgc)| = 1 at ωgc = {fmt(mg.wgc, 3)} → PM = 180° + ({fmt(freqAt(sys, mg.wgc).phase, 2)}°) = <b className="text-amber-300">{fmt(mg.pm, 2)}°</b>
            </p>
          )}
          {mg.wpc ? (
            <p>
              ∠L = −180° at ωpc = {fmt(mg.wpc, 3)} → GM = −20 log|L| = <b className="text-amber-300">{fmt(mg.gmDb, 2)} dB</b>
            </p>
          ) : (
            <p>Phase never reaches −180° → GM = ∞</p>
          )}
          <p>20 dB/decade ≈ 6 dB/octave (20·log₁₀2 = 6.02)</p>
        </>
      }
    />
  );
}

function Corner({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  const on = value !== null;
  return (
    <div>
      <div className="flex items-center justify-between">
        <LabToggle label={label} checked={on} onChange={(v) => onChange(v ? 1 : null)} />
        <span className="font-mono text-[12px] text-white/70">{on ? `${value!.toFixed(2)} rad/s` : "off"}</span>
      </div>
      {on && (
        <input
          type="range"
          min={0}
          max={1}
          step={0.002}
          value={logT(value!, 0.1, 100)}
          onChange={(e) => onChange(Math.round(logV(Number(e.target.value), 0.1, 100) * 100) / 100)}
          className="lab-range mt-2 w-full"
          style={{ "--fill": `${logT(value!, 0.1, 100) * 100}%` } as React.CSSProperties}
          aria-label={`${label} corner frequency`}
        />
      )}
    </div>
  );
}

type DS = { sys: BodeSystem; mg: ReturnType<typeof margins>; showAsym: boolean; stable: boolean };

function draw(ctx: CanvasRenderingContext2D, W: number, H: number, s: DS) {
  ctx.clearRect(0, 0, W, H);
  const wide = W >= 760;
  const bw = wide ? W * 0.58 : W;
  const wMin = 0.01;
  const wMax = 1000;
  const N = 600;
  const pts = Array.from({ length: N + 1 }, (_, i) => freqAt(s.sys, wMin * Math.pow(wMax / wMin, i / N)));

  // ------------------------------------------------ magnitude
  const dbs = pts.map((p) => p.db);
  const dbMax = Math.min(Math.ceil((Math.max(...dbs) + 10) / 20) * 20, 120);
  const dbMin = Math.max(Math.floor((Math.min(...dbs) - 10) / 20) * 20, -120);
  const bodeH = wide ? H : H * 0.56;
  const mh = (bodeH - 70) / 2;
  const mp = frame({ x: 48, y: 22, w: bw - 64, h: mh, x0: wMin, x1: wMax, y0: dbMin, y1: dbMax, logX: true });
  panelTitle(ctx, 14, 6, "Bode magnitude |L(jω)| (dB)");
  drawAxes(ctx, mp, { yStep: 20 });
  if (s.showAsym) curve(ctx, mp, pts.map((p) => ({ x: p.w, y: asymptoticDb(s.sys, p.w) })), "rgba(255,255,255,0.65)", 1.4, [5, 4]);
  curve(ctx, mp, pts.map((p) => ({ x: p.w, y: p.db })), LAB_COLORS.red, 2.4);

  // ------------------------------------------------ phase
  const phs = pts.map((p) => p.phase);
  const phMin = Math.max(Math.floor((Math.min(...phs) - 10) / 45) * 45, -540);
  const phMax = Math.min(Math.ceil((Math.max(...phs) + 10) / 45) * 45, 90);
  const pp = frame({ x: 48, y: mp.y + mh + 36, w: bw - 64, h: mh, x0: wMin, x1: wMax, y0: phMin, y1: phMax, logX: true });
  panelTitle(ctx, 14, pp.y - 16, "Bode phase ∠L(jω) (degrees)");
  drawAxes(ctx, pp, { yStep: phMax - phMin > 270 ? 90 : 45, xLabel: "ω (rad/s)" });
  ctx.strokeStyle = "rgba(255,90,95,0.45)";
  ctx.setLineDash([4, 4]);
  line(ctx, pp.x, pp.Y(-180), pp.x + pp.w, pp.Y(-180));
  ctx.setLineDash([]);
  curve(ctx, pp, pts.map((p) => ({ x: p.w, y: p.phase })), LAB_COLORS.blue, 2.4);

  // margins on Bode
  ctx.save();
  ctx.strokeStyle = LAB_COLORS.amber;
  ctx.lineWidth = 2;
  if (s.mg.wgc && s.mg.wgc > wMin && s.mg.wgc < wMax) {
    const ph = freqAt(s.sys, s.mg.wgc).phase;
    ctx.setLineDash([3, 3]);
    ctx.globalAlpha = 0.5;
    line(ctx, mp.X(s.mg.wgc), mp.Y(0), mp.X(s.mg.wgc), pp.Y(ph));
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    line(ctx, pp.X(s.mg.wgc), pp.Y(-180), pp.X(s.mg.wgc), pp.Y(ph));
    tag(ctx, pp.X(s.mg.wgc) + 44, (pp.Y(-180) + pp.Y(ph)) / 2, `PM ${s.mg.pm!.toFixed(1)}°`, LAB_COLORS.amber, { w: W, h: H });
  }
  if (s.mg.wpc && s.mg.wpc > wMin && s.mg.wpc < wMax && Number.isFinite(s.mg.gmDb!)) {
    const db = freqAt(s.sys, s.mg.wpc).db;
    line(ctx, mp.X(s.mg.wpc), mp.Y(0), mp.X(s.mg.wpc), mp.Y(db));
    tag(ctx, mp.X(s.mg.wpc) + 44, (mp.Y(0) + mp.Y(db)) / 2, `GM ${s.mg.gmDb!.toFixed(1)} dB`, LAB_COLORS.amber, { w: W, h: H });
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  line(ctx, mp.x, mp.Y(0), mp.x + mp.w, mp.Y(0));

  // ------------------------------------------------ Nyquist
  const nx = wide ? bw + 8 : 48;
  const ny = wide ? 22 : bodeH + 14;
  const nw = wide ? W - bw - 22 : W - 62;
  const nh = wide ? H - 48 : H - bodeH - 40;
  // Fit: the −1 point and the plot, clipped for type ≥ 1 (which runs off to infinity at ω → 0).
  // Zoom on what matters: the region around −1 (type ≥ 1 loops run off to infinity at
  // low frequency), or out to the low-frequency gain for a type-0 loop.
  const lim = s.sys.type === 0 ? Math.min(freqAt(s.sys, 1e-3).mag, 25) * 1.05 : 3;
  const npts = pts.filter((p) => p.mag <= lim);
  const R = Math.max(1.8, ...npts.map((p) => Math.max(Math.abs(p.re), Math.abs(p.im)))) * 1.1;
  const asp = nw / nh;
  const np = frame({ x: nx + 26, y: ny + 16, w: nw - 30, h: nh - 30, x0: -R * Math.max(asp, 1), x1: R * Math.max(asp, 1) * 0.6, y0: -R * Math.max(1 / asp, 1), y1: R * Math.max(1 / asp, 1) });
  panelTitle(ctx, nx, ny - 14, "Nyquist plot L(jω), ω: 0 → ∞ (solid), −∞ → 0 (faint)");
  drawAxes(ctx, np, {});
  // unit circle
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.ellipse(np.X(0), np.Y(0), np.X(1) - np.X(0), np.Y(0) - np.Y(1), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  curve(ctx, np, pts.map((p) => ({ x: p.re, y: -p.im })), "rgba(255,90,95,0.35)", 1.6);
  curve(ctx, np, pts.map((p) => ({ x: p.re, y: p.im })), LAB_COLORS.red, 2.4);
  // −1 point
  ctx.beginPath();
  ctx.arc(np.X(-1), np.Y(0), 6, 0, Math.PI * 2);
  ctx.fillStyle = s.stable ? LAB_COLORS.green : LAB_COLORS.red;
  ctx.fill();
  tag(ctx, np.X(-1), np.Y(0) + 18, s.stable ? "−1 not encircled" : "−1 encircled", s.stable ? LAB_COLORS.green : LAB_COLORS.red, { w: W, h: H });
  if (s.mg.wpc && Number.isFinite(s.mg.gmDb!)) {
    const f = freqAt(s.sys, s.mg.wpc);
    ctx.beginPath();
    ctx.arc(np.X(f.re), np.Y(f.im), 4, 0, Math.PI * 2);
    ctx.fillStyle = LAB_COLORS.amber;
    ctx.fill();
    ctx.font = MONO;
    ctx.fillStyle = LAB_COLORS.amber;
    ctx.textAlign = "center";
    ctx.fillText(`−1/GM = ${f.re.toFixed(2)}`, np.X(f.re), np.Y(f.im) - 10);
  }
}
