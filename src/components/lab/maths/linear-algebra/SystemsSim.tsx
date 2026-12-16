"use client";

import { useRef, useState } from "react";
import { classify, rref } from "@/lib/lab/maths/linalg";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, drawPlaneGrid, fmt, handle, label, plane, pointerXY, sgn, type Plane } from "../plane";
import { MONO } from "../../plot";

/**
 * Systems of linear equations. Two views:
 *  - "Two lines": a₁x + b₁y = c₁, a₂x + b₂y = c₂ drawn as lines - one
 *    crossing, the same line, or parallel - with the ranks of A and [A | b]
 *    and Cramer's rule.
 *  - "λ, μ map": the GATE-style 3×3 system x + y + z = 6, x + 2y + 3z = 10,
 *    x + 2y + λz = μ. Drag the point on the (λ, μ) plane and the ranks are
 *    recomputed by elimination at that point; the map shows where the
 *    system has one, infinitely many or no solutions.
 */

type Two = { a1: number; b1: number; c1: number; a2: number; b2: number; c2: number };

const PRESETS: { key: string; label: string; mode: "two" | "map"; s?: Two; lm?: [number, number] }[] = [
  { key: "uniq", label: "Unique", mode: "two", s: { a1: 2, b1: 1, c1: 4, a2: 1, b2: -2, c2: -3 } },
  { key: "inf", label: "Infinitely many", mode: "two", s: { a1: 2, b1: 1, c1: 4, a2: 4, b2: 2, c2: 8 } },
  { key: "none", label: "No solution", mode: "two", s: { a1: 2, b1: 1, c1: 4, a2: 4, b2: 2, c2: -2 } },
  { key: "homo", label: "Homogeneous, non-trivial", mode: "two", s: { a1: 1, b1: -2, c1: 0, a2: -2, b2: 4, c2: 0 } },
  { key: "mapU", label: "3×3: λ ≠ 3", mode: "map", lm: [5, 4] },
  { key: "mapI", label: "3×3: λ = 3, μ = 10", mode: "map", lm: [3, 10] },
  { key: "mapN", label: "3×3: λ = 3, μ ≠ 10", mode: "map", lm: [3, 6] },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Two equations, two lines",
    body: "Each equation is a line. One crossing point means exactly one solution - the ranks of A and [A | b] are both 2, the number of unknowns.",
    preset: "uniq",
  },
  {
    stage: "Basics",
    title: "Same line: infinitely many",
    body: "If the second equation is a multiple of the first, the lines coincide. rank A = rank [A | b] = 1 < 2, so there is n − r = 1 free variable.",
    preset: "inf",
  },
  {
    stage: "Core",
    title: "Parallel lines: inconsistent",
    body: "Same slope, different intercept: no point is on both. rank A = 1 but rank [A | b] = 2. Whenever the ranks differ, there is no solution.",
    preset: "none",
  },
  {
    stage: "Core",
    title: "Ax = 0 always has x = 0",
    body: "A homogeneous system is never inconsistent: both lines pass through the origin. It has a non-trivial solution exactly when det A = 0 (rank < n).",
    preset: "homo",
  },
  {
    stage: "Advanced",
    title: "The GATE favourite: find λ and μ",
    body: "x + y + z = 6, x + 2y + 3z = 10, x + 2y + λz = μ. det A = λ − 3, so any λ ≠ 3 gives a unique solution - drag the point anywhere off the red line.",
    preset: "mapU",
  },
  {
    stage: "Advanced",
    title: "λ = 3: it all depends on μ",
    body: "At λ = 3, rank A = 2. With μ = 10 the third equation repeats the second, rank [A | b] = 2: infinitely many. Any other μ makes rank [A | b] = 3: no solution. Drag along the red line to see it.",
    preset: "mapI",
  },
];

/** The fixed GATE-style system, with λ and μ in the third row. */
const sys3 = (l: number, mu: number) => ({
  A: [
    [1, 1, 1],
    [1, 2, 3],
    [1, 2, l],
  ],
  b: [6, 10, mu],
});
const d3 = (A: number[][]) =>
  A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
// det A is affine in λ and the consistency minor det[c₁ c₂ b] is affine in μ: find where each vanishes.
const detAt = (l: number) => d3(sys3(l, 0).A);
const L_STAR = -detAt(0) / (detAt(1) - detAt(0));
const minorAt = (mu: number) => {
  const { A, b } = sys3(L_STAR, mu);
  return d3(A.map((r, i) => [r[0], r[1], b[i]]));
};
const MU_STAR = -minorAt(0) / (minorAt(1) - minorAt(0));
const MAP = { l0: -2, l1: 8, m0: 0, m1: 16 };

const r1 = (v: number) => Math.round(v * 10) / 10;

