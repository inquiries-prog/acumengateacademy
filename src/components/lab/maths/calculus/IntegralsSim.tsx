"use client";

import { useRef, useState } from "react";
import { simpson } from "@/lib/lab/maths/calculus";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { Select } from "../ui";
import { C, arrow, drawPlaneGrid, fmt, handle, label, plane, pointerXY, type Plane } from "../plane";

/**
 * Line and double integrals.
 *  - Line integral ∫ F·dr from A to B along a path you bend by dragging its
 *    control point. For a conservative field (F = ∇φ) the work is φ(B) −
 *    φ(A) whatever the path; for the others it changes as the path bends.
 *    "Close the loop" adds the straight return leg, giving ∮ F·dr.
 *  - Double integral ∬_R f dA over three GATE-style regions, sliced into
 *    vertical strips (dy dx), horizontal strips (dx dy) or, for the disk,
 *    polar wedges - same value every way, with the limits written out.
 */

type Field = "grad" | "rot" | "mixed";
const FIELDS: Record<Field, { label: string; F: (x: number, y: number) => [number, number]; phi?: (x: number, y: number) => number; curl: string }> = {
  grad: { label: "F = (2xy, x²) = ∇(x²y)", F: (x, y) => [2 * x * y, x * x], phi: (x, y) => x * x * y, curl: "0 (conservative)" },
  rot: { label: "F = (−y, x)", F: (x, y) => [-y, x], curl: "2" },
  mixed: { label: "F = (y², x)", F: (x, y) => [y * y, x], curl: "1 − 2y" },
};
const A: [number, number] = [-2, -1];
const B: [number, number] = [2, 2];

type Region = "lens" | "tri" | "disk";
type Order = "dydx" | "dxdy" | "polar";
type Integrand = "one" | "xy" | "xpy";
const INTEGRANDS: Record<Integrand, { label: string; f: (x: number, y: number) => number }> = {
  one: { label: "1 (area)", f: () => 1 },
  xy: { label: "xy", f: (x, y) => x * y },
  xpy: { label: "x + y", f: (x, y) => x + y },
};
/** Each region as y-limits for a given x, x-limits for a given y, and a picture box. */
const REGIONS: Record<
  Region,
  { label: string; ylim: (x: number) => [number, number]; xlim: (y: number) => [number, number]; dydx: string; dxdy: string; polar?: string }
> = {
  lens: {
    label: "Between y = x² and y = x",
    ylim: (x) => [x * x, x],
    xlim: (y) => [y, Math.sqrt(y)],
    dydx: "∫₀¹ ∫ from y = x² to x … dy dx",
    dxdy: "∫₀¹ ∫ from x = y to √y … dx dy",
  },
  tri: {
    label: "Triangle 0 ≤ y ≤ x ≤ 1",
    ylim: (x) => [0, x],
    xlim: (y) => [y, 1],
    dydx: "∫₀¹ ∫ from y = 0 to x … dy dx",
    dxdy: "∫₀¹ ∫ from x = y to 1 … dx dy",
  },
  disk: {
    label: "Quarter disk x² + y² ≤ 1, x, y ≥ 0",
    ylim: (x) => [0, Math.sqrt(Math.max(0, 1 - x * x))],
    xlim: (y) => [0, Math.sqrt(Math.max(0, 1 - y * y))],
    dydx: "∫₀¹ ∫ from y = 0 to √(1 − x²) … dy dx",
    dxdy: "∫₀¹ ∫ from x = 0 to √(1 − y²) … dx dy",
    polar: "∫ from θ = 0 to π/2 ∫ from r = 0 to 1 … r dr dθ",
  },
};

