"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  criticalSlope,
  depthAt,
  G,
  solveChannel,
  specificEnergy,
  type Profile,
} from "@/lib/lab/open-channel";
import { LabSlider, LabStat, LabToggle, useLabAnimation } from "../LabKit";
import { LAB_LOAD_EVENT } from "../LabPyqs";

/**
 * Hydraulic Jump & open-channel flow lab.
 *
 * A long wide rectangular channel with a slope break. The student sets the
 * discharge, Manning's n and both bed slopes; the water surface, critical and
 * normal depth lines, energy line and any hydraulic jump are solved exactly
 * (src/lib/lab/open-channel.ts) and drawn to scale horizontally, with the
 * vertical scale exaggerated (and labelled) so depths are readable.
 */

const PRESETS = [
  { key: "down", label: "Jump on the mild reach", q: 3, n: 0.015, S1: 0.05, S2: 0.0003 },
  { key: "up", label: "Jump pushed up the slope", q: 2.5, n: 0.015, S1: 0.02, S2: 0.0003 },
  { key: "break", label: "Jump at the break", q: 2.5, n: 0.015, S1: 0.03, S2: 0.0003 },
  { key: "mild-steep", label: "Mild → steep (no jump)", q: 2.5, n: 0.015, S1: 0.0008, S2: 0.025 },
  { key: "steep-steep", label: "Steep → steeper (no jump)", q: 2.5, n: 0.015, S1: 0.015, S2: 0.04 },
] as const;

const TOUR = [
  {
    title: "Critical depth is the dividing line",
    stage: "Basics",
    body: "yc = (q²/g)^⅓ is the depth of minimum specific energy, where Fr = 1. Below the amber line the flow is supercritical (fast, shallow, Fr > 1); above it, subcritical (slow, deep, Fr < 1).",
    focus: "all" as const,
  },
  {
    title: "Steep or mild depends on yn vs yc",
    stage: "Basics",
    body: "A reach is steep when its normal depth yn sits below yc (S > Sc) and mild when yn sits above it (S < Sc). The dotted line shows yn on each reach - compare it with the amber yc line.",
    focus: "all" as const,
  },
  {
    title: "Supercritical to subcritical needs a jump",
    stage: "Core",
    body: "Flow can't pass smoothly from supercritical to subcritical. It jumps abruptly, conserving momentum (not energy): y₂ = (y₁/2)(√(1 + 8Fr₁²) − 1).",
    focus: "jump" as const,
  },
  {
    title: "Energy is lost in the roller",
    stage: "Core",
    body: "The energy line drops by ΔE = (y₂ − y₁)³ / 4y₁y₂ across the jump. That's why stilling basins below spillways use jumps: they dissipate the water's energy before it can scour the riverbed.",
    focus: "egl" as const,
  },
  {
    title: "Where the jump forms",
    stage: "Advanced",
    body: "Compare the sequent depth y₂ of the incoming flow with the downstream normal depth yn₂. If yn₂ > y₂ the tailwater pushes the jump up the steep reach (S1 curve after it). If yn₂ < y₂ the flow runs on along an M3 curve and jumps further down. Try the first three presets.",
    focus: "jump" as const,
  },
];

const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "-");

/** Slopes span two orders of magnitude, so their sliders work on log10(S). */
const S_MIN = 0.0001;
const S_MAX = 0.05;
const toLog = (s: number) => (Math.log10(s) - Math.log10(S_MIN)) / (Math.log10(S_MAX) - Math.log10(S_MIN));
const fromLog = (t: number) => Math.pow(10, Math.log10(S_MIN) + t * (Math.log10(S_MAX) - Math.log10(S_MIN)));
/** Discharge also spans a wide range (GATE uses anything from 1 to 70 m²/s), so it's logarithmic too. */
const Q_MIN = 0.5;
const Q_MAX = 80;
const qToT = (q: number) => Math.log(q / Q_MIN) / Math.log(Q_MAX / Q_MIN);
const qFromT = (t: number) => Q_MIN * Math.pow(Q_MAX / Q_MIN, t);

