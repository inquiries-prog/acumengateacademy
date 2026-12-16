"use client";

import { useRef, useState } from "react";
import { regression, rng } from "@/lib/lab/maths/stats";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabToggle, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, drawPlaneGrid, fmt, label, plane, pointerXY, sgn, type Plane } from "../plane";
import { Segmented } from "../ui";

/**
 * Correlation and regression: tap points onto the plane; Karl Pearson's r,
 * both least-squares lines (y on x and x on y) crossing at (x̄, ȳ), the
 * residuals and their squares, and the check b_yx · b_xy = r².
 */

type Pt = [number, number];

function cloud(seed: number, rho: number, n = 18): Pt[] {
  const r = rng(seed);
  const g = () => {
    // Box-Muller from the seeded uniform generator
    const u = Math.max(1e-9, r());
    const v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return Array.from({ length: n }, () => {
    const x = g();
    const y = rho * x + Math.sqrt(1 - rho * rho) * g();
    return [Math.round(x * 1.6 * 10) / 10, Math.round(y * 1.6 * 10) / 10] as Pt;
  });
}

const PRESETS: { key: string; label: string; pts: Pt[] }[] = [
  { key: "pos", label: "Strong positive", pts: cloud(7, 0.9) },
  { key: "neg", label: "Strong negative", pts: cloud(11, -0.85) },
  { key: "none", label: "No correlation", pts: cloud(5, 0) },
  { key: "line", label: "Perfect line (r = 1)", pts: [-3, -2, -1, 0, 1, 2, 3].map((x) => [x, 0.5 * x + 1] as Pt) },
  { key: "gate", label: "GATE-style 5 points", pts: [[1, 2], [2, 3], [3, 5], [4, 4], [5, 6]] },
  { key: "outlier", label: "One outlier", pts: [...cloud(7, 0.9, 14), [3.5, -3.5] as Pt] },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "r measures straight-line association",
    body: "Karl Pearson's r = Cov(X, Y)/(σₓσᵧ) lies between −1 and 1. Near +1: points hug a rising line. Tap the plane to add points (or switch to 'remove').",
    preset: "pos",
  },
  {
    stage: "Basics",
    title: "Least squares: minimise the squared residuals",
    body: "The regression line of y on x makes Σ(y − ŷ)² as small as possible. Turn on 'residual squares' to see the areas being minimised. Its slope is b_yx = r·σᵧ/σₓ.",
    preset: "gate",
  },
  {
    stage: "Core",
    title: "Two lines, one point",
    body: "Regressing x on y (minimising horizontal distances) gives a different line, slope b_xy = r·σₓ/σᵧ. Both pass through (x̄, ȳ) - GATE asks for the means from the two line equations.",
    preset: "gate",
  },
  {
    stage: "Core",
    title: "b_yx · b_xy = r²",
    body: "Multiply the two regression coefficients and you get r². They always have the same sign as r, and r is their geometric mean. If one is 0.8 and the other 0.45, r = +√0.36 = +0.6 (positive, like both coefficients).",
    preset: "neg",
  },
  {
    stage: "Advanced",
    title: "r = ±1: the lines coincide",
    body: "For a perfect line the two regression lines are the same line. When r = 0 they are perpendicular: y = ȳ and x = x̄.",
    preset: "line",
  },
  {
    stage: "Advanced",
    title: "One outlier can wreck r",
    body: "A single far point drags both lines and can flip r's sign. Correlation is also not causation - and a strong curve can still have r ≈ 0.",
    preset: "outlier",
  },
];

