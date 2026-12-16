"use client";

import { useMemo, useRef, useState } from "react";
import { POLE_FNS, abs, add, circleIntegral, fmtC, mul, type Cx } from "@/lib/lab/maths/complex";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, drawPlaneGrid, fmt, label, plane, pointerXY, type Plane } from "../plane";
import { Select } from "../ui";

/**
 * Laurent series about z = 0 and the residue theorem. Drag the poles; the
 * circles |z| = |a| and |z| = |b| split the plane into the regions where a
 * different expansion of f holds. The contour |z| = R picks up the
 * residues of the poles inside it: ∮ f dz = 2πi Σ Res - which is also 2πi
 * times the 1/z coefficient of the Laurent series valid on the contour.
 */

const PRESETS: { key: string; label: string; fn: string; a: Cx; b: Cx; R: number }[] = [
  { key: "taylor", label: "|z| < |a|: Taylor", fn: "two", a: [1, 0], b: [2.5, 0], R: 0.7 },
  { key: "laurent", label: "|a| < |z| < |b|: Laurent", fn: "two", a: [1, 0], b: [2.5, 0], R: 1.8 },
  { key: "outer", label: "|z| > |b|: residues cancel", fn: "two", a: [1, 0], b: [2.5, 0], R: 3.2 },
  { key: "cplx", label: "Poles off the axis", fn: "two", a: [0, 1], b: [0, -1], R: 1.6 },
  { key: "double", label: "Double pole", fn: "double", a: [0.6, 0.4], b: [2.2, -0.6], R: 1.3 },
  { key: "exp", label: "eᶻ/(z − a)", fn: "exp", a: [0.8, 0.5], b: [3, 3], R: 1.5 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Inside the smallest pole: a Taylor series",
    body: "f = 1/((z − 1)(z − 2.5)) is analytic for |z| < 1, so about 0 it has an ordinary Taylor series - only zⁿ, n ≥ 0. No 1/z term, and no pole inside the contour: ∮ = 0.",
    preset: "taylor",
  },
  {
    stage: "Basics",
    title: "Between the poles: a Laurent series",
    body: "For 1 < |z| < 2.5 the expansion of 1/(z − 1) must use powers of 1/z, while 1/(z − 2.5) still uses zⁿ. Both kinds appear - a Laurent series - and the 1/z coefficient is the residue at z = 1.",
    preset: "laurent",
  },
  {
    stage: "Core",
    title: "The residue theorem",
    body: "∮_C f dz = 2πi × (sum of residues of the poles inside C). For a simple pole, Res = lim (z − a)f(z): here 1/(a − b). Drag a pole outside the contour and its residue drops out.",
    preset: "laurent",
  },
  {
    stage: "Core",
    title: "Outside every pole: the residues cancel",
    body: "For |z| > 2.5 both poles are inside and Res(1) + Res(2.5) = 1/(−1.5) + 1/1.5 = 0, so ∮ = 0. f behaves like 1/z² at infinity, so its expansion there starts at z⁻².",
    preset: "outer",
  },
  {
    stage: "Advanced",
    title: "Poles at ±i",
    body: "1/(z² + 1) = 1/((z − i)(z + i)). Residues 1/(2i) and −1/(2i): a circle of radius > 1 round the origin gives 0, but one that catches only z = i gives 2πi·1/(2i) = π.",
    preset: "cplx",
  },
  {
    stage: "Advanced",
    title: "A double pole",
    body: "For a pole of order m: Res = (1/(m − 1)!) lim d^(m−1)/dz^(m−1) [(z − a)ᵐ f]. For 1/((z − a)²(z − b)) at a that's d/dz[1/(z − b)] = −1/(a − b)².",
    preset: "double",
  },
];