export default function HydraulicJumpLab() {
  const [q, setQ] = useState<number>(PRESETS[0].q);
  const [n, setN] = useState<number>(PRESETS[0].n);
  const [S1, setS1] = useState<number>(PRESETS[0].S1);
  const [S2, setS2] = useState<number>(PRESETS[0].S2);
  const [preset, setPreset] = useState<string>(PRESETS[0].key);
  // The energy line starts hidden: on steep reaches V²/2g is several times the depth, and showing it
  // by default squashes the water into a thin strip. The energy step of the tour turns it on.
  const [show, setShow] = useState({ lines: true, flow: true, egl: false, labels: true });
  const [tour, setTour] = useState<number | null>(null);

  const profile = useMemo(() => solveChannel(q, n, S1, S2), [q, n, S1, S2]);
  const Sc = criticalSlope(q, n);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ profile, q, S1, S2, show, tour });
  stateRef.current = { profile, q, S1, S2, show, tour };

  const particles = useRef<Particle[]>(makeParticles());
  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, w, h, t, dt) =>
    draw(ctx, w, h, t, dt, stateRef.current, particles.current),
  );

  // A PYQ's "Load into the lab" button sends its channel here.
  useEffect(() => {
    function onLoad(e: Event) {
      const d = (e as CustomEvent<Record<string, number>>).detail;
      if (d.q) setQ(d.q);
      if (d.n) setN(d.n);
      if (d.S1) setS1(d.S1);
      if (d.S2) setS2(d.S2);
      setPreset("");
    }
    window.addEventListener(LAB_LOAD_EVENT, onLoad);
    return () => window.removeEventListener(LAB_LOAD_EVENT, onLoad);
  }, []);

  function applyPreset(p: (typeof PRESETS)[number]) {
    setQ(p.q);
    setN(p.n);
    setS1(p.S1);
    setS2(p.S2);
    setPreset(p.key);
  }
  const touched = () => setPreset("");

  const j = profile.jump;
  const where =
    j?.where === "upstream"
      ? `${fmt(-j.xToe, 1)} m up the steep reach`
      : j?.where === "downstream"
        ? `${fmt(j.xToe, 1)} m down the mild reach`
        : j
          ? "At the slope break"
          : "No jump";

  return (
    <div className="overflow-hidden rounded-[1.75rem] bg-charcoal text-white shadow-[0_40px_120px_-40px_rgba(227,30,36,0.45)] ring-1 ring-white/10">
      {/* ------------------------------------------------ toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
        <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">Try</span>
        <div className="no-scrollbar -mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 [mask-image:linear-gradient(to_right,black_85%,transparent)] lg:[mask-image:none]">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => applyPreset(p)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                preset === p.key ? "bg-red text-white shadow-red-glow" : "bg-white/[0.07] text-white/75 hover:bg-white/[0.12] hover:text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPlaying(!playing)}
          className="shrink-0 rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-bold text-white/80 hover:bg-white/[0.12]"
          aria-pressed={!playing}
        >
          {playing ? "❚❚ Pause" : "▶ Play"}
        </button>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px]">
        {/* ---------------------------------------------- canvas */}
        <div className="relative flex min-w-0 flex-col border-white/10 lg:border-r">
          <div ref={wrapRef} className="relative h-[300px] w-full sm:h-[380px] lg:h-auto lg:min-h-[440px] lg:flex-1">
            <canvas
              ref={canvasRef}
              className="absolute inset-0 h-full w-full"
              role="img"
              aria-label={`Channel profile: ${profile.story}`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 px-4 py-2.5 text-[11px] font-semibold text-white/60 sm:px-5">
            <Legend swatch="border-t-2 border-dashed border-amber-300" label="Critical depth yc" />
            <Legend swatch="border-t-2 border-dotted border-white/80" label="Normal depth yn" />
            <Legend swatch="border-t-2 border-[#FF6B6F]" label="Energy line" />
            <span className="ml-auto flex flex-wrap gap-x-4 gap-y-1.5">
              <LabToggle label="Depth lines" checked={show.lines} onChange={(v) => setShow({ ...show, lines: v })} />
              <LabToggle label="Flow" checked={show.flow} onChange={(v) => setShow({ ...show, flow: v })} />
              <LabToggle label="Energy line" checked={show.egl} onChange={(v) => setShow({ ...show, egl: v })} />
              <LabToggle label="Labels" checked={show.labels} onChange={(v) => setShow({ ...show, labels: v })} />
            </span>
          </div>
        </div>

        {/* ---------------------------------------------- controls */}
        <div className="space-y-5 border-t border-white/10 p-4 sm:p-5 lg:border-t-0">
          <div className="flex items-baseline justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">Channel</p>
            <p className="font-mono text-[11px] text-white/60">
              Sc = <span className="text-amber-300">{fmt(Sc, 4)}</span>
            </p>
          </div>
          <LabSlider
            label="Discharge per metre width, q"
            value={qToT(q)}
            min={0}
            max={1}
            step={0.002}
            display={`${q < 10 ? fmt(q, 2) : fmt(q, 1)} m²/s`}
            onChange={(v) => {
              setQ(Math.round(qFromT(v) * 100) / 100);
              touched();
            }}
          />
          <LabSlider
            label="Manning's n"
            value={n}
            min={0.01}
            max={0.03}
            step={0.001}
            display={fmt(n, 3)}
            hint={n <= 0.013 ? "smooth concrete" : n <= 0.017 ? "finished concrete" : n <= 0.022 ? "rough concrete / brick" : "earth / rubble"}
            onChange={(v) => {
              setN(v);
              touched();
            }}
          />
          <LabSlider
            label="Upstream slope, S₁"
            value={toLog(S1)}
            min={0}
            max={1}
            step={0.002}
            display={fmt(S1, 4)}
            badge={profile.kind1}
            onChange={(v) => {
              setS1(fromLog(v));
              touched();
            }}
          />
          <LabSlider
            label="Downstream slope, S₂"
            value={toLog(S2)}
            min={0}
            max={1}
            step={0.002}
            display={fmt(S2, 4)}
            badge={profile.kind2}
            onChange={(v) => {
              setS2(fromLog(v));
              touched();
            }}
          />

          <div className={`rounded-2xl p-4 ring-1 ${j ? "bg-red/[0.12] ring-red/30" : "bg-white/[0.05] ring-white/10"}`}>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">{j ? j.type.name : "No hydraulic jump"}</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-white/80">{profile.story}</p>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ readouts */}
      <dl className="grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 sm:grid-cols-4 lg:grid-cols-8">
        <LabStat k="Critical depth yc" v={`${fmt(profile.yc)} m`} tone="amber" />
        <LabStat k="Upstream yn₁" v={`${fmt(profile.yn1)} m`} sub={`Fr = ${fmt(profile.fr1)} · ${profile.kind1}`} />
        <LabStat k="Downstream yn₂" v={`${fmt(profile.yn2)} m`} sub={`Fr = ${fmt(profile.fr2)} · ${profile.kind2}`} />
        <LabStat k="Jump depths y₁ → y₂" v={j ? `${fmt(j.y1)} → ${fmt(j.y2)}` : "-"} sub={j ? `Fr₁ = ${fmt(j.fr1)}` : undefined} />
        <LabStat k="Head loss ΔE" v={j ? `${fmt(j.loss, 3)} m` : "0"} tone="red" />
        <LabStat k="Efficiency E₂/E₁" v={j ? `${fmt(j.efficiency * 100, 1)}%` : "-"} />
        <LabStat k="Jump length Lj" v={j ? `${fmt(j.length, 1)} m` : "-"} sub={j ? "≈ 6.9 (y₂ − y₁)" : undefined} />
        <LabStat k="Jump location" v={where} small />
      </dl>

      {/* ------------------------------------------------ tour + formulas */}
      <div className="grid gap-px border-t border-white/10 bg-white/10 lg:grid-cols-2">
        <div className="bg-charcoal p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">
              Concept tour {tour !== null && `· ${tour + 1} / ${TOUR.length}`}
            </p>
            {tour !== null && (
              <button type="button" onClick={() => setTour(null)} className="text-xs font-semibold text-white/55 hover:text-white">
                End tour
              </button>
            )}
          </div>
          {tour === null ? (
            <>
              <p className="mt-2 text-[13px] leading-relaxed text-white/75">
                Five short steps, from the basics to the advanced case GATE likes to test: critical depth, mild vs
                steep, the sequent depth, the energy lost, and where the jump forms.
              </p>
              <button type="button" onClick={() => setTour(0)} className="btn-primary btn-sm mt-4">
                Start the tour
              </button>
            </>
          ) : (
            <div key={tour} className="animate-reveal">
              <p className="mt-2 flex items-center gap-2 font-display text-lg font-bold text-white">
                <span
                  className={`rounded-full px-2 py-0.5 font-sans text-[10px] font-extrabold uppercase tracking-wide ${
                    TOUR[tour].stage === "Basics"
                      ? "bg-emerald-400/15 text-emerald-200"
                      : TOUR[tour].stage === "Core"
                        ? "bg-amber-300/15 text-amber-200"
                        : "bg-red/20 text-[#FF8A8D]"
                  }`}
                >
                  {TOUR[tour].stage}
                </span>
                {TOUR[tour].title}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-white/75">{TOUR[tour].body}</p>
              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  disabled={tour === 0}
                  onClick={() => setTour(tour - 1)}
                  className="rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-bold text-white/80 hover:bg-white/[0.12] disabled:opacity-30"
                >
                  ← Back
                </button>
                <div className="flex gap-1.5">
                  {TOUR.map((_, i) => (
                    <span key={i} className={`h-1.5 rounded-full transition-all ${i === tour ? "w-5 bg-red" : "w-1.5 bg-white/25"}`} />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = tour === TOUR.length - 1 ? null : tour + 1;
                    if (next !== null && TOUR[next].focus === "egl") setShow((v) => ({ ...v, egl: true }));
                    setTour(next);
                  }}
                  className="rounded-full bg-red px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-dark"
                >
                  {tour === TOUR.length - 1 ? "Finish" : "Next →"}
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="bg-charcoal p-4 font-mono text-[12px] leading-relaxed text-white/75 sm:p-5">
          <p className="font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">Formulas, with your numbers</p>
          <p className="mt-2">
            yc = (q²/g)<sup>1/3</sup> = ({fmt(q, 1)}² / {G})<sup>1/3</sup> = <b className="text-amber-300">{fmt(profile.yc, 3)} m</b>
          </p>
          <p>
            yn = (q·n / √S)<sup>3/5</sup> → yn₁ = {fmt(profile.yn1, 3)} m, yn₂ = {fmt(profile.yn2, 3)} m
          </p>
          <p>
            Sc = g·n² / yc<sup>1/3</sup> = <b className="text-white">{fmt(Sc, 5)}</b>
          </p>
          {j ? (
            <>
              <p>
                Fr₁ = q / √(g·y₁³) = <b className="text-white">{fmt(j.fr1, 3)}</b>
              </p>
              <p>
                y₂ = (y₁/2)(√(1+8Fr₁²) − 1) = <b className="text-white">{fmt(j.y2, 3)} m</b>
              </p>
              <p>
                ΔE = (y₂−y₁)³ / (4y₁y₂) = <b className="text-[#FF6B6F]">{fmt(j.loss, 4)} m</b>
              </p>
            </>
          ) : (
            <p>
              E = y + q²/2gy² → E(yn₁) = {fmt(specificEnergy(q, profile.yn1), 3)} m, E(yn₂) ={" "}
              {fmt(specificEnergy(q, profile.yn2), 3)} m
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={`inline-block w-4 ${swatch}`} />
      {label}
    </span>
  );
}

/* ====================================================================== */
/* Drawing                                                                 */
/* ====================================================================== */

interface Particle {
  u: number; // 0..1 along the view
  eta: number; // 0..1 up the depth
  size: number;
  phase: number;
}

function makeParticles(): Particle[] {
  return Array.from({ length: 140 }, () => ({
    u: Math.random(),
    eta: 0.08 + Math.random() * 0.84,
    size: 1 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
  }));
}

type DrawState = {
  profile: Profile;
  q: number;
  S1: number;
  S2: number;
  show: { lines: boolean; flow: boolean; egl: boolean; labels: boolean };
  tour: number | null;
};

function draw(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  time: number,
  dt: number,
  s: DrawState,
  parts: Particle[],
) {
  const { profile: p, q, S1, S2, show } = s;
  ctx.clearRect(0, 0, W, H);

  const padL = 14;
  const padR = 14;
  const padT = 30;
  const padB = 34;
  const x0 = -p.viewUp;
  const x1 = p.viewDown;
  const bed = (x: number) => (x < 0 ? -S1 * x : -S2 * x); // bed elevation, 0 at the break
  const E = (y: number) => specificEnergy(q, y);
  // Energy head along the channel. Inside the jump the drawn surface is only a sketch of the roller,
  // so the energy line is drawn as a straight drop from E1 at the toe to E2 at the end.
  const Eat = (x: number) => {
    const j = p.jump;
    if (j && x > j.xToe && x < j.xEnd) {
      const t = (x - j.xToe) / (j.xEnd - j.xToe);
      return E(j.y1) + (E(j.y2) - E(j.y1)) * t;
    }
    return E(depthAt(p.surface, x));
  };

  // Vertical fit: bed low point to the highest visible line.
  const samples = 220;
  let zMin = Infinity;
  let zMax = -Infinity;
  for (let i = 0; i <= samples; i++) {
    const x = x0 + ((x1 - x0) * i) / samples;
    const z = bed(x);
    const y = depthAt(p.surface, x);
    zMin = Math.min(zMin, z);
    zMax = Math.max(zMax, z + y, z + p.yc);
    if (show.egl) zMax = Math.max(zMax, z + Eat(x));
  }
  const span = zMax - zMin || 1;
  const plotH = H - padT - padB;
  const sy = (plotH * 0.86) / span; // px per metre, vertical
  const sx = (W - padL - padR) / (x1 - x0); // px per metre, horizontal
  const X = (x: number) => padL + (x - x0) * sx;
  const Y = (z: number) => padT + plotH * 0.08 + (zMax - z) * sy;
  const baseY = H - padB + 8;

  // Tour focus band.
  if (s.tour !== null && p.jump && (s.tour === 2 || s.tour === 3 || s.tour === 4)) {
    const a = X(p.jump.xToe - 2);
    const b = X(p.jump.xEnd + 2);
    ctx.fillStyle = "rgba(227,30,36,0.10)";
    ctx.fillRect(a, 0, b - a, H);
  }

  // Grid.
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = 1;
  const stepM = niceStep((x1 - x0) / 7);
  ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.textAlign = "center";
  for (let m = Math.ceil(x0 / stepM) * stepM; m <= x1; m += stepM) {
    const gx = X(m);
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H - padB);
    ctx.stroke();
  }

  // Water body.
  const N = 260;
  const surf: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const x = x0 + ((x1 - x0) * i) / N;
    surf.push([x, depthAt(p.surface, x)]);
  }
  ctx.beginPath();
  surf.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(bed(x) + y)) : ctx.moveTo(X(x), Y(bed(x) + y))));
  for (let i = N; i >= 0; i--) ctx.lineTo(X(surf[i][0]), Y(bed(surf[i][0])));
  ctx.closePath();
  const wg = ctx.createLinearGradient(0, 0, W, 0);
  const brk = (0 - x0) / (x1 - x0);
  wg.addColorStop(0, "rgba(56,152,236,0.55)");
  wg.addColorStop(Math.max(0, Math.min(1, brk)), "rgba(48,130,222,0.6)");
  wg.addColorStop(1, "rgba(32,92,190,0.65)");
  ctx.fillStyle = wg;
  ctx.fill();

  // Flow tracers: speed proportional to the local velocity V = q / y.
  if (show.flow) {
    ctx.lineCap = "round";
    for (const pt of parts) {
      const x = x0 + pt.u * (x1 - x0);
      const y = depthAt(p.surface, x);
      const v = q / y;
      if (dt > 0) {
        pt.u += ((v * 0.9) / (x1 - x0)) * dt;
        if (pt.u > 1) {
          pt.u -= 1;
          pt.eta = 0.08 + Math.random() * 0.84;
        }
      }
      let py = Y(bed(x) + pt.eta * y);
      const inJump = p.jump && x >= p.jump.xToe && x <= p.jump.xEnd;
      if (inJump) py += Math.sin(time * 9 + pt.phase) * 4;
      const len = Math.min(Math.max(v * 2.2, 3), 20) * (inJump ? 0.5 : 1);
      const fr = q / Math.sqrt(G * y * y * y);
      ctx.strokeStyle = fr > 1 ? "rgba(186,230,253,0.9)" : "rgba(191,219,254,0.5)";
      ctx.lineWidth = pt.size;
      ctx.beginPath();
      ctx.moveTo(X(x) - len / 2, py);
      ctx.lineTo(X(x) + len / 2, py);
      ctx.stroke();
    }
  }

  // Jump roller: aerated foam and churning bubbles.
  if (p.jump) {
    const { xToe, xEnd } = p.jump;
    const m = 40;
    ctx.beginPath();
    for (let i = 0; i <= m; i++) {
      const x = xToe + ((xEnd - xToe) * i) / m;
      const yy = Y(bed(x) + depthAt(p.surface, x));
      if (i === 0) ctx.moveTo(X(x), yy);
      else ctx.lineTo(X(x), yy);
    }
    for (let i = m; i >= 0; i--) {
      const sN = i / m;
      const x = xToe + (xEnd - xToe) * sN;
      const d = depthAt(p.surface, x) * sy;
      ctx.lineTo(X(x), Y(bed(x) + depthAt(p.surface, x)) + d * 0.55 * Math.sin(Math.PI * Math.pow(sN, 0.7)));
    }
    ctx.closePath();
    const fg = ctx.createLinearGradient(X(xToe), 0, X(xEnd), 0);
    fg.addColorStop(0, "rgba(255,255,255,0.85)");
    fg.addColorStop(0.6, "rgba(255,255,255,0.5)");
    fg.addColorStop(1, "rgba(255,255,255,0.05)");
    ctx.fillStyle = fg;
    ctx.fill();
    for (let k = 0; k < 46; k++) {
      const sN = (k * 0.618 + time * 0.35 * (0.6 + (k % 5) * 0.12)) % 1;
      const x = xToe + (xEnd - xToe) * sN;
      const d = depthAt(p.surface, x);
      const by = Y(bed(x) + d * (0.55 + 0.4 * ((k * 0.37) % 1)) + Math.sin(time * 4 + k) * d * 0.05);
      ctx.beginPath();
      ctx.arc(X(x), by, 1 + (k % 3), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - sN * 0.7)})`;
      ctx.fill();
    }
  }

  // Water surface line.
  ctx.beginPath();
  surf.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(bed(x) + y)) : ctx.moveTo(X(x), Y(bed(x) + y))));
  ctx.strokeStyle = "#BFE3FF";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Critical and normal depth lines.
  if (show.lines) {
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = "rgba(252,211,77,0.95)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(X(x0), Y(bed(x0) + p.yc));
    ctx.lineTo(X(0), Y(p.yc));
    ctx.lineTo(X(x1), Y(bed(x1) + p.yc));
    ctx.stroke();
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    ctx.moveTo(X(x0), Y(bed(x0) + p.yn1));
    ctx.lineTo(X(0), Y(p.yn1));
    ctx.moveTo(X(0), Y(p.yn2));
    ctx.lineTo(X(x1), Y(bed(x1) + p.yn2));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Energy line, E = z + y + V²/2g, true to scale.
  if (show.egl) {
    ctx.beginPath();
    surf.forEach(([x], i) => (i ? ctx.lineTo(X(x), Y(bed(x) + Eat(x))) : ctx.moveTo(X(x), Y(bed(x) + Eat(x)))));
    ctx.strokeStyle = "#FF6B6F";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    if (p.jump && p.jump.loss * sy > 6) {
      const xa = p.jump.xToe;
      const xb = p.jump.xEnd;
      const ya = Y(bed(xa) + E(p.jump.y1));
      const yb = Y(bed(xb) + E(p.jump.y2));
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = "rgba(255,107,111,0.6)";
      ctx.beginPath();
      ctx.moveTo(X(xa), ya);
      ctx.lineTo(X(xb) + 10, ya);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(X(xb) + 10, ya);
      ctx.lineTo(X(xb) + 10, yb);
      ctx.strokeStyle = "#FF6B6F";
      ctx.stroke();
      if (show.labels) pill(ctx, X(xb) + 14, (ya + yb) / 2, `ΔE = ${p.jump.loss.toFixed(2)} m`, "#FF6B6F", W, H, "left");
    }
  }

  // Bed.
  ctx.beginPath();
  ctx.moveTo(X(x0), Y(bed(x0)));
  ctx.lineTo(X(0), Y(0));
  ctx.lineTo(X(x1), Y(bed(x1)));
  ctx.lineTo(X(x1), H);
  ctx.lineTo(X(x0), H);
  ctx.closePath();
  ctx.fillStyle = "#2F2A2B";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  for (let hx = -H; hx < W + H; hx += 14) {
    ctx.beginPath();
    ctx.moveTo(hx, H);
    ctx.lineTo(hx + H * 0.7, 0);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(X(x0), Y(bed(x0)));
  ctx.lineTo(X(0), Y(0));
  ctx.lineTo(X(x1), Y(bed(x1)));
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(X(0), Y(0), 4, 0, Math.PI * 2);
  ctx.fillStyle = "#E31E24";
  ctx.fill();

  // Distance axis, drawn over the bed.
  ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  for (let m = Math.ceil(x0 / stepM) * stepM; m <= x1; m += stepM) {
    const gx = X(m);
    if (gx < 24 || gx > W - 24) continue;
    ctx.fillStyle = m === 0 ? "#FF6B6F" : "rgba(255,255,255,0.5)";
    ctx.fillText(m === 0 ? "break" : `${m > 0 ? "+" : ""}${Math.round(m)} m`, gx, H - 10);
  }

  // Labels.
  if (show.labels) {
    const xl = x0 + (0 - x0) * 0.18;
    const xr = x1 - (x1 - 0) * 0.14;
    if (show.lines) {
      pill(ctx, X(xl), Y(bed(xl) + p.yc) - 10, `yc ${p.yc.toFixed(2)} m`, "#FCD34D", W, H);
      pill(ctx, X(xl), Y(bed(xl) + p.yn1) + (p.yn1 < p.yc ? 12 : -12), `yn₁ ${p.yn1.toFixed(2)} m`, "#FFFFFF", W, H);
      pill(ctx, X(xr), Y(bed(xr) + p.yn2) + (p.yn2 < p.yc ? 12 : -12), `yn₂ ${p.yn2.toFixed(2)} m`, "#FFFFFF", W, H);
    }
    for (const c of p.curves) {
      const xm = Math.max(x0 + 2, Math.min(x1 - 2, (c.from + c.to) / 2));
      pill(ctx, X(xm), Y(bed(xm) + depthAt(p.surface, xm)) - 16, c.name, "#BFE3FF", W, H);
    }
    if (p.jump) {
      // Pinned to the top of the plot with a leader line, clear of the other labels.
      const xm = (p.jump.xToe + p.jump.xEnd) / 2;
      const top = Y(bed(xm) + depthAt(p.surface, xm));
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(xm), 26);
      ctx.lineTo(X(xm), top - 4);
      ctx.stroke();
      ctx.setLineDash([]);
      pill(ctx, X(xm), 16, `Hydraulic jump · Fr₁ ${p.jump.fr1.toFixed(2)}`, "#FFFFFF", W, H, "center", true);
    }
    ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.textAlign = "left";
    // (The slope values and mild/steep are on the sliders, so the drawing doesn't repeat them.)
    ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.textAlign = "left";
    ctx.fillText(`vertical scale ×${Math.round(sy / sx)}`, padL, 16);
  }
}

function pill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  color: string,
  W: number,
  H: number,
  align: "center" | "left" = "center",
  strong = false,
) {
  ctx.font = `${strong ? 700 : 600} 10.5px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const w = ctx.measureText(text).width + 14;
  const h = 18;
  let x = align === "center" ? cx - w / 2 : cx;
  x = Math.min(Math.max(x, 6), W - w - 6);
  const y = Math.min(Math.max(cy - h / 2, 6), H - h - 6);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = strong ? "rgba(227,30,36,0.92)" : "rgba(35,31,32,0.85)";
  ctx.fill();
  if (!strong) {
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = strong ? "#FFFFFF" : color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  ctx.textBaseline = "alphabetic";
}

function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
