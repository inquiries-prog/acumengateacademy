"use client";

import { useMemo, useRef, useState } from "react";
import { FIELDS, circleIntegrals, diskIntegral } from "@/lib/lab/maths/vector";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, arrow, drawPlaneGrid, fmt, handle, label, plane, pointerXY, type Plane } from "../plane";
import { Segmented, Select } from "../ui";

/**
 * Green's theorem (circulation form) and the divergence theorem in the
 * plane, checked numerically: the line integral round a circle C against
 * the double integral over the disk inside it. Drag the circle's centre;
 * the interior is shaded by the curl (or divergence) being added up.
 */

type Mode = "green" | "gauss";
const PRESETS: { key: string; label: string; mode: Mode; field: string; c: [number, number]; R: number }[] = [
  { key: "g-rot", label: "Green: (−y, x)", mode: "green", field: "vortex", c: [0.5, 0.3], R: 1.4 },
  { key: "g-grad", label: "Green: gradient field", mode: "green", field: "saddle", c: [0.5, 0.3], R: 1.4 },
  { key: "g-mixed", label: "Green: (x² − y, x + y²)", mode: "green", field: "mixed", c: [0.8, -0.4], R: 1.2 },
  { key: "d-src", label: "Gauss: source", mode: "gauss", field: "source", c: [0.5, 0.3], R: 1.4 },
  { key: "d-mixed", label: "Gauss: div = 2x + 2y", mode: "gauss", field: "mixed", c: [0.8, -0.4], R: 1.2 },
  { key: "d-rot", label: "Gauss: no net flux", mode: "gauss", field: "vortex", c: [0.5, 0.3], R: 1.4 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Circulation round a curve",
    body: "∮_C F·dr adds up the part of F along C as you go round anticlockwise. For F = (−y, x) it is the same at every point of a circle round the origin - but move the circle and it still comes out the same.",
    preset: "g-rot",
  },
  {
    stage: "Basics",
    title: "Green's theorem",
    body: "∮_C (P dx + Q dy) = ∬_R (∂Q/∂x − ∂P/∂y) dA. The curl of (−y, x) is 2 everywhere, so the circulation is 2 × area = 2πR² wherever the circle sits.",
    preset: "g-rot",
  },
  {
    stage: "Core",
    title: "Zero curl, zero circulation",
    body: "A gradient field has curl 0, so Green says ∮ F·dr = 0 for every closed curve - the same fact as path independence from the line-integral lab.",
    preset: "g-grad",
  },
  {
    stage: "Core",
    title: "Flux out = total divergence inside",
    body: "The divergence theorem in the plane: ∮_C F·n̂ ds = ∬_R ∇·F dA. A source with div = 2 pushes 2 × area out through any circle.",
    preset: "d-src",
  },
  {
    stage: "Advanced",
    title: "When div depends on position",
    body: "For F = (x² − y, x + y²), div = 2x + 2y, so the flux depends on where the circle is. Drag it: positive in the upper right, negative in the lower left, 0 when centred on the line x + y = 0.",
    preset: "d-mixed",
  },
  {
    stage: "Advanced",
    title: "Stokes and Gauss in 3-D",
    body: "Stokes: ∮_C F·dr = ∬_S (∇×F)·n̂ dS over any surface S spanning C. Gauss: ∯_S F·n̂ dS = ∭_V ∇·F dV. Green's theorem is Stokes' for a flat surface.",
    preset: "g-mixed",
  },
];

