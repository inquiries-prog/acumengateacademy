"use client";

import { useRef, useState } from "react";
import { SURFACES, classify, type Surface } from "@/lib/lab/maths/calculus";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, arrow, fmt, label, pointerXY } from "../plane";
import { panelTitle } from "../../plot";

/**
 * Maxima, minima and saddle points of z = f(x, y): a heat map you can drag
 * a probe across (with the gradient arrow), beside a turning 3-D wireframe
 * with the tangent plane. At a stationary point the rt − s² test classifies
 * it, using the exact second partials.
 */

const PRESETS: { key: string; label: string; sf: string; at: [number, number] }[] = [
  { key: "bowl", label: "Minimum", sf: "bowl", at: [0, 0] },
  { key: "dome", label: "Maximum", sf: "dome", at: [0, 0] },
  { key: "saddle", label: "Saddle", sf: "saddle", at: [0, 0] },
  { key: "gate1", label: "x³ + y³ − 3xy at (1, 1)", sf: "gate", at: [1, 1] },
  { key: "gate0", label: "x³ + y³ − 3xy at (0, 0)", sf: "gate", at: [0, 0] },
  { key: "double", label: "Two minima + a saddle", sf: "double", at: [1, 0] },
  { key: "flat", label: "D = 0: test fails", sf: "flat", at: [0, 0] },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Stationary points: ∇f = 0",
    body: "The amber arrow is the gradient (fₓ, fᵧ): it points uphill, and its length is the steepness. At the bottom of the bowl it vanishes - that's a stationary point. Drag the probe around the heat map.",
    preset: "bowl",
  },
  {
    stage: "Basics",
    title: "Saddle: up one way, down the other",
    body: "z = x² − y² is also flat at the origin, but it rises along x and falls along y. That's neither a max nor a min - a saddle. The tangent plane is flat in both cases.",
    preset: "saddle",
  },
  {
    stage: "Core",
    title: "The rt − s² test",
    body: "At a stationary point take r = fₓₓ, s = fₓᵧ, t = fᵧᵧ. If rt − s² > 0 it's a minimum when r > 0 and a maximum when r < 0; if rt − s² < 0 it's a saddle.",
    preset: "dome",
  },
  {
    stage: "Core",
    title: "The classic GATE function",
    body: "f = x³ + y³ − 3xy: fₓ = 3x² − 3y = 0 and fᵧ = 3y² − 3x = 0 give (0, 0) and (1, 1). At (1, 1): r = 6, s = −3, t = 6, rt − s² = 27 > 0, r > 0 → minimum, f = −1.",
    preset: "gate1",
  },
  {
    stage: "Advanced",
    title: "…and its other stationary point is a saddle",
    body: "At (0, 0): r = 0, s = −3, t = 0, so rt − s² = −9 < 0 → saddle. GATE likes to ask how many stationary points are extrema - here, just one.",
    preset: "gate0",
  },
  {
    stage: "Advanced",
    title: "rt − s² = 0: the test says nothing",
    body: "x⁴ + y⁴ has a clear minimum at the origin, but every second partial is 0 there, so rt − s² = 0 and the test is inconclusive. You'd have to look at f itself.",
    preset: "flat",
  },
];

/** Heat-map colour: deep blue (low) → charcoal → red → amber (high). */
function heat(t: number): [number, number, number] {
  const u = Math.max(0, Math.min(1, t));
  const stops: [number, [number, number, number]][] = [
    [0, [32, 70, 160]],
    [0.45, [45, 40, 44]],
    [0.75, [200, 50, 55]],
    [1, [252, 211, 77]],
  ];
  for (let i = 1; i < stops.length; i++) {
    if (u <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      const k = (u - t0) / (t1 - t0);
      return [0, 1, 2].map((j) => Math.round(c0[j] + k * (c1[j] - c0[j]))) as [number, number, number];
    }
  }
  return stops[stops.length - 1][1];
}

const CLS_LABEL: Record<string, string> = {
  min: "Local minimum",
  max: "Local maximum",
  saddle: "Saddle point",
  inconclusive: "Test inconclusive",
  "not stationary": "Not stationary",
};

