"use client";

import { useRef, useState } from "react";
import { apply2, det2, eigen2, tr2, type M2 } from "@/lib/lab/maths/linalg";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, arrow, drawPlaneGrid, fmt, label, plane, pointerXY, sgn, type Plane } from "../plane";

/**
 * Eigenvalues and eigenvectors of a 2×2 matrix: swing a unit probe v
 * round the circle and watch Av. Where Av lines up with v, v is an
 * eigenvector and the stretch is λ. The unit circle's image (an ellipse)
 * and the eigen-directions are drawn; complex eigenvalues have none.
 */

const PRESETS: { key: string; label: string; m: M2; deg: number }[] = [
  { key: "sym", label: "Symmetric", m: [[2, 1], [1, 2]], deg: 20 },
  { key: "tri", label: "Triangular", m: [[3, 1], [0, 2]], deg: 60 },
  { key: "neg", label: "λ of both signs", m: [[1, 2], [2, 1]], deg: 100 },
  { key: "sing", label: "Singular (λ = 0)", m: [[1, 2], [2, 4]], deg: 30 },
  { key: "cplx", label: "Complex λ (rotation)", m: [[1, -1.5], [1.5, 1]], deg: 30 },
  { key: "def", label: "Repeated λ, defective", m: [[2, 1], [0, 2]], deg: 40 },
  { key: "scalar", label: "Scalar matrix 2I", m: [[2, 0], [0, 2]], deg: 40 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Most vectors get turned",
    body: "Swing the amber probe v round the circle (drag it, or use the slider). Av, in pink, usually points somewhere else. Only along special directions does Av stay on v's line - those are the eigenvectors.",
    preset: "sym",
  },
  {
    stage: "Basics",
    title: "Av = λv",
    body: "When v lines up with Av it turns green, and the stretch factor is the eigenvalue λ. For a symmetric matrix the two eigen-directions are perpendicular and λ is real.",
    preset: "sym",
  },
  {
    stage: "Core",
    title: "Sum = trace, product = det",
    body: "λ₁ + λ₂ = trace (a₁₁ + a₂₂) and λ₁λ₂ = det A, straight from λ² − (tr A)λ + det A = 0. For a triangular matrix the eigenvalues are just the diagonal entries.",
    preset: "tri",
  },
  {
    stage: "Core",
    title: "λ = 0 ⇔ singular",
    body: "If det A = 0 one eigenvalue is 0: a whole direction is squashed to the origin. A matrix is invertible exactly when 0 is not an eigenvalue.",
    preset: "sing",
  },
  {
    stage: "Advanced",
    title: "Complex eigenvalues: no real direction survives",
    body: "When (tr A)² < 4 det A the roots are a ± ib. The matrix rotates every vector, so no probe ever lines up with its image. Real matrices have complex eigenvalues in conjugate pairs.",
    preset: "cplx",
  },
  {
    stage: "Advanced",
    title: "Repeated λ: one direction or all of them",
    body: "[2 1; 0 2] has λ = 2 twice but only one eigen-direction (defective - not diagonalisable). 2I has λ = 2 twice and every vector is an eigenvector. Algebraic and geometric multiplicity differ in the first case.",
    preset: "def",
  },
];

