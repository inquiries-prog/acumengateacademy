"use client";

import { useMemo, useRef, useState } from "react";
import { forcedSolution, homogeneous, vopSolution, type Forced } from "@/lib/lab/maths/ode";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, LabToggle, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, fmt, label } from "../plane";
import { drawAxes, frame, panelTitle } from "../../plot";

/**
 * y″ + 2ζωₙy′ + ωₙ²y = F₀ cos ωt, solved exactly: complementary function
 * (the free response, fixed by the initial conditions) plus the particular
 * integral (the steady forced response). Resonance, beats, the three
 * damping cases and the Wronskian of the CF basis - and variation of
 * parameters, shown as the zero-start response that, added to the free
 * response, gives the same total.
 */

const T_END = 24;

const PRESETS: { key: string; label: string; p: Forced }[] = [
  { key: "transient", label: "Transient + steady state", p: { zeta: 0.15, wn: 2, w: 1.2, F0: 2, y0: 1.5, v0: 0 } },
  { key: "res", label: "Near resonance (ω ≈ ωₙ)", p: { zeta: 0.05, wn: 2, w: 2, F0: 1, y0: 0, v0: 0 } },
  { key: "pure", label: "Pure resonance (ζ = 0)", p: { zeta: 0, wn: 2, w: 2, F0: 0.6, y0: 0, v0: 0 } },
  { key: "beats", label: "Beats (ζ = 0, ω close to ωₙ)", p: { zeta: 0, wn: 2, w: 1.75, F0: 1, y0: 0, v0: 0 } },
  { key: "crit", label: "Critically damped", p: { zeta: 1, wn: 2, w: 1, F0: 0, y0: 1.5, v0: 0 } },
  { key: "over", label: "Overdamped", p: { zeta: 2, wn: 2, w: 1, F0: 0, y0: 1.5, v0: 0 } },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Total = CF + PI",
    body: "The complementary function (violet) solves the equation with the right side 0; the particular integral (green) is one solution of the full equation. Their sum (white) matches the initial conditions.",
    preset: "transient",
  },
  {
    stage: "Basics",
    title: "The CF is the transient",
    body: "With damping, every term of the CF has a factor e^(−ζωₙt), so it dies out. After a while only the PI is left: the steady state, at the forcing frequency ω, not at ωₙ.",
    preset: "transient",
  },
  {
    stage: "Core",
    title: "Three kinds of CF",
    body: "The roots of r² + 2ζωₙr + ωₙ² = 0 decide the CF: complex (ζ < 1, oscillating), repeated (ζ = 1, (c₁ + c₂t)e^(−ωₙt)) or real and distinct (ζ > 1, two decaying exponentials).",
    preset: "crit",
  },
  {
    stage: "Core",
    title: "Resonance",
    body: "The PI's amplitude is F₀/√((ωₙ² − ω²)² + (2ζωₙω)²). With light damping and ω = ωₙ it is huge: here 1/(2·0.05·4) = 2.5 from a force of 1.",
    preset: "res",
  },
  {
    stage: "Advanced",
    title: "No damping: the trial solution fails",
    body: "If ζ = 0 and ω = ωₙ, cos ωt is already in the CF, so the usual trial A cos ωt + B sin ωt doesn't work. Multiply by t: y_p = (F₀/2ωₙ) t sin ωₙt - it grows without limit.",
    preset: "pure",
  },
  {
    stage: "Advanced",
    title: "Beats, and the Wronskian",
    body: "Undamped and slightly off resonance, CF and PI interfere: the motion swells and fades at |ωₙ − ω|. The Wronskian of the CF basis follows Abel's formula W = W₀e^(−2ζωₙt) - never zero, so the basis is independent.",
    preset: "beats",
  },
];

