"use client";

import { useRef, useState } from "react";
import { FIRST_ORDER, ecRoots, ecSolution, trajectory } from "@/lib/lab/maths/ode";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, drawPlaneGrid, fmt, label, plane, pointerXY, sgn, type Plane } from "../plane";
import { drawAxes, frame } from "../../plot";
import { Segmented, Select } from "../ui";

/**
 * Two views:
 *  - Slope fields of first-order equations y′ = f(x, y): tap to start a
 *    solution curve (RK4, both directions) and compare with the general
 *    solution written out.
 *  - The Euler-Cauchy equation x²y″ + a·x·y′ + b·y = 0: the indicial
 *    equation's roots (real, repeated or complex) decide the form of y,
 *    drawn for the initial conditions at x = 1.
 */

type Mode = "slope" | "ec";
const PRESETS: { key: string; label: string; mode: Mode; ode?: string; seeds?: [number, number][]; a?: number; b?: number; y0?: number; v0?: number }[] = [
  { key: "lin", label: "Linear: y′ + y = sin x", mode: "slope", ode: "lin", seeds: [[-2, 2], [-2, -1.5], [0, 0.5]] },
  { key: "logi", label: "Logistic: equilibria", mode: "slope", ode: "logi", seeds: [[-2, 0.1], [-1, 3], [0, 1], [-2, -0.05]] },
  { key: "circ", label: "Separable: circles", mode: "slope", ode: "circ", seeds: [[0, 1], [0, 2], [0, -3]] },
  { key: "real", label: "Euler-Cauchy: real roots", mode: "ec", a: -1, b: -3, y0: 1, v0: 0 },
  { key: "rep", label: "Repeated root", mode: "ec", a: 3, b: 1, y0: 1, v0: 0 },
  { key: "cplx", label: "Complex roots", mode: "ec", a: 1, b: 4, y0: 1, v0: 0 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "A slope at every point",
    body: "y′ = f(x, y) gives the slope of the solution through each point. The little dashes are those slopes; a solution curve follows them. Tap anywhere to start one.",
    preset: "lin",
  },
  {
    stage: "Basics",
    title: "Linear: transients fade",
    body: "y′ + y = sin x is linear: with the integrating factor eˣ, y = Ce^(−x) + (sin x − cos x)/2. Every curve forgets its start (the Ce^(−x) part) and settles onto the same wave.",
    preset: "lin",
  },
  {
    stage: "Core",
    title: "Equilibria of a separable equation",
    body: "y′ = y(2 − y) has flat solutions y = 0 and y = 2. Curves near 2 are drawn in (stable); curves near 0 are pushed away (unstable). Separating variables gives y = 2/(1 + Ce^(−2x)).",
    preset: "logi",
  },
  {
    stage: "Core",
    title: "Euler-Cauchy: try y = xᵐ",
    body: "x²y″ + axy′ + by = 0 has variable coefficients, but y = xᵐ turns it into m(m − 1) + am + b = 0. With a = −1, b = −3: m² − 2m − 3 = 0, m = 3 or −1, so y = c₁x³ + c₂x⁻¹.",
    preset: "real",
  },
  {
    stage: "Advanced",
    title: "Repeated root: a ln x appears",
    body: "a = 3, b = 1 gives (m + 1)² = 0. The second solution is x⁻¹ ln x, so y = (c₁ + c₂ ln x)/x - just as a repeated root of a constant-coefficient equation brings in a factor t.",
    preset: "rep",
  },
  {
    stage: "Advanced",
    title: "Complex roots: oscillation in ln x",
    body: "a = 1, b = 4: m² + 4 = 0, m = ±2i, so y = c₁cos(2 ln x) + c₂sin(2 ln x). The wiggles crowd together near x = 0 and spread out as x grows - the substitution x = eᵗ makes them an ordinary cosine in t.",
    preset: "cplx",
  },
];

