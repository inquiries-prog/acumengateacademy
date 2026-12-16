"use client";

import { useRef, useState } from "react";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabToggle, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, arrow, drawPlaneGrid, fmt, grabRadius, handle, label, plane, pointerXY, type Plane } from "../plane";

/**
 * Vector spaces, span and basis in ℝ²: drag v₁, v₂ and a target w. The
 * span is shaded (the plane, a line, or just the origin), the basis grid
 * drawn, and w written as c₁v₁ + c₂v₂ by Cramer's rule when v₁, v₂ are a
 * basis.
 */

type V = { x: number; y: number };
type Key = "v1" | "v2" | "w";

const PRESETS: { key: string; label: string; v1: V; v2: V; w: V }[] = [
  { key: "std", label: "Standard basis", v1: { x: 1, y: 0 }, v2: { x: 0, y: 1 }, w: { x: 2, y: 3 } },
  { key: "skew", label: "A skewed basis", v1: { x: 2, y: 1 }, v2: { x: -1, y: 2 }, w: { x: 2, y: 3 } },
  { key: "dep", label: "Dependent (collinear)", v1: { x: 2, y: 1 }, v2: { x: -4, y: -2 }, w: { x: 2, y: 3 } },
  { key: "onLine", label: "Dependent, w on the line", v1: { x: 2, y: 1 }, v2: { x: -4, y: -2 }, w: { x: 3, y: 1.5 } },
  { key: "near", label: "Nearly dependent", v1: { x: 2, y: 1 }, v2: { x: 2.2, y: 1.2 }, w: { x: -1, y: 2 } },
  { key: "zero", label: "Includes the zero vector", v1: { x: 2, y: 1 }, v2: { x: 0, y: 0 }, w: { x: 2, y: 3 } },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Span: everything you can build",
    body: "The span of v₁, v₂ is every combination c₁v₁ + c₂v₂. With the standard basis that is the whole plane, and the coordinates of w are just its x and y.",
    preset: "std",
  },
  {
    stage: "Basics",
    title: "Any two independent vectors are a basis",
    body: "Tilt both vectors and the grid of combinations still covers the plane - just slanted. w is still reachable, with new coordinates c₁, c₂. Drag the vectors and watch c₁, c₂ change while w stays put.",
    preset: "skew",
  },
  {
    stage: "Core",
    title: "Dependence collapses the span",
    body: "If v₂ is a multiple of v₁, det[v₁ v₂] = 0 and the span is only a line. A w off that line can't be built at all - no c₁, c₂ exist.",
    preset: "dep",
  },
  {
    stage: "Core",
    title: "…and if w is on the line, the answer isn't unique",
    body: "Put w on the line and it can be built in infinitely many ways (any c₁ works with a matching c₂). That is exactly the 'no solution / infinitely many' split of Ax = b - the columns of A are v₁, v₂.",
    preset: "onLine",
  },
  {
    stage: "Advanced",
    title: "Nearly dependent: huge coordinates",
    body: "When det is tiny the vectors are almost parallel and the coordinates of w blow up - small changes in w swing c₁, c₂ wildly. That is an ill-conditioned basis.",
    preset: "near",
  },
  {
    stage: "Advanced",
    title: "The zero vector spoils any set",
    body: "Any set containing 0 is linearly dependent: 0·v₁ + 1·0 = 0 is a non-trivial combination. A GATE favourite in 'which of these sets is independent?'.",
    preset: "zero",
  },
];

const snap = (v: number) => Math.max(-6, Math.min(6, Math.round(v * 10) / 10));

