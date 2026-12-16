"use client";

import { useRef, useState } from "react";
import { END_CONDITIONS, ISMB250, column, modeShape, type EndCondition } from "@/lib/lab/structures";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, LabToggle, useLabAnimation } from "../LabKit";
import { useTabLoad } from "../maths/ChapterLab";
import { Select } from "../maths/ui";
import { fmt } from "../maths/plane";
import { Scene, type RGB } from "./scene3d";
import { useOrbit } from "./useOrbit";

/**
 * Euler buckling of an ISMB 250 steel column (E = 200 GPa, fy = 250 MPa).
 * Pcr = π²EI/Le² about each axis, the smaller governs; a mid-height brace
 * stops weak-axis sway and halves that length. Short columns yield (P = A·fy)
 * before they buckle. Below failure the sway is the initial crookedness
 * (L/1000) amplified by 1/(1 − P/Pcr).
 */

const PRESETS: { key: string; label: string; end: EndCondition; L: number; P: number; braced: boolean }[] = [
  { key: "pp", label: "Pinned - pinned", end: "pinPin", L: 4.5, P: 250, braced: false },
  { key: "ppB", label: "Buckled (P > Pcr)", end: "pinPin", L: 4.5, P: 340, braced: false },
  { key: "ff", label: "Fixed - fixed: Le = L/2", end: "fixFix", L: 6, P: 500, braced: false },
  { key: "fp", label: "Fixed - pinned: Le = 0.7L", end: "fixPin", L: 6, P: 300, braced: false },
  { key: "flag", label: "Flagpole: Le = 2L", end: "fixFree", L: 4.5, P: 90, braced: false },
  { key: "brace", label: "Braced at mid-height", end: "pinPin", L: 6, P: 600, braced: true },
  { key: "short", label: "Short column: it yields", end: "fixFix", L: 3, P: 1250, braced: false },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Slender columns fail sideways",
    body: "A slender column doesn't crush - it bows out sideways. Euler's load Pcr = π²EI/Le² is where the straight shape stops being stable. Push P past it and the sway runs away.",
    preset: "ppB",
  },
  {
    stage: "Basics",
    title: "It buckles about the weak axis",
    body: "An I-section is far stiffer about its strong axis (Ixx = 51.3 × 10⁶ mm⁴) than its weak axis (Iyy = 3.34 × 10⁶ mm⁴). With nothing stopping it, it buckles about the weak axis - use I_min.",
    preset: "pp",
  },
  {
    stage: "Core",
    title: "End conditions set the effective length",
    body: "Le is the distance between points of zero moment (inflection points, marked amber). Fixed-fixed: Le = 0.5L, four times the pinned load. Fixed-pinned: 0.7L. Fixed-free flagpole: 2L, a quarter of it.",
    preset: "ff",
  },
  {
    stage: "Core",
    title: "The flagpole is the weakest",
    body: "Fixed at the base and free at the top, the column bends like half of a pinned column twice as long: Le = 2L. The same steel carries only ¼ of the pinned-pinned load.",
    preset: "flag",
  },
  {
    stage: "Advanced",
    title: "Brace the weak axis",
    body: "A strut at mid-height stops weak-axis sway there, halving that buckling length (×4 the load). Now the strong axis or yielding may govern - the column takes the smallest of the three.",
    preset: "brace",
  },
  {
    stage: "Advanced",
    title: "Short and stocky: yielding, not buckling",
    body: "Euler's formula only applies to slender columns. If Pcr > A·fy (here 4755 × 250 = 1189 kN) the steel squashes first. The slenderness ratio λ = Le/r tells you which regime you're in.",
    preset: "short",
  },
];

const ENDS = Object.entries(END_CONDITIONS).map(([k, v]) => [k, `${v.label} (Le = ${v.k}L)`]) as [EndCondition, string][];

