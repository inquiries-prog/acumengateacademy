"use client";

import { useMemo, useRef, useState } from "react";
import { secondOrderMetrics, secondOrderStep, type SecondOrderMetrics } from "@/lib/lab/control";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../LabFrame";
import { LabSlider, useLabAnimation } from "../LabKit";
import { LAB_COLORS, MONO, cross, curve, drawAxes, frame, line, panelTitle, tag } from "../plot";
import { useLabLoad } from "../useLabLoad";

/**
 * Second-order step response: G(s) = ωn² / (s² + 2ζωn s + ωn²).
 * The response, its markers (peak, ±2% band, settling), the poles in the
 * s-plane and a mass-spring-damper moving with c(t), all from the exact
 * analytic response (src/lib/lab/control.ts).
 */

const PRESETS = [
  { key: "under", label: "Underdamped ζ = 0.25", z: 0.25, wn: 4 },
  { key: "707", label: "ζ = 0.707", z: 0.707, wn: 4 },
  { key: "crit", label: "Critically damped", z: 1, wn: 4 },
  { key: "over", label: "Overdamped ζ = 1.6", z: 1.6, wn: 4 },
  { key: "undamped", label: "Undamped ζ = 0", z: 0, wn: 4 },
  { key: "same-theta", label: "Same ζ, faster ωn", z: 0.25, wn: 8 },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "ζ decides the shape",
    body: "The damping ratio ζ alone decides whether the output oscillates. Below 1 it overshoots and rings; at 1 it rises as fast as possible without overshoot; above 1 it creeps up slowly.",
    preset: "under",
  },
  {
    stage: "Basics",
    title: "Poles tell the same story",
    body: "For ζ < 1 the poles are a complex pair at −ζωn ± jωd, sitting on a circle of radius ωn at angle θ = cos⁻¹ζ from the negative real axis. Move ζ and watch them slide round the circle.",
    preset: "707",
  },
  {
    stage: "Core",
    title: "Overshoot depends only on ζ",
    body: "Mp = e^(−πζ/√(1−ζ²)). Keep ζ fixed and change ωn: the curve gets faster but the overshoot stays exactly the same - the poles stay on the same line through the origin.",
    preset: "same-theta",
  },
  {
    stage: "Core",
    title: "Settling depends on the real part",
    body: "The envelope decays as e^(−ζωn t), so the 2% settling time is about 4/ζωn: it depends on how far left the poles are (σ = ζωn), not on how much they oscillate.",
    preset: "under",
  },
  {
    stage: "Advanced",
    title: "Compare two systems the GATE way",
    body: "GATE often gives θ and ωn and asks which settles first. Convert: ζ = cos θ, then ts ≈ 4/(ωn cos θ). A larger θ (less damping) or a smaller ωn means slower settling.",
    preset: "same-theta",
  },
];

const fmt = (v: number | null | undefined, d = 2) => (v == null || !Number.isFinite(v) ? "∞" : v.toFixed(d));