export default function TheoremsSim({ tab }: { tab: number }) {
  const [mode, setMode] = useState<Mode>("green");
  const [key, setKey] = useState("vortex");
  const [c, setC] = useState<[number, number]>([0.5, 0.3]);
  const [R, setR] = useState(1.4);
  const [preset, setPreset] = useState("g-rot");
  const f = FIELDS.find((q) => q.key === key)!;
  const { lhs, rhs } = useMemo(() => {
    const li = circleIntegrals(f, c[0], c[1], R);
    return {
      lhs: mode === "green" ? li.circ : li.flux,
      rhs: diskIntegral(mode === "green" ? f.curl : f.div, c[0], c[1], R),
    };
  }, [f, c, R, mode]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const dragging = useRef(false);
  const st = useRef({ mode, f, c, R });
  st.current = { mode, f, c, R };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    const s = st.current;
    const P = plane(cw, ch, { span: 3 });
    pl.current = P;
    ctx.clearRect(0, 0, cw, ch);
    drawPlaneGrid(ctx, P);
    // Interior shaded by the integrand
    const g = s.mode === "green" ? s.f.curl : s.f.div;
    const cell = Math.max(6, P.s * 0.12);
    for (let px = P.X(s.c[0] - s.R); px < P.X(s.c[0] + s.R); px += cell)
      for (let py = P.Y(s.c[1] + s.R); py < P.Y(s.c[1] - s.R); py += cell) {
        const x = P.invX(px + cell / 2);
        const y = P.invY(py + cell / 2);
        if ((x - s.c[0]) ** 2 + (y - s.c[1]) ** 2 > s.R * s.R) continue;
        const v = g(x, y);
        const a = Math.min(0.55, 0.06 + Math.abs(v) * 0.12);
        ctx.fillStyle = v >= 0 ? `rgba(252,211,77,${a})` : `rgba(124,196,255,${a})`;
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      }
    // Field
    const step = 0.6;
    for (let x = Math.ceil(P.x0 / step) * step; x <= P.x1; x += step)
      for (let y = Math.ceil(P.y0 / step) * step; y <= P.y1; y += step) {
        const [fx, fy] = s.f.F(x, y);
        const m = Math.hypot(fx, fy);
        if (m < 1e-6) continue;
        const L = Math.min(20, 5 + m * 4);
        arrow(ctx, P.X(x), P.Y(y), P.X(x) + (fx / m) * L, P.Y(y) - (fy / m) * L, "rgba(255,255,255,0.2)", 1.2, 5);
      }
    // The curve, with the tangential or normal component drawn on it
    ctx.beginPath();
    ctx.arc(P.X(s.c[0]), P.Y(s.c[1]), s.R * P.s, 0, Math.PI * 2);
    ctx.strokeStyle = C.red;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const n = 16;
    for (let k = 0; k < n; k++) {
      const t = (k / n) * Math.PI * 2 + (playing ? time * 0.4 : 0);
      const x = s.c[0] + s.R * Math.cos(t);
      const y = s.c[1] + s.R * Math.sin(t);
      const [fx, fy] = s.f.F(x, y);
      const comp = s.mode === "green" ? fx * -Math.sin(t) + fy * Math.cos(t) : fx * Math.cos(t) + fy * Math.sin(t);
      const dir = s.mode === "green" ? [-Math.sin(t), Math.cos(t)] : [Math.cos(t), Math.sin(t)];
      const L = Math.max(-34, Math.min(34, comp * 14));
      if (Math.abs(L) < 1) continue;
      arrow(ctx, P.X(x), P.Y(y), P.X(x) + dir[0] * L, P.Y(y) - dir[1] * L, comp >= 0 ? C.green : C.pink, 2.4, 8);
    }
    handle(ctx, P.X(s.c[0]), P.Y(s.c[1]), "#fff", "drag");
    label(ctx, 12, 16, s.mode === "green" ? "Arrows on C: tangential part F·t̂ (green = with the anticlockwise direction)" : "Arrows on C: normal part F·n̂ (green = outward)", C.muted);
  });

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onMove(e);
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (!dragging.current || !P) return;
    const { x, y } = pointerXY(e);
    setC([Math.round(P.invX(x) * 10) / 10, Math.round(P.invY(y) * 10) / 10]);
    setPreset("");
  }
  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setMode(q.mode);
    setKey(q.field);
    setC(q.c);
    setR(q.R);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const area = Math.PI * R * R;
  const story =
    mode === "green"
      ? { title: "Green's theorem holds", body: `∮ F·dr = ${fmt(lhs, 4)} and ∬ curl F dA = ${fmt(rhs, 4)} - the same, to rounding. ${f.curlText === "0" ? "Zero curl: zero circulation round every loop." : f.curlText === "2" ? `With curl = 2 it is 2 × area = ${fmt(2 * area, 4)}.` : ""}` }
      : { title: "Divergence theorem holds", body: `Flux out ∮ F·n̂ ds = ${fmt(lhs, 4)} and ∬ div F dA = ${fmt(rhs, 4)}. ${f.divText === "0" ? "Div = 0: as much flows in as out." : f.divText === "2" ? `With div = 2 it is 2 × area = ${fmt(2 * area, 4)}.` : ""}` };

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
          label={`Circle of radius ${R} at (${c[0]}, ${c[1]}) in the field ${f.label}.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (dragging.current = false)}
          cursor="move"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-[#FF5A5F]" label="Curve C (drag to move)" />
          <Legend swatch="border-t-4 border-[#FCD34D]/60" label={mode === "green" ? "curl > 0 inside" : "div > 0 inside"} />
          <Legend swatch="border-t-4 border-[#7CC4FF]/60" label={mode === "green" ? "curl < 0" : "div < 0"} />
        </>
      }
      controls={
        <>
          <Segmented value={mode} options={[["green", "Green (circulation)"], ["gauss", "Divergence (flux)"]]} onChange={(v) => { setMode(v); setPreset(""); }} />
          <Select label="Field F = (P, Q)" value={key} options={FIELDS.map((q) => [q.key, q.label])} onChange={(v) => { setKey(v); setPreset(""); }} />
          <LabSlider label="Radius of C" value={R} min={0.3} max={2.4} step={0.1} display={fmt(R, 1)} onChange={(v) => { setR(v); setPreset(""); }} />
          <p className="text-[12px] text-white/50">Drag on the plane to move the circle&apos;s centre.</p>
        </>
      }
      story={story}
      stats={[
        { k: mode === "green" ? "∮ F·dr" : "∮ F·n̂ ds", v: fmt(lhs, 4), tone: "amber" },
        { k: mode === "green" ? "∬ curl F dA" : "∬ div F dA", v: fmt(rhs, 4), tone: "amber" },
        { k: "Difference", v: fmt(Math.abs(lhs - rhs), 6) },
        { k: "Area πR²", v: fmt(area, 4) },
      ]}
      tour={TOUR}
      formulas={
        mode === "green" ? (
          <>
            <p>∮_C (P dx + Q dy) = ∬_R (∂Q/∂x − ∂P/∂y) dA</p>
            <p>curl F = {f.curlText} → ∬ = <b>{fmt(rhs, 5)}</b></p>
            <p>Line integral round C (720 steps) = <b>{fmt(lhs, 5)}</b></p>
            <p className="mt-2 text-white/50">Area of R = ½∮(x dy − y dx) - Green with F = (−y/2, x/2)</p>
            <p className="text-white/50">Stokes: ∮_C F·dr = ∬_S (∇×F)·n̂ dS</p>
          </>
        ) : (
          <>
            <p>∮_C F·n̂ ds = ∬_R ∇·F dA</p>
            <p>div F = {f.divText} → ∬ = <b>{fmt(rhs, 5)}</b></p>
            <p>Flux through C = <b>{fmt(lhs, 5)}</b></p>
            <p className="mt-2 text-white/50">Gauss (3-D): ∯_S F·n̂ dS = ∭_V ∇·F dV</p>
            <p className="text-white/50">e.g. F = (x, y, z) through a sphere of radius a: ∭ 3 dV = 4πa³</p>
          </>
        )
      }
    />
  );
}