export default function ExtremaSim({ tab }: { tab: number }) {
  const [key, setKey] = useState("gate");
  const [pt, setPt] = useState<[number, number]>([1, 1]);
  const [view, setView] = useState(35);
  const [preset, setPreset] = useState("gate1");
  const sf = SURFACES.find((s) => s.key === key)!;
  const res = classify(sf, pt[0], pt[1]);
  const z = sf.f(pt[0], pt[1]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const map = useRef<{ x: number; y: number; size: number; R: number } | null>(null);
  const cache = useRef<{ k: string; img: HTMLCanvasElement; lo: number; hi: number } | null>(null);
  const dragging = useRef(false);
  const st = useRef({ sf, pt, res, view });
  st.current = { sf, pt, res, view };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch, time) => {
    const s = st.current;
    const S: Surface = s.sf;
    ctx.clearRect(0, 0, cw, ch);
    const side = cw >= 560;
    const half = side ? cw * 0.48 : cw;
    const mh = side ? ch : ch * 0.5;
    const size = Math.min(half - 36, mh - 40);
    const mx = (half - size) / 2;
    const my = side ? (ch - size) / 2 + 6 : 22;
    map.current = { x: mx, y: my, size, R: S.R };
    // Heat map (cached per surface and size)
    const ck = `${S.key}-${Math.round(size)}`;
    if (!cache.current || cache.current.k !== ck) {
      const N = 120;
      const vals: number[] = [];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) vals.push(S.f(-S.R + ((i + 0.5) / N) * 2 * S.R, S.R - ((j + 0.5) / N) * 2 * S.R));
      const lo = Math.min(...vals);
      const hi = Math.max(...vals);
      const img = document.createElement("canvas");
      img.width = N;
      img.height = N;
      const ic = img.getContext("2d")!;
      const data = ic.createImageData(N, N);
      // Colour, with 12 contour levels drawn where the level band changes between neighbouring pixels.
      const band = (v: number) => Math.floor(((v - lo) / (hi - lo || 1)) * 12);
      vals.forEach((v, k) => {
        const [r, g, b] = heat((v - lo) / (hi - lo || 1));
        const i = k % N;
        const edge = (i < N - 1 && band(vals[k + 1]) !== band(v)) || (k + N < vals.length && band(vals[k + N]) !== band(v));
        data.data.set(edge ? [Math.min(255, r + 70), Math.min(255, g + 70), Math.min(255, b + 70), 255] : [r, g, b, 255], k * 4);
      });
      ic.putImageData(data, 0, 0);
      cache.current = { k: ck, img, lo, hi };
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cache.current.img, mx, my, size, size);
    const toPx = (x: number, y: number) => [mx + ((x + S.R) / (2 * S.R)) * size, my + ((S.R - y) / (2 * S.R)) * size] as const;
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.strokeRect(mx, my, size, size);
    panelTitle(ctx, mx, my - 16, `CONTOUR MAP  z = ${S.label}`);
    for (const [sx, sy] of S.stationary) {
      const [px, py] = toPx(sx, sy);
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    const [ppx, ppy] = toPx(s.pt[0], s.pt[1]);
    const [gx, gy] = s.res.grad;
    const gl = Math.hypot(gx, gy);
    if (gl > 1e-9) {
      const L = Math.min(60, 14 + gl * 10);
      arrow(ctx, ppx, ppy, ppx + (gx / gl) * L, ppy - (gy / gl) * L, C.amber, 2.5, 9);
    }
    ctx.beginPath();
    ctx.arc(ppx, ppy, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1c1819";
    ctx.stroke();

    // 3-D wireframe
    const bx = side ? half : 0;
    const by = side ? 0 : mh;
    const bw = side ? cw - half : cw;
    const bh = side ? ch : ch - mh;
    const ang = ((s.view + (playing ? time * 12 : 0)) * Math.PI) / 180;
    const { lo: zlo, hi: zhi } = cache.current;
    const zs = (zhi - zlo) || 1;
    const sc = Math.min(bw, bh * 1.5) * 0.2;
    const cx = bx + bw / 2;
    const cy = by + bh * 0.58;
    const proj = (x: number, y: number, zz: number) => {
      const u = x / S.R;
      const v = y / S.R;
      const rx = u * Math.cos(ang) - v * Math.sin(ang);
      const ry = u * Math.sin(ang) + v * Math.cos(ang);
      const zn = ((zz - zlo) / zs - 0.5) * 1.6;
      return [cx + rx * sc * 1.6, cy + ry * sc * 0.62 - zn * sc] as const;
    };
    const W = 22;
    ctx.save();
    ctx.lineWidth = 1;
    for (let i = 0; i <= W; i++) {
      for (const dir of [0, 1]) {
        ctx.beginPath();
        for (let j = 0; j <= W; j++) {
          const x = -S.R + ((dir ? j : i) / W) * 2 * S.R;
          const y = -S.R + ((dir ? i : j) / W) * 2 * S.R;
          const zz = S.f(x, y);
          const [px, py] = proj(x, y, zz);
          if (j) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        ctx.strokeStyle = "rgba(124,196,255,0.32)";
        ctx.stroke();
      }
    }
    // Tangent plane patch at the probe
    const [x0, y0] = s.pt;
    const z0 = S.f(x0, y0);
    const d = S.R * 0.32;
    const corners = [
      [-d, -d],
      [d, -d],
      [d, d],
      [-d, d],
    ].map(([dx, dy]) => proj(x0 + dx, y0 + dy, z0 + gx * dx + gy * dy));
    ctx.beginPath();
    corners.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = "rgba(252,211,77,0.22)";
    ctx.fill();
    ctx.strokeStyle = C.amber;
    ctx.stroke();
    const [qx, qy] = proj(x0, y0, z0);
    ctx.beginPath();
    ctx.arc(qx, qy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.restore();
    panelTitle(ctx, bx + 12, by + (side ? 22 : 6), "SURFACE + TANGENT PLANE");
    const cl = s.res.c;
    if (cl !== "not stationary")
      label(ctx, bx + 12, by + (side ? 44 : 28), CLS_LABEL[cl], cl === "min" ? C.blue : cl === "max" ? C.red : cl === "saddle" ? C.amber : C.muted);
  });

  function probe(e: React.PointerEvent<HTMLCanvasElement>) {
    const m = map.current;
    if (!m) return;
    const { x, y } = pointerXY(e);
    let wx = -m.R + ((x - m.x) / m.size) * 2 * m.R;
    let wy = m.R - ((y - m.y) / m.size) * 2 * m.R;
    wx = Math.max(-m.R, Math.min(m.R, wx));
    wy = Math.max(-m.R, Math.min(m.R, wy));
    // Snap onto a stationary point when close (a finger can't hit it exactly).
    const snapPx = e.pointerType === "touch" ? 22 : 12;
    for (const [sx, sy] of sf.stationary) {
      if (Math.hypot(((wx - sx) / (2 * m.R)) * m.size, ((wy - sy) / (2 * m.R)) * m.size) < snapPx) {
        wx = sx;
        wy = sy;
      }
    }
    setPt([Math.round(wx * 100) / 100, Math.round(wy * 100) / 100]);
    setPreset("");
  }
  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const m = map.current;
    if (!m) return;
    const { x, y } = pointerXY(e);
    if (x < m.x - 10 || x > m.x + m.size + 10 || y < m.y - 10 || y > m.y + m.size + 10) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    probe(e);
  }

  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setKey(q.sf);
    setPt(q.at);
    setPreset(k);
  }
  useTabLoad(tab, (d) => {
    if (typeof d.preset === "number" && PRESETS[d.preset]) applyPreset(PRESETS[d.preset].key);
  });

  const cl = res.c;
  const story =
    cl === "not stationary"
      ? { title: "Not a stationary point", body: `∇f = (${fmt(res.grad[0], 3)}, ${fmt(res.grad[1], 3)}) ≠ 0: the surface is tilted here, so it can't be a max or min. Follow the arrow uphill, or drag towards a ringed point.` }
      : cl === "inconclusive"
        ? { title: "rt − s² = 0", body: "The second-derivative test can't decide here. Look at f near the point instead - for x⁴ + y⁴ it's clearly a minimum.", hot: true }
        : { title: CLS_LABEL[cl], body: `∇f = 0 at (${fmt(pt[0], 2)}, ${fmt(pt[1], 2)}). r = ${fmt(res.r, 3)}, s = ${fmt(res.s, 3)}, t = ${fmt(res.t, 3)}, so rt − s² = ${fmt(res.D, 3)}${cl === "saddle" ? " < 0 → saddle." : ` > 0 and r ${res.r > 0 ? "> 0 → minimum" : "< 0 → maximum"}.`} f = ${fmt(z, 4)}.`, hot: cl === "saddle" };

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
          className="h-[560px] sm:h-[440px] lg:h-auto lg:min-h-[460px] lg:flex-1"
          label={`Contour map and surface of z = ${sf.label}, probe at (${pt[0]}, ${pt[1]}).`}
          onPointerDown={onDown}
          onPointerMove={(e) => dragging.current && probe(e)}
          onPointerUp={() => (dragging.current = false)}
          cursor="crosshair"
        />
      }
      legend={
        <>
          <Legend swatch="border-t-4 border-[#2046A0]" label="Low" />
          <Legend swatch="border-t-4 border-[#FCD34D]" label="High" />
          <Legend swatch="border-t-2 border-[#FCD34D]" label="Gradient ∇f (uphill)" />
          <Legend swatch="border-t-2 border-white/70" label="○ stationary points" />
        </>
      }
      controls={
        <>
          <label className="block">
            <span className="text-[13px] font-semibold text-white/85">Surface z = f(x, y)</span>
            <select
              value={key}
              onChange={(e) => {
                const n = SURFACES.find((s) => s.key === e.target.value)!;
                setKey(n.key);
                setPt(n.stationary[0]);
                setPreset("");
              }}
              className="mt-2 h-10 w-full rounded-xl bg-white/[0.06] px-3 text-sm text-white ring-1 ring-white/15 focus:outline-none focus:ring-2 focus:ring-red/60 [&>option]:text-charcoal"
            >
              {SURFACES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <div>
            <p className="text-[13px] font-semibold text-white/85">Jump to a stationary point</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {sf.stationary.map((q) => (
                <button
                  key={q.join()}
                  type="button"
                  onClick={() => {
                    setPt(q);
                    setPreset("");
                  }}
                  className={`rounded-full px-3 py-1 font-mono text-xs font-bold ring-1 ${pt[0] === q[0] && pt[1] === q[1] ? "bg-white/15 text-white ring-white/30" : "bg-white/[0.05] text-white/70 ring-white/10 hover:text-white"}`}
                >
                  ({q[0]}, {q[1]})
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-white/45">Or drag the white probe across the map - it snaps onto stationary points.</p>
          </div>
          <LabSlider label="Turn the 3-D view" value={view} min={0} max={360} step={5} display={`${view}°`} onChange={setView} />
        </>
      }
      story={story}
      stats={[
        { k: "Point (x, y)", v: `(${fmt(pt[0], 2)}, ${fmt(pt[1], 2)})`, small: true },
        { k: "∇f", v: `(${fmt(res.grad[0], 2)}, ${fmt(res.grad[1], 2)})`, small: true },
        { k: "rt − s²", v: fmt(res.D, 3), tone: res.D < 0 ? "red" : undefined },
        { k: "Verdict", v: CLS_LABEL[cl], tone: cl === "not stationary" ? undefined : "amber", small: true },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>
            f = {sf.label} → f({fmt(pt[0], 2)}, {fmt(pt[1], 2)}) = <b>{fmt(z, 4)}</b>
          </p>
          <p>
            fₓ = {fmt(res.grad[0], 4)}, fᵧ = {fmt(res.grad[1], 4)} {cl === "not stationary" ? "(not both 0)" : "(both 0 ✓)"}
          </p>
          <p>
            r = fₓₓ = {fmt(res.r, 3)} · s = fₓᵧ = {fmt(res.s, 3)} · t = fᵧᵧ = {fmt(res.t, 3)}
          </p>
          <p>
            rt − s² = ({fmt(res.r, 3)})({fmt(res.t, 3)}) − ({fmt(res.s, 3)})² = <b>{fmt(res.D, 3)}</b>
          </p>
          <p className="mt-2 text-white/50">rt − s² &gt; 0: min if r &gt; 0, max if r &lt; 0 · rt − s² &lt; 0: saddle · = 0: no decision</p>
          <p className="text-white/50">Directional derivative along û: D_û f = ∇f · û (largest along ∇f, = |∇f|)</p>
        </>
      }
    />
  );
}
