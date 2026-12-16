"use client";

import { useRef, useState } from "react";
import { FIELDS } from "@/lib/lab/maths/vector";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabToggle, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, arrow, drawPlaneGrid, fmt, label, plane, pointerXY, type Plane } from "../plane";
import { Select } from "../ui";

/**
 * Gradient, divergence and curl of 2-D fields. Tracer particles drift with
 * the flow; drag the probe - a paddle-wheel that spins at curl/2 (the
 * local angular velocity) inside a ring that glows outward for positive
 * divergence (a source) and inward for negative (a sink). For a gradient
 * field the potential φ is drawn as contours, crossed at right angles by F.
 */

const PRESETS: { key: string; label: string; field: string; at: [number, number] }[] = [
  { key: "vortex", label: "Pure rotation", field: "vortex", at: [1.5, 1] },
  { key: "source", label: "Source (div > 0)", field: "source", at: [1.5, 1] },
  { key: "sink", label: "Sink (div < 0)", field: "sink", at: [-1, 1] },
  { key: "shear", label: "Shear: curl without swirl", field: "shear", at: [0, 1] },
  { key: "saddle", label: "Gradient of (x² − y²)/2", field: "saddle", at: [1, 1] },
  { key: "wave", label: "Varies with position", field: "wave", at: [0, 1.6] },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Divergence: spreading out",
    body: "∇·F = ∂P/∂x + ∂Q/∂y measures how much flow leaves a tiny region. F = (x, y) streams out of every point: div = 2, a source. The ring around the probe glows outward.",
    preset: "source",
  },
  {
    stage: "Basics",
    title: "Curl: spinning",
    body: "(∇×F)·k = ∂Q/∂x − ∂P/∂y measures rotation. Drop the paddle-wheel anywhere in F = (−y, x): it spins anticlockwise at the same rate everywhere - curl = 2, angular velocity 1.",
    preset: "vortex",
  },
  {
    stage: "Core",
    title: "Curl without swirling",
    body: "Shear flow F = (y, 0) moves in straight lines, yet the paddle-wheel turns: the top of it is pushed harder than the bottom. curl = −1 (clockwise). Curl is local rotation, not curved streamlines.",
    preset: "shear",
  },
  {
    stage: "Core",
    title: "Gradient fields are irrotational",
    body: "F = ∇φ with φ = (x² − y²)/2. Its curl is 0 everywhere (∇×∇φ = 0), and F crosses the contours of φ at right angles, pointing uphill. A field with zero curl is conservative.",
    preset: "saddle",
  },
  {
    stage: "Advanced",
    title: "Solenoidal fields",
    body: "Rotation and the saddle flow have div = 0: what flows in flows out - solenoidal (incompressible). Any curl field is solenoidal, since ∇·(∇×A) = 0.",
    preset: "vortex",
  },
  {
    stage: "Advanced",
    title: "When div and curl change from place to place",
    body: "F = (sin y, sin x) has div = 0 but curl = cos x − cos y, which changes sign. Drag the probe: the wheel spins one way, stops, then turns the other.",
    preset: "wave",
  },
];

type Part = { x: number; y: number; age: number };