export default function BasisSim({ tab }: { tab: number }) {
  const [v1, setV1] = useState<V>({ x: 2, y: 1 });
  const [v2, setV2] = useState<V>({ x: -1, y: 2 });
  const [w, setW] = useState<V>({ x: 2, y: 3 });
  const [grid, setGrid] = useState(true);
  const [decomp, setDecomp] = useState(true);
  const [preset, setPreset] = useState("skew");

  const det = v1.x * v2.y - v1.y * v2.x;
  const z1 = Math.hypot(v1.x, v1.y) < 1e-9;
  const z2 = Math.hypot(v2.x, v2.y) < 1e-9;
  const indep = Math.abs(det) > 1e-9;
  const dim = indep ? 2 : z1 && z2 ? 0 : 1;
  const c1 = indep ? (w.x * v2.y - w.y * v2.x) / det : NaN;
  const c2 = indep ? (v1.x * w.y - v1.y * w.x) / det : NaN;
  // When dependent: is w in the span (the line through the non-zero vector)?
  const ref = z1 ? v2 : v1;
  const onLine = !indep && dim === 1 && Math.abs(ref.x * w.y - ref.y * w.x) < 1e-6;
  const wZero = Math.hypot(w.x, w.y) < 1e-9;
  const reachable = indep || onLine || wZero;

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const drag = useRef<Key | null>(null);
  const st = useRef({ v1, v2, w, grid, decomp, c1, c2, indep, dim, onLine });
  st.current = { v1, v2, w, grid, decomp, c1, c2, indep, dim, onLine };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    const p = plane(cw, ch, { span: 5 });
    pl.current = p;
    ctx.clearRect(0, 0, cw, ch);
    // Span shading
    if (s.dim === 2) {
      ctx.fillStyle = "rgba(124,196,255,0.05)";
      ctx.fillRect(0, 0, cw, ch);
    }
    drawPlaneGrid(ctx, p);
    if (s.dim === 2 && s.grid) {
      ctx.save();
      ctx.strokeStyle = "rgba(124,196,255,0.2)";
      ctx.lineWidth = 1;
      const N = 14;
      for (let i = -N; i <= N; i++) {
        ctx.beginPath();
        ctx.moveTo(p.X(i * s.v1.x - N * s.v2.x), p.Y(i * s.v1.y - N * s.v2.y));
        ctx.lineTo(p.X(i * s.v1.x + N * s.v2.x), p.Y(i * s.v1.y + N * s.v2.y));
        ctx.moveTo(p.X(-N * s.v1.x + i * s.v2.x), p.Y(-N * s.v1.y + i * s.v2.y));
        ctx.lineTo(p.X(N * s.v1.x + i * s.v2.x), p.Y(N * s.v1.y + i * s.v2.y));
        ctx.stroke();
      }
      ctx.restore();
    } else if (s.dim === 1) {
      const r = Math.hypot(s.v1.x, s.v1.y) > 1e-9 ? s.v1 : s.v2;
      const n = Math.hypot(r.x, r.y);
      ctx.save();
      ctx.strokeStyle = "rgba(252,211,77,0.55)";
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(p.X((-30 * r.x) / n), p.Y((-30 * r.y) / n));
      ctx.lineTo(p.X((30 * r.x) / n), p.Y((30 * r.y) / n));
      ctx.stroke();
      ctx.restore();
    }
    if (s.indep && s.decomp) {
      const ax = s.c1 * s.v1.x;
      const ay = s.c1 * s.v1.y;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.X(ax), p.Y(ay));
      ctx.lineTo(p.X(s.w.x), p.Y(s.w.y));
      ctx.lineTo(p.X(s.c2 * s.v2.x), p.Y(s.c2 * s.v2.y));
      ctx.stroke();
      ctx.restore();
      arrow(ctx, p.X(0), p.Y(0), p.X(ax), p.Y(ay), "rgba(124,196,255,0.55)", 5, 12);
      arrow(ctx, p.X(ax), p.Y(ay), p.X(s.w.x), p.Y(s.w.y), "rgba(196,181,253,0.55)", 5, 12);
      label(ctx, p.X(ax / 2) + 6, p.Y(ay / 2) + 12, `${fmt(s.c1, 2)}·v₁`, C.blue);
    }
    arrow(ctx, p.X(0), p.Y(0), p.X(s.v1.x), p.Y(s.v1.y), C.blue, 3, 11);
    arrow(ctx, p.X(0), p.Y(0), p.X(s.v2.x), p.Y(s.v2.y), C.violet, 3, 11);
    arrow(ctx, p.X(0), p.Y(0), p.X(s.w.x), p.Y(s.w.y), C.amber, 3, 11);
    handle(ctx, p.X(s.v1.x), p.Y(s.v1.y), C.blue, "v₁");
    handle(ctx, p.X(s.v2.x), p.Y(s.v2.y), C.violet, "v₂");
    handle(ctx, p.X(s.w.x), p.Y(s.w.y), C.amber, "w");
  });

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const p = pl.current;
    if (!p) return;
    const { x, y } = pointerXY(e);
    let best: Key | null = null;
    let bd = grabRadius(e);
    for (const [k, v] of [["w", w], ["v2", v2], ["v1", v1]] as const) {
      const d = Math.hypot(x - p.X(v.x), y - p.Y(v.y));
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    if (best) {
      drag.current = best;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const p = pl.current;
    if (!drag.current || !p) return;
    const { x, y } = pointerXY(e);
    const v = { x: snap(p.invX(x)), y: snap(p.invY(y)) };
    if (drag.current === "v1") setV1(v);
    else if (drag.current === "v2") setV2(v);
    else setW(v);
    setPreset("");
  }

  function applyPreset(key: string) {
    const q = PRESETS.find((r) => r.key === key);
    if (!q) return;
    setV1(q.v1);
    setV2(q.v2);
    setW(q.w);
    setPreset(key);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const story = indep
    ? Math.abs(det) < 0.3
      ? { title: "Almost dependent", body: `det[v₁ v₂] = ${fmt(det, 3)} is tiny: the vectors are nearly parallel, so w needs large coordinates (${fmt(c1, 2)}, ${fmt(c2, 2)}) to be built.`, hot: true }
      : { title: "A basis of ℝ²", body: `det[v₁ v₂] = ${fmt(det, 2)} ≠ 0, so v₁ and v₂ are independent and span the plane. w = ${fmt(c1, 2)}·v₁ + ${fmt(c2, 2)}·v₂ - one way only.` }
    : dim === 0
      ? { title: "Both vectors are zero", body: "The span is just the origin: dimension 0. Only w = 0 can be built.", hot: true }
      : reachable
        ? { title: "Dependent - w is on the line", body: "det = 0, so the span is a line. w lies on it, so it can be built - in infinitely many ways.", hot: true }
        : { title: "Dependent - w is out of reach", body: "det = 0: v₁ and v₂ point along the same line, so their span is that line only. w is off it, so no c₁, c₂ exist.", hot: true };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={`Vectors v₁ = (${v1.x}, ${v1.y}), v₂ = (${v2.x}, ${v2.y}) and w = (${w.x}, ${w.y}).`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drag.current = null)}
          cursor="grab"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-[#7CC4FF]" label="v₁ (drag)" />
          <Legend swatch="border-t-2 border-[#C4B5FD]" label="v₂ (drag)" />
          <Legend swatch="border-t-2 border-[#FCD34D]" label="Target w (drag)" />
          <Legend swatch="border-t-2 border-dashed border-white/50" label="w = c₁v₁ + c₂v₂" />
        </>
      }
      controls={
        <>
          <p className="text-[13px] leading-relaxed text-white/70">
            Drag the tips of <b className="text-[#7CC4FF]">v₁</b>, <b className="text-[#C4B5FD]">v₂</b> and <b className="text-amber-300">w</b> on the
            plane. Coordinates snap to 0.1.
          </p>
          <div className="grid grid-cols-3 gap-2 font-mono text-[12px]">
            {[
              ["v₁", v1, "text-[#7CC4FF]"],
              ["v₂", v2, "text-[#C4B5FD]"],
              ["w", w, "text-amber-300"],
            ].map(([k, v, cls]) => (
              <div key={k as string} className="rounded-xl bg-white/[0.05] px-2 py-1.5 text-center ring-1 ring-white/10">
                <span className={`block font-bold ${cls}`}>{k as string}</span>({fmt((v as V).x, 1)}, {fmt((v as V).y, 1)})
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-4">
            <LabToggle label="Basis grid" checked={grid} onChange={setGrid} />
            <LabToggle label="Show c₁v₁ + c₂v₂" checked={decomp} onChange={setDecomp} />
          </div>
        </>
      }
      story={story}
      stats={[
        { k: "det [v₁ v₂]", v: fmt(det, 3), tone: indep ? undefined : "red" },
        { k: "Independent?", v: indep ? "Yes" : "No", tone: indep ? undefined : "red" },
        { k: "dim span", v: String(dim), sub: dim === 2 ? "the whole plane" : dim === 1 ? "a line" : "the origin" },
        { k: "w = c₁v₁ + c₂v₂", v: indep ? `${fmt(c1, 2)}, ${fmt(c2, 2)}` : reachable ? "∞ many" : "none", tone: indep ? "amber" : "red", small: true },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>
            det [v₁ v₂] = ({fmt(v1.x, 1)})({fmt(v2.y, 1)}) − ({fmt(v1.y, 1)})({fmt(v2.x, 1)}) = <b>{fmt(det, 3)}</b>
          </p>
          <p className="mt-2 text-white/50">Independent ⇔ c₁v₁ + c₂v₂ = 0 only for c₁ = c₂ = 0 ⇔ det ≠ 0</p>
          {indep ? (
            <>
              <p className="mt-2">c₁ = det[w v₂] / det = {fmt(w.x * v2.y - w.y * v2.x, 3)} / {fmt(det, 3)} = <b>{fmt(c1, 3)}</b></p>
              <p>c₂ = det[v₁ w] / det = {fmt(v1.x * w.y - v1.y * w.x, 3)} / {fmt(det, 3)} = <b>{fmt(c2, 3)}</b></p>
            </>
          ) : (
            <p className="mt-2">det = 0 → no unique coordinates; span is {dim === 0 ? "{0}" : "a line"}</p>
          )}
          <p className="mt-2 text-white/50">In ℝⁿ: n independent vectors form a basis; more than n are always dependent.</p>
        </>
      }
    />
  );
}
