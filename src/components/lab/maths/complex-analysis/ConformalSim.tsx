"use client";

import { useRef, useState } from "react";
import { MAPS, fmtC, partials, type Cx } from "@/lib/lab/maths/complex";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, drawPlaneGrid, fmt, label, plane, pointerXY, type Plane } from "../plane";
import { panelTitle } from "../../plot";
import { Select } from "../ui";

/**
 * Analytic functions and the Cauchy-Riemann equations: a small square grid
 * around z₀ (drag it) and its image under w = f(z). Where f is analytic and
 * f′(z₀) ≠ 0 the image grid stays square at small scale - angles kept
 * (conformal), scaled by |f′| and turned by arg f′. The CR equations are
 * checked at z₀ from the partial derivatives of u and v.
 */

const PRESETS: { key: string; label: string; map: string; z: Cx; size: number }[] = [
  { key: "sq", label: "z²: angles kept", map: "sq", z: [1, 0.6], size: 0.35 },
  { key: "sq0", label: "z² at 0: angles doubled", map: "sq", z: [0, 0], size: 0.6 },
  { key: "exp", label: "eᶻ: lines → circles & rays", map: "exp", z: [0, 0.8], size: 0.8 },
  { key: "inv", label: "1/z", map: "inv", z: [0.8, 0.5], size: 0.35 },
  { key: "conj", label: "z̄: not analytic", map: "conj", z: [0.8, 0.5], size: 0.5 },
  { key: "mod", label: "|z|²: CR only at 0", map: "mod2", z: [0, 0], size: 0.5 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "A function moves the whole plane",
    body: "w = f(z) sends each point z = x + iy to w = u + iv. The left panel is a small grid around z₀ (drag it); the right panel is where that grid lands.",
    preset: "sq",
  },
  {
    stage: "Basics",
    title: "Cauchy-Riemann: uₓ = vᵧ, uᵧ = −vₓ",
    body: "f is differentiable at z₀ only if these two equations hold there (with continuous partials). For z² = (x² − y²) + i(2xy): uₓ = 2x = vᵧ and uᵧ = −2y = −vₓ - true everywhere, so z² is analytic.",
    preset: "sq",
  },
  {
    stage: "Core",
    title: "Analytic means conformal",
    body: "Where f is analytic and f′ ≠ 0, small squares map to small squares: angles are kept, the size scales by |f′| and the grid turns by arg f′. The angle readout stays at 90°.",
    preset: "inv",
  },
  {
    stage: "Core",
    title: "…except where f′ = 0",
    body: "At z = 0, (z²)′ = 0 and angles are doubled: the grid lines at 90° meet at 180° in the image. Conformality needs f′(z₀) ≠ 0.",
    preset: "sq0",
  },
  {
    stage: "Advanced",
    title: "z̄ fails Cauchy-Riemann everywhere",
    body: "u = x, v = −y: uₓ = 1 but vᵧ = −1. The image is a mirror copy - angles flip sign. z̄ is continuous everywhere but differentiable nowhere.",
    preset: "conj",
  },
  {
    stage: "Advanced",
    title: "Differentiable at one point is not analytic",
    body: "|z|² has u = x² + y², v = 0. CR needs 2x = 0 and 2y = 0, so they hold only at z = 0. f′(0) exists, but analytic means differentiable in a whole neighbourhood - so |z|² is analytic nowhere. A GATE favourite.",
    preset: "mod",
  },
];