export default function EigenSim({ tab }: { tab: number }) {
  const [m, setM] = useState<M2>([[2, 1], [1, 2]]);
  const [deg, setDeg] = useState(20);
  const [preset, setPreset] = useState("sym");
  const eig = eigen2(m);
  const tr = tr2(m);
  const det = det2(m);
  const th = (deg * Math.PI) / 180;
  const v: [number, number] = [Math.cos(th), Math.sin(th)];
  const Av = apply2(m, v);
  const nAv = Math.hypot(Av[0], Av[1]);
  const cross = v[0] * Av[1] - v[1] * Av[0];
  const aligned = Math.abs(cross) < 0.035 * Math.max(1, nAv);
  const stretch = v[0] * Av[0] + v[1] * Av[1];

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const dragging = useRef(false);
  const st = useRef({ m, eig, v, Av, aligned, stretch });
  st.current = { m, eig, v, Av, aligned, stretch };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    // Fit the image of the unit circle (the largest column norm bounds it) so big matrices stay on screen.
    const big = Math.max(Math.hypot(s.m[0][0], s.m[1][0]) + Math.hypot(s.m[0][1], s.m[1][1]), 1);
    const p = plane(cw, ch, { span: Math.min(12, Math.max(3.6, big * 1.15)) });
    pl.current = p;
    ctx.clearRect(0, 0, cw, ch);
    drawPlaneGrid(ctx, p);
    // Unit circle and its image under A
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.X(0), p.Y(0), p.s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(249,168,212,0.5)";
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      const [x, y] = apply2(s.m, [Math.cos(a), Math.sin(a)]);
      if (i) ctx.lineTo(p.X(x), p.Y(y));
      else ctx.moveTo(p.X(x), p.Y(y));
    }
    ctx.stroke();
    ctx.restore();
    if (s.eig.kind === "real") {
      const dirs: [[number, number], string, number][] = [];
      if (s.eig.scalar) {
        ctx.fillStyle = "rgba(110,231,183,0.06)";
        ctx.fillRect(0, 0, cw, ch);
      } else {
        dirs.push([s.eig.v1, C.blue, s.eig.l1]);
        if (s.eig.v2) dirs.push([s.eig.v2, C.violet, s.eig.l2]);
      }
      for (const [d, col, l] of dirs) {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(p.X(-20 * d[0]), p.Y(-20 * d[1]));
        ctx.lineTo(p.X(20 * d[0]), p.Y(20 * d[1]));
        ctx.stroke();
        ctx.restore();
        const r = Math.min(3, Math.max(1.4, Math.abs(l)));
        label(ctx, p.X(r * d[0]) + 8, p.Y(r * d[1]) + (col === C.blue ? -12 : 12), `λ = ${fmt(l, 2)}`, col);
      }
    }
    const good = s.aligned;
    arrow(ctx, p.X(0), p.Y(0), p.X(s.Av[0]), p.Y(s.Av[1]), good ? C.green : C.pink, 3.2, 12);
    arrow(ctx, p.X(0), p.Y(0), p.X(s.v[0]), p.Y(s.v[1]), C.amber, 3, 11);
    ctx.beginPath();
    ctx.arc(p.X(s.v[0]), p.Y(s.v[1]), 7, 0, Math.PI * 2);
    ctx.fillStyle = C.amber;
    ctx.fill();
    label(ctx, p.X(s.v[0]) + 10, p.Y(s.v[1]) - 10, "v", C.amber);
    label(ctx, p.X(s.Av[0]) + 10, p.Y(s.Av[1]) + 12, good ? `Av = ${fmt(s.stretch, 2)}·v  ✓ eigenvector` : "Av", good ? C.green : C.pink);
  });

  function probeFrom(e: React.PointerEvent<HTMLCanvasElement>) {
    const p = pl.current;
    if (!p) return;
    const { x, y } = pointerXY(e);
    let d = (Math.atan2(p.invY(y), p.invX(x)) * 180) / Math.PI;
    if (d < 0) d += 360;
    setDeg(Math.round(d));
  }
  function setEntry(i: 0 | 1, j: 0 | 1, val: number) {
    const n: M2 = [[...m[0]], [...m[1]]] as M2;
    n[i][j] = val;
    setM(n);
    setPreset("");
  }
  function applyPreset(key: string) {
    const q = PRESETS.find((r) => r.key === key);
    if (!q) return;
    setM([[...q.m[0]], [...q.m[1]]] as M2);
    setDeg(q.deg);
    setPreset(key);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
    if (typeof d.a === "number") {
      setM([[d.a, d.b ?? 0], [d.c ?? 0, d.d ?? 0]]);
      setPreset("");
    }
  });

  const lam =
    eig.kind === "real"
      ? { l1: fmt(eig.l1, 3), l2: fmt(eig.l2, 3) }
      : { l1: `${fmt(eig.re, 2)} + ${fmt(eig.im, 2)}i`, l2: `${fmt(eig.re, 2)} − ${fmt(eig.im, 2)}i` };
  const story =
    eig.kind === "complex"
      ? { title: "Complex eigenvalues", body: `(tr A)² − 4 det A = ${fmt(tr * tr - 4 * det, 2)} < 0, so λ = ${lam.l1}, ${lam.l2}. A rotates every vector: no real direction is left on its own line.`, hot: true }
      : aligned
        ? { title: "Found an eigenvector", body: `At θ = ${deg}°, Av = ${fmt(stretch, 3)}·v - v lies along an eigen-direction and the stretch ${fmt(stretch, 3)} is its eigenvalue.` }
        : eig.scalar
          ? { title: "Every vector is an eigenvector", body: `A = ${fmt(eig.l1, 2)}I scales the whole plane equally, so Av is always ${fmt(eig.l1, 2)}·v.` }
          : { title: "Not an eigenvector", body: `Av points ${fmt((Math.atan2(cross, stretch) * 180) / Math.PI, 1)}° away from v. Swing the probe onto a dashed line to find where Av = λv.` };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={`Probe vector at ${deg} degrees and its image under A.`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            probeFrom(e);
          }}
          onPointerMove={(e) => dragging.current && probeFrom(e)}
          onPointerUp={() => (dragging.current = false)}
          cursor="crosshair"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-[#FCD34D]" label="Unit probe v (drag)" />
          <Legend swatch="border-t-2 border-[#F9A8D4]" label="Av" />
          <Legend swatch="border-t-2 border-dashed border-[#7CC4FF]" label="Eigen-directions" />
          <Legend swatch="border-t-2 border-[#F9A8D4]/50" label="Image of the unit circle" />
        </>
      }
      controls={
        <>
          <p className="text-[13px] font-semibold text-white/85">Matrix A</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            {([
              [0, 0, "a₁₁"],
              [0, 1, "a₁₂"],
              [1, 0, "a₂₁"],
              [1, 1, "a₂₂"],
            ] as const).map(([i, j, k]) => (
              <LabSlider key={k} label={k} value={m[i][j]} min={-4} max={8} step={0.25} display={fmt(m[i][j], 2)} onChange={(val) => setEntry(i, j, val)} />
            ))}
          </div>
          <LabSlider label="Probe angle θ" value={deg} min={0} max={359} step={1} display={`${deg}°`} hint="Or drag anywhere on the plane." onChange={setDeg} />
        </>
      }
      story={story}
      stats={[
        { k: "λ₁", v: lam.l1, tone: "amber", small: eig.kind === "complex" },
        { k: "λ₂", v: lam.l2, tone: "amber", small: eig.kind === "complex" },
        { k: "λ₁ + λ₂ = tr A", v: fmt(tr, 3) },
        { k: "λ₁ · λ₂ = det A", v: fmt(det, 3) },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>
            det(A − λI) = λ² − ({fmt(tr, 2)})λ {sgn(det, 2)} = 0
          </p>
          <p>
            Δ = (tr A)² − 4 det A = <b>{fmt(tr * tr - 4 * det, 3)}</b> → {eig.kind === "complex" ? "complex pair" : Math.abs(tr * tr - 4 * det) < 1e-7 ? "repeated root" : "two real roots"}
          </p>
          <p>
            λ = <b>{lam.l1}</b>, <b>{lam.l2}</b>
          </p>
          {eig.kind === "real" && !eig.scalar && (
            <p>
              v₁ ≈ ({fmt(eig.v1[0], 3)}, {fmt(eig.v1[1], 3)}){eig.v2 ? `, v₂ ≈ (${fmt(eig.v2[0], 3)}, ${fmt(eig.v2[1], 3)})` : " - only one direction"}
            </p>
          )}
          <p className="mt-2 text-white/50">Same eigenvectors, new eigenvalues:</p>
          <p>
            A⁻¹ → 1/λ · Aᵏ → λᵏ · A + kI → λ + k · kA → kλ
          </p>
          <p className="text-white/50">Aᵀ has the same λ but, in general, different eigenvectors</p>
          {eig.kind === "real" && (
            <p className="text-white/60">
              e.g. A² has λ = {fmt(eig.l1 ** 2, 3)}, {fmt(eig.l2 ** 2, 3)}
              {Math.abs(det) > 1e-9 ? `; A⁻¹ has λ = ${fmt(1 / eig.l1, 3)}, ${fmt(1 / eig.l2, 3)}` : "; A⁻¹ doesn't exist"}
            </p>
          )}
        </>
      }
    />
  );
}
