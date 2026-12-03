"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { secondOrderStep } from "@/lib/lab/control";
import {
  DRONE,
  DRONE_FAULTY,
  ECG,
  ECG_FAULTY,
  clipDrone,
  droneInput,
  droneSpecs,
  droneStage1,
  droneStage2,
  droneStage3,
  ecgIdeal,
  ecgSpecs,
  ecgStage1,
  ecgStage2,
  ecgStage3,
  type DroneInputs,
  type EcgInputs,
  type SpecResult,
} from "@/lib/lab/missions";
import { LabSlider, useLabAnimation } from "../LabKit";
import { useLabUnlock } from "../LabUnlock";
import { LAB_COLORS, curve, drawAxes, frame, line, panelTitle, tag } from "../plot";

/**
 * Hardware Missions: two broken signal chains (a drone's pitch loop and an
 * ECG front-end). Each has three stages - analog, filter/sampling, control
 * or DSP - and four specs. The student repairs stage by stage until every
 * spec passes, then can unlock a printable mission report. All numbers come
 * from the circuit and system equations in src/lib/lab/missions.ts.
 */

type Mission = "drone" | "ecg";
const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "∞");

export default function MissionsLab() {
  const [mission, setMission] = useState<Mission>("drone");
  const [drone, setDrone] = useState<DroneInputs>(DRONE_FAULTY);
  const [ecg, setEcg] = useState<EcgInputs>(ECG_FAULTY);
  const [started, setStarted] = useState<Record<Mission, number>>({ drone: 0, ecg: 0 });
  const [doneAt, setDoneAt] = useState<Record<Mission, number | null>>({ drone: null, ecg: null });
  const [report, setReport] = useState(false);
  const unlock = useLabUnlock("hardware-missions", "report");

  useEffect(() => setStarted({ drone: Date.now(), ecg: Date.now() }), []);

  const specs: SpecResult[] = useMemo(() => (mission === "drone" ? droneSpecs(drone) : ecgSpecs(ecg)), [mission, drone, ecg]);
  const allPass = specs.every((s) => s.pass);

  useEffect(() => {
    if (allPass && doneAt[mission] === null && started[mission]) setDoneAt((d) => ({ ...d, [mission]: Date.now() }));
  }, [allPass, mission, doneAt, started]);

  function reset() {
    if (mission === "drone") setDrone(DRONE_FAULTY);
    else setEcg(ECG_FAULTY);
    setStarted((s) => ({ ...s, [mission]: Date.now() }));
    setDoneAt((d) => ({ ...d, [mission]: null }));
  }

  const secs = doneAt[mission] && started[mission] ? Math.round((doneAt[mission]! - started[mission]) / 1000) : null;

  return (
    <div className="overflow-hidden rounded-[1.75rem] bg-charcoal text-white shadow-[0_40px_120px_-40px_rgba(227,30,36,0.45)] ring-1 ring-white/10">
      {/* mission switch */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
        {(
          [
            ["drone", "Mission A · Drone pitch loop"],
            ["ecg", "Mission B · ECG front-end"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setMission(k)}
            aria-pressed={mission === k}
            className={`rounded-full px-4 py-2 text-xs font-bold sm:text-sm ${mission === k ? "bg-red text-white shadow-red-glow" : "bg-white/[0.07] text-white/75 hover:text-white"}`}
          >
            {l}
          </button>
        ))}
        <button type="button" onClick={reset} className="ml-auto rounded-full bg-white/[0.07] px-3.5 py-2 text-xs font-bold text-white/75 hover:text-white">
          ↺ Reset to faulty
        </button>
      </div>

      {/* brief + specs */}
      <div className="grid gap-4 border-b border-white/10 p-4 sm:p-5 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">{mission === "drone" ? "Aerospace · control" : "Biomedical · DSP"}</p>
          <h3 className="mt-1.5 font-display text-xl font-extrabold">{mission === "drone" ? "Stabilise the drone's pitch" : "Clean up the heartbeat"}</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-white/70">
            {mission === "drone"
              ? "A 5 Hz pitch signal from the gyro is buried in 80 Hz propeller vibration and static spikes. Protect the 3.3 V ADC, stop the vibration aliasing into the signal, and tune the PD controller so the drone levels off fast without overshooting."
              : "An ECG electrode picks up 50 Hz mains hum, muscle noise and a defibrillator surge. Keep the surge off the 3.3 V ADC without clipping the heartbeat, notch out the hum, and sample and smooth the signal without flattening the R peak."}
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {specs.map((s) => (
            <li key={s.label} className={`rounded-2xl p-3 ring-1 transition-colors ${s.pass ? "bg-emerald-400/10 ring-emerald-300/30" : "bg-red/10 ring-red/30"}`}>
              <p className="flex items-center justify-between gap-2 text-[11px] font-bold text-white/75">
                {s.label}
                <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${s.pass ? "bg-emerald-400/20 text-emerald-200" : "bg-red/25 text-[#FFB3B5]"}`}>
                  {s.pass ? "PASS" : "FAIL"}
                </span>
              </p>
              <p className="mt-1 font-mono text-[13px] font-bold">{s.value}</p>
            </li>
          ))}
        </ul>
      </div>

      {allPass && (
        <div className="flex flex-col items-start justify-between gap-3 border-b border-white/10 bg-emerald-400/10 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <p className="text-sm font-semibold text-emerald-100">
            ✓ Mission complete - every spec passes{secs !== null ? ` (repaired in ${Math.floor(secs / 60)}m ${secs % 60}s)` : ""}.
          </p>
          <button type="button" onClick={() => (unlock.unlocked ? setReport(true) : unlock.request())} className="btn-primary btn-sm">
            {unlock.unlocked ? "Open mission report" : "🔒 Get your mission report"}
          </button>
        </div>
      )}

      {mission === "drone" ? <DroneStages v={drone} set={(p) => setDrone((d) => ({ ...d, ...p }))} /> : <EcgStages v={ecg} set={(p) => setEcg((d) => ({ ...d, ...p }))} />}

      {unlock.modal}
      {report && unlock.unlocked && createPortal(<Report mission={mission} drone={drone} ecg={ecg} specs={specs} secs={secs} onClose={() => setReport(false)} />, document.body)}
    </div>
  );
}

// ------------------------------------------------------------------ stage UI

function Stage({
  n,
  area,
  title,
  pass,
  badge,
  draw,
  children,
  readouts,
  formula,
  hint,
}: {
  n: number;
  area: string;
  title: string;
  pass: boolean;
  badge: string;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  children: React.ReactNode;
  readouts: { k: string; v: string; ok?: boolean }[];
  formula: React.ReactNode;
  hint: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useLabAnimation(wrapRef, canvasRef, (ctx, w, h) => drawRef.current(ctx, w, h));
  const [showHint, setShowHint] = useState(false);
  return (
    <section className="flex flex-col border-white/10 p-4 sm:p-5 lg:border-l lg:first:border-l-0">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">
            Stage {n} · {area}
          </p>
          <h4 className="mt-1 font-display text-base font-bold">{title}</h4>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-extrabold ${pass ? "bg-emerald-400/20 text-emerald-200" : "bg-red/25 text-[#FFB3B5]"}`}>{badge}</span>
      </div>
      <div ref={wrapRef} className="relative mt-3 h-44 w-full overflow-hidden rounded-xl bg-black/25 ring-1 ring-white/10">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" role="img" aria-label={title} />
      </div>
      <div className="mt-4 space-y-4">{children}</div>
      <dl className="mt-4 grid grid-cols-3 gap-2">
        {readouts.map((r) => (
          <div key={r.k} className="rounded-xl bg-white/[0.04] p-2.5 ring-1 ring-white/10">
            <dt className="text-[9.5px] font-bold uppercase tracking-wide text-white/45">{r.k}</dt>
            <dd className={`mt-0.5 font-mono text-[13px] font-bold ${r.ok === undefined ? "text-white" : r.ok ? "text-emerald-300" : "text-[#FF8A8D]"}`}>{r.v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 rounded-xl bg-black/25 p-3 font-mono text-[11.5px] leading-relaxed text-white/70 ring-1 ring-white/10">{formula}</p>
      <button type="button" onClick={() => setShowHint((v) => !v)} className="mt-3 self-start text-xs font-bold text-amber-200/80 hover:text-amber-200">
        {showHint ? "Hide hint" : "💡 Hint"}
      </button>
      {showHint && <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/65">{hint}</p>}
    </section>
  );
}

const bounds = (w: number, h: number) => ({ w, h });

function DroneStages({ v, set }: { v: DroneInputs; set: (p: Partial<DroneInputs>) => void }) {
  const s1 = droneStage1(v);
  const s2 = droneStage2(v);
  const s3 = droneStage3(v);
  return (
    <div className="grid lg:grid-cols-3">
      <Stage
        n={1}
        area="Analog electronics"
        title="Gyro front-end: clipper & bias"
        pass={s1.pass}
        badge={s1.pass ? "RAIL SAFE" : s1.peak > DRONE.rail ? "ADC OVERVOLTAGE" : "SIGNAL CLIPPED"}
        draw={(ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          const p = frame({ x: 30, y: 10, w: w - 38, h: h - 26, x0: 0, x1: 0.4, y0: -0.4, y1: 4.2 });
          drawAxes(ctx, p, { yStep: 1, xStep: 0.1 });
          const N = 800;
          const ts = Array.from({ length: N + 1 }, (_, i) => (0.4 * i) / N);
          curve(ctx, p, ts.map((t) => ({ x: t, y: droneInput(v, t) })), "rgba(255,255,255,0.3)", 1.2);
          curve(ctx, p, ts.map((t) => ({ x: t, y: clipDrone(v, droneInput(v, t)) })), LAB_COLORS.blue, 1.8);
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = LAB_COLORS.red;
          line(ctx, p.x, p.Y(DRONE.rail), p.x + p.w, p.Y(DRONE.rail));
          ctx.strokeStyle = LAB_COLORS.amber;
          line(ctx, p.x, p.Y(s1.limit), p.x + p.w, p.Y(s1.limit));
          ctx.setLineDash([]);
          tag(ctx, p.x + p.w - 50, p.Y(DRONE.rail) - 9, "3.3 V ADC", LAB_COLORS.red, bounds(w, h));
          tag(ctx, p.x + 60, p.Y(s1.limit) + 10, `limit ${s1.limit.toFixed(2)} V`, LAB_COLORS.amber, bounds(w, h));
        }}
        readouts={[
          { k: "Peak to ADC", v: `${fmt(s1.peak)} V`, ok: s1.peak <= DRONE.rail },
          { k: "Distortion", v: `${fmt(s1.distortion, 1)}%`, ok: s1.distortion < 1 },
          { k: "Signal swing", v: `${fmt(s1.swingLo)}…${fmt(s1.swingHi)}`, ok: s1.region === "Linear" },
        ]}
        formula={
          <>
            V_limit = V_clip + 0.7 = {fmt(v.vclip)} + 0.7 = <b className="text-amber-300">{fmt(s1.limit)} V</b> (≤ 3.3). Swing = V_Q ± (0.75 + 0.25) V, must stay in (0, V_limit): {s1.region}.
          </>
        }
        hint="The spike is limited to V_clip + 0.7 V, so V_clip must be at most 2.6 V. Then centre the signal: it swings ±1 V around the bias, so V_Q needs to be above 1 V and at least 1 V below the limit."
      >
        <LabSlider label="Clipper reference V_clip" value={v.vclip} min={0.5} max={5} step={0.05} display={`${fmt(v.vclip)} V`} onChange={(x) => set({ vclip: x })} />
        <LabSlider label="Bias (Q-point) V_Q" value={v.vbias} min={0.2} max={3} step={0.05} display={`${fmt(v.vbias)} V`} onChange={(x) => set({ vbias: x })} />
      </Stage>

      <Stage
        n={2}
        area="Networks & sampling"
        title="Anti-aliasing RLC & ADC rate"
        pass={s2.pass}
        badge={s2.pass ? "CLEAN SAMPLES" : !s2.signalOk ? "SIGNAL DISTORTED" : "ALIASED NOISE"}
        draw={(ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          const p = frame({ x: 30, y: 10, w: w - 38, h: h - 26, x0: 1, x1: 2000, y0: 0, y1: 2, logX: true });
          drawAxes(ctx, p, { yStep: 0.5 });
          const pts = Array.from({ length: 400 }, (_, i) => {
            const f = Math.pow(10, (i / 399) * Math.log10(2000));
            return { x: f, y: s2.mag(f) };
          });
          curve(ctx, p, pts, LAB_COLORS.red, 2);
          for (const [f, c, l] of [
            [DRONE.gyroF, LAB_COLORS.green, "5 Hz signal"],
            [DRONE.propF, LAB_COLORS.amber, "80 Hz vibration"],
          ] as const) {
            ctx.strokeStyle = c;
            ctx.setLineDash([3, 3]);
            line(ctx, p.X(f), p.y, p.X(f), p.y + p.h);
            ctx.setLineDash([]);
            tag(ctx, p.X(f), p.y + 10 + (f === 80 ? 18 : 0), l, c, bounds(w, h));
          }
          ctx.strokeStyle = "rgba(255,255,255,0.6)";
          line(ctx, p.X(v.fs / 2), p.y, p.X(v.fs / 2), p.y + p.h);
          tag(ctx, p.X(v.fs / 2), p.y + p.h - 12, `fs/2 = ${(v.fs / 2).toFixed(0)} Hz`, "#fff", bounds(w, h));
        }}
        readouts={[
          { k: "Cutoff f₀", v: `${fmt(s2.f0, 1)} Hz` },
          { k: "|H| at 5 / 80 Hz", v: `${fmt(s2.g5)} / ${fmt(s2.g80)}`, ok: s2.signalOk },
          { k: "In-band noise", v: s2.aliased ? `${fmt(s2.noisePct, 1)}% @ ${fmt(s2.fa, 0)} Hz` : "0% (no fold)", ok: s2.noisePct < 5 },
        ]}
        formula={
          <>
            f₀ = 1/(2π√LC) = <b>{fmt(s2.f0, 1)} Hz</b>, ζ = (R/2)√(C/L) = {fmt(s2.zeta)}. {s2.aliased ? `fs ≤ 160 Hz, so 80 Hz folds to |80 − k·fs| = ${fmt(s2.fa, 0)} Hz.` : "fs > 160 Hz: 80 Hz is not folded."}
          </>
        }
        hint="Two ways to fix it: sample faster than 160 Hz (twice the 80 Hz vibration) so nothing folds, or lower the filter's cutoff well below 80 Hz so the vibration is gone before sampling. Either way, keep |H| at 5 Hz within 5% of 1."
      >
        <LabSlider label="R" value={v.R} min={1} max={200} step={1} display={`${v.R} Ω`} onChange={(x) => set({ R: x })} />
        <LabSlider label="L" value={v.L} min={1} max={500} step={1} display={`${v.L} mH`} onChange={(x) => set({ L: x })} />
        <LabSlider label="C" value={v.C} min={1} max={1000} step={1} display={`${v.C} µF`} onChange={(x) => set({ C: x })} />
        <LabSlider label="ADC sample rate fs" value={v.fs} min={10} max={500} step={1} display={`${v.fs} Hz`} onChange={(x) => set({ fs: x })} />
      </Stage>

      <Stage
        n={3}
        area="Control systems"
        title="PD pitch controller"
        pass={s3.pass}
        badge={s3.pass ? "LOCKED & STABLE" : s3.mp > 10 ? "HIGH OVERSHOOT" : "SLOW SETTLING"}
        draw={(ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          const tEnd = Math.min(Math.max(s3.ts * 1.4, 1.5), 8);
          const p = frame({ x: 30, y: 10, w: w - 38, h: h - 26, x0: 0, x1: tEnd, y0: 0, y1: 2 });
          drawAxes(ctx, p, { yStep: 0.5 });
          ctx.fillStyle = "rgba(110,231,183,0.08)";
          ctx.fillRect(p.x, p.Y(1.1), p.X(0.8) - p.x, p.Y(0.9) - p.Y(1.1));
          ctx.strokeStyle = "rgba(110,231,183,0.5)";
          ctx.setLineDash([3, 3]);
          line(ctx, p.X(0.8), p.y, p.X(0.8), p.y + p.h);
          line(ctx, p.x, p.Y(1.1), p.x + p.w, p.Y(1.1));
          ctx.setLineDash([]);
          if (s3.zeta < 3)
            curve(ctx, p, Array.from({ length: 300 }, (_, i) => ({ x: (tEnd * i) / 299, y: secondOrderStep((tEnd * i) / 299, s3.zeta, s3.wn) })), "rgba(255,255,255,0.4)", 1.2, [4, 4]);
          curve(ctx, p, s3.resp.map((q) => ({ x: q.t, y: q.y })), LAB_COLORS.red, 2.2);
          tag(ctx, p.x + p.w - 70, p.y + 10, "dashed: textbook (no zero)", "rgba(255,255,255,0.7)", bounds(w, h));
        }}
        readouts={[
          { k: "ζ · ωn", v: `${fmt(s3.zeta)} · ${fmt(s3.wn, 1)}` },
          { k: "Overshoot", v: `${fmt(s3.mp, 1)}%`, ok: s3.mp <= 10 },
          { k: "Settling (2%)", v: `${fmt(s3.ts)} s`, ok: s3.ts <= 0.8 },
        ]}
        formula={
          <>
            J s² + (B + K_d)s + K_p = 0 → ωn = √(K_p/J) = {fmt(s3.wn)}, ζ = (B + K_d)/(2√(J·K_p)) = <b>{fmt(s3.zeta, 3)}</b>. Textbook Mp = {fmt(s3.textbookMp, 1)}%, but the zero at {fmt(s3.zero, 1)} makes the real Mp {fmt(s3.mp, 1)}%.
          </>
        }
        hint="K_d adds damping, K_p adds speed. Push ζ up towards 1 or beyond with K_d, then raise K_p until it settles inside 0.8 s. Watch out: the PD zero adds overshoot the textbook formula doesn't predict."
      >
        <LabSlider label="Proportional gain K_p" value={v.kp} min={1} max={60} step={0.5} display={fmt(v.kp, 1)} onChange={(x) => set({ kp: x })} />
        <LabSlider label="Derivative gain K_d" value={v.kd} min={0} max={6} step={0.05} display={fmt(v.kd)} onChange={(x) => set({ kd: x })} />
      </Stage>
    </div>
  );
}

function EcgStages({ v, set }: { v: EcgInputs; set: (p: Partial<EcgInputs>) => void }) {
  const s1 = ecgStage1(v);
  const s2 = ecgStage2(v);
  const s3 = useMemo(() => ecgStage3(v), [v]);
  return (
    <div className="grid lg:grid-cols-3">
      <Stage
        n={1}
        area="Analog electronics"
        title="Surge clipper & clamper"
        pass={s1.pass}
        badge={s1.pass ? "SURGE CLAMPED" : !s1.railSafe ? "OUTSIDE 0-3.3 V" : "ECG CLIPPED"}
        draw={(ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          const p = frame({ x: 30, y: 10, w: w - 38, h: h - 26, x0: 0, x1: 1.6, y0: -1, y1: 5.5 });
          drawAxes(ctx, p, { yStep: 1, xStep: 0.4 });
          const N = 1200;
          const ts = Array.from({ length: N + 1 }, (_, i) => (1.6 * i) / N);
          const x = (t: number) => v.vdc + ecgIdeal(t) + ECG.hum * Math.sin(2 * Math.PI * ECG.humF * t) + (Math.abs(t - 0.92) < 0.018 ? ECG.defib : 0);
          curve(ctx, p, ts.map((t) => ({ x: t, y: x(t) })), "rgba(255,255,255,0.3)", 1.1);
          curve(ctx, p, ts.map((t) => ({ x: t, y: Math.min(Math.max(x(t), s1.lo), s1.hi) })), LAB_COLORS.blue, 1.6);
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = LAB_COLORS.red;
          line(ctx, p.x, p.Y(3.3), p.x + p.w, p.Y(3.3));
          line(ctx, p.x, p.Y(0), p.x + p.w, p.Y(0));
          ctx.strokeStyle = LAB_COLORS.amber;
          line(ctx, p.x, p.Y(s1.hi), p.x + p.w, p.Y(s1.hi));
          line(ctx, p.x, p.Y(s1.lo), p.x + p.w, p.Y(s1.lo));
          ctx.setLineDash([]);
        }}
        readouts={[
          { k: "Output range", v: `${fmt(s1.vmin)}…${fmt(s1.vmax)}`, ok: s1.railSafe },
          { k: "Clip band", v: `${fmt(s1.lo)}…${fmt(s1.hi)}` },
          { k: "ECG", v: s1.intact ? "Intact" : "Clipped", ok: s1.intact },
        ]}
        formula={
          <>
            Band = V_ref ± V_d = [{fmt(s1.lo)}, {fmt(s1.hi)}] V. Needs ⊂ [0, 3.3] V and ⊇ [{fmt(s1.needLo)}, {fmt(s1.needHi)}] V (ECG + hum).
          </>
        }
        hint="The ECG with hum swings from 0.56 V below to 1.33 V above the reference. Pick a reference near the middle of the rail, then a diode offset just wide enough to pass that swing - the surge is cut at the band edge."
      >
        <LabSlider label="Reference V_ref" value={v.vdc} min={0} max={3} step={0.05} display={`${fmt(v.vdc)} V`} onChange={(x) => set({ vdc: x })} />
        <LabSlider label="Diode offset V_d" value={v.vd} min={0.3} max={3} step={0.05} display={`± ${fmt(v.vd)} V`} onChange={(x) => set({ vd: x })} />
      </Stage>

      <Stage
        n={2}
        area="Network theory"
        title="50 Hz parallel-RLC notch"
        pass={s2.pass}
        badge={s2.pass ? "HUM REJECTED" : Math.abs(s2.f0 - 50) > 2 ? "OFF-FREQUENCY" : "TOO SHALLOW"}
        draw={(ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          const p = frame({ x: 34, y: 10, w: w - 42, h: h - 26, x0: 5, x1: 500, y0: -45, y1: 3, logX: true });
          drawAxes(ctx, p, { yStep: 10 });
          const pts = Array.from({ length: 500 }, (_, i) => {
            const f = 5 * Math.pow(100, i / 499);
            return { x: f, y: 20 * Math.log10(s2.mag(f)) };
          });
          ctx.strokeStyle = "rgba(255,90,95,0.5)";
          ctx.setLineDash([4, 4]);
          line(ctx, p.x, p.Y(-18), p.x + p.w, p.Y(-18));
          ctx.strokeStyle = LAB_COLORS.amber;
          line(ctx, p.X(50), p.y, p.X(50), p.y + p.h);
          ctx.setLineDash([]);
          curve(ctx, p, pts, LAB_COLORS.blue, 2);
          tag(ctx, p.X(50), p.y + p.h - 12, "50 Hz", LAB_COLORS.amber, bounds(w, h));
        }}
        readouts={[
          { k: "Notch f₀", v: `${fmt(s2.f0, 1)} Hz`, ok: Math.abs(s2.f0 - 50) <= 2 },
          { k: "Quality Q", v: fmt(s2.Q) },
          { k: "|H| at 50 Hz", v: `${fmt(s2.db, 1)} dB`, ok: s2.db <= -18 },
        ]}
        formula={
          <>
            f₀ = 1/(2π√LC) = <b>{fmt(s2.f0, 2)} Hz</b>, Q = R√(C/L) = {fmt(s2.Q)}. At resonance the tank is pure R: |H| = R_s/(R_s + R) = 12/(12 + {v.R}).
          </>
        }
        hint="First put the notch on 50 Hz: LC = 1/(2π·50)², e.g. L = 100 mH with C ≈ 101 µF. Then raise R: at resonance the output is 12/(12 + R), so R ≳ 85 Ω gives −18 dB - but a higher R also makes the notch narrower."
      >
        <LabSlider label="L" value={v.L} min={10} max={1000} step={1} display={`${v.L} mH`} onChange={(x) => set({ L: x })} />
        <LabSlider label="C" value={v.C} min={1} max={250} step={0.5} display={`${v.C} µF`} onChange={(x) => set({ C: x })} />
        <LabSlider label="Tank R" value={v.R} min={10} max={2000} step={5} display={`${v.R} Ω`} onChange={(x) => set({ R: x })} />
      </Stage>

      <Stage
        n={3}
        area="Signals & DSP"
        title="Sampling & moving-average FIR"
        pass={s3.pass}
        badge={s3.pass ? "DIAGNOSTIC QRS" : v.fs <= 200 ? "UNDERSAMPLED" : "R-PEAK SMEARED"}
        draw={(ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          const p = frame({ x: 30, y: 10, w: w - 38, h: h - 26, x0: 0, x1: 1.6, y0: -0.5, y1: 1.3 });
          drawAxes(ctx, p, { yStep: 0.5, xStep: 0.4 });
          curve(ctx, p, Array.from({ length: 800 }, (_, i) => ({ x: (1.6 * i) / 799, y: ecgIdeal((1.6 * i) / 799) })), "rgba(255,255,255,0.35)", 1.2);
          curve(ctx, p, s3.y.map((yy, k) => ({ x: k / v.fs, y: yy })), LAB_COLORS.green, 1.8);
        }}
        readouts={[
          { k: "R-peak kept", v: `${fmt(s3.rPct, 0)}%`, ok: s3.rPct >= 85 },
          { k: "SNR", v: `${fmt(s3.snr, 1)} dB`, ok: s3.snr >= 15 },
          { k: "Delay", v: `${fmt(s3.delayMs, 1)} ms` },
        ]}
        formula={
          <>
            y[n] = (1/{v.M})Σx[n−k], delay (M−1)/2 samples. Nulls at k·fs/M: {s3.nulls.length ? s3.nulls.map((f) => `${f.toFixed(0)} Hz`).join(", ") : "none below fs/2"}.
          </>
        }
        hint="Sample above 200 Hz (twice the 100 Hz ECG band) and above 270 Hz if you don't want the 135 Hz muscle noise to fold. A few taps smooth the noise; too many flatten the sharp R peak."
      >
        <LabSlider label="ADC sample rate fs" value={v.fs} min={50} max={1000} step={10} display={`${v.fs} Hz`} onChange={(x) => set({ fs: x })} />
        <LabSlider label="Moving-average taps M" value={v.M} min={1} max={30} step={1} display={`${v.M}`} onChange={(x) => set({ M: x })} />
      </Stage>
    </div>
  );
}

// ------------------------------------------------------------------ report

function Report({
  mission,
  drone,
  ecg,
  specs,
  secs,
  onClose,
}: {
  mission: Mission;
  drone: DroneInputs;
  ecg: EcgInputs;
  specs: SpecResult[];
  secs: number | null;
  onClose: () => void;
}) {
  // While the report is open, printing prints only the report (see globals.css).
  useEffect(() => {
    document.documentElement.classList.add("printing-report");
    return () => document.documentElement.classList.remove("printing-report");
  }, []);

  const inputs =
    mission === "drone"
      ? [
          ["Clipper reference V_clip", `${drone.vclip.toFixed(2)} V`],
          ["Bias V_Q", `${drone.vbias.toFixed(2)} V`],
          ["R, L, C", `${drone.R} Ω, ${drone.L} mH, ${drone.C} µF`],
          ["Sample rate", `${drone.fs} Hz`],
          ["K_p, K_d", `${drone.kp}, ${drone.kd}`],
        ]
      : [
          ["Reference, diode offset", `${ecg.vdc.toFixed(2)} V, ±${ecg.vd.toFixed(2)} V`],
          ["Notch L, C, R", `${ecg.L} mH, ${ecg.C} µF, ${ecg.R} Ω`],
          ["Sample rate", `${ecg.fs} Hz`],
          ["Moving-average taps", `${ecg.M}`],
        ];
  return (
    <div className="fixed inset-0 z-[140] grid place-items-center overflow-y-auto bg-black/70 p-4 print:static print:block print:bg-white print:p-0" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mission report"
        onMouseDown={(e) => e.stopPropagation()}
        className="lab-light lab-report w-full max-w-2xl rounded-3xl bg-white p-6 text-charcoal shadow-lifted sm:p-8 print:max-w-none print:rounded-none print:shadow-none"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">Acumen Concept Lab · Mission report</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold">{mission === "drone" ? "Drone pitch loop" : "ECG front-end"}</h2>
            <p className="mt-1 text-sm text-body">
              {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
              {secs !== null ? ` · repaired in ${Math.floor(secs / 60)}m ${secs % 60}s` : ""}
            </p>
          </div>
          <div className="flex gap-2 print:hidden">
            <button type="button" onClick={() => window.print()} className="btn-primary btn-sm">
              Print / save PDF
            </button>
            <button type="button" onClick={onClose} className="btn-secondary btn-sm">
              Close
            </button>
          </div>
        </div>
        <h3 className="mt-6 text-sm font-bold uppercase tracking-wide text-muted">Your design</h3>
        <table className="mt-2 w-full text-sm">
          <tbody>
            {inputs.map(([k, val]) => (
              <tr key={k} className="border-t border-line">
                <td className="py-2 pr-4 text-body">{k}</td>
                <td className="py-2 font-mono font-semibold">{val}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h3 className="mt-6 text-sm font-bold uppercase tracking-wide text-muted">Specifications</h3>
        <table className="mt-2 w-full text-sm">
          <tbody>
            {specs.map((s) => (
              <tr key={s.label} className="border-t border-line">
                <td className="py-2 pr-4 text-body">{s.label}</td>
                <td className="py-2 font-mono font-semibold">{s.value}</td>
                <td className={`py-2 text-right font-bold ${s.pass ? "text-emerald-700" : "text-red"}`}>{s.pass ? "PASS" : "FAIL"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-6 text-xs text-muted">
          GATE topics covered: {mission === "drone" ? "diode clippers, second-order RLC filters, sampling and aliasing, PD control and the effect of a closed-loop zero." : "clipper/clamper circuits, parallel resonance and Q, the sampling theorem, FIR moving-average filters."} acumengateacademy.com/lab
        </p>
      </div>
    </div>
  );
}