export default function ResidueSim({ tab }: { tab: number }) {
  const [fk, setFk] = useState("two");
  const [a, setA] = useState<Cx>([1, 0]);
  const [b, setB] = useState<Cx>([2.5, 0]);
  const [R, setR] = useState(1.8);
  const [preset, setPreset] = useState("laurent");
  const F = POLE_FNS.find((q) => q.key === fk)!;
  const hasB = F.orders[1] !== null;
  const [ra, rb] = F.res(a, b);
  const ia = abs(a) < R;
  const ib = hasB && abs(b) < R;
  const onC = Math.abs(abs(a) - R) < 0.05 || (hasB && Math.abs(abs(b) - R) < 0.05);
  let sum: Cx = [0, 0];
  if (ia) sum = add(sum, ra);
  if (ib && rb) sum = add(sum, rb);
  const theory = mul([0, 2 * Math.PI], sum);
  const numeric = useMemo<Cx>(() => (onC ? [NaN, NaN] : circleIntegral((z) => F.f(z, a, b), [0, 0], R, 2048)), [F, a, b, R, onC]);
  const radii = [abs(a), ...(hasB ? [abs(b)] : [])].sort((x, y) => x - y);
  const region = R < radii[0] ? 0 : radii.length > 1 && R < radii[1] ? 1 : radii.length;

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const drag = useRef<"a" | "b" | null>(null);
  const st = useRef({ a, b, R, hasB, radii, ia, ib, region });
  st.current = { a, b, R, hasB, radii, ia, ib, region };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    const P = plane(cw, ch, { span: 3.6 });
    pl.current = P;
    ctx.clearRect(0, 0, cw, ch);
    // Region shading for expansions about 0
    const fills = ["rgba(110,231,183,0.08)", "rgba(252,211,77,0.08)", "rgba(196,181,253,0.07)"];
    const rr = [...s.radii];
    ctx.save();
    ctx.fillStyle = fills[rr.length === 1 ? 1 : 2];
    ctx.fillRect(0, 0, cw, ch);
    for (let i = rr.length - 1; i >= 0; i--) {
      ctx.beginPath();
      ctx.arc(P.X(0), P.Y(0), rr[i] * P.s, 0, Math.PI * 2);
      ctx.fillStyle = "#1c1819";
      ctx.fill();
      ctx.fillStyle = fills[i];
      ctx.fill();
    }
    ctx.restore();
    drawPlaneGrid(ctx, P);
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    for (const r of rr) {
      ctx.beginPath();
      ctx.arc(P.X(0), P.Y(0), r * P.s, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // Contour
    ctx.beginPath();
    ctx.arc(P.X(0), P.Y(0), s.R * P.s, 0, Math.PI * 2);
    ctx.strokeStyle = C.blue;
    ctx.lineWidth = 3;
    ctx.stroke();
    label(ctx, P.X(0) + s.R * P.s * 0.72 + 6, P.Y(0) - s.R * P.s * 0.72, `|z| = ${fmt(s.R, 2)}`, C.blue);
    const pole = (z: Cx, name: string, inside: boolean) => {
      const x = P.X(z[0]);
      const y = P.Y(z[1]);
      ctx.save();
      ctx.strokeStyle = inside ? C.red : "rgba(255,255,255,0.7)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 7);
      ctx.lineTo(x + 7, y + 7);
      ctx.moveTo(x - 7, y + 7);
      ctx.lineTo(x + 7, y - 7);
      ctx.stroke();
      ctx.restore();
      label(ctx, x + 12, name === "a" ? y - 12 : y + 16, `${name} = ${fmtC(z, 2)}${inside ? " (inside)" : ""}`, inside ? C.red : C.muted);
    };
    pole(s.a, "a", s.ia);
    if (s.hasB) pole(s.b, "b", s.ib);
    const name = s.region === 0 ? "Taylor disc" : s.region === s.radii.length ? "outer region" : "Laurent annulus";
    label(ctx, 12, 16, `Contour lies in the ${name} (expansions about z = 0)`, C.muted);
  });

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (!P) return;
    const { x, y } = pointerXY(e);
    const r = e.pointerType === "touch" ? 40 : 24;
    const da = Math.hypot(x - P.X(a[0]), y - P.Y(a[1]));
    const db = hasB ? Math.hypot(x - P.X(b[0]), y - P.Y(b[1])) : Infinity;
    if (Math.min(da, db) > r) return;
    drag.current = da <= db ? "a" : "b";
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (!drag.current || !P) return;
    const { x, y } = pointerXY(e);
    const q: Cx = [Math.round(P.invX(x) * 10) / 10, Math.round(P.invY(y) * 10) / 10];
    const other = drag.current === "a" ? b : a;
    if (Math.hypot(q[0] - other[0], q[1] - other[1]) < 0.2) return;
    if (drag.current === "a") setA(q);
    else setB(q);
    setPreset("");
  }
  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setFk(q.fn);
    setA(q.a);
    setB(q.b);
    setR(q.R);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const inside = [ia ? "a" : null, ib ? "b" : null].filter(Boolean).join(" and ") || "none";
  const story = onC
    ? { title: "A pole is on the contour", body: "The integral isn't defined with a pole on C. Change the radius a little.", hot: true }
    : { title: inside === "none" ? "No poles inside: ∮ = 0" : `Poles inside: ${inside}`, body: `Σ Res inside = ${fmtC(sum, 4)}, so ∮ f dz = 2πi·Σ Res = ${fmtC(theory, 4)}. The numerical integral round |z| = ${fmt(R, 2)} gives ${fmtC(numeric, 4)}.`, hot: inside !== "none" };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={`${F.label} with poles at ${fmtC(a)}${hasB ? ` and ${fmtC(b)}` : ""}, contour |z| = ${R}.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drag.current = null)}
          cursor="grab"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-[#7CC4FF]" label="Contour |z| = R" />
          <Legend swatch="border-t-4 border-[#FF5A5F]" label="Poles (drag)" />
          <Legend swatch="border-t-4 border-[#6EE7B7]/40" label="Taylor disc" />
          <Legend swatch="border-t-4 border-[#FCD34D]/40" label="Laurent annulus" />
        </>
      }
      controls={
        <>
          <Select label="f(z)" value={fk} options={POLE_FNS.map((q) => [q.key, q.label])} onChange={(v) => { setFk(v); setPreset(""); }} />
          <LabSlider label="Contour radius R" value={R} min={0.2} max={3.5} step={0.05} display={fmt(R, 2)} onChange={(v) => { setR(v); setPreset(""); }} />
          <p className="text-[12px] text-white/50">Drag the poles anywhere in the plane.</p>
        </>
      }
      story={story}
      stats={[
        { k: `Res at a (order ${F.orders[0]})`, v: fmtC(ra, 4), small: true },
        { k: hasB ? `Res at b (order ${F.orders[1]})` : "Res at b", v: hasB && rb ? fmtC(rb, 4) : "-", small: true },
        { k: "2πi Σ Res inside", v: onC ? "undefined" : fmtC(theory, 4), tone: "amber", small: true },
        { k: "Numerical ∮", v: onC ? "undefined" : fmtC(numeric, 4), small: true },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>f(z) = {F.label}</p>
          <p>Simple pole: Res = lim (z − a)·f(z) · or p(a)/q′(a) for f = p/q</p>
          <p>Order m: Res = 1/(m − 1)! · lim d^(m−1)/dz^(m−1) [(z − a)ᵐ f(z)]</p>
          <p>
            ∮_{"|z| = R"} f dz = 2πi Σ Res = <b>{onC ? "undefined" : fmtC(theory, 4)}</b>
          </p>
          <p className="mt-2 text-white/50">1/(z − a) = (1/z)·Σ (a/z)ⁿ for |z| &gt; |a| · = −(1/a)·Σ (z/a)ⁿ for |z| &lt; |a|</p>
        </>
      }
    />
  );
}