export default function RegressionSim({ tab }: { tab: number }) {
  const [pts, setPts] = useState<Pt[]>(PRESETS[4].pts);
  const [tool, setTool] = useState<"add" | "remove">("add");
  const [sq, setSq] = useState(false);
  const [xy, setXy] = useState(true);
  const [preset, setPreset] = useState("gate");
  const R = regression(pts);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pl = useRef<Plane | null>(null);
  const st = useRef({ pts, R, sq, xy });
  st.current = { pts, R, sq, xy };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    // Frame the data: centre on the points' bounding box, with a margin.
    const xs = s.pts.map((q) => q[0]);
    const ys = s.pts.map((q) => q[1]);
    const cx = s.pts.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0;
    const cy = s.pts.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0;
    const half = s.pts.length ? Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 : 0;
    const P = plane(cw, ch, { cx: Math.round(cx), cy: Math.round(cy), span: Math.min(9, Math.max(3, half + 1.2)) });
    pl.current = P;
    ctx.clearRect(0, 0, cw, ch);
    drawPlaneGrid(ctx, P);
    const r = s.R;
    if (r && Number.isFinite(r.byx)) {
      const yhat = (x: number) => r.my + r.byx * (x - r.mx);
      for (const [x, y] of s.pts) {
        const e = y - yhat(x);
        if (s.sq) {
          const side = Math.abs(e) * P.s;
          ctx.fillStyle = "rgba(255,90,95,0.12)";
          ctx.fillRect(P.X(x), Math.min(P.Y(y), P.Y(yhat(x))), side, side);
        }
        ctx.strokeStyle = "rgba(255,90,95,0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(P.X(x), P.Y(y));
        ctx.lineTo(P.X(x), P.Y(yhat(x)));
        ctx.stroke();
      }
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(P.X(P.x0), P.Y(yhat(P.x0)));
      ctx.lineTo(P.X(P.x1), P.Y(yhat(P.x1)));
      ctx.stroke();
      if (s.xy && Number.isFinite(r.bxy)) {
        const xhat = (y: number) => r.mx + r.bxy * (y - r.my);
        ctx.save();
        ctx.setLineDash([7, 5]);
        ctx.strokeStyle = C.blue;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(P.X(xhat(P.y0)), P.Y(P.y0));
        ctx.lineTo(P.X(xhat(P.y1)), P.Y(P.y1));
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(P.X(r.mx), P.Y(r.my), 7, 0, Math.PI * 2);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
      label(ctx, P.X(r.mx) + 10, P.Y(r.my) + 16, `(x̄, ȳ) = (${fmt(r.mx, 2)}, ${fmt(r.my, 2)})`, "#fff");
    }
    for (const [x, y] of s.pts) {
      ctx.beginPath();
      ctx.arc(P.X(x), P.Y(y), 5, 0, Math.PI * 2);
      ctx.fillStyle = C.green;
      ctx.fill();
      ctx.strokeStyle = "#1c1819";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    if (s.pts.length < 2) label(ctx, cw / 2, 20, "Tap to add at least two points", C.muted, "center");
  });

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const P = pl.current;
    if (!P) return;
    const { x, y } = pointerXY(e);
    const q: Pt = [Math.round(P.invX(x) * 10) / 10, Math.round(P.invY(y) * 10) / 10];
    if (tool === "add") setPts((p) => (p.length >= 60 ? p : [...p, q]));
    else {
      const rad = (e.pointerType === "touch" ? 28 : 16) / P.s;
      setPts((p) => {
        let bi = -1;
        let bd = rad;
        p.forEach(([a, b], i) => {
          const d = Math.hypot(a - q[0], b - q[1]);
          if (d < bd) {
            bd = d;
            bi = i;
          }
        });
        return bi >= 0 ? p.filter((_, i) => i !== bi) : p;
      });
    }
    setPreset("");
  }
  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setPts(q.pts);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const ok = R && Number.isFinite(R.r);
  const story = !R
    ? { title: "Need two points", body: "Tap the plane to add data points." }
    : !ok
      ? { title: "No spread", body: "All the points share an x (or a y) value, so r isn't defined." }
      : { title: Math.abs(R.r) > 0.8 ? "Strong correlation" : Math.abs(R.r) > 0.4 ? "Moderate correlation" : "Weak correlation", body: `r = ${fmt(R.r, 4)}, so r² = ${fmt(R.r * R.r, 4)}: the line of y on x explains ${fmt(R.r * R.r * 100, 1)}% of the variation in y. Both lines pass through (${fmt(R.mx, 2)}, ${fmt(R.my, 2)}).` };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} label={`Scatter plot of ${pts.length} points with regression lines.`} onPointerDown={onDown} cursor={tool === "add" ? "copy" : "not-allowed"} />}
      legend={
        <>
          <Legend swatch="border-t-2 border-[#FCD34D]" label="y on x" />
          <Legend swatch="border-t-2 border-dashed border-[#7CC4FF]" label="x on y" />
          <Legend swatch="border-t-2 border-[#FF5A5F]/60" label="Residuals" />
        </>
      }
      controls={
        <>
          <Segmented value={tool} options={[["add", "Tap to add"], ["remove", "Tap to remove"]]} onChange={setTool} />
          <div className="flex flex-wrap gap-4">
            <LabToggle label="Line of x on y" checked={xy} onChange={setXy} />
            <LabToggle label="Residual squares" checked={sq} onChange={setSq} />
          </div>
          <button type="button" onClick={() => { setPts([]); setPreset(""); }} className="rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-bold text-white/70 hover:bg-white/[0.12]">
            Clear all points
          </button>
        </>
      }
      story={story}
      stats={[
        { k: "r", v: ok ? fmt(R!.r, 4) : "-", tone: "amber" },
        { k: "r²", v: ok ? fmt(R!.r * R!.r, 4) : "-" },
        { k: "y on x", v: ok ? `y = ${fmt(R!.byx, 3)}x ${sgn(R!.my - R!.byx * R!.mx, 3)}` : "-", small: true },
        { k: "SSE Σ(y − ŷ)²", v: ok ? fmt(R!.sse, 3) : "-" },
      ]}
      tour={TOUR}
      formulas={
        ok ? (
          <>
            <p>
              n = {R!.n}, x̄ = {fmt(R!.mx, 3)}, ȳ = {fmt(R!.my, 3)}
            </p>
            <p>
              Cov = Σ(x − x̄)(y − ȳ)/n = {fmt(R!.cov, 4)}, σₓ = {fmt(R!.sx, 4)}, σᵧ = {fmt(R!.sy, 4)}
            </p>
            <p>
              r = Cov/(σₓσᵧ) = <b>{fmt(R!.r, 4)}</b>
            </p>
            <p>
              b_yx = {fmt(R!.byx, 4)}, b_xy = {fmt(R!.bxy, 4)} → b_yx·b_xy = <b>{fmt(R!.byx * R!.bxy, 4)}</b> = r²
            </p>
            <p>
              y − ȳ = b_yx(x − x̄) · x − x̄ = b_xy(y − ȳ)
            </p>
          </>
        ) : (
          <p>Add points with some spread in x and y.</p>
        )
      }
    />
  );
}