export default function SystemsSim({ tab }: { tab: number }) {
  const [mode, setMode] = useState<"two" | "map">("two");
  const [s, setS] = useState<Two>({ a1: 2, b1: 1, c1: 4, a2: 1, b2: -2, c2: -3 });
  const [lm, setLm] = useState<[number, number]>([5, 4]);
  const [preset, setPreset] = useState("uniq");

  const A = [
    [s.a1, s.b1],
    [s.a2, s.b2],
  ];
  const two = classify(A, [s.c1, s.c2]);
  const D = s.a1 * s.b2 - s.a2 * s.b1;
  const Dx = s.c1 * s.b2 - s.c2 * s.b1;
  const Dy = s.a1 * s.c2 - s.a2 * s.c1;
  const sol2: [number, number] | null = two.kind === "unique" ? [Dx / D, Dy / D] : null;

  const S3 = sys3(lm[0], lm[1]);
  const three = classify(S3.A, S3.b);
  const red3 = rref(S3.A.map((r, i) => [...r, S3.b[i]]));
  const sol3 = three.kind === "unique" ? red3.R.map((r) => r[3]) : null;
  const detA3 = d3(S3.A);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const geo = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const pl = useRef<Plane | null>(null);
  const dragging = useRef(false);
  const st = useRef({ mode, s, two, sol2, lm, three });
  st.current = { mode, s, two, sol2, lm, three };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const q = st.current;
    ctx.clearRect(0, 0, cw, ch);
    if (q.mode === "two") {
      const p = plane(cw, ch, { span: 5.5 });
      pl.current = p;
      drawPlaneGrid(ctx, p);
      const drawLine = (a: number, b: number, c: number, col: string, width: number, dash: number[] = []) => {
        if (Math.abs(a) < 1e-12 && Math.abs(b) < 1e-12) return;
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        if (Math.abs(b) >= Math.abs(a)) {
          ctx.moveTo(p.X(p.x0 - 1), p.Y((c - a * (p.x0 - 1)) / b));
          ctx.lineTo(p.X(p.x1 + 1), p.Y((c - a * (p.x1 + 1)) / b));
        } else {
          ctx.moveTo(p.X((c - b * (p.y0 - 1)) / a), p.Y(p.y0 - 1));
          ctx.lineTo(p.X((c - b * (p.y1 + 1)) / a), p.Y(p.y1 + 1));
        }
        ctx.stroke();
        ctx.restore();
      };
      const same = q.two.kind === "infinite";
      if (same) drawLine(q.s.a1, q.s.b1, q.s.c1, "rgba(252,211,77,0.35)", 9);
      drawLine(q.s.a1, q.s.b1, q.s.c1, C.blue, 2.5);
      drawLine(q.s.a2, q.s.b2, q.s.c2, C.violet, 2.5, same ? [8, 6] : []);
      if (q.sol2) {
        handle(ctx, p.X(q.sol2[0]), p.Y(q.sol2[1]), C.green);
        label(ctx, p.X(q.sol2[0]) + 12, p.Y(q.sol2[1]) + 14, `(${fmt(q.sol2[0], 2)}, ${fmt(q.sol2[1], 2)})`, C.green);
      }
      if (q.two.kind === "none") label(ctx, 12, 16, "Parallel - no common point", C.red);
      if (same) label(ctx, 12, 16, "Same line - every point on it is a solution", C.amber);
      return;
    }
    // λ-μ regime map
    const pad = { l: 46, r: 16, t: 18, b: 34 };
    const g = { x: pad.l, y: pad.t, w: cw - pad.l - pad.r, h: ch - pad.t - pad.b };
    geo.current = g;
    const X = (l: number) => g.x + ((l - MAP.l0) / (MAP.l1 - MAP.l0)) * g.w;
    const Y = (m: number) => g.y + (1 - (m - MAP.m0) / (MAP.m1 - MAP.m0)) * g.h;
    ctx.fillStyle = "rgba(110,231,183,0.09)";
    ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.font = MONO;
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.fillStyle = C.tick;
    for (let l = MAP.l0; l <= MAP.l1; l++) {
      ctx.beginPath();
      ctx.moveTo(X(l), g.y);
      ctx.lineTo(X(l), g.y + g.h);
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(String(l), X(l), g.y + g.h + 5);
    }
    for (let m = MAP.m0; m <= MAP.m1; m += 2) {
      ctx.beginPath();
      ctx.moveTo(g.x, Y(m));
      ctx.lineTo(g.x + g.w, Y(m));
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(String(m), g.x - 6, Y(m));
    }
    ctx.fillStyle = C.label;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText("λ →", g.x + g.w, g.y + g.h - 4);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("μ ↑", g.x + 6, g.y + 4);
    ctx.save();
    ctx.strokeStyle = C.red;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(X(L_STAR), g.y);
    ctx.lineTo(X(L_STAR), g.y + g.h);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(X(L_STAR), Y(MU_STAR), 8, 0, Math.PI * 2);
    ctx.fillStyle = C.amber;
    ctx.fill();
    label(ctx, X(L_STAR) + 12, Y(MU_STAR), `λ = ${fmt(L_STAR, 2)}, μ = ${fmt(MU_STAR, 2)}: infinitely many`, C.amber);
    label(ctx, X(L_STAR) + 12, g.y + 16, `λ = ${fmt(L_STAR, 2)}: no solution`, C.red);
    label(ctx, g.x + 10, g.y + g.h - 14, "everywhere else: unique", C.green);
    const [l, m] = q.lm;
    const col = q.three.kind === "unique" ? C.green : q.three.kind === "infinite" ? C.amber : C.red;
    ctx.beginPath();
    ctx.arc(X(l), Y(m), 11, 0, Math.PI * 2);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    handle(ctx, X(l), Y(m), col);
  });

  function moveMap(e: React.PointerEvent<HTMLCanvasElement>) {
    const g = geo.current;
    if (!g) return;
    const { x, y } = pointerXY(e);
    const l = MAP.l0 + ((x - g.x) / g.w) * (MAP.l1 - MAP.l0);
    const m = MAP.m0 + (1 - (y - g.y) / g.h) * (MAP.m1 - MAP.m0);
    // Snap to 0.1, and onto the special values when close, so λ = 3 and μ = 10 can be hit by finger.
    const sl = Math.abs(l - L_STAR) < 0.15 ? L_STAR : r1(Math.max(MAP.l0, Math.min(MAP.l1, l)));
    const sm = Math.abs(m - MU_STAR) < 0.3 ? MU_STAR : r1(Math.max(MAP.m0, Math.min(MAP.m1, m)));
    setLm([sl, sm]);
    setPreset("");
  }

  function applyPreset(key: string) {
    const q = PRESETS.find((r) => r.key === key);
    if (!q) return;
    setMode(q.mode);
    if (q.s) setS(q.s);
    if (q.lm) setLm(q.lm);
    setPreset(key);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });
  const set = (k: keyof Two) => (v: number) => {
    setS({ ...s, [k]: v });
    setPreset("");
  };

  const cls = mode === "two" ? two : three;
  const verdict = cls.kind === "unique" ? "Unique solution" : cls.kind === "infinite" ? `Infinitely many (${cls.free} free)` : "No solution";
  const story =
    cls.kind === "unique"
      ? { title: "Consistent, unique", body: `rank A = rank [A | b] = ${cls.rA} = number of unknowns, so exactly one solution.` }
      : cls.kind === "infinite"
        ? { title: "Consistent, not unique", body: `rank A = rank [A | b] = ${cls.rA} < ${mode === "two" ? 2 : 3} unknowns: ${cls.free} free variable${cls.free > 1 ? "s" : ""}, so infinitely many solutions.`, hot: true }
        : { title: "Inconsistent", body: `rank A = ${cls.rA} but rank [A | b] = ${cls.rAb}. The equations contradict each other - no solution.`, hot: true };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={mode === "two" ? "Two linear equations drawn as lines." : `The λ-μ map, point at λ = ${lm[0]}, μ = ${lm[1]}.`}
          onPointerDown={(e) => {
            if (mode !== "map") return;
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            moveMap(e);
          }}
          onPointerMove={(e) => mode === "map" && dragging.current && moveMap(e)}
          onPointerUp={() => (dragging.current = false)}
          cursor={mode === "map" ? "crosshair" : undefined}
        />
      }
      legend={
        mode === "two" ? (
          <>
            <Legend swatch="border-t-2 border-[#7CC4FF]" label="Equation 1" />
            <Legend swatch="border-t-2 border-[#C4B5FD]" label="Equation 2" />
            <Legend swatch="border-t-4 border-[#6EE7B7]" label="Solution" />
          </>
        ) : (
          <>
            <Legend swatch="border-t-4 border-[#6EE7B7]/60" label="Unique" />
            <Legend swatch="border-t-4 border-[#FF5A5F]" label="No solution" />
            <Legend swatch="border-t-4 border-[#FCD34D]" label="Infinitely many" />
          </>
        )
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/[0.06] p-1 text-xs font-bold">
            {(["two", "map"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setMode(k);
                  setPreset("");
                }}
                className={`rounded-lg px-2 py-1.5 ${mode === k ? "bg-red text-white" : "text-white/65 hover:text-white"}`}
              >
                {k === "two" ? "Two lines (2×2)" : "λ, μ map (3×3)"}
              </button>
            ))}
          </div>
          {mode === "two" ? (
            <div className="space-y-3">
              <p className="font-mono text-[12px] text-[#7CC4FF]">
                {fmt(s.a1, 1)}x {sgn(s.b1, 1)}y = {fmt(s.c1, 1)}
              </p>
              <div className="grid grid-cols-3 gap-3">
                <LabSlider label="a₁" value={s.a1} min={-5} max={5} step={0.5} display={fmt(s.a1, 1)} onChange={set("a1")} />
                <LabSlider label="b₁" value={s.b1} min={-5} max={5} step={0.5} display={fmt(s.b1, 1)} onChange={set("b1")} />
                <LabSlider label="c₁" value={s.c1} min={-8} max={8} step={0.5} display={fmt(s.c1, 1)} onChange={set("c1")} />
              </div>
              <p className="font-mono text-[12px] text-[#C4B5FD]">
                {fmt(s.a2, 1)}x {sgn(s.b2, 1)}y = {fmt(s.c2, 1)}
              </p>
              <div className="grid grid-cols-3 gap-3">
                <LabSlider label="a₂" value={s.a2} min={-5} max={5} step={0.5} display={fmt(s.a2, 1)} onChange={set("a2")} />
                <LabSlider label="b₂" value={s.b2} min={-5} max={5} step={0.5} display={fmt(s.b2, 1)} onChange={set("b2")} />
                <LabSlider label="c₂" value={s.c2} min={-8} max={8} step={0.5} display={fmt(s.c2, 1)} onChange={set("c2")} />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-white/[0.05] p-3 font-mono text-[12px] leading-relaxed text-white/80 ring-1 ring-white/10">
                x + y + z = 6<br />
                x + 2y + 3z = 10<br />
                x + 2y + <b className="text-amber-300">λ</b>z = <b className="text-amber-300">μ</b>
              </div>
              <LabSlider label="λ" value={lm[0]} min={MAP.l0} max={MAP.l1} step={0.1} display={fmt(lm[0], 1)} onChange={(v) => { setLm([r1(v), lm[1]]); setPreset(""); }} />
              <LabSlider label="μ" value={lm[1]} min={MAP.m0} max={MAP.m1} step={0.1} display={fmt(lm[1], 1)} onChange={(v) => { setLm([lm[0], r1(v)]); setPreset(""); }} />
              <p className="text-[11px] text-white/45">Or drag the point on the map.</p>
            </div>
          )}
        </>
      }
      story={story}
      stats={[
        { k: "rank A", v: String(cls.rA) },
        { k: "rank [A | b]", v: String(cls.rAb), tone: cls.rA !== cls.rAb ? "red" : undefined },
        { k: "det A", v: fmt(mode === "two" ? D : detA3, 3) },
        {
          k: mode === "two" ? "Solution" : "Solution (x, y, z)",
          v: mode === "two" ? (sol2 ? `(${fmt(sol2[0], 2)}, ${fmt(sol2[1], 2)})` : verdict) : sol3 ? `(${sol3.map((v) => fmt(v, 2)).join(", ")})` : verdict,
          tone: cls.kind === "none" ? "red" : "amber",
          small: true,
        },
      ]}
      tour={TOUR}
      formulas={
        mode === "two" ? (
          <>
            <p>[A | b] = [{fmt(s.a1, 1)} {fmt(s.b1, 1)} | {fmt(s.c1, 1)}; {fmt(s.a2, 1)} {fmt(s.b2, 1)} | {fmt(s.c2, 1)}]</p>
            <p className="mt-2">Δ = a₁b₂ − a₂b₁ = <b>{fmt(D, 3)}</b></p>
            <p>Δx = c₁b₂ − c₂b₁ = {fmt(Dx, 3)} · Δy = a₁c₂ − a₂c₁ = {fmt(Dy, 3)}</p>
            {sol2 ? (
              <p>
                Cramer: x = Δx/Δ = <b>{fmt(sol2[0], 3)}</b>, y = Δy/Δ = <b>{fmt(sol2[1], 3)}</b>
              </p>
            ) : (
              <p>Δ = 0 → Cramer&apos;s rule can&apos;t be used; compare ranks instead.</p>
            )}
            <p className="mt-2 text-white/50">Consistent ⇔ rank A = rank [A | b]; unique ⇔ that rank = n</p>
          </>
        ) : (
          <>
            <p>det A = λ − 3 = <b>{fmt(detA3, 3)}</b></p>
            <p>
              RREF [A | b] rows: {red3.R.map((r) => `[${r.map((v) => fmt(v, 2)).join(" ")}]`).join(" ")}
            </p>
            <p>
              rank A = <b>{three.rA}</b>, rank [A | b] = <b>{three.rAb}</b> → {verdict.toLowerCase()}
            </p>
            <p className="mt-2 text-white/50">λ ≠ 3: unique · λ = 3, μ = 10: infinitely many · λ = 3, μ ≠ 10: none</p>
          </>
        )
      }
    />
  );
}
