/**
 * Physics for the Hardware Missions lab: two signal chains a student has to
 * repair stage by stage. Everything is computed from the circuit and system
 * equations - no tuning factors:
 *
 *  Mission A - drone pitch loop
 *    1. Gyro front-end: diode clipper (limit = Vclip + 0.7 V) on a 0-3.3 V rail
 *    2. Series-RLC anti-aliasing low-pass and the ADC sample rate
 *    3. PD pitch controller on J s² + B s, unity feedback
 *  Mission B - ECG front-end
 *    1. Diode clipper/clamper band around a DC reference
 *    2. Parallel-RLC 50 Hz band-stop (tank in series with a 12 Ω sense resistor)
 *    3. ADC sample rate and an M-tap moving-average FIR
 */
import { stepResponseTF } from "./control";

const TAU = 2 * Math.PI;
const D_ON = 0.7; // silicon diode forward drop

export interface SpecResult {
  label: string;
  value: string;
  pass: boolean;
}

// =========================================================== Mission A: drone

export interface DroneInputs {
  vclip: number; // V, clipper reference
  vbias: number; // V, front-end Q-point (DC level of the signal)
  R: number; // Ω
  L: number; // mH
  C: number; // µF
  fs: number; // Hz
  kp: number;
  kd: number;
}

export const DRONE_FAULTY: DroneInputs = { vclip: 4.4, vbias: 0.65, R: 20, L: 10, C: 10, fs: 65, kp: 16, kd: 0.4 };

export const DRONE = {
  gyroAmp: 0.75, // 5 Hz pitch signal
  gyroF: 5,
  propAmp: 0.25, // 80 Hz propeller vibration
  propF: 80,
  spike: 2.6, // static discharge spike height
  J: 0.25,
  B: 0.2,
  rail: 3.3,
};

/** Front-end input at time t (seconds), with or without the static spike. */
export function droneInput(v: DroneInputs, t: number, withSpike = true) {
  const s = withSpike && (Math.abs(t - 0.15) < 0.006 || Math.abs(t - 0.35) < 0.006) ? DRONE.spike : 0;
  return v.vbias + DRONE.gyroAmp * Math.sin(TAU * DRONE.gyroF * t) + DRONE.propAmp * Math.sin(TAU * DRONE.propF * t) + s;
}

export const clipDrone = (v: DroneInputs, x: number) => Math.min(Math.max(x, 0), v.vclip + D_ON);

/** Second-order series-RLC low-pass (output across C). */
export function rlc(v: { R: number; L: number; C: number }) {
  const L = v.L * 1e-3;
  const C = v.C * 1e-6;
  const w0 = 1 / Math.sqrt(L * C);
  const zeta = (v.R / 2) * Math.sqrt(C / L);
  const mag = (f: number) => {
    const u = (TAU * f) / w0;
    return 1 / Math.sqrt((1 - u * u) ** 2 + (2 * zeta * u) ** 2);
  };
  return { f0: w0 / TAU, zeta, mag };
}

export function aliasOf(f: number, fs: number) {
  const r = ((f % fs) + fs) % fs;
  return Math.min(r, fs - r);
}

export function droneStage1(v: DroneInputs) {
  const limit = v.vclip + D_ON;
  let peak = 0;
  let errSq = 0;
  let sigSq = 0;
  const N = 2000;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * 0.4;
    peak = Math.max(peak, clipDrone(v, droneInput(v, t, true)));
    // Distortion of the wanted signal itself (no spike): what clipping removes, relative to its AC content.
    const x = droneInput(v, t, false);
    errSq += (clipDrone(v, x) - x) ** 2;
    sigSq += (x - v.vbias) ** 2;
  }
  const distortion = Math.sqrt(errSq / sigSq) * 100;
  const swingLo = v.vbias - DRONE.gyroAmp - DRONE.propAmp;
  const swingHi = v.vbias + DRONE.gyroAmp + DRONE.propAmp;
  const region = swingLo < 0 ? "Clipping at 0 V (bias too low)" : swingHi > limit ? "Clipping at the limit (bias too high)" : "Linear";
  return { limit, peak, distortion, swingLo, swingHi, region, pass: peak <= DRONE.rail && distortion < 1 };
}