export default function ColumnSim({ tab }: { tab: number }) {
  const [end, setEnd] = useState<EndCondition>("pinPin");
  const [L, setL] = useState(4.5);
  const [P, setP] = useState(250);
  const [braced, setBraced] = useState(false);
  const [preset, setPreset] = useState("pp");
  const r = column(L, end, braced);
  const ratio = P / r.Pfail;

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const orbit = useOrbit({ yaw: -0.65, pitch: 0.2, dist: 40, target: [0, 0, 0] });
  const st = useRef({ end, L, P, braced, r });
  st.current = { end, L, P, braced, r };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    const s = st.current;
    const c = s.r;
    ctx.clearRect(0, 0, cw, ch);
    const sc = new Scene(cw, ch, orbit.cam.current, 26);
    const H = 16; // drawn height (world units), whatever the real length
    const y0 = -H / 2;
    sc.floor(y0 - 0.6, 10, 2);
    const buckled = c.failsBy === "buckling" && s.P >= c.Pcr;
    const yielded = c.failsBy === "yielding" && s.P >= c.Py;
    // Sway amplitude in mm: crookedness L/1000 amplified by 1/(1 − P/Pcr); capped once it buckles.
    const e0 = (s.L * 1000) / 1000;
    const swayMM = buckled ? 260 + 25 * Math.sin(time * 2) : Math.min(260, e0 / Math.max(0.02, 1 - s.P / c.Pcr));
    const sway = (swayMM / 260) * 3.2;
    const weakSway = c.governs === "weak"; // which axis it bows about
    const useBraced = s.braced && weakSway;
    const segs = 20;
    const steel: RGB = yielded ? [227, 70, 60] : buckled ? [240, 140, 70] : [140, 160, 185];
    const flange = 2.4;
    const depthH = 2.4;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const tm = (t0 + t1) / 2;
      const w = modeShape(s.end, tm, useBraced) * sway;
      const dx = weakSway ? w : 0; // weak-axis buckling: sideways in x (flanges sway)
      const dz = weakSway ? 0 : w;
      const yc = y0 + tm * H;
      const hh = H / segs;
      // flanges (normal to z) and web
      sc.box([dx, yc, dz - depthH / 2], [flange, hh * 1.01, 0.25], steel);
      sc.box([dx, yc, dz + depthH / 2], [flange, hh * 1.01, 0.25], steel);
      sc.box([dx, yc, dz], [0.18, hh * 1.01, depthH], steel);
    }
    // Inflection points
    for (const it of END_CONDITIONS[s.end].inflections) {
      if (useBraced) break;
      const w = modeShape(s.end, it, false) * sway;
      sc.label([weakSway ? w + 2.6 : 2.6, y0 + it * H, weakSway ? 0 : w], "inflection (M = 0)", "#FCD34D");
      sc.box([weakSway ? w : 0, y0 + it * H, weakSway ? 0 : w], [0.6, 0.6, 0.6], [252, 211, 77]);
    }
    // End hardware
    const fixedBase = s.end !== "pinPin";
    sc.box([0, y0 - 0.25, 0], fixedBase ? [5, 0.5, 5] : [2.4, 0.5, 2.4], [110, 116, 128]);
    if (!fixedBase) sc.tube([-1.4, y0 + 0.1, 0], [1.4, y0 + 0.1, 0], 0.3, [252, 211, 77]);
    const topW = modeShape(s.end, 1, useBraced) * sway;
    const topX = weakSway ? topW : 0;
    const topZ = weakSway ? 0 : topW;
    if (s.end === "fixFix") sc.box([topX, y0 + H + 0.25, topZ], [5, 0.5, 5], [110, 116, 128]);
    else if (s.end !== "fixFree") sc.tube([topX - 1.4, y0 + H + 0.1, topZ], [topX + 1.4, y0 + H + 0.1, topZ], 0.3, [252, 211, 77]);
    // Load arrow
    sc.tube([topX, y0 + H + 4, topZ], [topX, y0 + H + 0.8, topZ], 0.25, [227, 30, 36], 1, 8, 0.25);
    sc.tube([topX, y0 + H + 0.8, topZ], [topX, y0 + H + 0.3, topZ], 0.6, [227, 30, 36], 1, 8, 0.02);
    sc.label([topX, y0 + H + 4.8, topZ], `P = ${fmt(s.P, 0)} kN`, "#FCD34D");
    if (s.braced) {
      const yb = y0 + H / 2;
      sc.tube([0, yb, 0], [weakSway ? -7 : 0, yb, weakSway ? 0 : -7], 0.18, [124, 196, 255]);
      sc.box([weakSway ? -7 : 0, yb, weakSway ? 0 : -7], [0.8, 0.8, 0.8], [124, 196, 255]);
      sc.label([weakSway ? -7 : 0, yb + 1.2, weakSway ? 0 : -7], "brace", "#7CC4FF");
    }
    sc.render(ctx);
    ctx.font = "700 11px ui-monospace, monospace";
    ctx.fillStyle = yielded ? "#FF6B6F" : buckled ? "#FF6B6F" : "#6EE7B7";
    ctx.fillText(yielded ? "YIELDED: P ≥ A·fy (squash load)" : buckled ? `BUCKLED about the ${weakSway ? "weak" : "strong"} axis` : `Stable - sway ${fmt(swayMM, 1)} mm`, 12, 18);
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.fillText(`Drawn height ≠ scale · real L = ${fmt(s.L, 1)} m · drag to turn`, 12, ch - 12);
  });

  function applyPreset(k: string) {
    const q = PRESETS.find((x) => x.key === k);
    if (!q) return;
    setEnd(q.end);
    setL(q.L);
    setP(q.P);
    setBraced(q.braced);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });
  const free = () => setPreset("");

  const story =
    r.failsBy === "yielding"
      ? { title: "Too stocky to buckle", body: `Pcr = ${fmt(r.Pcr, 0)} kN is above the squash load A·fy = ${fmt(r.Py, 0)} kN, so the steel yields first (λ = ${fmt(r.lambdaWeak, 0)}). ${P >= r.Py ? "At this load it has yielded." : `It can carry up to ${fmt(r.Py, 0)} kN.`}`, hot: P >= r.Py }
      : P >= r.Pcr
        ? { title: "Buckled", body: `P = ${fmt(P, 0)} kN ≥ Pcr = ${fmt(r.Pcr, 0)} kN about the ${r.governs} axis. Le = ${fmt(r.governs === "weak" ? r.LeWeak : r.Le, 2)} m, λ = ${fmt(r.governs === "weak" ? r.lambdaWeak : r.lambdaStrong, 0)}.`, hot: true }
        : { title: "Stable", body: `P/Pcr = ${fmt(P / r.Pcr, 2)}. The initial crookedness is amplified by 1/(1 − P/Pcr) = ${fmt(1 / (1 - P / r.Pcr), 2)} - the closer to Pcr, the faster the sway grows.` };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          className="h-[520px] sm:h-[460px] lg:h-auto lg:min-h-[480px] lg:flex-1"
          label={`ISMB 250 column, ${END_CONDITIONS[end].label}, L = ${L} m, P = ${P} kN.`}
          onPointerDown={orbit.onDown}
          onPointerMove={orbit.onMove}
          onPointerUp={orbit.onUp}
          cursor="grab"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-4 border-[#8CA0B9]" label="Steel ISMB 250" />
          <Legend swatch="border-t-4 border-[#FCD34D]" label="Pins / inflection points" />
          <Legend swatch="border-t-4 border-[#7CC4FF]" label="Brace" />
        </>
      }
      controls={
        <>
          <Select label="End conditions" value={end} options={ENDS} onChange={(v) => { setEnd(v as EndCondition); free(); }} />
          <LabSlider label="Length L" value={L} min={1.5} max={9} step={0.1} display={`${fmt(L, 1)} m`} onChange={(v) => { setL(v); free(); }} />
          <LabSlider label="Axial load P" value={P} min={0} max={1500} step={5} display={`${P} kN`} onChange={(v) => { setP(v); free(); }} />
          <LabToggle label="Brace the weak axis at mid-height" checked={braced} onChange={(v) => { setBraced(v); free(); }} />
          <p className="text-[11px] leading-relaxed text-white/45">ISMB 250: A = 4755 mm², Ixx = 51.3 × 10⁶, Iyy = 3.34 × 10⁶ mm⁴, E = 200 GPa, fy = 250 MPa.</p>
        </>
      }
      story={story}
      stats={[
        { k: "Effective length", v: `${fmt(r.Le, 2)} m`, sub: braced ? `weak axis ${fmt(r.LeWeak, 2)} m` : `k = ${r.k}` },
        { k: "Pcr (governing)", v: `${fmt(r.Pcr, 0)} kN`, sub: `${r.governs} axis`, tone: "amber" },
        { k: "Squash A·fy", v: `${fmt(r.Py, 0)} kN` },
        { k: "P / capacity", v: `${fmt(ratio, 2)}×`, tone: ratio >= 1 ? "red" : undefined, sub: r.failsBy === "buckling" ? "buckling governs" : "yielding governs" },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>Pcr = π²EI/Le², Le = kL = {r.k} × {fmt(L, 2)} = {fmt(r.Le, 2)} m</p>
          <p>
            Weak axis: π²·2×10⁵·3.34×10⁶ / ({fmt(r.LeWeak * 1000, 0)})² = <b>{fmt(r.PcrWeak, 1)} kN</b>
          </p>
          <p>
            Strong axis: π²·2×10⁵·51.3×10⁶ / ({fmt(r.Le * 1000, 0)})² = <b>{fmt(r.PcrStrong, 1)} kN</b>
          </p>
          <p>Squash load A·fy = {ISMB250.A} × {ISMB250.fy} = {fmt(r.Py, 0)} kN · λ = Le/r_min = {fmt(r.lambdaWeak, 1)}</p>
          <p className="mt-2 text-white/50">k: pinned-pinned 1 · fixed-fixed 0.5 · fixed-pinned 0.7 · fixed-free 2</p>
        </>
      }
    />
  );
}
