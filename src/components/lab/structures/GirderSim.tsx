"use client";

import { useEffect, useRef, useState } from "react";
import { GIRDER, girder, type GirderMode } from "@/lib/lab/structures";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, LabToggle, useLabAnimation } from "../LabKit";
import { useTabLoad } from "../maths/ChapterLab";
import { Select } from "../maths/ui";
import { fmt } from "../maths/plane";
import { Scene, stressRGB } from "./scene3d";
import { useOrbit } from "./useOrbit";

/**
 * An RC bridge girder (IS 456 limit state, M25 / Fe415) with a truck - a
 * factored point load P - anywhere on the span. The 3-D girder is shaded by
 * the bending stress My/I (gross section); flexural cracks open wherever the
 * moment passes the cracking moment Mcr, shear cracks appear as V nears the
 * shear capacity, and the girder fails when M > Mu or V > capacity.
 */

const MODES: [GirderMode, string][] = [
  ["plain", "Plain concrete (no steel)"],
  ["rc", "RCC: 4 bars of 25 mm, no stirrups"],
  ["rcStirrups", "RCC + 8 mm stirrups @ 150 mm"],
];

const PRESETS: { key: string; label: string; mode: GirderMode; P: number; pos: number }[] = [
  { key: "elastic", label: "Light load: uncracked", mode: "rc", P: 40, pos: 0.5 },
  { key: "cracked", label: "Flexural cracks", mode: "rc", P: 140, pos: 0.5 },
  { key: "flexure", label: "Flexural failure (M > Mu)", mode: "rc", P: 205, pos: 0.5 },
  { key: "plain", label: "Plain concrete snaps", mode: "plain", P: 55, pos: 0.5 },
  { key: "shear", label: "Load near a support: shear", mode: "rc", P: 180, pos: 0.1 },
  { key: "stirrups", label: "Same load, with stirrups", mode: "rcStirrups", P: 180, pos: 0.1 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Bending: compression on top, tension below",
    body: "Under the truck the girder sags. Fibres above the neutral axis are squeezed (blue), fibres below stretched (red). For the uncracked section σ = M·y/I, the same size top and bottom. Drag the 3-D view to look underneath.",
    preset: "elastic",
  },
  {
    stage: "Basics",
    title: "Concrete cracks at fcr ≈ 0.7√fck",
    body: "Concrete's tensile strength is tiny: fcr = 0.7√25 = 3.5 MPa. Once M passes Mcr = fcr·I/y = 100 kNm, vertical flexural cracks open from the bottom where the moment is largest. The steel now carries the tension.",
    preset: "cracked",
  },
  {
    stage: "Core",
    title: "Without steel it snaps",
    body: "Plain concrete has nothing to carry tension once it cracks, so the first crack runs straight through: a sudden, brittle failure at only M = Mcr. That's why concrete beams are reinforced at the bottom.",
    preset: "plain",
  },
  {
    stage: "Core",
    title: "Flexural failure: M > Mu",
    body: "With 4 bars of 25 mm, xu = 0.87fy·Ast/(0.36fck·b) = 225 mm < xu,max = 0.48d = 312 mm: under-reinforced, so the steel yields first - a ductile failure with warning. Mu = 0.87fy·Ast(d − 0.42xu) ≈ 394 kNm.",
    preset: "flexure",
  },
  {
    stage: "Advanced",
    title: "Shear: diagonal cracks near the supports",
    body: "Move the truck close to a support and the shear V rises towards P. Shear causes diagonal tension at 45°. Without stirrups the capacity is just τc·b·d ≈ 137 kN (IS 456 Table 19), so the girder fails in shear - suddenly.",
    preset: "shear",
  },
  {
    stage: "Advanced",
    title: "Stirrups take the shear",
    body: "Vertical stirrups cross the diagonal cracks. Vs = 0.87fy·Asv·d/sv ≈ 157 kN adds to Vc, so the same truck is now safe. Shear failure is brittle; codes make sure flexure governs.",
    preset: "stirrups",
  },
];

const SCALE = 2; // world units per metre
const DEPTH = (GIRDER.D / 1000) * SCALE * 1.6; // drawn a little deeper than to scale, so the stress layers read
const WIDTH = (GIRDER.b / 1000) * SCALE * 1.6;