export default function ConformalSim({ tab }: { tab: number }) {
  const [key, setKey] = useState("sq");
  const [z, setZ] = useState<Cx>([1, 0.6]);
  const [size, setSize] = useState(0.35);
  const [preset, setPreset] = useState("sq");
  const M = MAPS.find((m) => m.key === key)!;
  const w = M.f(z);
  const { ux, uy, vx, vy } = partials(M.f, z);
  const cr1 = Math.abs(ux - vy);
  const cr2 = Math.abs(uy + vx);
  const crHere = cr1 < 1e-5 && cr2 < 1e-5;
  const analytic = M.isAnalyticAt(z);
  // Angle between the images of the x- and y-directions (Jacobian columns).
  const ang = (() => {
    const n1 = Math.hypot(ux, vx);
    const n2 = Math.hypot(uy, vy);
    if (n1 < 1e-9 || n2 < 1e-9) return NaN;
    const cross = ux * vy - vx * uy;
    return (Math.atan2(cross, ux * uy + vx * vy) * 180) / Math.PI;
  })();
  const dfz = M.df && analytic ? M.df(z) : null;

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const zpl = useRef<Plane | null>(null);
  const dragging = useRef(false);
  const st = useRef({ M, z, size });
  st.current = { M, z, size };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    ctx.clearRect(0, 0, cw, ch);
    const side = cw >= 560;
    const bz = side ? { x: 0, y: 0, w: cw / 2, h: ch } : { x: 0, y: 0, w: cw, h: ch / 2 };
    const bw = side ? { x: cw / 2, y: 0, w: cw / 2, h: ch } : { x: 0, y: ch / 2, w: cw, h: ch / 2 };
    const Pz = plane(cw, ch, { span: 2.2, box: bz });
    zpl.current = Pz;
    const fz0 = s.M.f(s.z);
    const wc = Number.isFinite(fz0[0]) && Math.hypot(...fz0) < 6 ? fz0 : ([0, 0] as Cx);
    const Pw = plane(cw, ch, { span: 2.6, cx: wc[0] * 0.5, cy: wc[1] * 0.5, box: bw });
    drawPlaneGrid(ctx, Pz, { box: bz });
    drawPlaneGrid(ctx, Pw, { box: bw });
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    if (side) {
      ctx.beginPath();
      ctx.moveTo(cw / 2, 0);
      ctx.lineTo(cw / 2, ch);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, ch / 2);
      ctx.lineTo(cw, ch / 2);
      ctx.stroke();
    }
    panelTitle(ctx, bz.x + 10, bz.y + 8, "z-PLANE (drag the grid)");
    panelTitle(ctx, bw.x + 10, bw.y + 8, `w-PLANE  w = ${s.M.label}`);
    const lines = 7;
    const segs = 40;
    const clip = (b: typeof bz, fn: () => void) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      fn();
      ctx.restore();
    };
    for (let i = 0; i < lines; i++) {
      const fr = -1 + (2 * i) / (lines - 1);
      for (const dir of [0, 1] as const) {
        const col = dir ? C.blue : C.red;
        const pts: Cx[] = [];
        for (let k = 0; k <= segs; k++) {
          const t = -1 + (2 * k) / segs;
          pts.push(dir ? [s.z[0] + fr * s.size, s.z[1] + t * s.size] : [s.z[0] + t * s.size, s.z[1] + fr * s.size]);
        }
        clip(bz, () => {
          ctx.strokeStyle = col;
          ctx.lineWidth = i === (lines - 1) / 2 ? 2.4 : 1.2;
          ctx.beginPath();
          pts.forEach((p, k) => (k ? ctx.lineTo(Pz.X(p[0]), Pz.Y(p[1])) : ctx.moveTo(Pz.X(p[0]), Pz.Y(p[1]))));
          ctx.stroke();
        });
        clip(bw, () => {
          ctx.strokeStyle = col;
          ctx.lineWidth = i === (lines - 1) / 2 ? 2.4 : 1.2;
          ctx.beginPath();
          let on = false;
          for (const p of pts) {
            const q = s.M.f(p);
            if (!Number.isFinite(q[0]) || Math.hypot(...q) > 40) {
              on = false;
              continue;
            }
            if (on) ctx.lineTo(Pw.X(q[0]), Pw.Y(q[1]));
            else ctx.moveTo(Pw.X(q[0]), Pw.Y(q[1]));
            on = true;
          }
          ctx.stroke();
        });
      }
    }
    ctx.beginPath();
    ctx.arc(Pz.X(s.z[0]), Pz.Y(s.z[1]), 5, 0, Math.PI * 2);
    ctx.fillStyle = C.amber;
    ctx.fill();
    if (Number.isFinite(fz0[0])) {
      ctx.beginPath();
      ctx.arc(Pw.X(fz0[0]), Pw.Y(fz0[1]), 5, 0, Math.PI * 2);
      ctx.fillStyle = C.amber;
      ctx.fill();
    }
    label(ctx, Pz.X(s.z[0]) + 8, Pz.Y(s.z[1]) + 14, "z₀", C.amber);
  });

  function moveZ(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = zpl.current;
    if (!P) return;
    const { x, y } = pointerXY(e);
    const cw = e.currentTarget.getBoundingClientRect().width;
    const side = cw >= 560;
    const rect = e.currentTarget.getBoundingClientRect();
    if (side ? x > cw / 2 : y > rect.height / 2) return;
    setZ([Math.round(P.invX(x) * 20) / 20, Math.round(P.invY(y) * 20) / 20]);
    setPreset("");
  }
  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setKey(q.map);
    setZ(q.z);
    setSize(q.size);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const story = analytic
    ? dfz && Math.hypot(...dfz) < 1e-9
      ? { title: "Analytic, but f′(z₀) = 0", body: "Cauchy-Riemann holds, yet the derivative is zero here, so the map is not conformal at this point: angles get multiplied (doubled for z² at 0).", hot: true }
      : { title: "Analytic and conformal here", body: `CR holds and f′(z₀) = ${dfz ? fmtC(dfz, 3) : "-"}: the image of the little grid is scaled by |f′| = ${dfz ? fmt(Math.hypot(...dfz), 3) : "-"} and turned by ${dfz ? fmt((Math.atan2(dfz[1], dfz[0]) * 180) / Math.PI, 1) : "-"}°, with right angles kept.` }
    : crHere
      ? { title: "CR holds here - but f is not analytic", body: `At z₀ the Cauchy-Riemann equations are satisfied, so f is differentiable at this single point. It fails at every nearby point, so f is not analytic anywhere: ${M.analytic}.`, hot: true }
      : { title: "Not analytic", body: `uₓ − vᵧ = ${fmt(ux - vy, 3)}, uᵧ + vₓ = ${fmt(uy + vx, 3)}: the Cauchy-Riemann equations fail. ${M.label} is analytic ${M.analytic}.`, hot: true };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          className="h-[560px] sm:h-[440px] lg:h-auto lg:min-h-[460px] lg:flex-1"
          label={`A grid around z = ${fmtC(z)} and its image under ${M.label}.`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            moveZ(e);
          }}
          onPointerMove={(e) => dragging.current && moveZ(e)}
          onPointerUp={() => (dragging.current = false)}
          cursor="move"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-[#FF5A5F]" label="Horizontal lines (y = const)" />
          <Legend swatch="border-t-2 border-[#7CC4FF]" label="Vertical lines (x = const)" />
          <Legend swatch="border-t-4 border-[#FCD34D]" label="z₀ and f(z₀)" />
        </>
      }
      controls={
        <>
          <Select label="w = f(z)" value={key} options={MAPS.map((m) => [m.key, m.label])} onChange={(v) => { setKey(v); setPreset(""); }} />
          <LabSlider label="Grid size" value={size} min={0.1} max={1.2} step={0.05} display={fmt(size, 2)} onChange={(v) => { setSize(v); setPreset(""); }} />
          <p className="text-[12px] text-white/50">Drag in the z-plane to move the grid. Analytic: {M.analytic}.</p>
        </>
      }
      story={story}
      stats={[
        { k: "z₀ → w", v: `${fmtC(z, 2)} → ${Number.isFinite(w[0]) ? fmtC(w, 2) : "∞"}`, small: true },
        { k: "CR at z₀", v: crHere ? "Holds" : "Fails", tone: crHere ? undefined : "red" },
        { k: "Analytic?", v: analytic ? "Yes" : "No", tone: analytic ? "amber" : "red" },
        { k: "Angle between images", v: Number.isFinite(ang) ? `${fmt(Math.abs(ang), 1)}°` : "degenerate", sub: ang < 0 ? "orientation flipped" : undefined },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>
            uₓ = {fmt(ux, 3)}, vᵧ = {fmt(vy, 3)} → uₓ − vᵧ = <b>{fmt(ux - vy, 4)}</b>
          </p>
          <p>
            uᵧ = {fmt(uy, 3)}, vₓ = {fmt(vx, 3)} → uᵧ + vₓ = <b>{fmt(uy + vx, 4)}</b>
          </p>
          {dfz && <p>f′(z₀) = uₓ + i vₓ = <b>{fmtC(dfz, 4)}</b></p>}
          <p className="mt-2 text-white/50">Analytic in a region ⇒ u and v are harmonic: uₓₓ + uᵧᵧ = 0, vₓₓ + vᵧᵧ = 0</p>
          <p className="text-white/50">Given u, find v from dv = −uᵧ dx + uₓ dy (harmonic conjugate)</p>
          <p className="text-white/50">Polar form: uᵣ = (1/r)v_θ, vᵣ = −(1/r)u_θ</p>
        </>
      }
    />
  );
}