export default function ForcedSim({ tab }: { tab: number }) {
  const [p, setP] = useState<Forced>(PRESETS[0].p);
  const [showCf, setShowCf] = useState(true);
  const [showPi, setShowPi] = useState(true);
  const [showVop, setShowVop] = useState(false);
  const [preset, setPreset] = useState("transient");
  const sol = useMemo(() => forcedSolution(p), [p]);
  const vop = useMemo(() => (showVop ? vopSolution(p) : null), [p, showVop]);
  const free = useMemo(() => homogeneous(p.zeta, p.wn, p.y0, p.v0), [p]);
  // Variation of parameters, checked: free response from the initial conditions + zero-start VoP response.
  const curves = useMemo(() => {
    const n = 700;
    const ts = Array.from({ length: n + 1 }, (_, i) => (T_END * i) / n);
    return {
      ts,
      y: ts.map(sol.y),
      cf: ts.map(sol.cf.y),
      pi: ts.map(sol.pi.y),
      vop: vop ? ts.filter((_, i) => i % 7 === 0).map((t) => [t, free.y(t) + vop(t)] as const) : null,
    };
  }, [sol, vop, free]);
  const cfKind = sol.cf.kind;
  const wd = p.zeta < 1 ? p.wn * Math.sqrt(1 - p.zeta * p.zeta) : 0;
  const ampRatio = (w: number) => p.F0 / Math.hypot(p.wn * p.wn - w * w, 2 * p.zeta * p.wn * w);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef({ curves, showCf, showPi, p, ampRatio, sol });
  st.current = { curves, showCf, showPi, p, ampRatio, sol };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    const s = st.current;
    ctx.clearRect(0, 0, cw, ch);
    const { ts, y, cf, pi } = s.curves;
    const lim = Math.max(1, ...y.map(Math.abs).filter(Number.isFinite)) * 1.1;
    const fr = frame({ x: 44, y: 16, w: cw - 60, h: ch - 46, x0: 0, x1: T_END, y0: -lim, y1: lim });
    drawAxes(ctx, fr, { xLabel: "t", yLabel: "y(t)" });
    const draw = (vals: number[], col: string, w: number, dash: number[] = []) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(fr.x, fr.y, fr.w, fr.h);
      ctx.clip();
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.setLineDash(dash);
      ctx.beginPath();
      vals.forEach((v, i) => (i ? ctx.lineTo(fr.X(ts[i]), fr.Y(v)) : ctx.moveTo(fr.X(ts[i]), fr.Y(v))));
      ctx.stroke();
      ctx.restore();
    };
    if (s.showCf) draw(cf, C.violet, 2, [6, 4]);
    if (s.showPi && s.p.F0 !== 0) draw(pi, C.green, 2, [3, 3]);
    draw(y, "#fff", 2.6);
    if (s.curves.vop) {
      ctx.save();
      ctx.fillStyle = C.amber;
      for (const [t, v] of s.curves.vop) {
        ctx.beginPath();
        ctx.arc(fr.X(t), fr.Y(v), 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // A cursor sweeping along t while playing
    const tc = playing ? (time * 3) % T_END : T_END;
    if (playing) {
      const i = Math.min(ts.length - 1, Math.round((tc / T_END) * (ts.length - 1)));
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.moveTo(fr.X(tc), fr.y);
      ctx.lineTo(fr.X(tc), fr.y + fr.h);
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(fr.X(tc), fr.Y(y[i]), 5, 0, Math.PI * 2);
      ctx.fillStyle = C.red;
      ctx.fill();
    }
    // Inset: amplitude of the PI against forcing frequency
    if (s.p.F0 !== 0 && cw > 420) {
      const iw = Math.min(190, cw * 0.32);
      const ih = 92;
      const ix = fr.x + fr.w - iw - 6;
      const iy = fr.y + 6;
      ctx.fillStyle = "rgba(28,24,25,0.92)";
      ctx.fillRect(ix - 6, iy - 4, iw + 12, ih + 26);
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.strokeRect(ix - 6, iy - 4, iw + 12, ih + 26);
      panelTitle(ctx, ix, iy, "PI AMPLITUDE vs ω");
      const wMax = s.p.wn * 2.5;
      const aMax = Math.min(12, Math.max(s.p.F0 / (s.p.wn * s.p.wn), ...Array.from({ length: 80 }, (_, k) => s.ampRatio((wMax * (k + 0.5)) / 80)).filter(Number.isFinite)) * 1.15);
      const X = (w: number) => ix + (w / wMax) * iw;
      const Y = (v: number) => iy + ih + 14 - (Math.min(v, aMax) / aMax) * (ih - 4);
      ctx.strokeStyle = C.green;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let k = 0; k <= 120; k++) {
        const w = (wMax * k) / 120;
        const v = s.ampRatio(w);
        if (k) ctx.lineTo(X(w), Y(Number.isFinite(v) ? v : aMax));
        else ctx.moveTo(X(w), Y(v));
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(X(s.p.wn), iy + 14);
      ctx.lineTo(X(s.p.wn), iy + ih + 14);
      ctx.stroke();
      ctx.setLineDash([]);
      const A = s.ampRatio(s.p.w);
      ctx.beginPath();
      ctx.arc(X(s.p.w), Y(Number.isFinite(A) ? A : aMax), 4, 0, Math.PI * 2);
      ctx.fillStyle = C.amber;
      ctx.fill();
    }
    if (s.sol.pi.resonant) label(ctx, fr.x + 8, fr.y + 12, "Pure resonance: y_p = (F₀/2ωₙ) t sin ωₙt grows forever", C.red);
  });

  function set<K extends keyof Forced>(k: K, v: number) {
    setP({ ...p, [k]: v });
    setPreset("");
  }
  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setP(q.p);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
    if (typeof d.wn === "number") {
      setP({ zeta: d.zeta ?? p.zeta, wn: d.wn, w: d.w ?? p.w, F0: d.F0 ?? p.F0, y0: d.y0 ?? p.y0, v0: d.v0 ?? p.v0 });
      setPreset("");
    }
  });

  const A = sol.pi.A;
  const story = sol.pi.resonant
    ? { title: "Pure resonance", body: "ζ = 0 and ω = ωₙ: the forcing is a solution of the homogeneous equation, so the PI picks up a factor t and the amplitude grows linearly - no steady state.", hot: true }
    : p.F0 === 0
      ? { title: cfKind === "critical" ? "Critically damped" : cfKind === "over" ? "Overdamped" : cfKind === "undamped" ? "Undamped free oscillation" : "Underdamped free oscillation", body: `No forcing, so y is the CF alone: roots ${sol.cf.roots}. ${cfKind === "critical" ? "The fastest return without overshoot." : cfKind === "over" ? "Two real decaying exponentials - slower than critical." : "It oscillates at ω_d = ωₙ√(1 − ζ²)."}` }
      : p.zeta === 0
        ? { title: "Undamped: CF never dies", body: `With ζ = 0 the CF oscillates forever at ωₙ = ${fmt(p.wn, 2)} beside the PI at ω = ${fmt(p.w, 2)}. Close frequencies make beats at |ωₙ − ω| = ${fmt(Math.abs(p.wn - p.w), 2)}.`, hot: true }
        : { title: A > 2 * (p.F0 / (p.wn * p.wn)) ? "Near resonance" : "Transient, then steady state", body: `The CF decays as e^(−${fmt(p.zeta * p.wn, 3)}t). What remains is the PI: amplitude ${fmt(A, 3)}, lagging the force by ${fmt((sol.pi.phi * 180) / Math.PI, 1)}°.` };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      playing={playing}
      onTogglePlay={() => setPlaying(!playing)}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} label={`Solution of y″ + ${fmt(2 * p.zeta * p.wn, 2)}y′ + ${fmt(p.wn * p.wn, 2)}y = ${p.F0} cos ${p.w}t.`} />}
      legend={
        <>
          <Legend swatch="border-t-2 border-white" label="Total y = CF + PI" />
          <Legend swatch="border-t-2 border-dashed border-[#C4B5FD]" label="CF (transient)" />
          <Legend swatch="border-t-2 border-dashed border-[#6EE7B7]" label="PI (steady state)" />
          {showVop && <Legend swatch="border-t-4 border-dotted border-[#FCD34D]" label="Free response + VoP" />}
        </>
      }
      controls={
        <>
          <p className="font-mono text-[12px] text-white/80">y″ + 2ζωₙy′ + ωₙ²y = F₀ cos ωt</p>
          <LabSlider label="Damping ζ" value={p.zeta} min={0} max={2.5} step={0.01} display={fmt(p.zeta, 2)} onChange={(v) => set("zeta", v)} />
          <LabSlider label="Natural frequency ωₙ" value={p.wn} min={0.2} max={4} step={0.05} display={fmt(p.wn, 2)} onChange={(v) => set("wn", v)} />
          <LabSlider label="Forcing frequency ω" value={p.w} min={0.2} max={6} step={0.05} display={fmt(p.w, 2)} onChange={(v) => set("w", v)} />
          <LabSlider label="Force F₀" value={p.F0} min={0} max={3} step={0.1} display={fmt(p.F0, 1)} onChange={(v) => set("F0", v)} />
          <div className="grid grid-cols-2 gap-3">
            <LabSlider label="y(0)" value={p.y0} min={-4} max={4} step={0.1} display={fmt(p.y0, 1)} onChange={(v) => set("y0", v)} />
            <LabSlider label="y′(0)" value={p.v0} min={-5} max={5} step={0.1} display={fmt(p.v0, 1)} onChange={(v) => set("v0", v)} />
          </div>
          <div className="flex flex-wrap gap-4">
            <LabToggle label="CF" checked={showCf} onChange={setShowCf} />
            <LabToggle label="PI" checked={showPi} onChange={setShowPi} />
            <LabToggle label="Variation of parameters" checked={showVop} onChange={setShowVop} />
          </div>
        </>
      }
      story={story}
      stats={[
        { k: "CF roots", v: sol.cf.roots, small: true },
        { k: "PI amplitude", v: sol.pi.resonant ? "grows ∝ t" : fmt(A, 3), tone: "amber" },
        { k: "Phase lag", v: sol.pi.resonant ? "90°" : `${fmt((sol.pi.phi * 180) / Math.PI, 1)}°` },
        { k: "Wronskian W(0)", v: fmt(free.W0, 3), sub: `W(t) = W(0)e^(−${fmt(2 * p.zeta * p.wn, 2)}t)` },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>
            r² + {fmt(2 * p.zeta * p.wn, 3)}r + {fmt(p.wn * p.wn, 3)} = 0 → r = <b>{sol.cf.roots}</b>
          </p>
          <p>CF basis: {sol.cf.basis}{p.zeta < 1 && p.zeta > 0 ? `, ω_d = ${fmt(wd, 3)}` : ""}</p>
          <p>
            PI = {sol.pi.resonant ? `(${fmt(p.F0, 2)}/${fmt(2 * p.wn, 2)}) t sin ${fmt(p.wn, 2)}t` : `${fmt(A, 4)} cos(${fmt(p.w, 2)}t − ${fmt(sol.pi.phi, 3)})`}
          </p>
          <p className="mt-2 text-white/50">A = F₀ / √((ωₙ² − ω²)² + (2ζωₙω)²), tan φ = 2ζωₙω / (ωₙ² − ω²)</p>
          <p className="text-white/50">VoP: y_p = −y₁∫(y₂g/W)dt + y₂∫(y₁g/W)dt = ∫₀ᵗ h(t − τ) g(τ) dτ with h the free response from y = 0, y′ = 1</p>
          {showVop && <p>Free response from (y(0), y′(0)) + VoP zero-start = total: dots lie on the white curve ✓</p>}
        </>
      }
    />
  );
}
