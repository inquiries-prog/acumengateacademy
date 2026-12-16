"use client";

import { useMemo, useRef, useState } from "react";
import { NUMERATORS, abs, circleIntegral, div, fmtC, mul, sub, type Cx } from "@/lib/lab/maths/complex";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, arrow, drawPlaneGrid, fmt, handle, label, plane, pointerXY, type Plane } from "../plane";
import { Segmented, Select } from "../ui";

/**
 * Cauchy's integral theorem and formula: ∮_C f(z)/(z − a)ⁿ dz round a
 * circle C, worked out numerically and compared with the theory -
 * 0 when the pole a is outside, 2πi f(a) (n = 1) or 2πi f′(a) (n = 2) when
 * it's inside. Drag the pole across the contour and watch the jump.
 */

const PRESETS: { key: string; label: string; num: string; n: 1 | 2; a: Cx; c: Cx; R: number }[] = [
  { key: "out", label: "Pole outside: ∮ = 0", num: "exp", n: 1, a: [2.4, 0.8], c: [0, 0], R: 1.5 },
  { key: "in1", label: "Pole inside: 2πi·f(a)", num: "one", n: 1, a: [0.4, 0.3], c: [0, 0], R: 1.5 },
  { key: "exp", label: "∮ eᶻ/(z − a) dz", num: "exp", n: 1, a: [0.5, 0.5], c: [0, 0], R: 1.5 },
  { key: "deriv", label: "Double pole: 2πi·f′(a)", num: "z2", n: 2, a: [0.5, 0], c: [0, 0], R: 1.5 },
  { key: "cos", label: "∮ cos z/(z − a)² dz", num: "cos", n: 2, a: [0, 0], c: [0, 0], R: 1 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Analytic inside: the integral is 0",
    body: "If g is analytic on and inside a closed curve C, ∮_C g dz = 0 (Cauchy's theorem). With the pole a outside the circle, eᶻ/(z − a) is analytic inside, and the numerical integral is 0.",
    preset: "out",
  },
  {
    stage: "Basics",
    title: "Bring the pole inside",
    body: "Drag the pole across the circle. The moment it's inside, ∮ dz/(z − a) jumps from 0 to 2πi - whatever the circle's size or position. That 2πi comes from going once round the pole.",
    preset: "in1",
  },
  {
    stage: "Core",
    title: "Cauchy's integral formula",
    body: "For f analytic inside C and a inside, ∮ f(z)/(z − a) dz = 2πi·f(a). The integral only 'sees' the value of f at the pole. With f = eᶻ the answer is 2πi·eᵃ.",
    preset: "exp",
  },
  {
    stage: "Core",
    title: "Higher powers: derivatives",
    body: "∮ f(z)/(z − a)² dz = 2πi·f′(a), and in general ∮ f(z)/(z − a)ⁿ⁺¹ dz = 2πi·f⁽ⁿ⁾(a)/n!. With f = z² + 1 and a = 0.5: 2πi·(2·0.5) = 2πi.",
    preset: "deriv",
  },
  {
    stage: "Advanced",
    title: "A typical GATE integral",
    body: "∮_{|z| = 1} cos z / z² dz: the pole z = 0 is a double pole inside, so it's 2πi·(cos)′(0) = 2πi·(−sin 0) = 0. Zero - but for a different reason than Cauchy's theorem.",
    preset: "cos",
  },
  {
    stage: "Advanced",
    title: "On the contour: undefined",
    body: "If the pole sits exactly on C the integral doesn't exist as an ordinary integral. GATE questions always put poles clearly inside or outside - check |a − centre| against R first.",
    preset: "in1",
  },
];