export default function StepResponseLab() {
  const [z, setZ] = useState(0.25);
  const [wn, setWn] = useState(4);
  const [preset, setPreset] = useState("under");
  const m = useMemo(() => secondOrderMetrics(z, wn), [z, wn]);

  useLabLoad((d) => {
    if (d.z !== undefined) setZ(d.z);
    if (d.wn !== undefined) setWn(d.wn);
    setPreset("");
  });

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef({ z, wn, m, t: 0 });
  st.current = { ...st.current, z, wn, m };

  const { playing, setPlaying } = useLabAnimation(wrapRef, canvasRef, (ctx, w, h, _time, dt) => {
    const s = st.current;
    const tEnd = windowEnd(s.z, s.wn, s.m);
    s.t = dt ? (s.t + dt * (tEnd / 4)) % (tEnd * 1.25) : s.t || tEnd;
    draw(ctx, w, h, s.z, s.wn, s.m, Math.min(s.t, tEnd), tEnd);
  });

  function applyPreset(key: string) {
    const p = PRESETS.find((x) => x.key === key);
    if (!p) return;
    setZ(p.z);
    setWn(p.wn);
    setPreset(key);
    st.current.t = 0;
  }

  const story =
    m.regime === "underdamped"
      ? {
          title: "Underdamped",
          body: `ζ = ${fmt(z)}: the poles are complex, so the output overshoots by ${fmt(m.mp, 1)}% and rings at ωd = ${fmt(m.wd)} rad/s before settling in about ${fmt(m.ts2)} s.`,
          hot: true,
        }
      : m.regime === "undamped"
        ? { title: "Undamped", body: "ζ = 0: the poles sit on the jω axis and the output oscillates forever between 0 and 2 - marginally stable.", hot: true }
        : m.regime === "critically damped"
          ? { title: "Critically damped", body: "ζ = 1: two equal real poles at −ωn. The fastest response with no overshoot at all." }
          : {
              title: "Overdamped",
              body: `ζ = ${fmt(z)}: two separate real poles. No overshoot, but the pole nearer the origin (${fmt(m.poles[0].re)}) makes it slow to settle.`,
            };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      playing={playing}
      onTogglePlay={() => setPlaying(!playing)}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} label={`Step response: ${story.body}`} />}
      legend={
        <>
          <Legend swatch="border-t-2 border-[#FF5A5F]" label="c(t)" />
          <Legend swatch="border-t-2 border-dashed border-amber-300" label="±2% band" />
          <Legend swatch="border-t-2 border-dotted border-white/70" label="Envelope 1 ± e^(−ζωn t)/√(1−ζ²)" />
        </>
      }
      controls={
        <>
          <p className="font-mono text-[12px] font-semibold text-white/60">G(s) = ωn² / (s² + 2ζωn s + ωn²)</p>
          <LabSlider
            label="Damping ratio, ζ"
            value={z}
            min={0}
            max={2}
            step={0.005}
            display={fmt(z, 3)}
            badge={m.regime === "underdamped" ? "under" : m.regime === "overdamped" ? "over" : m.regime === "critically damped" ? "critical" : "undamped"}
            onChange={(v) => {
              setZ(v);
              setPreset("");
            }}
          />
          <LabSlider
            label="Natural frequency, ωn"
            value={wn}
            min={0.5}
            max={12}
            step={0.1}
            display={`${fmt(wn, 1)} rad/s`}
            onChange={(v) => {
              setWn(v);
              setPreset("");
            }}
          />
        </>
      }
      story={story}
      stats={[
        { k: "Peak overshoot Mp", v: m.mp !== null ? `${fmt(m.mp, 1)}%` : "0%", tone: "red" },
        { k: "Peak time tp", v: m.tp !== null ? `${fmt(m.tp, 3)} s` : "-" },
        { k: "Rise time tr", v: m.tr100 !== null ? `${fmt(m.tr100, 3)} s` : m.tr1090 !== null ? `${fmt(m.tr1090, 3)} s` : "-", sub: m.tr100 !== null ? "0 → 100%" : "10 → 90%" },
        { k: "Settling ts (2%)", v: `${fmt(m.ts2, 2)} s`, sub: m.ts2Approx ? `≈ 4/ζωn = ${fmt(m.ts2Approx, 2)} s` : undefined },
        { k: "Damped freq ωd", v: m.wd !== null && z < 1 ? `${fmt(m.wd, 3)} rad/s` : "-" },
        { k: "Poles", v: poleText(m), small: true },
        { k: "Pole angle θ", v: m.theta !== null ? `${fmt(m.theta, 1)}°` : "-", sub: "θ = cos⁻¹ζ" },
        { k: "Final value", v: "1.000", sub: "unit step, G(0) = 1" },
      ]}
      tour={TOUR}
      formulas={
        <>
          <p>
            poles = −ζωn ± jωn√(1−ζ²) = <b>{poleText(m)}</b>
          </p>
          {z < 1 && z > 0 ? (
            <>
              <p>
                Mp = e^(−πζ/√(1−ζ²)) = e^(−π×{fmt(z, 3)}/{fmt(Math.sqrt(1 - z * z), 3)}) = <b className="text-[#FF6B6F]">{fmt(m.mp, 2)}%</b>
              </p>
              <p>
                tp = π/ωd = π/{fmt(m.wd, 3)} = <b>{fmt(m.tp, 3)} s</b>
              </p>
              <p>
                tr = (π − θ)/ωd = (π − {fmt(Math.acos(z), 3)})/{fmt(m.wd, 3)} = <b>{fmt(m.tr100, 3)} s</b>
              </p>
            </>
          ) : (
            <p>No overshoot: Mp, tp and (π − θ)/ωd apply only when 0 &lt; ζ &lt; 1.</p>
          )}
          <p>
            ts (2%) ≈ 4/(ζωn) = 4/({fmt(z * wn, 3)}) = <b>{fmt(m.ts2Approx, 3)} s</b> · exact {fmt(m.ts2, 3)} s
          </p>
        </>
      }
    />
  );
}

