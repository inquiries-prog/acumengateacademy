"use client";

import { useMemo, useRef, useState } from "react";
import {
  abs,
  c,
  closedLoopPoles,
  locusBranches,
  locusRules,
  polyAdd,
  polyFromRoots,
  stepResponseTF,
  sub,
  type C,
} from "@/lib/lab/control";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, useLabAnimation } from "../LabKit";
import { LAB_COLORS, MONO, cross, curve, drawAxes, frame, line, panelTitle, tag, type Plot } from "../plot";
import { useLabLoad } from "../useLabLoad";

/**
 * Root locus of 1 + K·N(s)/D(s) = 0 for K ≥ 0. Students place, drag and
 * delete poles and zeros (complex ones in conjugate pairs); the locus and
 * its construction rules - asymptotes, centroid, breakaway points,
 * departure/arrival angles and the jω crossing - are computed exactly
 * (src/lib/lab/control.ts). The gain slider moves the closed-loop poles and
 * a live closed-loop step response shows what they mean.
 */

type System = { poles: C[]; zeros: C[]; K: number };

const PRESETS: { key: string; label: string; sys: System }[] = [
  { key: "two", label: "Two poles", sys: { poles: [c(0), c(-3)], zeros: [], K: 3 } },
  { key: "three", label: "Three poles", sys: { poles: [c(0), c(-1), c(-2)], zeros: [], K: 2.5 } },
  { key: "zero", label: "Add a zero", sys: { poles: [c(0), c(-1, 1.5), c(-1, -1.5)], zeros: [c(-3)], K: 4 } },
  { key: "unstable", label: "Unstable plant", sys: { poles: [c(1), c(-1.5), c(-4.5)], zeros: [c(-1.2)], K: 14 } },
  { key: "ee24", label: "GATE EE 2024 Q.57", sys: { poles: [c(-1, 2), c(-1, -2)], zeros: [c(1, 1), c(1, -1)], K: 0.5 } },
  { key: "ee25", label: "GATE EE 2025 Q.29", sys: { poles: [c(-5), c(-7)], zeros: [c(0), c(-2)], K: 2 } },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Where the locus starts and ends",
    body: "As K goes from 0 to ∞ each closed-loop pole travels from an open-loop pole (×) to an open-loop zero (○) - or off to infinity if there aren't enough zeros. There are as many branches as poles.",
    preset: "two",
  },
  {
    stage: "Basics",
    title: "The real-axis rule",
    body: "A point on the real axis is on the locus if an odd number of real poles and zeros lie to its right. The highlighted stretches of the axis show it.",
    preset: "ee25",
  },
  {
    stage: "Core",
    title: "Asymptotes and the centroid",
    body: "Branches heading to infinity follow n − m asymptotes at angles (2k+1)·180°/(n−m), all starting from the centroid σ = (Σpoles − Σzeros)/(n − m).",
    preset: "three",
  },
  {
    stage: "Core",
    title: "Breakaway and the jω crossing",
    body: "Two branches meeting on the real axis break away where dK/ds = 0. Increase K past the jω-axis crossing and the closed loop goes unstable - watch the step response grow.",
    preset: "three",
  },
  {
    stage: "Advanced",
    title: "Departure from complex poles",
    body: "From a complex pole the locus leaves at φ = 180° − Σ(angles from other poles) + Σ(angles from zeros). This is GATE EE 2024 Q.57: the answer is about 7°.",
    preset: "ee24",
  },
];

const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "∞");
const ctext = (z: C, d = 2) => (Math.abs(z.im) < 1e-9 ? fmt(z.re, d) : `${fmt(z.re, d)} ${z.im < 0 ? "−" : "+"} j${fmt(Math.abs(z.im), d)}`);

type Tool = "drag" | "pole" | "zero" | "delete";