type Mode = "line" | "double";
const PRESETS: { key: string; label: string; mode: Mode; field?: Field; ctrl?: [number, number]; loop?: boolean; region?: Region; order?: Order; fn?: Integrand }[] = [
  { key: "cons", label: "Conservative field", mode: "line", field: "grad", ctrl: [-1.5, 2], loop: false },
  { key: "rot", label: "Rotational field", mode: "line", field: "rot", ctrl: [-1.5, 2], loop: false },
  { key: "loop", label: "Closed loop ∮", mode: "line", field: "rot", ctrl: [-1.5, 2], loop: true },
  { key: "lensV", label: "∬ dA, vertical strips", mode: "double", region: "lens", order: "dydx", fn: "one" },
  { key: "lensH", label: "Change the order", mode: "double", region: "lens", order: "dxdy", fn: "one" },
  { key: "tri", label: "Triangle, ∬ xy", mode: "double", region: "tri", order: "dxdy", fn: "xy" },
  { key: "polar", label: "Polar wedges", mode: "double", region: "disk", order: "polar", fn: "one" },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Work along a path",
    body: "∫ F·dr adds up F·(small step) along the path from A to B. Drag the white control point to bend the path - for this field the total doesn't change at all.",
    preset: "cons",
  },
  {
    stage: "Basics",
    title: "Why: F is a gradient",
    body: "F = (2xy, x²) is ∇φ with φ = x²y, so ∫ F·dr = φ(B) − φ(A) for any path. The test: ∂P/∂y = ∂Q/∂x (2x = 2x here) - equivalently curl F = 0.",
    preset: "cons",
  },
  {
    stage: "Core",
    title: "A rotational field depends on the path",
    body: "F = (−y, x) has curl 2. Bend the path and the work changes - there's no φ to subtract. Paths that go round the origin anticlockwise pick up more.",
    preset: "rot",
  },
  {
    stage: "Core",
    title: "Close the loop",
    body: "Come back along the straight line and you get ∮ F·dr. It's 0 for every conservative field; for (−y, x) it equals 2 × the enclosed area (Green's theorem - see the Vector Calculus lab).",
    preset: "loop",
  },
  {
    stage: "Advanced",
    title: "Double integrals: strips both ways",
    body: "∬_R f dA can be sliced into vertical strips (y-limits depend on x) or horizontal ones (x-limits depend on y). Between y = x² and y = x the area is 1/6 either way.",
    preset: "lensV",
  },
  {
    stage: "Advanced",
    title: "Changing the order of integration",
    body: "To swap dy dx for dx dy, sketch the region and read the new limits off it: x runs from the line y = x (x = y) to the parabola (x = √y). GATE asks exactly this.",
    preset: "lensH",
  },
];