export function droneStage2(v: DroneInputs) {
  const f = rlc(v);
  const g5 = f.mag(DRONE.gyroF);
  const g80 = f.mag(DRONE.propF);
  const aliased = v.fs <= 2 * DRONE.propF;
  const fa = aliasOf(DRONE.propF, v.fs);
  // In-band noise after sampling, relative to the wanted signal. Without folding,
  // 80 Hz stays at 80 Hz - outside the 5 Hz band - and a digital filter removes it.
  const noise = aliased ? (DRONE.propAmp * g80) / (DRONE.gyroAmp * g5) : 0;
  const signalOk = Math.abs(g5 - 1) <= 0.05 && v.fs > 2 * DRONE.gyroF;
  return { ...f, g5, g80, aliased, fa, noisePct: noise * 100, signalOk, pass: noise * 100 < 5 && signalOk };
}

export function droneStage3(v: DroneInputs) {
  const { J, B } = DRONE;
  const wn = Math.sqrt(v.kp / J);
  const zeta = (B + v.kd) / (2 * Math.sqrt(J * v.kp));
  const textbookMp = zeta < 1 ? 100 * Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta)) : 0;
  // The PD controller puts a zero at −Kp/Kd in the closed loop, so simulate the real response.
  const tEnd = Math.min(Math.max(10 / (zeta * wn), 1.5), 30);
  const resp = stepResponseTF([v.kd, v.kp], [J, B + v.kd, v.kp], tEnd, 1500);
  let peak = 0;
  let lastOut = 0;
  for (const p of resp) {
    peak = Math.max(peak, p.y);
    if (Math.abs(p.y - 1) > 0.02) lastOut = p.t;
  }
  const mp = Math.max(0, (peak - 1) * 100);
  return { wn, zeta, textbookMp, ts4: 4 / (zeta * wn), mp, ts: lastOut, zero: -v.kp / Math.max(v.kd, 1e-9), resp, pass: mp <= 10 && lastOut <= 0.8 };
}

export function droneSpecs(v: DroneInputs): SpecResult[] {
  const a = droneStage1(v);
  const b = droneStage2(v);
  const c = droneStage3(v);
  return [
    { label: "ADC input ≤ 3.3 V, signal unclipped", value: `${a.peak.toFixed(2)} V · ${a.distortion.toFixed(1)}%`, pass: a.pass },
    { label: "In-band noise after sampling < 5%", value: `${b.noisePct.toFixed(1)}% @ ${v.fs} Hz`, pass: b.pass },
    { label: "Overshoot ≤ 10%", value: `${c.mp.toFixed(1)}%`, pass: c.mp <= 10 },
    { label: "Settling time ≤ 0.8 s", value: `${c.ts.toFixed(2)} s`, pass: c.ts <= 0.8 },
  ];
}

// ============================================================ Mission B: ECG

export interface EcgInputs {
  vd: number; // V, clipping diode offset each side of the reference
  vdc: number; // V, DC reference
  L: number; // mH
  C: number; // µF
  R: number; // Ω (tank damping)
  fs: number; // Hz
  M: number; // moving-average taps
}

export const ECG_FAULTY: EcgInputs = { vd: 2.6, vdc: 1.0, L: 100, C: 47, R: 60, fs: 150, M: 14 };

export const ECG = { hum: 0.28, humF: 50, muscle: 0.06, muscleF: 135, defib: 3.8, Rs: 12, rail: 3.3, period: 0.8 };

/** A synthetic ECG beat (75 bpm): P, Q, R, S and T waves. R peak ≈ 1.05 V, S ≈ −0.28 V. */
export function ecgIdeal(t: number) {
  const tau = (((t % ECG.period) + ECG.period) % ECG.period) / ECG.period;
  const g = (c: number, w: number) => Math.exp(-(((tau - c) / w) ** 2));
  return 0.14 * g(0.18, 0.032) - 0.16 * g(0.31, 0.012) + 1.05 * g(0.34, 0.014) - 0.28 * g(0.37, 0.013) + 0.26 * g(0.56, 0.048);
}