export default function FieldSim({ tab }: { tab: number }) {
  const [key, setKey] = useState("vortex");
  const [at, setAt] = useState<[number, number]>([1.5, 1]);
  const [parts, setParts] = useState(true);
  const [preset, setPreset] = useState("vortex");
  const f = FIELDS.find((q) => q.key === key)!;
  const [Px, Py] = f.F(at[0], at[1]);
  const div = f.div(at[0], at[1]);
  const curl = f.curl(at[0], at[1]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const dragging = useRef(false);
  const ps = useRef<Part[]>([]);
  const wheel = useRef(0);
  const st = useRef({ f, at, parts });
  st.current = { f, at, parts };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time, dt) => {
    const s = st.current;
    const P = plane(cw, ch, { span: 3.2 });
    pl.current = P;
    ctx.clearRect(0, 0, cw, ch);
    // Potential contours for gradient fields
    if (s.f.phi) {
      ctx.save();
      ctx.strokeStyle = "rgba(252,211,77,0.16)";
      ctx.lineWidth = 1;
      const G = 90;
      const lv = (v: number) => Math.floor(v / 0.5);
      ctx.beginPath();
      for (let j = 0; j < G; j++)
        for (let i = 0; i < G; i++) {
          const x = P.x0 + ((P.x1 - P.x0) * i) / G;
          const y = P.y0 + ((P.y1 - P.y0) * j) / G;
          const dx = (P.x1 - P.x0) / G;
          const dy = (P.y1 - P.y0) / G;
          const v = lv(s.f.phi(x, y));
          if (v !== lv(s.f.phi(x + dx, y)) || v !== lv(s.f.phi(x, y + dy))) ctx.rect(P.X(x), P.Y(y), 1.5, 1.5);
        }
      ctx.stroke();
      ctx.restore();
    }
    drawPlaneGrid(ctx, P, { labels: false });
    const step = Math.max(0.45, (P.x1 - P.x0) / 16);
    for (let x = Math.ceil(P.x0 / step) * step; x <= P.x1; x += step)
      for (let y = Math.ceil(P.y0 / step) * step; y <= P.y1; y += step) {
        const [fx, fy] = s.f.F(x, y);
        const m = Math.hypot(fx, fy);
        if (m < 1e-6) continue;
        const L = Math.min(step * P.s * 0.8, 6 + m * 7);
        arrow(ctx, P.X(x), P.Y(y), P.X(x) + (fx / m) * L, P.Y(y) - (fy / m) * L, "rgba(124,196,255,0.4)", 1.2, 5);
      }
    // Tracer particles
    if (s.parts) {
      const list = ps.current;
      while (list.length < 140) list.push({ x: P.x0 + Math.random() * (P.x1 - P.x0), y: P.y0 + Math.random() * (P.y1 - P.y0), age: Math.random() * 200 });
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      for (const q of list) {
        const [fx, fy] = s.f.F(q.x, q.y);
        q.x += fx * dt * 0.4;
        q.y += fy * dt * 0.4;
        q.age += dt * 60;
        if (q.x < P.x0 || q.x > P.x1 || q.y < P.y0 || q.y > P.y1 || q.age > 260 || Math.hypot(q.x, q.y) < 0.03) {
          q.x = P.x0 + Math.random() * (P.x1 - P.x0);
          q.y = P.y0 + Math.random() * (P.y1 - P.y0);
          q.age = 0;
        }
        ctx.fillRect(P.X(q.x) - 1, P.Y(q.y) - 1, 2.2, 2.2);
      }
    }
    // Probe: divergence ring and curl paddle-wheel
    const [ax, ay] = s.at;
    const X = P.X(ax);
    const Y = P.Y(ay);
    const dv = s.f.div(ax, ay);
    const cu = s.f.curl(ax, ay);
    const pulse = (time * 1.4) % 1;
    if (Math.abs(dv) > 1e-6) {
      ctx.save();
      const r0 = 14;
      const r = dv > 0 ? r0 + pulse * 22 : r0 + (1 - pulse) * 22;
      ctx.strokeStyle = dv > 0 ? `rgba(110,231,183,${1 - pulse})` : `rgba(255,90,95,${pulse})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(X, Y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    wheel.current += (cu / 2) * dt * 1.2;
    ctx.save();
    ctx.translate(X, Y);
    ctx.rotate(-wheel.current);
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 3;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.stroke();
      ctx.fillStyle = C.amber;
      ctx.fillRect(Math.cos(a) * 16 - 3, Math.sin(a) * 16 - 3, 6, 6);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(X, Y, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    const [fx, fy] = s.f.F(ax, ay);
    const m = Math.hypot(fx, fy);
    if (m > 1e-6) arrow(ctx, X, Y, X + (fx / m) * 38, Y - (fy / m) * 38, C.red, 2.8, 10);
    label(ctx, X + 22, Y + 26, `div ${fmt(dv, 2)} · curl ${fmt(cu, 2)}`, C.amber);
  });

  function moveProbe(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (!P) return;
    const { x, y } = pointerXY(e);
    setAt([Math.round(P.invX(x) * 10) / 10, Math.round(P.invY(y) * 10) / 10]);
    setPreset("");
  }
  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setKey(q.field);
    setAt(q.at);
    setPreset(k);
    ps.current = [];
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const sol = f.divText === "0";
  const irr = f.curlText === "0";
  const story = {
    title: sol && irr ? "Solenoidal and irrotational" : sol ? "Solenoidal (div = 0)" : irr ? "Irrotational (curl = 0)" : "Neither solenoidal nor irrotational",
    body: `At (${fmt(at[0], 1)}, ${fmt(at[1], 1)}): F = (${fmt(Px, 2)}, ${fmt(Py, 2)}), div = ${fmt(div, 3)}, curl = ${fmt(curl, 3)}. ${
      irr ? `curl F = 0 everywhere, so F = ∇φ with φ = ${f.phiText}.` : `The paddle-wheel turns ${curl > 0 ? "anticlockwise" : curl < 0 ? "clockwise" : "not at all here"}.`
    }`,
  };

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
          label={`Vector field ${f.label} with a probe at (${at[0]}, ${at[1]}).`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            moveProbe(e);
          }}
          onPointerMove={(e) => dragging.current && moveProbe(e)}
          onPointerUp={() => (dragging.current = false)}
          cursor="crosshair"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-[#7CC4FF]" label="F" />
          <Legend swatch="border-t-4 border-[#FCD34D]" label="Paddle-wheel (drag): spins at curl/2" />
          <Legend swatch="border-t-2 border-[#6EE7B7]" label="Ring: out = source, in = sink" />
          {f.phi && <Legend swatch="border-t-2 border-[#FCD34D]/40" label="Contours of φ" />}
        </>
      }
      controls={
        <>
          <Select label="Field F = (P, Q)" value={key} options={FIELDS.map((q) => [q.key, q.label])} onChange={(v) => { setKey(v); setPreset(""); ps.current = []; }} />
          <p className="text-[13px] leading-relaxed text-white/70">Drag anywhere on the plane to move the paddle-wheel.</p>
          <LabToggle label="Tracer particles" checked={parts} onChange={setParts} />
        </>
      }
      story={story}
      stats={[
        { k: "F at probe", v: `(${fmt(Px, 2)}, ${fmt(Py, 2)})`, small: true },
        { k: "∇·F", v: fmt(div, 3), sub: `= ${f.divText}`, tone: Math.abs(div) > 1e-9 ? "amber" : undefined },
        { k: "(∇×F)·k", v: fmt(curl, 3), sub: `= ${f.curlText}`, tone: Math.abs(curl) > 1e-9 ? "amber" : undefined },
        { k: "Potential φ", v: f.phiText ?? "none (curl ≠ 0)", small: true },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>F = {f.label.split(":")[0]}</p>
          <p>
            ∇·F = ∂P/∂x + ∂Q/∂y = <b>{f.divText}</b>
          </p>
          <p>
            (∇×F)·k = ∂Q/∂x − ∂P/∂y = <b>{f.curlText}</b>
          </p>
          <p className="mt-2 text-white/50">In 3-D: ∇×F = (∂R/∂y − ∂Q/∂z, ∂P/∂z − ∂R/∂x, ∂Q/∂x − ∂P/∂y)</p>
          <p className="text-white/50">∇×(∇φ) = 0 · ∇·(∇×A) = 0 · ∇·(∇φ) = ∇²φ</p>
          <p className="text-white/50">Directional derivative of φ along û = ∇φ·û; ∇φ is normal to the level curves</p>
        </>
      }
    />
  );
}