const bez = (c: [number, number], t: number): [number, number] => [
  (1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * c[0] + t * t * B[0],
  (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * c[1] + t * t * B[1],
];

function lineWork(F: (x: number, y: number) => [number, number], c: [number, number], loop: boolean, upto = 1) {
  const N = 600;
  let w = 0;
  const seg = (p: [number, number], q: [number, number]) => {
    const [fx, fy] = F((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    w += fx * (q[0] - p[0]) + fy * (q[1] - p[1]);
  };
  const n = Math.round(N * upto);
  for (let i = 0; i < n; i++) seg(bez(c, i / N), bez(c, (i + 1) / N));
  if (loop && upto >= 1) for (let i = 0; i < N; i++) {
    const t0 = i / N;
    const t1 = (i + 1) / N;
    seg([B[0] + (A[0] - B[0]) * t0, B[1] + (A[1] - B[1]) * t0], [B[0] + (A[0] - B[0]) * t1, B[1] + (A[1] - B[1]) * t1]);
  }
  return w;
}

function doubleIntegral(region: Region, fn: Integrand, order: Order): number {
  const R = REGIONS[region];
  const f = INTEGRANDS[fn].f;
  if (order === "polar") return simpson((th) => simpson((r) => f(r * Math.cos(th), r * Math.sin(th)) * r, 0, 1, 80), 0, Math.PI / 2, 80);
  // Outer integral over [0, 1] with u = (1 − cos πs)/2: it clusters points at both ends, where limits like
  // √y and √(1 − x²) have infinite slope - plain Simpson there is only good to ~4 digits.
  const outer = (g: (u: number) => number) => simpson((s) => g((1 - Math.cos(Math.PI * s)) / 2) * (Math.PI / 2) * Math.sin(Math.PI * s), 0, 1, 200);
  if (order === "dydx") return outer((x) => { const [lo, hi] = R.ylim(x); return simpson((y) => f(x, y), lo, hi, 60); });
  return outer((y) => { const [lo, hi] = R.xlim(y); return simpson((x) => f(x, y), lo, hi, 60); });
}

export default function IntegralsSim({ tab }: { tab: number }) {
  const [mode, setMode] = useState<Mode>("line");
  const [field, setField] = useState<Field>("grad");
  const [ctrl, setCtrl] = useState<[number, number]>([-1.5, 2]);
  const [loop, setLoop] = useState(false);
  const [region, setRegion] = useState<Region>("lens");
  const [order, setOrder] = useState<Order>("dydx");
  const [fn, setFn] = useState<Integrand>("one");
  const [strips, setStrips] = useState(10);
  const [preset, setPreset] = useState("cons");

  const Fd = FIELDS[field];
  const work = lineWork(Fd.F, ctrl, loop);
  const straight = lineWork(Fd.F, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], false);
  const phiDiff = Fd.phi ? Fd.phi(...B) - Fd.phi(...A) : null;
  const ord: Order = region !== "disk" && order === "polar" ? "dydx" : order;
  const val = doubleIntegral(region, fn, ord);
  const other = doubleIntegral(region, fn, ord === "dydx" ? "dxdy" : "dydx");

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const dragging = useRef(false);
  const st = useRef({ mode, Fd, ctrl, loop, region, ord, fn, strips });
  st.current = { mode, Fd, ctrl, loop, region, ord, fn, strips };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    const s = st.current;
    ctx.clearRect(0, 0, cw, ch);
    if (s.mode === "line") {
      const P = plane(cw, ch, { span: 3, cy: 0.5 });
      pl.current = P;
      drawPlaneGrid(ctx, P);
      for (let gx = Math.ceil(P.x0); gx <= P.x1; gx += 0.75)
        for (let gy = Math.ceil(P.y0); gy <= P.y1; gy += 0.75) {
          const [fx, fy] = s.Fd.F(gx, gy);
          const m = Math.hypot(fx, fy);
          if (m < 1e-6) continue;
          const L = Math.min(18, 5 + m * 2.5);
          arrow(ctx, P.X(gx), P.Y(gy), P.X(gx) + (fx / m) * L, P.Y(gy) - (fy / m) * L, "rgba(255,255,255,0.22)", 1.2, 5);
        }
      if (s.loop) {
        ctx.save();
        ctx.strokeStyle = "rgba(124,196,255,0.5)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(P.X(B[0]), P.Y(B[1]));
        ctx.lineTo(P.X(A[0]), P.Y(A[1]));
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const [x, y] = bez(s.ctrl, i / 120);
        if (i) ctx.lineTo(P.X(x), P.Y(y));
        else ctx.moveTo(P.X(x), P.Y(y));
      }
      ctx.stroke();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(P.X(A[0]), P.Y(A[1]));
      ctx.lineTo(P.X(s.ctrl[0]), P.Y(s.ctrl[1]));
      ctx.lineTo(P.X(B[0]), P.Y(B[1]));
      ctx.stroke();
      ctx.restore();
      // A particle running along the path, with the work done so far
      const tt = playing ? (time % 4) / 4 : 1;
      const [px, py] = bez(s.ctrl, tt);
      const [fx, fy] = s.Fd.F(px, py);
      const m = Math.hypot(fx, fy) || 1;
      arrow(ctx, P.X(px), P.Y(py), P.X(px) + (fx / m) * 26, P.Y(py) - (fy / m) * 26, C.red, 2.5, 8);
      ctx.beginPath();
      ctx.arc(P.X(px), P.Y(py), 6, 0, Math.PI * 2);
      ctx.fillStyle = C.red;
      ctx.fill();
      label(ctx, P.X(px) + 10, P.Y(py) + 16, `W so far = ${fmt(lineWork(s.Fd.F, s.ctrl, false, tt), 3)}`, C.red);
      handle(ctx, P.X(A[0]), P.Y(A[1]), C.blue, "A");
      handle(ctx, P.X(B[0]), P.Y(B[1]), C.green, "B");
      handle(ctx, P.X(s.ctrl[0]), P.Y(s.ctrl[1]), "#ffffff", "drag to bend");
      return;
    }
    // Double integral
    const P = plane(cw, ch, { span: 0.62, cx: 0.5, cy: 0.5 });
    pl.current = P;
    drawPlaneGrid(ctx, P, { step: 0.25 });
    const R = REGIONS[s.region];
    const f = INTEGRANDS[s.fn].f;
    // Region outline
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const x = i / 200;
      const [, hi] = R.ylim(x);
      if (i) ctx.lineTo(P.X(x), P.Y(hi));
      else ctx.moveTo(P.X(x), P.Y(hi));
    }
    for (let i = 200; i >= 0; i--) {
      const x = i / 200;
      ctx.lineTo(P.X(x), P.Y(R.ylim(x)[0]));
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(124,196,255,0.1)";
    ctx.fill();
    ctx.strokeStyle = C.blue;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Strips
    const N = s.strips;
    const hiStrip = playing ? Math.floor((time * 2.5) % N) : -1;
    const fillStrip = (i: number, path: () => void, v: number) => {
      ctx.beginPath();
      path();
      ctx.closePath();
      const on = i === hiStrip;
      ctx.fillStyle = on ? "rgba(255,90,95,0.55)" : v >= 0 ? `rgba(252,211,77,${0.12 + Math.min(0.4, Math.abs(v) * 0.6)})` : "rgba(124,196,255,0.35)";
      ctx.fill();
      ctx.strokeStyle = "rgba(28,24,25,0.8)";
      ctx.lineWidth = 1;
      ctx.stroke();
    };
    for (let i = 0; i < N; i++) {
      if (s.ord === "polar") {
        const t0 = (i / N) * (Math.PI / 2);
        const t1 = ((i + 1) / N) * (Math.PI / 2);
        const tm = (t0 + t1) / 2;
        fillStrip(i, () => {
          ctx.moveTo(P.X(0), P.Y(0));
          for (let k = 0; k <= 12; k++) {
            const t = t0 + ((t1 - t0) * k) / 12;
            ctx.lineTo(P.X(Math.cos(t)), P.Y(Math.sin(t)));
          }
        }, f(0.5 * Math.cos(tm), 0.5 * Math.sin(tm)));
      } else if (s.ord === "dydx") {
        const x0 = i / N;
        const x1 = (i + 1) / N;
        const xm = (x0 + x1) / 2;
        const [lo, hi] = R.ylim(xm);
        fillStrip(i, () => {
          ctx.moveTo(P.X(x0), P.Y(lo));
          ctx.lineTo(P.X(x1), P.Y(lo));
          ctx.lineTo(P.X(x1), P.Y(hi));
          ctx.lineTo(P.X(x0), P.Y(hi));
        }, f(xm, (lo + hi) / 2));
      } else {
        const y0 = i / N;
        const y1 = (i + 1) / N;
        const ym = (y0 + y1) / 2;
        const [lo, hi] = R.xlim(ym);
        fillStrip(i, () => {
          ctx.moveTo(P.X(lo), P.Y(y0));
          ctx.lineTo(P.X(hi), P.Y(y0));
          ctx.lineTo(P.X(hi), P.Y(y1));
          ctx.lineTo(P.X(lo), P.Y(y1));
        }, f((lo + hi) / 2, ym));
      }
    }
    label(ctx, 12, 16, s.ord === "polar" ? "Polar wedges: dA = r dr dθ" : s.ord === "dydx" ? "Vertical strips: y-limits depend on x" : "Horizontal strips: x-limits depend on y", C.muted);
  });

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (mode !== "line" || !P) return;
    const { x, y } = pointerXY(e);
    if (Math.hypot(x - P.X(ctrl[0]), y - P.Y(ctrl[1])) > (e.pointerType === "touch" ? 44 : 26)) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (!dragging.current || !P) return;
    const { x, y } = pointerXY(e);
    setCtrl([Math.max(-4, Math.min(4, Math.round(P.invX(x) * 10) / 10)), Math.max(-3, Math.min(4, Math.round(P.invY(y) * 10) / 10))]);
    setPreset("");
  }

  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setMode(q.mode);
    if (q.field) setField(q.field);
    if (q.ctrl) setCtrl(q.ctrl);
    if (q.loop !== undefined) setLoop(q.loop);
    if (q.region) setRegion(q.region);
    if (q.order) setOrder(q.order);
    if (q.fn) setFn(q.fn);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const R = REGIONS[region];
  const pathDep = Math.abs(work - straight) > 1e-3;
  const story =
    mode === "line"
      ? Fd.phi
        ? loop
          ? { title: "∮ F·dr = 0", body: "Round any closed loop a conservative field does no net work: what you gain going out you lose coming back." }
          : { title: "Path independent", body: `F = ∇φ, so the work is φ(B) − φ(A) = ${fmt(phiDiff!, 3)} for every path. Bend it all you like.` }
        : loop
          ? { title: "Circulation round the loop", body: `∮ F·dr = ${fmt(work, 3)} ≠ 0, so F can't be a gradient. By Green's theorem this equals ∬ (∂Q/∂x − ∂P/∂y) dA over the enclosed region.`, hot: true }
          : { title: pathDep ? "Path dependent" : "Same as the straight path - this time", body: `Along this path W = ${fmt(work, 3)}; along the straight line it's ${fmt(straight, 3)}. curl F = ${Fd.curl}, so no potential exists.`, hot: pathDep }
      : { title: "Same integral, any slicing", body: `${INTEGRANDS[fn].label === "1 (area)" ? "Area" : `∬ ${INTEGRANDS[fn].label} dA`} = ${fmt(val, 5)}${ord === "polar" ? " in polar form" : ""}. Swapping the order gives ${fmt(other, 5)} - the same, as long as the limits describe the same region.` };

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
          label={mode === "line" ? `Path from A to B in the field ${Fd.label}.` : `Region ${R.label} sliced into ${strips} strips.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (dragging.current = false)}
          cursor={mode === "line" ? "grab" : undefined}
        />
      }
      legend={
        mode === "line" ? (
          <>
            <Legend swatch="border-t-2 border-[#FCD34D]" label="Path C (drag the white point)" />
            <Legend swatch="border-t-2 border-white/30" label="Field F" />
            <Legend swatch="border-t-2 border-[#FF5A5F]" label="F at the moving point" />
          </>
        ) : (
          <>
            <Legend swatch="border-t-2 border-[#7CC4FF]" label="Region R" />
            <Legend swatch="border-t-4 border-[#FCD34D]/60" label="Strips (shade ∝ f)" />
            <Legend swatch="border-t-4 border-[#FF5A5F]" label="Strip being added" />
          </>
        )
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/[0.06] p-1 text-xs font-bold">
            {(["line", "double"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setMode(k);
                  setPreset("");
                }}
                className={`rounded-lg px-2 py-1.5 ${mode === k ? "bg-red text-white" : "text-white/65 hover:text-white"}`}
              >
                {k === "line" ? "Line integral ∫ F·dr" : "Double integral ∬ dA"}
              </button>
            ))}
          </div>
          {mode === "line" ? (
            <>
              <Select label="Vector field" value={field} options={(Object.keys(FIELDS) as Field[]).map((k) => [k, FIELDS[k].label])} onChange={(v) => { setField(v as Field); setPreset(""); }} />
              <label className="flex items-center gap-2 text-[13px] font-semibold text-white/85">
                <input type="checkbox" checked={loop} onChange={(e) => { setLoop(e.target.checked); setPreset(""); }} className="h-4 w-4 accent-[#E31E24]" />
                Close the loop (return along the straight line)
              </label>
            </>
          ) : (
            <>
              <Select label="Region R" value={region} options={(Object.keys(REGIONS) as Region[]).map((k) => [k, REGIONS[k].label])} onChange={(v) => { setRegion(v as Region); setPreset(""); }} />
              <Select label="Integrand f(x, y)" value={fn} options={(Object.keys(INTEGRANDS) as Integrand[]).map((k) => [k, INTEGRANDS[k].label])} onChange={(v) => { setFn(v as Integrand); setPreset(""); }} />
              <div className={`grid gap-1 rounded-xl bg-white/[0.06] p-1 text-xs font-bold ${region === "disk" ? "grid-cols-3" : "grid-cols-2"}`}>
                {(["dydx", "dxdy", ...(region === "disk" ? ["polar"] : [])] as Order[]).map((k) => (
                  <button key={k} type="button" onClick={() => { setOrder(k); setPreset(""); }} className={`rounded-lg px-2 py-1.5 ${ord === k ? "bg-white/15 text-white" : "text-white/65 hover:text-white"}`}>
                    {k === "dydx" ? "dy dx" : k === "dxdy" ? "dx dy" : "polar"}
                  </button>
                ))}
              </div>
              <LabSlider label="Number of strips" value={strips} min={3} max={40} step={1} display={String(strips)} onChange={setStrips} />
            </>
          )}
        </>
      }
      story={story}
      stats={
        mode === "line"
          ? [
              { k: loop ? "∮ F·dr" : "Work ∫ F·dr", v: fmt(work, 4), tone: "amber" },
              { k: "Straight path", v: fmt(straight, 4) },
              { k: "φ(B) − φ(A)", v: phiDiff === null ? "no φ" : fmt(phiDiff, 4) },
              { k: "curl F", v: Fd.curl, small: true },
            ]
          : [
              { k: ord === "polar" ? "Polar" : ord === "dydx" ? "∬ … dy dx" : "∬ … dx dy", v: fmt(val, 5), tone: "amber" },
              { k: "Other order", v: fmt(other, 5) },
              { k: "Integrand", v: INTEGRANDS[fn].label, small: true },
              { k: "Strips", v: String(strips) },
            ]
      }
      tour={TOUR}
      formulas={
        mode === "line" ? (
          <>
            <p>{Fd.label}</p>
            <p>∫ F·dr = ∫ (P dx + Q dy) along C, with r(t) a quadratic curve from A(−2, −1) to B(2, 2)</p>
            <p>
              Along this C: <b>{fmt(work, 4)}</b>
            </p>
            {Fd.phi ? <p>φ = x²y → φ(2, 2) − φ(−2, −1) = {fmt(Fd.phi(...B), 3)} − ({fmt(Fd.phi(...A), 3)}) = <b>{fmt(phiDiff!, 4)}</b></p> : <p>∂Q/∂x − ∂P/∂y = {Fd.curl} ≠ 0 → no potential</p>}
            <p className="mt-2 text-white/50">Conservative ⇔ ∂P/∂y = ∂Q/∂x (simply connected region) ⇔ ∮ F·dr = 0</p>
          </>
        ) : (
          <>
            <p>{ord === "polar" ? R.polar : ord === "dydx" ? R.dydx : R.dxdy}</p>
            <p>
              ∬ {INTEGRANDS[fn].label === "1 (area)" ? "1" : INTEGRANDS[fn].label} dA = <b>{fmt(val, 6)}</b>
            </p>
            <p>Other order: {ord === "dydx" ? R.dxdy : R.dydx} = {fmt(other, 6)}</p>
            <p className="mt-2 text-white/50">Polar: x = r cos θ, y = r sin θ, dA = r dr dθ (the Jacobian)</p>
            <p className="text-white/50">Volume under z = f over R = ∬_R f dA · triple integrals add a third limit</p>
          </>
        )
      }
    />
  );
}