export default function RootLocusLab() {
  const [sys, setSys] = useState<System>(PRESETS[1].sys);
  const [preset, setPreset] = useState("three");
  const [tool, setTool] = useState<Tool>("drag");

  const rules = useMemo(() => locusRules(sys.poles, sys.zeros), [sys.poles, sys.zeros]);
  const Kmax = useMemo(() => {
    const ks = [...rules.breakaways.map((b) => b.K), ...rules.jwCrossings.map((j) => j.K), 10];
    return Math.max(...ks) * 4;
  }, [rules]);
  const branches = useMemo(() => locusBranches(sys.poles, sys.zeros, Kmax * 3), [sys.poles, sys.zeros, Kmax]);
  const clPoles = useMemo(() => closedLoopPoles(sys.poles, sys.zeros, sys.K), [sys]);
  const maxRe = Math.max(...clPoles.map((p) => p.re));
  const stable = maxRe < -1e-6;
  // Poles on the jω axis (within rounding): a sustained oscillation, not growth.
  const marginal = !stable && maxRe < 1e-4 * Math.max(1, ...clPoles.map((p) => Math.abs(p.im)));
  const response = useMemo(() => {
    const den = polyAdd(polyFromRoots(sys.poles), polyFromRoots(sys.zeros).map((k) => k * sys.K));
    const num = polyFromRoots(sys.zeros).map((k) => k * sys.K);
    const slow = Math.min(...clPoles.map((p) => Math.abs(p.re)).filter((x) => x > 1e-3), 10);
    const tEnd = stable ? Math.min(Math.max(5 / Math.max(slow, 0.05), 3), 40) : 6;
    return stepResponseTF(num, den, tEnd);
  }, [sys, clPoles, stable]);

  // A PYQ loads one of the presets by its position in PRESETS.
  useLabLoad((d) => {
    const p = PRESETS[d.preset];
    if (p) applyPreset(p.key);
  });

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const plotRef = useRef<Plot | null>(null);
  const drag = useRef<{ kind: "pole" | "zero"; i: number } | null>(null);
  const st = useRef({ sys, rules, branches, clPoles, response, stable, marginal });
  st.current = { sys, rules, branches, clPoles, response, stable, marginal };

  useLabAnimation(wrapRef, canvasRef, (ctx, w, h) => {
    plotRef.current = draw(ctx, w, h, st.current);
  });

  function applyPreset(key: string) {
    const p = PRESETS.find((x) => x.key === key);
    if (!p) return;
    setSys({ poles: [...p.sys.poles], zeros: [...p.sys.zeros], K: p.sys.K });
    setPreset(key);
  }

  function toS(e: React.PointerEvent<HTMLCanvasElement>): C | null {
    const p = plotRef.current;
    if (!p) return null;
    const r = e.currentTarget.getBoundingClientRect();
    return c(p.invX(e.clientX - r.left), p.invY(e.clientY - r.top));
  }

  function nearest(s: C): { kind: "pole" | "zero"; i: number } | null {
    const p = plotRef.current;
    if (!p) return null;
    const tol = (p.x1 - p.x0) * 0.03;
    let best: { kind: "pole" | "zero"; i: number; d: number } | null = null;
    sys.poles.forEach((q, i) => {
      const d = Math.min(abs(sub(q, s)), abs(sub(c(q.re, -q.im), s)));
      if (d < tol && (!best || d < best.d)) best = { kind: "pole", i, d };
    });
    sys.zeros.forEach((q, i) => {
      const d = Math.min(abs(sub(q, s)), abs(sub(c(q.re, -q.im), s)));
      if (d < tol && (!best || d < best.d)) best = { kind: "zero", i, d };
    });
    return best;
  }

  // Complex points are stored with their conjugate; editing one edits both.
  function withConj(list: C[], i: number, next: C | null): C[] {
    const q = list[i];
    const pair = Math.abs(q.im) > 1e-9 ? list.findIndex((o, j) => j !== i && Math.abs(o.re - q.re) < 1e-9 && Math.abs(o.im + q.im) < 1e-9) : -1;
    const out = list.filter((_, j) => j !== i && j !== pair);
    if (!next) return out;
    if (Math.abs(next.im) < 0.12) return [...out, c(next.re)];
    return [...out, c(next.re, Math.abs(next.im)), c(next.re, -Math.abs(next.im))];
  }

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const s = toS(e);
    if (!s) return;
    setPreset("");
    const hit = nearest(s);
    if (tool === "delete" && hit) {
      if (hit.kind === "pole" && sys.poles.length <= 1) return;
      setSys((v) => ({ ...v, [hit.kind === "pole" ? "poles" : "zeros"]: withConj(hit.kind === "pole" ? v.poles : v.zeros, hit.i, null) }));
      return;
    }
    if (tool === "pole" || tool === "zero") {
      const key = tool === "pole" ? "poles" : "zeros";
      const pts = Math.abs(s.im) < 0.12 ? [c(Math.round(s.re * 10) / 10)] : [c(round1(s.re), round1(Math.abs(s.im))), c(round1(s.re), -round1(Math.abs(s.im)))];
      // Keep the open loop proper: no more zeros than poles.
      if (tool === "zero" && sys.zeros.length + pts.length > sys.poles.length) return;
      if (tool === "pole" && sys.poles.length + pts.length > 6) return;
      setSys((v) => ({ ...v, [key]: [...v[key], ...pts] }));
      return;
    }
    if (hit) {
      drag.current = hit;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  }

  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return;
    const s = toS(e);
    if (!s) return;
    const { kind, i } = drag.current;
    const key = kind === "pole" ? "poles" : "zeros";
    setSys((v) => {
      const list = v[key];
      const q = list[i];
      const was = Math.abs(q.im) > 1e-9;
      const target = was ? c(round1(s.re), Math.max(0.15, round1(Math.abs(s.im)))) : c(round1(s.re));
      const next = withConj(list, i, target);
      // Keep the dragged point at the end so the index stays valid.
      drag.current = { kind, i: Math.abs(target.im) > 1e-9 ? next.length - 2 : next.length - 1 };
      return { ...v, [key]: next };
    });
  }

  const n = sys.poles.length;
  const m = sys.zeros.length;
  const lnK = (k: number) => Math.log10(Math.max(k, 0.01));
  const story = stable
    ? {
        title: "Stable closed loop",
        body: `At K = ${fmt(sys.K)} every closed-loop pole is in the left half-plane.${
          rules.jwCrossings.length ? ` It stays stable until K = ${fmt(rules.jwCrossings[0].K)}, where the locus crosses the jω axis at ω = ${fmt(rules.jwCrossings[0].w)} rad/s.` : " The locus never crosses into the right half-plane."
        }`,
      }
    : marginal
      ? {
          title: "Marginally stable",
          body: `At K = ${fmt(sys.K)} closed-loop poles sit exactly on the jω axis, so the output oscillates forever at a constant amplitude - the boundary between stable and unstable.`,
          hot: true,
        }
      : {
          title: "Unstable closed loop",
          body: `At K = ${fmt(sys.K)} at least one closed-loop pole is in the right half-plane, so the step response grows without bound.`,
          hot: true,
        };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={
        <LabCanvas
          wrapRef={wrapRef}
          canvasRef={canvasRef}
          label={`Root locus with ${n} poles and ${m} zeros. ${story.body}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drag.current = null)}
          cursor={tool === "drag" ? "grab" : tool === "delete" ? "not-allowed" : "crosshair"}
        />
      }
      legend={
        <>
          <Legend swatch="border-t-2 border-[#FF5A5F]" label="Root locus" />
          <Legend swatch="border-t-2 border-dashed border-amber-300" label="Asymptotes" />
          <Legend swatch="border-t-2 border-white" label="Closed-loop poles at K" />
        </>
      }
      controls={
        <>
          <p className="font-mono text-[12px] font-semibold text-white/60">1 + K·N(s)/D(s) = 0</p>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">Edit the s-plane</p>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {(
                [
                  ["drag", "Drag"],
                  ["pole", "+ Pole ×"],
                  ["zero", "+ Zero ○"],
                  ["delete", "Delete"],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={tool === k}
                  onClick={() => setTool(k)}
                  className={`rounded-lg px-1.5 py-2 text-[11px] font-bold ${tool === k ? "bg-red text-white" : "bg-white/[0.07] text-white/75 hover:text-white"}`}
                >
                  {l}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-white/45">Click off the real axis for a complex pair. Up to 6 poles; zeros ≤ poles.</p>
          </div>
          <LabSlider
            label="Gain, K"
            value={(lnK(sys.K) + 2) / (Math.log10(Kmax) + 2)}
            min={0}
            max={1}
            step={0.001}
            display={fmt(sys.K, sys.K < 10 ? 3 : 1)}
            onChange={(t) => setSys((v) => ({ ...v, K: Math.pow(10, -2 + t * (Math.log10(Kmax) + 2)) }))}
          />
        </>
      }
      story={story}
      stats={[
        { k: "Poles n · zeros m", v: `${n} · ${m}`, sub: `${n - m} branch${n - m === 1 ? "" : "es"} to ∞` },
        { k: "Centroid σ", v: rules.centroid !== null ? fmt(rules.centroid) : "-", tone: "amber" },
        { k: "Asymptote angles", v: rules.asymptoteAngles.length ? rules.asymptoteAngles.map((a) => `${fmt(a, 0)}°`).join(", ") : "-", small: true },
        { k: "Breakaway", v: rules.breakaways.length ? rules.breakaways.map((b) => fmt(b.s, 3)).join(", ") : "none", sub: rules.breakaways.length ? `K = ${rules.breakaways.map((b) => fmt(b.K, 3)).join(", ")}` : undefined },
        { k: "jω crossing", v: rules.jwCrossings.length ? `±j${fmt(rules.jwCrossings[0].w, 3)}` : "none", sub: rules.jwCrossings.length ? `at K = ${fmt(rules.jwCrossings[0].K, 3)}` : undefined, tone: "red" },
        { k: "Departure angles", v: rules.departures.length ? rules.departures.filter((d) => d.at.im > 0).map((d) => `${fmt(d.angle, 1)}°`).join(", ") : "-", sub: rules.departures.length ? "from upper complex poles" : undefined, small: true },
        { k: "Closed-loop poles", v: clPoles.map((p) => ctext(p, 2)).join(", "), small: true },
        { k: "Stability at K", v: stable ? "Stable" : marginal ? "Marginal" : "Unstable", tone: stable ? undefined : "red" },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>
            D(s) = {polyText(polyFromRoots(sys.poles))},&nbsp; N(s) = {polyText(polyFromRoots(sys.zeros))}
          </p>
          {rules.centroid !== null && (
            <p>
              σ = (Σp − Σz)/(n − m) = ({fmt(sys.poles.reduce((s, p) => s + p.re, 0))} − {fmt(sys.zeros.reduce((s, z) => s + z.re, 0))})/{n - m} ={" "}
              <b className="text-amber-300">{fmt(rules.centroid, 3)}</b>
            </p>
          )}
          <p>Asymptote angles = (2k+1)·180°/(n−m) = <b>{rules.asymptoteAngles.map((a) => `${fmt(a, 0)}°`).join(", ") || "-"}</b></p>
          <p>Breakaway: dK/ds = 0 ⇔ N·D′ − D·N′ = 0 → <b>{rules.breakaways.map((b) => fmt(b.s, 4)).join(", ") || "none on the locus"}</b></p>
          {rules.departures.filter((d) => d.at.im > 0).map((d) => (
            <p key={ctext(d.at)}>
              φd at {ctext(d.at)} = 180° − Σ∠poles + Σ∠zeros = <b>{fmt(d.angle, 2)}°</b>
            </p>
          ))}
          <p>Characteristic equation at K: D(s) + K·N(s) = {polyText(polyAdd(polyFromRoots(sys.poles), polyFromRoots(sys.zeros).map((k) => k * sys.K)))}</p>
        </>
      }
    />
  );
}

const round1 = (v: number) => Math.round(v * 10) / 10;

function polyText(p: number[]) {
  const n = p.length - 1;
  const parts = p
    .map((k, i) => {
      const pow = n - i;
      if (Math.abs(k) < 1e-9) return "";
      const kk = Math.abs(k);
      const coef = pow > 0 && Math.abs(kk - 1) < 1e-9 ? "" : fmt(kk, kk % 1 === 0 ? 0 : 2);
      const term = pow === 0 ? coef || "1" : `${coef}s${pow > 1 ? sup(pow) : ""}`;
      return `${k < 0 ? "− " : "+ "}${term}`;
    })
    .filter(Boolean)
    .join(" ")
    .replace(/^\+ /, "");
  return parts || "1";
}
const sup = (n: number) => String(n).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);

type DrawState = {
  sys: System;
  rules: ReturnType<typeof locusRules>;
  branches: C[][];
  clPoles: C[];
  response: { t: number; y: number }[];
  stable: boolean;
  marginal: boolean;
};

function draw(ctx: CanvasRenderingContext2D, W: number, H: number, s: DrawState): Plot {
  ctx.clearRect(0, 0, W, H);
  const wide = W >= 700;
  const spW = wide ? W * 0.64 : W;
  const spH = wide ? H : H * 0.66;

  // View: fit the open-loop poles/zeros, the breakaways and the jω crossing.
  const pts = [...s.sys.poles, ...s.sys.zeros, ...s.rules.breakaways.map((b) => c(b.s)), ...s.rules.jwCrossings.map((j) => c(0, j.w)), c(0)];
  if (s.rules.centroid !== null) pts.push(c(s.rules.centroid));
  let x0 = Math.min(...pts.map((p) => p.re)) - 1.5;
  let x1 = Math.max(...pts.map((p) => p.re)) + 1.5;
  let yr = Math.max(...pts.map((p) => Math.abs(p.im)), 2) + 1.5;
  // Keep the aspect ratio honest so angles read correctly.
  const pxPerUnitX = (spW - 50) / (x1 - x0);
  const pxPerUnitY = (spH - 50) / (2 * yr);
  if (pxPerUnitX > pxPerUnitY) {
    const extra = ((spW - 50) / pxPerUnitY - (x1 - x0)) / 2;
    x0 -= extra;
    x1 += extra;
  } else {
    yr = (spH - 50) / pxPerUnitX / 2;
  }
  const p = frame({ x: 40, y: 22, w: spW - 50, h: spH - 50, x0, x1, y0: -yr, y1: yr });
  panelTitle(ctx, 14, 6, "s-plane - drag, add or delete poles (×) and zeros (○)");
  drawAxes(ctx, p, { xLabel: "σ", yLabel: "jω" });

  // Unstable region tint
  ctx.fillStyle = "rgba(227,30,36,0.05)";
  ctx.fillRect(p.X(0), p.y, p.x + p.w - p.X(0), p.h);

  // Real-axis segments
  ctx.save();
  ctx.strokeStyle = "rgba(255,90,95,0.55)";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const [a, b] of s.rules.realSegments) line(ctx, p.X(Math.max(a, x0)), p.Y(0), p.X(Math.min(b, x1)), p.Y(0));
  ctx.restore();

  // Asymptotes
  if (s.rules.centroid !== null) {
    ctx.save();
    ctx.strokeStyle = "rgba(252,211,77,0.6)";
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.3;
    for (const a of s.rules.asymptoteAngles) {
      if (Math.abs(a - 180) < 1e-6) continue;
      const r = (a * Math.PI) / 180;
      const L = (x1 - x0) * 2;
      line(ctx, p.X(s.rules.centroid), p.Y(0), p.X(s.rules.centroid + L * Math.cos(r)), p.Y(L * Math.sin(r)));
    }
    ctx.restore();
    cross(ctx, p.X(s.rules.centroid), p.Y(0), 3, LAB_COLORS.amber, 1.5);
  }

  // Locus branches
  for (const br of s.branches) curve(ctx, p, br.map((z) => ({ x: z.re, y: z.im })), LAB_COLORS.red, 2.2);

  // Breakaways and jω crossings
  for (const b of s.rules.breakaways) {
    ctx.beginPath();
    ctx.arc(p.X(b.s), p.Y(0), 5, 0, Math.PI * 2);
    ctx.fillStyle = LAB_COLORS.amber;
    ctx.fill();
    tag(ctx, p.X(b.s), p.Y(0) + 18, `breakaway ${b.s.toFixed(2)}`, LAB_COLORS.amber, { w: W, h: H });
  }
  for (const j of s.rules.jwCrossings) {
    for (const sg of [1, -1]) {
      ctx.beginPath();
      ctx.arc(p.X(0), p.Y(sg * j.w), 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
    tag(ctx, p.X(0) + 50, p.Y(j.w), `K = ${j.K.toFixed(2)}, ω = ${j.w.toFixed(2)}`, "#fff", { w: W, h: H });
  }

  // Open-loop poles and zeros
  for (const q of s.sys.poles) cross(ctx, p.X(q.re), p.Y(q.im), 7, "#fff", 2.6);
  for (const z of s.sys.zeros) {
    ctx.beginPath();
    ctx.arc(p.X(z.re), p.Y(z.im), 6.5, 0, Math.PI * 2);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  for (const d of s.rules.departures.filter((x) => x.at.im > 0)) {
    const r = (d.angle * Math.PI) / 180;
    const L = (x1 - x0) * 0.07;
    ctx.save();
    ctx.strokeStyle = LAB_COLORS.green;
    ctx.lineWidth = 2;
    line(ctx, p.X(d.at.re), p.Y(d.at.im), p.X(d.at.re + L * Math.cos(r)), p.Y(d.at.im + L * Math.sin(r)));
    ctx.restore();
    tag(ctx, p.X(d.at.re), p.Y(d.at.im) - 18, `φd ${d.angle.toFixed(1)}°`, LAB_COLORS.green, { w: W, h: H });
  }

  // Closed-loop poles at the current K
  for (const q of s.clPoles) {
    ctx.beginPath();
    ctx.arc(p.X(q.re), p.Y(q.im), 6, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(255,90,95,0.9)";
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Closed-loop step response
  const rx = wide ? spW + 10 : 40;
  const ry = wide ? 30 : spH + 18;
  const rw = wide ? W - spW - 26 : W - 56;
  const rh = wide ? H * 0.46 : H - spH - 44;
  const tEnd = s.response.length ? s.response[s.response.length - 1].t : 1;
  const ys = s.response.map((r) => r.y);
  const yMax = s.stable ? Math.max(1.2, ...ys) * 1.1 : 3;
  const yMin = s.stable ? Math.min(0, ...ys) : -3;
  const rp = frame({ x: rx + 30, y: ry + 14, w: rw - 34, h: rh - 34, x0: 0, x1: Math.max(tEnd, 1e-3), y0: yMin, y1: yMax });
  panelTitle(ctx, rx, ry - 4, "Closed-loop step response at this K");
  drawAxes(ctx, rp, { xLabel: "t (s)" });
  curve(ctx, rp, s.response.map((r) => ({ x: r.t, y: r.y })), s.stable ? LAB_COLORS.blue : LAB_COLORS.red, 2.2);
  if (!s.stable)
    tag(ctx, rp.x + rp.w / 2, rp.y + 12, s.marginal ? "marginal - sustained oscillation" : "unstable - grows without bound", LAB_COLORS.red, { w: W, h: H }, true);
  if (wide) {
    ctx.font = MONO;
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const lines = [
      `n − m = ${s.sys.poles.length - s.sys.zeros.length}`,
      s.rules.centroid !== null ? `centroid σ = ${s.rules.centroid.toFixed(3)}` : "no asymptotes",
      ...s.rules.breakaways.map((b) => `breakaway at ${b.s.toFixed(3)} (K = ${b.K.toFixed(3)})`),
      ...s.rules.jwCrossings.map((j) => `jω crossing ±j${j.w.toFixed(3)} at K = ${j.K.toFixed(3)}`),
    ];
    lines.forEach((l, i) => ctx.fillText(l, rx, ry + rh + 16 + i * 16));
  }
  return p;
}