export default function GirderSim({ tab }: { tab: number }) {
  const [mode, setMode] = useState<GirderMode>("rc");
  const [P, setP] = useState(40);
  const [pos, setPos] = useState(0.5);
  const [xray, setXray] = useState(true);
  const [preset, setPreset] = useState("elastic");
  const r = girder(P, pos, mode);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const orbit = useOrbit({ yaw: -0.55, pitch: 0.32, dist: 40, target: [0, 0, 0] });
  const st = useRef({ mode, P, pos, xray, r });
  st.current = { mode, P, pos, xray, r };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    const s = st.current;
    // "Drive across": the truck runs from support to support while playing.
    const p = playing ? 0.05 + 0.9 * (0.5 - 0.5 * Math.cos(time * 0.5)) : s.pos;
    const g = playing ? girder(s.P, p, s.mode) : s.r;
    ctx.clearRect(0, 0, cw, ch);
    const sc = new Scene(cw, ch, orbit.cam.current, cw < 560 ? 19 : 14.5);
    const L = GIRDER.L * SCALE;
    const x0 = -L / 2;
    sc.floor(-DEPTH / 2 - 1.6, 14, 2);
    const failed = g.state === "snap" || g.state === "flexure" || g.state === "shear";
    const Mx = (x: number) => (x <= g.a ? (s.P * (GIRDER.L - g.a) * x) / GIRDER.L : (s.P * g.a * (GIRDER.L - x)) / GIRDER.L); // kNm at x (m)
    // Deflection (exaggerated) - shape of a point-load beam, scaled by P
    const amp = Math.min(1.4, (s.P / 220) * 0.9) * (failed ? 2.2 : 1);
    const defl = (x: number) => {
      const a = g.a;
      const b = GIRDER.L - a;
      const raw = x <= a ? (b * x * (GIRDER.L ** 2 - b * b - x * x)) / GIRDER.L : (a * (GIRDER.L - x) * (GIRDER.L ** 2 - a * a - (GIRDER.L - x) ** 2)) / GIRDER.L;
      return -amp * (raw / ((GIRDER.L ** 3) / 48 + 1e-9)) * 0.06;
    };
    const segs = 32;
    const layers = 4;
    const sigScale = 3 * g.fcr; // colour saturates at 3·fcr
    const I = (GIRDER.b * GIRDER.D ** 3) / 12;
    for (let i = 0; i < segs; i++) {
      const xa = (i / segs) * GIRDER.L;
      const xb = ((i + 1) / segs) * GIRDER.L;
      const xm = (xa + xb) / 2;
      let ofs = 0;
      if (g.state === "snap" && xm > g.a) ofs = -0.9; // the right part drops after the brittle snap
      for (let k = 0; k < layers; k++) {
        const yFrac = (k + 0.5) / layers - 0.5; // −0.5 bottom … +0.5 top
        const yMM = yFrac * GIRDER.D;
        const sig = (-Mx(xm) * 1e6 * yMM) / I; // + tension (bottom), − compression (top)
        const rgb = stressRGB(sig / sigScale);
        const cy = defl(xm) + ofs + yFrac * DEPTH;
        sc.box([x0 + xm * SCALE, cy, 0], [((xb - xa) * SCALE) * 1.001, DEPTH / layers, WIDTH], rgb, 1, "rgba(0,0,0,0.12)");
      }
    }
    // Reinforcement (x-ray): bottom bars and stirrups
    if (s.xray && s.mode !== "plain") {
      for (const z of [-WIDTH * 0.32, -WIDTH * 0.1, WIDTH * 0.1, WIDTH * 0.32]) {
        for (let i = 0; i < segs; i++) {
          const xa = (i / segs) * GIRDER.L;
          const xb = ((i + 1) / segs) * GIRDER.L;
          const yA = defl(xa) - DEPTH * 0.4;
          const yB = defl(xb) - DEPTH * 0.4;
          sc.line([x0 + xa * SCALE, yA, z], [x0 + xb * SCALE, yB, z], g.state === "flexure" ? "#FCD34D" : "#94A3B8", 2.2);
        }
      }
      if (s.mode === "rcStirrups") {
        for (let x = 0.1; x < GIRDER.L; x += 0.3) {
          const y = defl(x);
          const X = x0 + x * SCALE;
          const h = DEPTH * 0.42;
          const w2 = WIDTH * 0.42;
          sc.line([X, y - h, -w2], [X, y + h, -w2], "rgba(148,163,184,0.75)", 1.2);
          sc.line([X, y - h, w2], [X, y + h, w2], "rgba(148,163,184,0.75)", 1.2);
        }
      }
    }
    // Flexural cracks where M > Mcr
    if (g.cracked) {
      for (let x = 0.25; x < GIRDER.L; x += 0.3) {
        const m = Mx(x);
        if (m <= g.Mcr) continue;
        const frac = g.state === "snap" ? 1 : Math.min(0.75, 0.25 + 0.5 * (1 - g.Mcr / m));
        const y = defl(x) - DEPTH / 2;
        const X = x0 + x * SCALE;
        sc.line([X, y, WIDTH / 2 + 0.01], [X + 0.04, y + DEPTH * frac, WIDTH / 2 + 0.01], "#0b0f17", g.state === "snap" && Math.abs(x - g.a) < 0.3 ? 4 : 2);
      }
    }
    // Shear cracks near the support carrying the larger shear
    const shearUse = g.V / g.Vcap;
    if (s.mode !== "plain" && shearUse > 0.6) {
      const left = g.Vl >= g.Vr;
      const sev = Math.min(1, (shearUse - 0.6) / 0.4);
      for (let k = 0; k < 3; k++) {
        const xs = left ? 0.5 + k * 0.45 : GIRDER.L - 0.5 - k * 0.45;
        const X = x0 + xs * SCALE;
        const y = defl(xs) - DEPTH / 2;
        const dx = (left ? 1 : -1) * DEPTH * (0.4 + 0.5 * sev);
        sc.line([X, y, WIDTH / 2 + 0.01], [X + dx, y + DEPTH * (0.4 + 0.5 * sev), WIDTH / 2 + 0.01], g.state === "shear" ? "#FF5A5F" : "#0b0f17", g.state === "shear" ? 3.5 : 1.8);
      }
    }
    // Supports (pin left, roller right)
    for (const xs of [0, GIRDER.L]) {
      const X = x0 + xs * SCALE;
      sc.box([X, -DEPTH / 2 - 0.8, 0], [1.1, 1.6, WIDTH * 1.6], [120, 125, 135]);
    }
    // Truck
    const X = x0 + p * GIRDER.L * SCALE;
    const yTop = defl(p * GIRDER.L) + DEPTH / 2;
    sc.box([X, yTop + 0.75, 0], [2.4, 1.5, WIDTH * 0.95], [227, 30, 36]);
    sc.box([X + 1.6, yTop + 0.55, 0], [1.0, 1.1, WIDTH * 0.95], [200, 205, 215]);
    sc.label([X, yTop + 2.2, 0], `P = ${fmt(s.P, 0)} kN`, "#FCD34D");
    sc.render(ctx);
    const status =
      g.state === "snap" ? "BRITTLE SNAP: M > Mcr with no steel" : g.state === "flexure" ? "FLEXURAL FAILURE: M > Mu" : g.state === "shear" ? "SHEAR FAILURE: V > capacity" : g.state === "cracked" ? "Cracked, still safe" : "Uncracked (elastic)";
    ctx.font = "700 11px ui-monospace, monospace";
    ctx.fillStyle = failed ? "#FF6B6F" : g.state === "cracked" ? "#FCD34D" : "#6EE7B7";
    ctx.fillText(status, 12, 18);
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.fillText("Drag to turn the view", 12, ch - 12);
  });

  // Start still, so the picture matches the sliders; Play drives the truck across.
  useEffect(() => setPlaying(false), [setPlaying]);

  function applyPreset(k: string) {
    const q = PRESETS.find((x) => x.key === k);
    if (!q) return;
    setMode(q.mode);
    setP(q.P);
    setPos(q.pos);
    setPlaying(false);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const story =
    r.state === "uncracked"
      ? { title: "Uncracked", body: `M = ${fmt(r.M, 1)} kNm is below Mcr = ${fmt(r.Mcr, 1)} kNm, so the whole section works. Extreme fibre stress σ = My/I = ${fmt(r.sigma, 2)} MPa (< fcr = ${fmt(r.fcr, 2)} MPa).` }
      : r.state === "cracked"
        ? { title: "Cracked but safe", body: `M = ${fmt(r.M, 1)} kNm > Mcr, so the tension zone has cracked and the bars carry it. It's still below Mu = ${fmt(r.Mu, 1)} kNm, and V = ${fmt(r.V, 1)} kN is below the shear capacity ${fmt(r.Vcap, 1)} kN.` }
        : r.state === "snap"
          ? { title: "Plain concrete: brittle failure", body: `The first crack (M = ${fmt(r.M, 1)} kNm > Mcr = ${fmt(r.Mcr, 1)} kNm) has nothing to stop it. Plain concrete fails at the cracking moment, without warning.`, hot: true }
          : r.state === "flexure"
            ? { title: "Flexural failure", body: `M = ${fmt(r.M, 1)} kNm exceeds Mu = ${fmt(r.Mu, 1)} kNm. Under-reinforced (xu = ${fmt(r.xu, 0)} mm < xu,max = ${fmt(r.xuMax, 0)} mm), so the steel yields first: large deflection and wide cracks before collapse.`, hot: true }
            : { title: "Shear failure", body: `V = ${fmt(r.V, 1)} kN exceeds the capacity ${fmt(r.Vcap, 1)} kN${mode === "rc" ? " (concrete alone, τc·b·d)" : ""}. Diagonal tension cracks run at about 45° from the support - a sudden failure.`, hot: true };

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
          label={`RC girder with a ${P} kN load at ${fmt(pos * GIRDER.L, 1)} m.`}
          onPointerDown={orbit.onDown}
          onPointerMove={orbit.onMove}
          onPointerUp={orbit.onUp}
          cursor="grab"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-4 border-[#3278FF]" label="Compression" />
          <Legend swatch="border-t-4 border-[#FF5A5F]" label="Tension" />
          <Legend swatch="border-t-2 border-black" label="Cracks" />
          <Legend swatch="border-t-2 border-[#94A3B8]" label="Steel (x-ray)" />
        </>
      }
      controls={
        <>
          <Select label="Girder" value={mode} options={MODES} onChange={(v) => { setMode(v as GirderMode); setPreset(""); }} />
          <LabSlider label="Factored load P" value={P} min={0} max={320} step={5} display={`${P} kN`} onChange={(v) => { setP(v); setPreset(""); }} />
          <LabSlider label="Truck position" value={pos} min={0.05} max={0.95} step={0.01} display={`${fmt(pos * GIRDER.L, 2)} m`} hint="Press Play to drive it across." onChange={(v) => { setPos(v); setPlaying(false); setPreset(""); }} />
          <LabToggle label="X-ray: show the steel" checked={xray} onChange={setXray} />
          <p className="text-[11px] leading-relaxed text-white/45">
            8 m simply supported span · 350 × 700 mm · d = 650 mm · M25, Fe415 · loads are factored (limit state).
          </p>
        </>
      }
      story={story}
      stats={[
        { k: "Moment M", v: `${fmt(r.M, 1)} kNm`, sub: `Mcr ${fmt(r.Mcr, 0)} · Mu ${fmt(r.Mu, 0)}` },
        { k: "Shear V", v: `${fmt(r.V, 1)} kN`, sub: `capacity ${fmt(r.Vcap, 0)} kN` },
        { k: "σ = My/I (gross)", v: `${fmt(r.sigma, 2)} MPa`, sub: `fcr = ${fmt(r.fcr, 2)} MPa` },
        { k: "State", v: r.state === "uncracked" ? "Uncracked" : r.state === "cracked" ? "Cracked" : "FAILED", tone: r.state === "cracked" ? "amber" : r.state === "uncracked" ? undefined : "red" },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>M = P·a·b/L = {fmt(P, 0)}·{fmt(r.a, 2)}·{fmt(GIRDER.L - r.a, 2)}/8 = <b>{fmt(r.M, 1)} kNm</b> · V = <b>{fmt(r.V, 1)} kN</b></p>
          <p>Mcr = fcr·I/y = 0.7√25 × (350·700³/12) / 350 = <b>{fmt(r.Mcr, 1)} kNm</b></p>
          <p>xu = 0.87fy·Ast/(0.36fck·b) = {fmt(r.xu, 1)} mm (xu,max = 0.48d = {fmt(r.xuMax, 0)} mm → under-reinforced)</p>
          <p>Mu = 0.87fy·Ast(d − 0.42xu) = <b>{fmt(r.Mu, 1)} kNm</b></p>
          <p>pt = {fmt(r.pt, 3)}% → τc = {fmt(r.tc, 3)} MPa · τv = V/bd = {fmt(r.tv, 3)} MPa</p>
          <p>Vc = τc·b·d = {fmt(r.Vc, 1)} kN{mode === "rcStirrups" ? ` · Vs = 0.87fy·Asv·d/sv = ${fmt(r.Vs, 1)} kN` : ""}</p>
        </>
      }
    />
  );
}