export default function FirstOrderSim({ tab }: { tab: number }) {
  const [mode, setMode] = useState<Mode>("slope");
  const [odeKey, setOdeKey] = useState("lin");
  const [seeds, setSeeds] = useState<[number, number][]>([[-2, 2], [-2, -1.5], [0, 0.5]]);
  const [a, setA] = useState(-1);
  const [b, setB] = useState(-3);
  const [y0, setY0] = useState(1);
  const [v0, setV0] = useState(0);
  const [preset, setPreset] = useState("lin");
  const ode = FIRST_ORDER.find((o) => o.key === odeKey)!;
  const r = ecRoots(a, b);
  const ec = ecSolution(r, y0, v0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const traj = useRef<{ k: string; t: [number, number][][] } | null>(null);
  const st = useRef({ mode, ode, seeds, ec, r });
  st.current = { mode, ode, seeds, ec, r };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    ctx.clearRect(0, 0, cw, ch);
    if (s.mode === "slope") {
      const P = plane(cw, ch, { span: 3.5 });
      pl.current = P;
      drawPlaneGrid(ctx, P);
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.lineWidth = 1.3;
      const step = 0.4;
      for (let x = Math.ceil(P.x0 / step) * step; x <= P.x1; x += step)
        for (let y = Math.ceil(P.y0 / step) * step; y <= P.y1; y += step) {
          const m = s.ode.f(x, y);
          if (!Number.isFinite(m)) continue;
          const L = 0.14;
          const d = L / Math.hypot(1, m);
          ctx.beginPath();
          ctx.moveTo(P.X(x - d), P.Y(y - m * d));
          ctx.lineTo(P.X(x + d), P.Y(y + m * d));
          ctx.stroke();
        }
      ctx.restore();
      const key = `${s.ode.key}|${s.seeds.map((q) => q.join(",")).join(";")}|${Math.round(P.x0)}|${Math.round(P.x1)}`;
      if (!traj.current || traj.current.k !== key) traj.current = { k: key, t: s.seeds.map(([x, y]) => trajectory(s.ode.f, x, y, P)) };
      const cols = [C.red, C.amber, C.blue, C.green, C.violet, C.pink];
      traj.current.t.forEach((pts, i) => {
        ctx.save();
        ctx.strokeStyle = cols[i % cols.length];
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        pts.forEach(([x, y], k) => (k ? ctx.lineTo(P.X(x), P.Y(y)) : ctx.moveTo(P.X(x), P.Y(y))));
        ctx.stroke();
        ctx.restore();
        const [sx, sy] = s.seeds[i];
        ctx.beginPath();
        ctx.arc(P.X(sx), P.Y(sy), 5, 0, Math.PI * 2);
        ctx.fillStyle = cols[i % cols.length];
        ctx.fill();
      });
      label(ctx, 12, 16, `${s.ode.label} · tap to add a solution`, C.muted);
      return;
    }
    // y-range: fit the solution on 0.5 ≤ x ≤ 6 (capped), at least ±4.
    let ym = 4;
    for (let i = 0; i <= 60; i++) {
      const v = Math.abs(s.ec(0.5 + (5.5 * i) / 60));
      if (Number.isFinite(v)) ym = Math.max(ym, Math.min(40, v * 1.15));
    }
    const fr = frame({ x: 44, y: 16, w: cw - 60, h: ch - 46, x0: 0, x1: 6, y0: -ym, y1: ym });
    drawAxes(ctx, fr, { xLabel: "x", yLabel: "y(x)" });
    ctx.save();
    ctx.beginPath();
    ctx.rect(fr.x, fr.y, fr.w, fr.h);
    ctx.clip();
    ctx.strokeStyle = C.red;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    let on = false;
    for (let i = 1; i <= 900; i++) {
      const x = (6 * i) / 900;
      const y = s.ec(x);
      if (!Number.isFinite(y) || Math.abs(y) > 200) {
        on = false;
        continue;
      }
      if (on) ctx.lineTo(fr.X(x), fr.Y(y));
      else ctx.moveTo(fr.X(x), fr.Y(y));
      on = true;
    }
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(fr.X(1), fr.Y(s.ec(1)), 5, 0, Math.PI * 2);
    ctx.fillStyle = C.amber;
    ctx.fill();
    label(ctx, fr.X(1) + 8, fr.Y(s.ec(1)) - 12, "initial conditions at x = 1", C.amber);
    label(ctx, fr.x + 8, fr.y + fr.h - 12, "x > 0 only: ln x and xᵐ need it", C.muted);
  });

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (mode !== "slope" || !P) return;
    const { x, y } = pointerXY(e);
    const q: [number, number] = [Math.round(P.invX(x) * 10) / 10, Math.round(P.invY(y) * 10) / 10];
    setSeeds((s) => [...s, q].slice(-6));
    setPreset("");
  }

  function applyPreset(k: string) {
    const q = PRESETS.find((p) => p.key === k);
    if (!q) return;
    setMode(q.mode);
    if (q.ode) setOdeKey(q.ode);
    if (q.seeds) setSeeds(q.seeds);
    if (q.a !== undefined) setA(q.a);
    if (q.b !== undefined) setB(q.b);
    if (q.y0 !== undefined) setY0(q.y0);
    if (q.v0 !== undefined) setV0(q.v0);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
    if (typeof d.a === "number" && typeof d.b === "number") {
      setMode("ec");
      setA(d.a);
      setB(d.b);
      if (typeof d.y0 === "number") setY0(d.y0);
      if (typeof d.v0 === "number") setV0(d.v0);
      setPreset("");
    }
  });

  const rootText = r.kind === "real" ? `m = ${fmt(r.m1, 3)}, ${fmt(r.m2, 3)}` : r.kind === "repeated" ? `m = ${fmt(r.m, 3)} (twice)` : `m = ${fmt(r.al, 3)} ± ${fmt(r.be, 3)}i`;
  const form =
    r.kind === "real"
      ? `y = c₁x^${fmt(r.m1, 2)} + c₂x^${fmt(r.m2, 2)}`
      : r.kind === "repeated"
        ? `y = (c₁ + c₂ ln x)·x^${fmt(r.m, 2)}`
        : `y = x^${fmt(r.al, 2)}[c₁cos(${fmt(r.be, 2)} ln x) + c₂sin(${fmt(r.be, 2)} ln x)]`;
  const story =
    mode === "slope"
      ? { title: ode.kind, body: `General solution: ${ode.general}. Each curve is one value of C - tap the plane to draw another.` }
      : { title: r.kind === "real" ? "Real, distinct roots" : r.kind === "repeated" ? "Repeated root" : "Complex roots", body: `m² ${sgn(a - 1, 2)}m ${sgn(b, 2)} = 0 → ${rootText}. So ${form}.` };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={mode === "slope" ? `Slope field of ${ode.label}.` : `Solution of x²y″ + ${a}xy′ + ${b}y = 0.`}
          onPointerDown={onDown}
          cursor={mode === "slope" ? "copy" : undefined}
        />
      }
      legend={
        mode === "slope" ? (
          <>
            <Legend swatch="border-t-2 border-white/40" label="Slope f(x, y)" />
            <Legend swatch="border-t-2 border-[#FF5A5F]" label="Solution curves (tap to add)" />
          </>
        ) : (
          <>
            <Legend swatch="border-t-2 border-[#FF5A5F]" label="y(x)" />
            <Legend swatch="border-t-4 border-[#FCD34D]" label="y(1), y′(1)" />
          </>
        )
      }
      controls={
        <>
          <Segmented value={mode} options={[["slope", "First order: slope field"], ["ec", "Euler-Cauchy"]]} onChange={(v) => { setMode(v); setPreset(""); }} />
          {mode === "slope" ? (
            <>
              <Select label="Equation" value={odeKey} options={FIRST_ORDER.map((o) => [o.key, o.label])} onChange={(v) => { setOdeKey(v); setPreset(""); }} />
              <button type="button" onClick={() => setSeeds([])} className="rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-bold text-white/80 hover:bg-white/[0.12]">
                Clear the curves
              </button>
            </>
          ) : (
            <>
              <p className="font-mono text-[12px] text-white/80">
                x²y″ {sgn(a, 1)}·xy′ {sgn(b, 1)}·y = 0
              </p>
              <LabSlider label="a" value={a} min={-4} max={6} step={0.5} display={fmt(a, 1)} onChange={(v) => { setA(v); setPreset(""); }} />
              <LabSlider label="b" value={b} min={-6} max={10} step={0.5} display={fmt(b, 1)} onChange={(v) => { setB(v); setPreset(""); }} />
              <LabSlider label="y(1)" value={y0} min={-8} max={8} step={0.1} display={fmt(y0, 1)} onChange={setY0} />
              <LabSlider label="y′(1)" value={v0} min={-8} max={8} step={0.1} display={fmt(v0, 1)} onChange={setV0} />
            </>
          )}
        </>
      }
      story={story}
      stats={
        mode === "slope"
          ? [
              { k: "Equation", v: ode.label, small: true },
              { k: "General solution", v: ode.general, small: true, tone: "amber" },
              { k: "Curves", v: String(seeds.length) },
              { k: "Type", v: ode.kind.split(":")[0], small: true },
            ]
          : [
              { k: "Indicial roots", v: rootText, tone: "amber", small: true },
              { k: "Case", v: r.kind === "real" ? "Real, distinct" : r.kind === "repeated" ? "Repeated" : "Complex", small: true },
              { k: "y(2)", v: fmt(ec(2), 4) },
              { k: "y(5)", v: fmt(ec(5), 4) },
            ]
      }
      tour={TOUR}
      formulas={
        mode === "slope" ? (
          <>
            <p>Linear: y′ + P(x)y = Q(x) → IF = e^(∫P dx), y·IF = ∫Q·IF dx + C</p>
            <p>Separable: y′ = g(x)h(y) → ∫dy/h(y) = ∫g(x)dx</p>
            <p>Exact: M dx + N dy = 0 with ∂M/∂y = ∂N/∂x</p>
            <p className="mt-2">
              {ode.label} → <b>{ode.general}</b>
            </p>
          </>
        ) : (
          <>
            <p>y = xᵐ → m(m − 1) {sgn(a, 2)}m {sgn(b, 2)} = 0</p>
            <p>
              m² {sgn(a - 1, 2)}m {sgn(b, 2)} = 0 → <b>{rootText}</b>
            </p>
            <p>
              <b>{form}</b>
            </p>
            <p className="mt-2 text-white/50">x = eᵗ turns it into y″ + (a − 1)y′ + by = 0 in t (constant coefficients)</p>
          </>
        )
      }
    />
  );
}