export default function CauchySim({ tab }: { tab: number }) {
  const [numKey, setNumKey] = useState("exp");
  const [n, setN] = useState<1 | 2>(1);
  const [a, setA] = useState<Cx>([2.4, 0.8]);
  const [c, setC] = useState<Cx>([0, 0]);
  const [R, setR] = useState(1.5);
  const [preset, setPreset] = useState("out");
  const N = NUMERATORS.find((q) => q.key === numKey)!;
  const d = abs(sub(a, c));
  const onC = Math.abs(d - R) < 0.05;
  const inside = d < R;
  const numeric = useMemo<Cx>(() => {
    if (onC) return [NaN, NaN];
    return circleIntegral((z) => {
      const za = sub(z, a);
      return div(N.f(z), n === 1 ? za : mul(za, za));
    }, c, R);
  }, [N, n, a, c, R, onC]);
  const theory: Cx = inside ? mul([0, 2 * Math.PI], n === 1 ? N.f(a) : N.d1(a)) : [0, 0];

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const drag = useRef<"pole" | "centre" | null>(null);
  const st = useRef({ a, c, R, inside, onC });
  st.current = { a, c, R, inside, onC };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    const s = st.current;
    const P = plane(cw, ch, { span: 3 });
    pl.current = P;
    ctx.clearRect(0, 0, cw, ch);
    drawPlaneGrid(ctx, P);
    ctx.beginPath();
    ctx.arc(P.X(s.c[0]), P.Y(s.c[1]), s.R * P.s, 0, Math.PI * 2);
    ctx.fillStyle = s.inside ? "rgba(255,90,95,0.08)" : "rgba(124,196,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = s.onC ? C.amber : C.blue;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Direction arrows (anticlockwise)
    for (let k = 0; k < 4; k++) {
      const t = (k * Math.PI) / 2 + 0.5 + (playing ? time * 0.6 : 0);
      const x = s.c[0] + s.R * Math.cos(t);
      const y = s.c[1] + s.R * Math.sin(t);
      arrow(ctx, P.X(x), P.Y(y), P.X(x) - Math.sin(t) * 16, P.Y(y) - Math.cos(t) * 16, C.blue, 2.5, 9);
    }
    handle(ctx, P.X(s.c[0]), P.Y(s.c[1]), "rgba(255,255,255,0.8)");
    // Pole
    const px = P.X(s.a[0]);
    const py = P.Y(s.a[1]);
    ctx.save();
    ctx.strokeStyle = C.red;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px - 7, py - 7);
    ctx.lineTo(px + 7, py + 7);
    ctx.moveTo(px - 7, py + 7);
    ctx.lineTo(px + 7, py - 7);
    ctx.stroke();
    ctx.restore();
    label(ctx, px + 12, py - 12, `pole a = ${fmtC(s.a, 2)} (drag)`, C.red);
    label(ctx, 12, 16, s.onC ? "Pole on C - the integral is undefined" : s.inside ? "Pole INSIDE C" : "Pole OUTSIDE C", s.onC ? C.amber : s.inside ? C.red : C.blue);
  });

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (!P) return;
    const { x, y } = pointerXY(e);
    const dp = Math.hypot(x - P.X(a[0]), y - P.Y(a[1]));
    const dc = Math.hypot(x - P.X(c[0]), y - P.Y(c[1]));
    drag.current = dp < (e.pointerType === "touch" ? 40 : 24) ? "pole" : dc < (e.pointerType === "touch" ? 40 : 24) ? "centre" : "pole";
    e.currentTarget.setPointerCapture(e.pointerId);
    onMove(e);
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (!drag.current || !P) return;
    const { x, y } = pointerXY(e);
    const q: Cx = [Math.round(P.invX(x) * 20) / 20, Math.round(P.invY(y) * 20) / 20];
    if (drag.current === "pole") setA(q);
    else setC(q);
    setPreset("");
  }
  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setNumKey(q.num);
    setN(q.n);
    setA(q.a);
    setC(q.c);
    setR(q.R);
    setPreset(k);
  }
  useTabLoad(tab, (dd) => {
    if (typeof dd.preset === "number" && PRESETS[dd.preset]) applyPreset(PRESETS[dd.preset].key);
  });

  const integrand = `${N.label === "1" ? "1" : `(${N.label})`}/(z − a)${n === 2 ? "²" : ""}`;
  const story = onC
    ? { title: "Pole on the contour", body: "The integrand blows up on C itself, so the integral isn't defined. Move the pole off the circle.", hot: true }
    : inside
      ? { title: n === 1 ? "Cauchy's integral formula" : "Formula for the derivative", body: `a is inside C, so ∮ ${integrand} dz = 2πi·${n === 1 ? "f(a)" : "f′(a)"} = ${fmtC(theory, 4)}. The numerical integral agrees: ${fmtC(numeric, 4)}.`, hot: true }
      : { title: "Cauchy's theorem: ∮ = 0", body: `a is outside C, so ${integrand} is analytic on and inside C and the integral vanishes. Numerically: ${fmtC(numeric, 6)}.` };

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
          label={`Contour |z − ${fmtC(c)}| = ${R} with a pole at ${fmtC(a)}.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drag.current = null)}
          cursor="grab"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-[#7CC4FF]" label="Contour C, anticlockwise (drag its centre)" />
          <Legend swatch="border-t-4 border-[#FF5A5F]" label="Pole a (drag)" />
        </>
      }
      controls={
        <>
          <Select label="f(z), analytic everywhere" value={numKey} options={NUMERATORS.map((q) => [q.key, q.label])} onChange={(v) => { setNumKey(v); setPreset(""); }} />
          <div>
            <p className="mb-2 text-[13px] font-semibold text-white/85">Integrand</p>
            <Segmented strong={false} value={String(n) as "1" | "2"} options={[["1", "f(z)/(z − a)"], ["2", "f(z)/(z − a)²"]]} onChange={(v) => { setN(v === "1" ? 1 : 2); setPreset(""); }} />
          </div>
          <LabSlider label="Radius of C" value={R} min={0.4} max={2.8} step={0.05} display={fmt(R, 2)} onChange={(v) => { setR(v); setPreset(""); }} />
        </>
      }
      story={story}
      stats={[
        { k: "|a − centre| vs R", v: `${fmt(d, 3)} ${onC ? "≈" : inside ? "<" : ">"} ${fmt(R, 2)}`, small: true },
        { k: "Numerical ∮", v: onC ? "undefined" : fmtC(numeric, 4), tone: "amber", small: true },
        { k: "Theory", v: onC ? "undefined" : fmtC(theory, 4), small: true },
        { k: n === 1 ? "f(a)" : "f′(a)", v: fmtC(n === 1 ? N.f(a) : N.d1(a), 4), small: true },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>Integrand: {integrand}, f(z) = {N.label}</p>
          <p>Theorem: g analytic on and inside C ⇒ ∮_C g(z) dz = 0</p>
          <p>Formula: ∮_C f(z)/(z − a)ⁿ⁺¹ dz = 2πi·f⁽ⁿ⁾(a)/n!  (a inside C)</p>
          <p>
            Here: {inside ? `2πi·${n === 1 ? "f(a)" : "f′(a)"} = 2πi·(${fmtC(n === 1 ? N.f(a) : N.d1(a), 4)}) = ` : "0 = "}
            <b>{fmtC(theory, 4)}</b>
          </p>
          <p className="mt-2 text-white/50">∮_{"|z − a| = r"} dz/(z − a)ⁿ = 2πi if n = 1, 0 for any other integer n</p>
        </>
      }
    />
  );
}