function poleText(m: SecondOrderMetrics) {
  const [a, b] = m.poles;
  if (Math.abs(a.im) > 1e-9) return `${a.re.toFixed(2)} ± j${Math.abs(a.im).toFixed(2)}`;
  return `${a.re.toFixed(2)}, ${b.re.toFixed(2)}`;
}

function windowEnd(z: number, wn: number, m: SecondOrderMetrics) {
  if (z < 0.02) return (6 * 2 * Math.PI) / wn;
  return Math.min(Math.max((m.ts2 ?? 10 / wn) * 1.3, 8 / wn), 80 / wn);
}

function draw(ctx: CanvasRenderingContext2D, W: number, H: number, z: number, wn: number, m: SecondOrderMetrics, t: number, tEnd: number) {
  ctx.clearRect(0, 0, W, H);
  const narrow = W < 640;
  const topH = narrow ? H * 0.58 : H * 0.6;

  // ------------------------------------------------ response plot
  const yMax = Math.max(1.4, z < 0.02 ? 2.2 : 1 + (m.mp ?? 0) / 100 + 0.25);
  const p = frame({ x: 44, y: 26, w: W - 60, h: topH - 50, x0: 0, x1: tEnd, y0: 0, y1: yMax });
  panelTitle(ctx, 14, 8, "Unit step response c(t)");
  drawAxes(ctx, p, { xLabel: "t (s)" });
  // ±2% band
  ctx.fillStyle = "rgba(252,211,77,0.08)";
  ctx.fillRect(p.x, p.Y(1.02), p.w, p.Y(0.98) - p.Y(1.02));
  ctx.strokeStyle = "rgba(252,211,77,0.55)";
  ctx.setLineDash([5, 4]);
  line(ctx, p.x, p.Y(1.02), p.x + p.w, p.Y(1.02));
  line(ctx, p.x, p.Y(0.98), p.x + p.w, p.Y(0.98));
  ctx.setLineDash([]);
  // envelope
  if (z > 0 && z < 1) {
    const r = Math.sqrt(1 - z * z);
    const env = (sgn: number) => Array.from({ length: 200 }, (_, i) => {
      const tt = (tEnd * i) / 199;
      return { x: tt, y: 1 + (sgn * Math.exp(-z * wn * tt)) / r };
    });
    curve(ctx, p, env(1), "rgba(255,255,255,0.35)", 1, [2, 4]);
    curve(ctx, p, env(-1), "rgba(255,255,255,0.35)", 1, [2, 4]);
  }
  // full curve faint, then drawn-so-far bright
  const N = 500;
  const pts = Array.from({ length: N + 1 }, (_, i) => {
    const tt = (tEnd * i) / N;
    return { x: tt, y: secondOrderStep(tt, z, wn) };
  });
  curve(ctx, p, pts, "rgba(255,90,95,0.25)", 2);
  curve(ctx, p, pts.filter((q) => q.x <= t), LAB_COLORS.red, 2.6);
  // markers
  if (m.tp !== null && m.tp <= tEnd && z > 0) {
    const yp = secondOrderStep(m.tp, z, wn);
    ctx.strokeStyle = "rgba(255,90,95,0.5)";
    ctx.setLineDash([3, 3]);
    line(ctx, p.X(m.tp), p.Y(yp), p.X(m.tp), p.y + p.h);
    ctx.setLineDash([]);
    tag(ctx, p.X(m.tp), p.Y(yp) - 14, `Mp ${(m.mp ?? 0).toFixed(1)}% · tp ${m.tp.toFixed(2)} s`, LAB_COLORS.red, { w: W, h: H });
  }
  if (m.ts2 !== null && m.ts2 <= tEnd && z > 0) {
    ctx.strokeStyle = "rgba(110,231,183,0.6)";
    ctx.setLineDash([3, 3]);
    line(ctx, p.X(m.ts2), p.y, p.X(m.ts2), p.y + p.h);
    ctx.setLineDash([]);
    tag(ctx, p.X(m.ts2), p.y + p.h - 12, `ts ${m.ts2.toFixed(2)} s`, LAB_COLORS.green, { w: W, h: H });
  }
  const yNow = secondOrderStep(t, z, wn);
  ctx.beginPath();
  ctx.arc(p.X(t), p.Y(yNow), 5, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();

  // ------------------------------------------------ s-plane
  const by = topH + 8;
  const bh = H - by - 10;
  const half = narrow ? W : W / 2;
  const R = Math.max(wn * 1.25, 2);
  // Wide enough for both poles, including the far one of an overdamped system.
  const farLeft = Math.min(-R * 1.6, Math.min(...m.poles.map((q) => q.re)) * 1.15);
  const sp = frame({ x: 30, y: by + 18, w: Math.min(half - 44, bh * 1.6), h: bh - 30, x0: farLeft, x1: R * 0.5, y0: -R, y1: R });
  panelTitle(ctx, 14, by, "s-plane");
  drawAxes(ctx, sp, { xStep: niceTick(Math.max(R, -farLeft / 1.6)), yStep: niceTick(R) });
  // ωn circle
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  const rx = sp.X(wn) - sp.X(0);
  const ry = sp.Y(0) - sp.Y(wn);
  ctx.ellipse(sp.X(0), sp.Y(0), rx, ry, 0, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const pole of m.poles) {
    if (z < 1 && z > 0) {
      ctx.strokeStyle = "rgba(252,211,77,0.5)";
      line(ctx, sp.X(0), sp.Y(0), sp.X(pole.re), sp.Y(pole.im));
    }
    cross(ctx, sp.X(pole.re), sp.Y(pole.im), 6, LAB_COLORS.amber, 2.4);
  }
  if (m.theta !== null && z > 0 && z < 1) tag(ctx, sp.X(m.poles[0].re) - 30, sp.Y(m.poles[0].im) - 14, `θ ${m.theta.toFixed(1)}°`, LAB_COLORS.amber, { w: W, h: H });

  // ------------------------------------------------ mass-spring-damper
  if (!narrow) {
    const ox = W / 2 + 10;
    panelTitle(ctx, ox, by, "Mass-spring-damper, same equation");
    const midY = by + bh / 2 + 6;
    const wallX = ox + 10;
    const restX = ox + (W / 2 - 40) * 0.42;
    const span = (W / 2 - 60) * 0.32;
    const mx = restX + (yNow - 1) * span + span * 0.0; // equilibrium at c = 1
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(wallX - 6, midY - 34, 6, 68);
    // spring
    ctx.strokeStyle = "#BFE3FF";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const coils = 10;
    const sx0 = wallX;
    const sx1 = mx - 22;
    for (let i = 0; i <= coils * 2; i++) {
      const xx = sx0 + ((sx1 - sx0) * i) / (coils * 2);
      const yy = midY - 12 + (i === 0 || i === coils * 2 ? 0 : i % 2 ? -8 : 8);
      if (i === 0) ctx.moveTo(xx, midY - 12);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    // damper
    ctx.strokeStyle = LAB_COLORS.amber;
    line(ctx, wallX, midY + 14, (wallX + mx - 22) / 2, midY + 14);
    ctx.strokeRect((wallX + mx - 22) / 2 - 2, midY + 6, 26, 16);
    line(ctx, (wallX + mx - 22) / 2 + 14, midY + 14, mx - 22, midY + 14);
    // mass
    ctx.fillStyle = "rgba(227,30,36,0.25)";
    ctx.strokeStyle = LAB_COLORS.red;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(mx - 22, midY - 24, 44, 48, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "700 12px ui-sans-serif, system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("m", mx, midY);
    // target line at c = 1
    ctx.strokeStyle = "rgba(110,231,183,0.6)";
    ctx.setLineDash([3, 3]);
    line(ctx, restX, by + 18, restX, by + bh - 6);
    ctx.setLineDash([]);
    ctx.font = MONO;
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillText(`x = c(t) = ${yNow.toFixed(3)}`, restX, by + bh - 2);
    ctx.textAlign = "left";
    ctx.fillText(`ζ = c/2√(km) = ${z.toFixed(3)}   ωn = √(k/m) = ${wn.toFixed(1)}`, ox, by + 16);
  }
}

function niceTick(R: number) {
  const raw = R / 2;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const k = raw / p;
  return (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * p;
}