export function ecgStage1(v: EcgInputs) {
  const hi = v.vdc + v.vd;
  const lo = v.vdc - v.vd;
  let vmax = -Infinity;
  let vmin = Infinity;
  for (let i = 0; i < 3200; i++) {
    const t = (i / 3200) * 1.6;
    const x = v.vdc + ecgIdeal(t) + ECG.hum * Math.sin(TAU * ECG.humF * t) + (Math.abs(t - 0.92) < 0.018 ? ECG.defib : 0);
    const y = Math.min(Math.max(x, lo), hi);
    vmax = Math.max(vmax, y);
    vmin = Math.min(vmin, y);
  }
  // The ECG plus hum must pass untouched (the notch removes the hum later).
  const needHi = v.vdc + 1.05 + ECG.hum;
  const needLo = v.vdc - 0.28 - ECG.hum;
  const intact = hi >= needHi && lo <= needLo;
  const railSafe = vmax <= ECG.rail && vmin >= 0;
  return { hi, lo, vmax, vmin, needHi, needLo, intact, railSafe, pass: intact && railSafe };
}

export function notch(v: { L: number; C: number; R: number }) {
  const L = v.L * 1e-3;
  const C = v.C * 1e-6;
  const f0 = 1 / (TAU * Math.sqrt(L * C));
  const Q = v.R * Math.sqrt(C / L);
  const mag = (f: number) => {
    const w = TAU * f;
    const b = w * C - 1 / (w * L);
    const z = 1 / Math.sqrt(1 / (v.R * v.R) + b * b);
    return ECG.Rs / (ECG.Rs + z);
  };
  return { f0, Q, mag };
}

export function ecgStage2(v: EcgInputs) {
  const n = notch(v);
  const at50 = n.mag(50);
  const db = 20 * Math.log10(at50);
  return { ...n, at50, db, pass: Math.abs(n.f0 - 50) <= 2 && db <= -18 };
}

export function ecgStage3(v: EcgInputs) {
  const n = notch(v);
  const humLeft = ECG.hum * n.mag(50);
  const dur = 1.6;
  const N = Math.floor(dur * v.fs);
  const x: number[] = [];
  const ideal: number[] = [];
  for (let k = 0; k < N; k++) {
    const t = k / v.fs;
    ideal.push(ecgIdeal(t));
    x.push(ecgIdeal(t) + humLeft * Math.sin(TAU * ECG.humF * t) + ECG.muscle * Math.sin(TAU * ECG.muscleF * t));
  }
  const y = x.map((_, k) => {
    let s = 0;
    for (let j = 0; j < v.M; j++) s += x[Math.max(0, k - j)];
    return s / v.M;
  });
  // Compare with the ideal beat delayed by the filter's group delay, (M − 1)/2 samples.
  const d = (v.M - 1) / 2;
  let peak = 0;
  let errSq = 0;
  let sigSq = 0;
  for (let k = v.M; k < N; k++) {
    peak = Math.max(peak, y[k]);
    const ref = ecgIdeal((k - d) / v.fs);
    errSq += (y[k] - ref) ** 2;
    sigSq += ref * ref;
  }
  const rPct = (peak / 1.05) * 100;
  const snr = 10 * Math.log10(sigSq / Math.max(errSq, 1e-12));
  // Moving-average nulls fall at multiples of fs/M.
  const nulls = [1, 2, 3].map((k) => (k * v.fs) / v.M).filter((f) => f < v.fs / 2);
  return { y, ideal, rPct, snr, delayMs: (d / v.fs) * 1000, nulls, pass: v.fs > 200 && rPct >= 85 && snr >= 15 };
}

export function ecgSpecs(v: EcgInputs): SpecResult[] {
  const a = ecgStage1(v);
  const b = ecgStage2(v);
  const c = ecgStage3(v);
  return [
    { label: "Surge kept inside 0-3.3 V, ECG intact", value: `[${a.vmin.toFixed(2)}, ${a.vmax.toFixed(2)}] V`, pass: a.pass },
    { label: "50 Hz notch ≤ −18 dB (within ±2 Hz)", value: `${b.db.toFixed(1)} dB @ ${b.f0.toFixed(1)} Hz`, pass: b.pass },
    { label: "Sampling fs > 200 Hz", value: `${v.fs} Hz`, pass: v.fs > 200 },
    { label: "R-peak ≥ 85% and SNR ≥ 15 dB", value: `${c.rPct.toFixed(0)}% · ${c.snr.toFixed(1)} dB`, pass: c.rPct >= 85 && c.snr >= 15 },
  ];
}
