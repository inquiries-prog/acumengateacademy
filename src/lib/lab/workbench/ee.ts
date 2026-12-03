/**
 * The EE Engineering Workbench: a variable-speed drive fed from the grid, in
 * eight stages, each a GATE EE subject.
 *
 *   1 Electromagnetics      gapped-core inductor: reluctance, L, B (saturation)
 *   2 Machines - transformer distribution transformer: exact regulation
 *   3 Power systems         generator on the bus: swing equation, equal-area criterion
 *   4 Electric circuits     unbalanced star load on the bus: Millman neutral shift + 5th-harmonic trap
 *   5 Power electronics     3-phase converter → boost (stage-1 inductor) → SPWM inverter
 *   6 Machines - induction  motor on the inverter: torque-slip, breakdown, operating point
 *   7 Measurements          two-wattmeter method on the motor + CT range
 *   8 Control               PI speed loop with a sensor-filter lag
 *
 * The motor also checks V/f against its rating (flux ∝ V/f).
 *
 * Real links: the inductor's L (1) is the boost inductor (5), and if the core
 * saturates the converter sees only the air-core inductance; the transformer's
 * secondary voltage (2) is the bus for the load (4) and the rectifier (5); the
 * inverter's output (5) drives the motor (6); the motor's own current and
 * power factor (6) are what the wattmeters measure (7).
 */
import { margins, stepResponseTF } from "../control";
import { fx, pick, randStep, type DesignChallenge, type FaultScenario, type PracticeGen, type StageMeta, type StageOut } from "./types";

export interface EeParams {
  // 1 inductor
  N: number; // turns
  lg: number; // mm air gap
  mur: number; // core relative permeability
  Acore: number; // cm²
  Irated: number; // A design peak current
  // 2 transformer
  Req: number; // pu
  Xeq: number; // pu
  pf: number;
  pfType: "lag" | "lead";
  load: number; // fraction of rated kVA
  // 3 generator stability
  Pm: number; // pu
  Pmax: number; // pu = EV/X
  H: number; // s (MJ/MVA)
  tc: number; // ms fault clearing time
  // 4 3-phase load + trap
  Ra: number; // Ω
  Rb: number;
  Rc: number;
  neutral: number; // 1 = 4-wire, 0 = floating
  Lf: number; // mH
  Cf: number; // µF
  // 5 power electronics
  alpha: number; // deg
  D: number;
  fsw: number; // kHz
  Rdc: number; // Ω equivalent DC-link load
  ma: number;
  f1: number; // Hz inverter output
  // 6 induction motor
  R2: number; // Ω rotor resistance (referred, at 50 Hz values)
  TL: number; // N·m load torque
  // 7 measurement
  ctPrimary: number; // A CT primary rating (x/5 A)
  // 8 speed loop
  J: number; // kg·m²
  Kp: number;
  Ki: number;
  tauf: number; // ms
}

export const EE_HEALTHY: EeParams = {
  N: 60, lg: 1, mur: 2000, Acore: 10, Irated: 18,
  Req: 0.01, Xeq: 0.05, pf: 0.9, pfType: "lag", load: 1,
  Pm: 0.8, Pmax: 2, H: 5, tc: 100,
  Ra: 20, Rb: 20, Rc: 20, neutral: 0, Lf: 10, Cf: 40.5,
  alpha: 30, D: 0.22, fsw: 10, Rdc: 60, ma: 0.9, f1: 40,
  R2: 0.4, TL: 40,
  ctPrimary: 25,
  J: 0.05, Kp: 1, Ki: 10, tauf: 5,
};

export const BUS_KV = 0.415; // transformer secondary, line-line kV
const LCORE = 0.2; // m mean core path
const BSAT = 1.5; // T
const MU0 = 4e-7 * Math.PI;
const R1 = 0.5; // Ω motor stator resistance
const X50 = 1.2; // Ω stator = rotor leakage reactance at 50 Hz
const XM50 = 30; // Ω magnetizing reactance at 50 Hz (approximate circuit, at the terminals)
const POLES = 4;
const BDAMP = 0.01; // N·m·s/rad friction
const VDC_TARGET = 600;

export function computeEe(p: EeParams): StageOut[] {
  // ---------------------------------------------------------- 1 inductor
  const A = p.Acore * 1e-4;
  const Rcore = LCORE / (MU0 * p.mur * A);
  const Rgap = (p.lg * 1e-3) / (MU0 * A);
  const Rtot = Rcore + Rgap;
  const L = (p.N * p.N) / Rtot; // H
  const Bpk = (p.N * p.Irated) / (Rtot * A);
  const saturated = Bpk > BSAT;
  const Lair = (p.N * p.N) / ((LCORE + p.lg * 1e-3) / (MU0 * A)); // µr → 1 once saturated
  const Leff = saturated ? Lair : L;
  const s1: StageOut = {
    Rcore, Rgap, Rtot, L, Bpk, saturated, Leff, gapShare: Rgap / Rtot,
    level: saturated ? "err" : Bpk > 0.9 * BSAT ? "warn" : "ok",
    msg: saturated
      ? `Saturated: B = ${Bpk.toFixed(2)} T at ${p.Irated} A exceeds ${BSAT} T. Inductance collapses towards the air-core ${(Lair * 1e3).toFixed(3)} mH. Widen the gap or use fewer turns.`
      : Bpk > 0.9 * BSAT
        ? `Close to the knee: B = ${Bpk.toFixed(2)} T at the rated current.`
        : `L = ${(L * 1e3).toFixed(2)} mH, B = ${Bpk.toFixed(2)} T at ${p.Irated} A. The gap carries ${((Rgap / Rtot) * 100).toFixed(0)}% of the reluctance.`,
    handoff: `L ${(Leff * 1e3).toFixed(2)} mH`,
  };

  // ---------------------------------------------------------- 2 transformer
  const phi = Math.acos(Math.min(1, Math.max(0, p.pf)));
  const sgn = p.pfType === "lag" ? 1 : -1;
  // Exact: V1 = V2 + I·Z with V1 = 1 pu, I = load pu at angle ∓φ.
  const a = p.load * (p.Req * Math.cos(phi) + sgn * p.Xeq * Math.sin(phi));
  const b = p.load * (p.Xeq * Math.cos(phi) - sgn * p.Req * Math.sin(phi));
  const V2 = Math.sqrt(Math.max(0, 1 - b * b)) - a;
  const VR = (1 - V2) / V2;
  const VRapprox = a;
  const Vbus = BUS_KV * 1000 * V2; // V line-line
  const s2: StageOut = {
    V2, VR, VRapprox, Vbus, phi,
    level: V2 < 0.95 ? "err" : V2 > 1.05 ? "warn" : "ok",
    msg:
      V2 < 0.95
        ? `Bus sag: the secondary is at ${(V2 * 100).toFixed(1)}% (${Vbus.toFixed(0)} V). Regulation ${(VR * 100).toFixed(1)}% exceeds 5%.`
        : V2 > 1.05
          ? `Overvoltage: leading load raises the secondary to ${(V2 * 100).toFixed(1)}%.`
          : `Regulation ${(VR * 100).toFixed(2)}%: bus at ${Vbus.toFixed(0)} V line-line.`,
    handoff: `${Vbus.toFixed(0)} V bus`,
  };

  // ---------------------------------------------------------- 3 stability
  const ws = 2 * Math.PI * 50;
  const ratio = p.Pm / p.Pmax;
  const canRun = ratio < 1;
  const d0 = canRun ? Math.asin(ratio) : Math.PI / 2;
  const dmax = Math.PI - d0;
  // 3-phase fault at the generator terminals: Pe = 0 during the fault, full Pmax after clearing.
  const cosCr = (dmax - d0) * Math.sin(d0) - Math.cos(d0);
  const dcr = Math.acos(Math.max(-1, Math.min(1, cosCr)));
  const tcr = Math.sqrt((4 * p.H * (dcr - d0)) / (ws * p.Pm)); // s
  // Swing curve: M δ'' = Pm − Pe, M = 2H/ωs, RK4 (state δ, ω).
  const M = (2 * p.H) / ws;
  const swing: { t: number; d: number }[] = [];
  let d = d0;
  let w = 0;
  const h = 0.001;
  let maxD = d0;
  for (let i = 0; i <= 2000; i++) {
    const t = i * h;
    if (i % 5 === 0) swing.push({ t, d: (d * 180) / Math.PI });
    const f = (dd: number, tt: number) => (p.Pm - (tt < p.tc / 1000 ? 0 : p.Pmax * Math.sin(dd))) / M;
    const k1d = w, k1w = f(d, t);
    const k2d = w + (h / 2) * k1w, k2w = f(d + (h / 2) * k1d, t + h / 2);
    const k3d = w + (h / 2) * k2w, k3w = f(d + (h / 2) * k2d, t + h / 2);
    const k4d = w + h * k3w, k4w = f(d + h * k3d, t + h);
    d += (h / 6) * (k1d + 2 * k2d + 2 * k3d + k4d);
    w += (h / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
    maxD = Math.max(maxD, d);
    if (d > 2 * Math.PI) break;
  }
  const stable = canRun && maxD < dmax;
  const dc = canRun ? d0 + (ws * p.Pm * (p.tc / 1000) ** 2) / (4 * p.H) : NaN; // δ at clearing (Pe = 0 during fault)
  const s3: StageOut = {
    d0, dcr, tcr, dc, dmax, stable, swing, maxD,
    level: !canRun || !stable ? "err" : p.tc / 1000 > 0.8 * tcr ? "warn" : "ok",
    msg: !canRun
      ? `P_m = ${p.Pm} pu exceeds P_max = ${p.Pmax} pu: no steady-state operating point.`
      : !stable
        ? `Loses synchronism: clearing at ${p.tc} ms is later than the critical ${(tcr * 1000).toFixed(0)} ms (δ_cr = ${((dcr * 180) / Math.PI).toFixed(1)}°).`
        : p.tc / 1000 > 0.8 * tcr
          ? `Stable but marginal: cleared at ${p.tc} ms, critical ${(tcr * 1000).toFixed(0)} ms.`
          : `Stable: δ₀ = ${((d0 * 180) / Math.PI).toFixed(1)}°, clearing ${p.tc} ms < critical ${(tcr * 1000).toFixed(0)} ms.`,
    handoff: stable ? "In step" : "OUT OF STEP",
  };

  // ---------------------------------------------------------- 4 unbalanced load
  const Vph = Vbus / Math.sqrt(3);
  const ang = [0, (-2 * Math.PI) / 3, (2 * Math.PI) / 3];
  const R = [p.Ra, p.Rb, p.Rc];
  let numRe = 0, numIm = 0, den = 0;
  for (let k = 0; k < 3; k++) {
    numRe += (Vph * Math.cos(ang[k])) / R[k];
    numIm += (Vph * Math.sin(ang[k])) / R[k];
    den += 1 / R[k];
  }
  const vn = p.neutral ? { re: 0, im: 0 } : { re: numRe / den, im: numIm / den };
  const vnMag = Math.hypot(vn.re, vn.im);
  const phaseV = ang.map((t) => Math.hypot(Vph * Math.cos(t) - vn.re, Vph * Math.sin(t) - vn.im));
  const In = p.neutral ? Math.hypot(numRe, numIm) : 0;
  const fTrap = 1 / (2 * Math.PI * Math.sqrt(p.Lf * 1e-3 * p.Cf * 1e-6));
  const trapOff = Math.abs(fTrap - 250) / 250;
  const s4: StageOut = {
    Vph, vn, vnMag, phaseV, In, fTrap, trapOff,
    level: vnMag > 0.05 * Vph || trapOff > 0.03 ? "err" : Math.max(...phaseV) > 1.05 * Vph ? "warn" : "ok",
    msg:
      vnMag > 0.05 * Vph
        ? `Neutral shift ${vnMag.toFixed(1)} V: phase voltages are ${phaseV.map((v) => v.toFixed(0)).join(" / ")} V. Balance the load or connect the neutral.`
        : trapOff > 0.03
          ? `Harmonic trap detuned: f_r = ${fTrap.toFixed(0)} Hz, the 5th harmonic is 250 Hz.`
          : `Phases at ${phaseV.map((v) => v.toFixed(0)).join(" / ")} V${p.neutral ? `, neutral current ${In.toFixed(1)} A` : ""}; trap at ${fTrap.toFixed(0)} Hz.`,
    handoff: `Vn′n ${vnMag.toFixed(1)} V`,
  };

  // ---------------------------------------------------------- 5 power electronics
  const ar = (p.alpha * Math.PI) / 180;
  const Vrec = ((3 * Math.SQRT2) / Math.PI) * Vbus * Math.cos(ar);
  const fs = p.fsw * 1e3;
  const Lcrit = (p.D * (1 - p.D) ** 2 * p.Rdc) / (2 * fs);
  const dcm = Leff < Lcrit;
  let Vdc: number;
  if (!dcm) Vdc = Vrec / (1 - p.D);
  else {
    const K = (2 * Leff * fs) / p.Rdc;
    Vdc = Vrec * 0.5 * (1 + Math.sqrt(1 + (4 * p.D * p.D) / K));
  }
  const Iin = (Vdc * Vdc) / p.Rdc / Math.max(Vrec, 1e-6); // average inductor current (lossless)
  const dIL = (Vrec * p.D) / (Leff * fs);
  const ILpk = dcm ? dIL : Iin + dIL / 2;
  const overRated = ILpk > p.Irated;
  const overMod = p.ma > 1;
  const VLL1 = (Math.sqrt(3) / (2 * Math.SQRT2)) * Math.min(p.ma, 1) * Vdc; // linear SPWM; >1 not modelled
  const vdcErr = Math.abs(Vdc - VDC_TARGET) / VDC_TARGET;
  const s5: StageOut = {
    Vrec, Vdc, Lcrit, dcm, Iin, dIL, ILpk, overRated, overMod, VLL1, vdcErr,
    level: Vrec <= 0 ? "err" : dcm || vdcErr > 0.05 || overRated ? "err" : overMod ? "warn" : "ok",
    msg:
      Vrec <= 0
        ? `α ≥ 90°: the converter is inverting, not rectifying.`
        : dcm
          ? `Discontinuous conduction: L = ${(Leff * 1e3).toFixed(3)} mH is below L_crit = ${(Lcrit * 1e3).toFixed(3)} mH, so V_dc depends on the load (${Vdc.toFixed(0)} V).`
          : overRated
            ? `Inductor peak ${ILpk.toFixed(1)} A exceeds its ${p.Irated} A rating - the core would saturate.`
            : vdcErr > 0.05
              ? `DC link at ${Vdc.toFixed(0)} V, outside ${VDC_TARGET} V ± 5%. Adjust α or D.`
              : overMod
                ? `m_a > 1: over-modulation adds low-order harmonics (not modelled here).`
                : `V_rec = ${Vrec.toFixed(0)} V → boost (CCM) → V_dc = ${Vdc.toFixed(0)} V → inverter ${VLL1.toFixed(0)} V line-line at ${p.f1} Hz.`,
    handoff: `${VLL1.toFixed(0)} V · ${p.f1} Hz`,
  };

  // ---------------------------------------------------------- 6 induction motor
  const fr = p.f1 / 50;
  const X = 2 * X50 * fr; // stator + rotor leakage at f1
  const Xm = XM50 * fr;
  const Vm = VLL1 / Math.sqrt(3);
  const wsync = (4 * Math.PI * p.f1) / POLES; // mechanical rad/s
  const Ns = (120 * p.f1) / POLES;
  const Zth = Math.hypot(R1, X);
  const Tmax = (3 * Vm * Vm) / (2 * wsync * (R1 + Zth));
  const smax = p.R2 / Zth;
  const torque = (s: number) => (3 * Vm * Vm * (p.R2 / s)) / (wsync * ((R1 + p.R2 / s) ** 2 + X * X));
  const Tst = torque(1);
  const stalled = p.TL >= Tmax;
  let slip = smax;
  if (!stalled) {
    let lo = 1e-6, hi = smax;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (torque(mid) < p.TL) lo = mid;
      else hi = mid;
    }
    slip = (lo + hi) / 2;
  }
  const speed = stalled ? 0 : Ns * (1 - slip);
  // Line current and power factor (approximate circuit: magnetizing branch at the terminals).
  const zr = { re: R1 + p.R2 / slip, im: X };
  const zm2 = zr.re * zr.re + zr.im * zr.im;
  const Ire = (Vm * zr.re) / zm2;
  const Iim = (-Vm * zr.im) / zm2 - Vm / Xm;
  const Iline = stalled ? NaN : Math.hypot(Ire, Iim);
  const motorPhi = stalled ? NaN : Math.atan2(-Iim, Ire);
  const Pin = stalled ? NaN : 3 * Vm * Ire;
  const Pout = stalled ? 0 : p.TL * wsync * (1 - slip);
  // Flux ∝ V/f. Rated 400 V / 50 Hz = 8 V/Hz; far above it the core saturates and the magnetizing current soars.
  const vf = VLL1 / p.f1 / (400 / 50);
  const s6: StageOut = {
    Ns, Tmax, smax, Tst, slip, speed, stalled, Iline, motorPhi, Pin, Pout, Vm, X, wsync, vf,
    level: Vm <= 0 || stalled || vf > 1.1 ? "err" : slip > 0.08 || vf < 0.7 ? "warn" : "ok",
    msg: stalled
      ? `Stalled: load torque ${p.TL} N·m exceeds the breakdown torque ${Tmax.toFixed(1)} N·m at this voltage.`
      : vf > 1.1
        ? `Over-fluxed: ${(VLL1 / p.f1).toFixed(1)} V/Hz is ${((vf - 1) * 100).toFixed(0)}% above the rated 8 V/Hz - the core saturates and the motor overheats. Keep V/f constant.`
        : vf < 0.7
          ? `Under-fluxed: ${(VLL1 / p.f1).toFixed(1)} V/Hz is well below the rated 8 V/Hz, so the available torque drops.`
          : slip > 0.08
        ? `Running at high slip (${(slip * 100).toFixed(1)}%): rotor copper loss s·P_ag is large.`
        : `${speed.toFixed(0)} rpm (s = ${(slip * 100).toFixed(2)}%), T_max = ${Tmax.toFixed(1)} N·m, ${(Pout / 1000).toFixed(2)} kW out.`,
    handoff: stalled ? "STALLED" : `${Iline.toFixed(1)} A · pf ${Math.cos(motorPhi).toFixed(2)}`,
  };

  // ---------------------------------------------------------- 7 measurement
  const VL = VLL1;
  const W1 = stalled ? NaN : VL * Iline * Math.cos(Math.PI / 6 - motorPhi);
  const W2 = stalled ? NaN : VL * Iline * Math.cos(Math.PI / 6 + motorPhi);
  const pfFromW = stalled ? NaN : Math.cos(Math.atan((Math.sqrt(3) * (W1 - W2)) / (W1 + W2)));
  const ctLoad = Iline / p.ctPrimary;
  const s7: StageOut = {
    W1, W2, pfFromW, ctLoad,
    level: stalled ? "err" : ctLoad > 1.2 || ctLoad < 0.2 ? "err" : ctLoad > 1 || ctLoad < 0.5 ? "warn" : "ok",
    msg: stalled
      ? "Nothing to measure: the motor is stalled."
      : ctLoad > 1.2
        ? `CT overloaded: ${Iline.toFixed(1)} A on a ${p.ctPrimary}/5 A CT (${(ctLoad * 100).toFixed(0)}%).`
        : ctLoad < 0.2
          ? `CT under-ranged: ${Iline.toFixed(1)} A is only ${(ctLoad * 100).toFixed(0)}% of ${p.ctPrimary} A - CT accuracy classes are specified from 5-20% of rated current upwards, and errors grow below.`
          : `W₁ = ${(W1 / 1000).toFixed(2)} kW, W₂ = ${(W2 / 1000).toFixed(2)} kW → P = ${((W1 + W2) / 1000).toFixed(2)} kW, pf ${pfFromW.toFixed(3)}.`,
    handoff: stalled ? "-" : `P ${((W1 + W2) / 1000).toFixed(2)} kW`,
  };

  // ---------------------------------------------------------- 8 speed loop
  const tau = p.tauf / 1000;
  // L(s) = (Kp s + Ki)/s · 1/(Js + B) · 1/(τs + 1)  →  Bode form K = Ki/B, type 1, zero Ki/Kp, poles B/J and 1/τ.
  const poles = [BDAMP / p.J, ...(tau > 0 ? [1 / tau] : [])];
  const sys = { K: p.Ki / BDAMP, type: 1, zeros: [p.Ki / p.Kp], poles, delay: 0 };
  const m = margins(sys, 1e-3, 1e5);
  const wn = Math.sqrt(p.Ki / p.J);
  const zeta = (BDAMP + p.Kp) / (2 * Math.sqrt(p.J * p.Ki));
  const tEnd = Math.min(Math.max(8 / Math.max(zeta * wn, 0.05), 0.3), 20);
  const resp =
    tau > 0
      ? stepResponseTF([p.Kp, p.Ki], [p.J * tau, p.J + BDAMP * tau, BDAMP + p.Kp, p.Ki], tEnd, 400)
      : stepResponseTF([p.Kp, p.Ki], [p.J, BDAMP + p.Kp, p.Ki], tEnd, 400);
  let peak = 0;
  for (const rr of resp) peak = Math.max(peak, rr.y);
  const unstable = m.pm === null || m.pm <= 0;
  const s8: StageOut = {
    wn, zeta, pm: m.pm, wgc: m.wgc, gm: m.gmDb, mp: Math.max(0, (peak - 1) * 100), resp, sys,
    level: unstable ? "err" : (m.pm ?? 0) < 45 ? "warn" : "ok",
    msg: unstable
      ? `Speed loop oscillates: phase margin ${m.pm?.toFixed(1)}°. The sensor filter's lag is too large for this gain.`
      : (m.pm ?? 0) < 45
        ? `Ringing speed: phase margin ${m.pm!.toFixed(1)}°, overshoot ${Math.max(0, (peak - 1) * 100).toFixed(0)}%.`
        : `Speed loop: PM ${m.pm!.toFixed(1)}°, overshoot ${Math.max(0, (peak - 1) * 100).toFixed(0)}%, zero steady-state error (integral action).`,
    handoff: unstable ? "UNSTABLE" : `PM ${m.pm!.toFixed(0)}°`,
  };

  return [s1, s2, s3, s4, s5, s6, s7, s8];
}

// ======================================================================
// Stage metadata
// ======================================================================

type O = StageOut & Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const deg = (r: number) => (r * 180) / Math.PI;

export const EE_STAGES: StageMeta<EeParams>[] = [
  {
    subject: "EM Fields",
    title: "Gapped-core boost inductor",
    brief: `An E-core inductor (mean path 20 cm, B_sat = ${BSAT} T) for the boost converter in stage 5. The air gap stores most of the energy and keeps the core out of saturation at the rated current.`,
    params: [
      { key: "N", label: "Turns N", min: 10, max: 200, step: 1, digits: 0 },
      { key: "lg", label: "Air gap l_g", unit: "mm", min: 0, max: 5, step: 0.05, digits: 2 },
      { key: "mur", label: "Core µ_r", min: 200, max: 10000, step: 100, digits: 0 },
      { key: "Acore", label: "Core area A", unit: "cm²", min: 1, max: 30, step: 0.5, digits: 1 },
      { key: "Irated", label: "Rated peak current", unit: "A", min: 1, max: 50, step: 0.5, digits: 1 },
    ],
    readouts: (o: O) => [
      { k: "ℛ_core", v: `${(o.Rcore / 1e3).toFixed(1)} kA-t/Wb` },
      { k: "ℛ_gap", v: `${(o.Rgap / 1e3).toFixed(1)} kA-t/Wb` },
      { k: "L", v: `${(o.L * 1e3).toFixed(2)} mH` },
      { k: "B_peak", v: `${o.Bpk.toFixed(2)} T`, ok: !o.saturated },
      { k: "Gap share", v: `${(o.gapShare * 100).toFixed(0)}%` },
    ],
    formulas: (o: O, p) => [
      `ℛ = l_c/(µ₀µ_rA) + l_g/(µ₀A) = ${(o.Rcore / 1e3).toFixed(1)}k + ${(o.Rgap / 1e3).toFixed(1)}k = ${(o.Rtot / 1e3).toFixed(1)} kA-t/Wb`,
      `L = N²/ℛ = ${p.N}² / ${(o.Rtot / 1e3).toFixed(1)}k = ${(o.L * 1e3).toFixed(2)} mH`,
      `B = NI/(ℛA) = ${p.N} × ${p.Irated} / (${(o.Rtot / 1e3).toFixed(1)}k × ${(p.Acore * 1e-4).toExponential(1)}) = ${o.Bpk.toFixed(2)} T  (limit ${BSAT} T)`,
    ],
    link: "L → boost converter",
  },
  {
    subject: "Transformers",
    title: "Distribution transformer",
    brief: "The 11 kV / 415 V transformer feeding the plant. Its leakage impedance drops voltage under load - more with a lagging load, less (even negative) with a leading one.",
    params: [
      { key: "Req", label: "R_eq", unit: "pu", min: 0.001, max: 0.1, step: 0.001, digits: 3 },
      { key: "Xeq", label: "X_eq", unit: "pu", min: 0.01, max: 0.2, step: 0.005, digits: 3 },
      { key: "pf", label: "Load power factor", min: 0.3, max: 1, step: 0.01, digits: 2 },
      { key: "pfType", label: "Power factor", options: [{ value: "lag", label: "Lagging" }, { value: "lead", label: "Leading" }] },
      { key: "load", label: "Loading", unit: "× rated", min: 0, max: 1.5, step: 0.05, digits: 2 },
    ],
    readouts: (o: O) => [
      { k: "V₂", v: `${(o.V2 * 100).toFixed(2)}%`, ok: o.V2 >= 0.95 && o.V2 <= 1.05 },
      { k: "Regulation", v: `${(o.VR * 100).toFixed(2)}%` },
      { k: "Approx.", v: `${(o.VRapprox * 100).toFixed(2)}%` },
      { k: "Bus", v: `${o.Vbus.toFixed(0)} V` },
    ],
    formulas: (o: O, p) => [
      `Approximate: VR ≈ x(R cos φ ${p.pfType === "lag" ? "+" : "−"} X sin φ) = ${(o.VRapprox * 100).toFixed(2)}%`,
      `Exact (V₁ = 1 pu): V₂ = √(1 − b²) − a = ${o.V2.toFixed(4)} pu → VR = (1 − V₂)/V₂ = ${(o.VR * 100).toFixed(2)}%`,
      `Zero regulation needs a leading pf with tan φ = R/X = ${(p.Req / p.Xeq).toFixed(3)} (φ = ${deg(Math.atan(p.Req / p.Xeq)).toFixed(1)}°)`,
    ],
    link: "bus voltage → loads and rectifier",
  },
  {
    subject: "Power Systems",
    title: "Generator transient stability",
    brief: "A generator on the same grid. A three-phase fault at its terminals drops its electrical output to zero until the breaker clears it; the rotor accelerates meanwhile. Equal areas decide whether it stays in step.",
    params: [
      { key: "Pm", label: "Mechanical input P_m", unit: "pu", min: 0.1, max: 1.5, step: 0.01, digits: 2 },
      { key: "Pmax", label: "P_max = EV/X", unit: "pu", min: 0.5, max: 3, step: 0.05, digits: 2 },
      { key: "H", label: "Inertia constant H", unit: "s", min: 1, max: 10, step: 0.1, digits: 1 },
      { key: "tc", label: "Clearing time t_c", unit: "ms", min: 20, max: 500, step: 5, digits: 0 },
    ],
    readouts: (o: O) => [
      { k: "δ₀", v: `${deg(o.d0).toFixed(1)}°` },
      { k: "δ_cr", v: `${deg(o.dcr).toFixed(1)}°` },
      { k: "t_cr", v: `${(o.tcr * 1000).toFixed(0)} ms` },
      { k: "δ at clearing", v: Number.isFinite(o.dc) ? `${deg(o.dc).toFixed(1)}°` : "-", ok: o.dc < o.dcr },
      { k: "Max swing", v: `${deg(Math.min(o.maxD, 2 * Math.PI)).toFixed(0)}°`, ok: o.stable },
    ],
    formulas: (o: O, p) => [
      `δ₀ = sin⁻¹(P_m/P_max) = ${deg(o.d0).toFixed(2)}°,  δ_max = 180° − δ₀ = ${deg(o.dmax).toFixed(2)}°`,
      `Equal area (P_e = 0 during fault): cos δ_cr = (δ_max − δ₀)sin δ₀ − cos δ₀ → δ_cr = ${deg(o.dcr).toFixed(2)}°`,
      `t_cr = √(4H(δ_cr − δ₀)/(ω_s·P_m)) = ${(o.tcr * 1000).toFixed(1)} ms   (t_c = ${p.tc} ms)`,
    ],
  },
  {
    subject: "Electric Circuits",
    title: "Unbalanced star load + harmonic trap",
    brief: "A resistive star-connected load on the bus. Without a neutral wire an unbalance shifts the star point and the phase voltages split apart. A shunt LC trap absorbs the 5th harmonic (250 Hz).",
    params: [
      { key: "Ra", label: "R_A", unit: "Ω", min: 5, max: 60, step: 0.5, digits: 1 },
      { key: "Rb", label: "R_B", unit: "Ω", min: 5, max: 60, step: 0.5, digits: 1 },
      { key: "Rc", label: "R_C", unit: "Ω", min: 5, max: 60, step: 0.5, digits: 1 },
      { key: "neutral", label: "Neutral wire", options: [{ value: 0, label: "Floating (3-wire)" }, { value: 1, label: "Connected (4-wire)" }] },
      { key: "Lf", label: "Trap L", unit: "mH", min: 1, max: 30, step: 0.1, digits: 1 },
      { key: "Cf", label: "Trap C", unit: "µF", min: 5, max: 150, step: 0.5, digits: 1 },
    ],
    readouts: (o: O) => [
      { k: "|V_n′n|", v: `${o.vnMag.toFixed(1)} V`, ok: o.vnMag <= 0.05 * o.Vph },
      { k: "V_A", v: `${o.phaseV[0].toFixed(0)} V` },
      { k: "V_B", v: `${o.phaseV[1].toFixed(0)} V` },
      { k: "V_C", v: `${o.phaseV[2].toFixed(0)} V` },
      { k: "Trap f_r", v: `${o.fTrap.toFixed(0)} Hz`, ok: o.trapOff <= 0.03 },
    ],
    formulas: (o: O) => [
      `Millman: V_n′n = (V_A/R_A + V_B/R_B + V_C/R_C)/(1/R_A + 1/R_B + 1/R_C) = ${o.vnMag.toFixed(2)} V  (phase ${o.Vph.toFixed(0)} V)`,
      `Each load phase sees V_ph − V_n′n; with a neutral wire V_n′n = 0 and the neutral carries ${o.In.toFixed(2)} A`,
      `Trap: f_r = 1/(2π√(LC)) = ${o.fTrap.toFixed(1)} Hz`,
    ],
  },
  {
    subject: "Power Electronics",
    title: "Rectifier → boost → SPWM inverter",
    brief: `A 3-phase fully controlled bridge rectifies the bus, a boost stage (using the stage-1 inductor) lifts it to a ${VDC_TARGET} V DC link, and a sinusoidal-PWM inverter makes variable-frequency AC for the motor.`,
    params: [
      { key: "alpha", label: "Firing angle α", unit: "°", min: 0, max: 85, step: 1, digits: 0 },
      { key: "D", label: "Boost duty D", min: 0, max: 0.8, step: 0.01, digits: 2 },
      { key: "fsw", label: "Switching f_s", unit: "kHz", min: 1, max: 50, step: 0.5, digits: 1 },
      { key: "Rdc", label: "DC-link load R", unit: "Ω", min: 10, max: 300, step: 1, digits: 0 },
      { key: "ma", label: "Modulation index m_a", min: 0.1, max: 1.2, step: 0.01, digits: 2 },
      { key: "f1", label: "Output frequency f₁", unit: "Hz", min: 5, max: 60, step: 1, digits: 0 },
    ],
    readouts: (o: O) => [
      { k: "V_rec", v: `${o.Vrec.toFixed(0)} V` },
      { k: "V_dc", v: `${o.Vdc.toFixed(0)} V`, ok: o.vdcErr <= 0.05 },
      { k: "Mode", v: o.dcm ? "DCM" : "CCM", ok: !o.dcm },
      { k: "I_L peak", v: `${o.ILpk.toFixed(1)} A`, ok: !o.overRated },
      { k: "L_crit", v: `${(o.Lcrit * 1e3).toFixed(3)} mH` },
      { k: "V_LL1", v: `${o.VLL1.toFixed(0)} V rms` },
    ],
    formulas: (o: O, p) => [
      `V_rec = (3√2/π)·V_LL·cos α = 1.35 × ${(o.Vrec / (1.3505 * Math.cos((p.alpha * Math.PI) / 180) || 1)).toFixed(0)} × cos ${p.alpha}° = ${o.Vrec.toFixed(0)} V`,
      `Boost CCM: V_dc = V_rec/(1 − D) = ${o.Vdc.toFixed(0)} V,  L_crit = D(1 − D)²R/(2f_s) = ${(o.Lcrit * 1e3).toFixed(3)} mH`,
      `Ripple ΔI_L = V_rec·D/(L·f_s) = ${o.dIL.toFixed(2)} A,  I_L,avg = P/V_rec = ${o.Iin.toFixed(1)} A`,
      `SPWM: V_LL1 = (√3/2√2)·m_a·V_dc = 0.612 × ${Math.min(p.ma, 1).toFixed(2)} × ${o.Vdc.toFixed(0)} = ${o.VLL1.toFixed(0)} V`,
    ],
    link: "V_LL1, f₁ → motor",
  },
  {
    subject: "Induction Machines",
    title: "Induction motor on the inverter",
    brief: `4-pole motor: R₁ = ${R1} Ω, X₁ = X₂′ = ${X50} Ω at 50 Hz (scaled with f₁), magnetizing branch at the terminals. It must carry the load without stalling and at low slip.`,
    params: [
      { key: "R2", label: "Rotor resistance R₂′", unit: "Ω", min: 0.05, max: 3, step: 0.01, digits: 2 },
      { key: "TL", label: "Load torque T_L", unit: "N·m", min: 0, max: 250, step: 1, digits: 0 },
    ],
    readouts: (o: O) => [
      { k: "N_s", v: `${o.Ns.toFixed(0)} rpm` },
      { k: "Speed", v: `${o.speed.toFixed(0)} rpm`, ok: !o.stalled },
      { k: "Slip", v: o.stalled ? "-" : `${(o.slip * 100).toFixed(2)}%`, ok: !o.stalled && o.slip <= 0.08 },
      { k: "T_max", v: `${o.Tmax.toFixed(1)} N·m` },
      { k: "s at T_max", v: o.smax.toFixed(3) },
      { k: "T_start", v: `${o.Tst.toFixed(1)} N·m` },
      { k: "V/f", v: `${(o.vf * 8).toFixed(2)} V/Hz`, ok: o.vf >= 0.7 && o.vf <= 1.1 },
    ],
    formulas: (o: O, p) => [
      `N_s = 120f/P = ${o.Ns.toFixed(0)} rpm,  V_ph = ${o.Vm.toFixed(1)} V,  X = X₁ + X₂′ = ${o.X.toFixed(2)} Ω at ${p.f1} Hz`,
      `T = 3V²(R₂′/s) / (ω_s[(R₁ + R₂′/s)² + X²]),  T_max = 3V²/(2ω_s[R₁ + √(R₁² + X²)]) = ${o.Tmax.toFixed(1)} N·m`,
      `s_maxT = R₂′/√(R₁² + X²) = ${o.smax.toFixed(3)} - R₂′ moves the peak, not its height`,
    ],
    link: "line current, pf → wattmeters",
  },
  {
    subject: "Measurements",
    title: "Two-wattmeter method + CT",
    brief: "Two wattmeters measure the motor's input power on a 3-wire supply; a CT (x/5 A) scales the line current for the current coils. The CT should run near its rated current for accuracy.",
    params: [{ key: "ctPrimary", label: "CT primary rating", unit: "A", min: 5, max: 200, step: 5, digits: 0, hint: "Secondary 5 A." }],
    readouts: (o: O) => [
      { k: "W₁", v: Number.isFinite(o.W1) ? `${(o.W1 / 1000).toFixed(3)} kW` : "-" },
      { k: "W₂", v: Number.isFinite(o.W2) ? `${(o.W2 / 1000).toFixed(3)} kW` : "-" },
      { k: "P = W₁ + W₂", v: Number.isFinite(o.W1) ? `${((o.W1 + o.W2) / 1000).toFixed(3)} kW` : "-" },
      { k: "pf from W", v: Number.isFinite(o.pfFromW) ? o.pfFromW.toFixed(3) : "-" },
      { k: "CT loading", v: Number.isFinite(o.ctLoad) ? `${(o.ctLoad * 100).toFixed(0)}%` : "-", ok: o.ctLoad >= 0.5 && o.ctLoad <= 1 },
    ],
    formulas: (o: O) => [
      `W₁ = V_L·I_L·cos(30° − φ), W₂ = V_L·I_L·cos(30° + φ)  (φ is the motor's own pf angle)`,
      `tan φ = √3(W₁ − W₂)/(W₁ + W₂) → pf = ${Number.isFinite(o.pfFromW) ? o.pfFromW.toFixed(3) : "-"}`,
      `W₂ < 0 when φ > 60° (pf < 0.5); W₂ = 0 at exactly pf 0.5`,
    ],
  },
  {
    subject: "Control Systems",
    title: "PI speed loop",
    brief: `The drive's speed controller: a PI on the mechanical plant 1/(Js + B) (B = ${BDAMP} N·m·s), with a first-order speed-sensor filter τ_f in the loop.`,
    params: [
      { key: "J", label: "Inertia J", unit: "kg·m²", min: 0.005, max: 0.5, step: 0.005, digits: 3 },
      { key: "Kp", label: "K_p", unit: "N·m·s", min: 0.05, max: 5, step: 0.05, digits: 2 },
      { key: "Ki", label: "K_i", unit: "N·m", min: 0.5, max: 100, step: 0.5, digits: 1 },
      { key: "tauf", label: "Sensor filter τ_f", unit: "ms", min: 0, max: 100, step: 1, digits: 0 },
    ],
    readouts: (o: O) => [
      { k: "ω_n", v: `${o.wn.toFixed(1)} rad/s` },
      { k: "ζ (no filter)", v: o.zeta.toFixed(2) },
      { k: "Phase margin", v: o.pm === null ? "-" : `${o.pm.toFixed(1)}°`, ok: (o.pm ?? 0) >= 45 },
      { k: "Overshoot", v: `${o.mp.toFixed(0)}%` },
      { k: "Gain margin", v: o.gm === null ? "-" : Number.isFinite(o.gm) ? `${o.gm.toFixed(1)} dB` : "∞" },
    ],
    formulas: (o: O, p) => [
      `L(s) = (K_p s + K_i)/s · 1/(Js + B) · 1/(τ_f s + 1)`,
      `No filter: Js² + (B + K_p)s + K_i = 0 → ω_n = √(K_i/J) = ${o.wn.toFixed(1)}, ζ = (B + K_p)/(2√(JK_i)) = ${o.zeta.toFixed(2)}`,
      `With τ_f = ${p.tauf} ms: PM = ${o.pm === null ? "-" : o.pm.toFixed(1)}° at ω_gc = ${o.wgc ? o.wgc.toFixed(1) : "-"} rad/s`,
    ],
  },
];

// ======================================================================
// Fault Lab
// ======================================================================

export const EE_FAULTS: FaultScenario<EeParams>[] = [
  { id: "ee-f1", stage: 0, title: "Overheating choke", symptom: "A rewound inductor buzzes loudly and the DC link has become unstable.", set: { lg: 0.1, N: 90 }, hint: "Work out B at the rated current. What does a tiny gap do to the reluctance?" },
  { id: "ee-f2", stage: 1, title: "Brown-out at full load", symptom: "Lights dim and drives trip whenever the plant runs at full load.", set: { Xeq: 0.12, pf: 0.7, load: 1.2 }, hint: "Regulation grows with X·sin φ - and with load." },
  { id: "ee-f3", stage: 2, title: "Generator trips after faults", symptom: "After a new slower breaker was fitted, the generator slips poles after every close-in fault.", set: { tc: 340 }, hint: "Compare the clearing time with the critical clearing time from equal areas." },
  { id: "ee-f4", stage: 3, title: "Burnt lamps on one phase", symptom: "Lamps on one phase keep burning out while another phase is dim.", set: { Rb: 8, Rc: 45 }, hint: "With a floating neutral, an unbalanced load shifts the star point." },
  { id: "ee-f5", stage: 4, title: "Weak DC link", symptom: "The DC link sits well below 600 V and the motor is sluggish.", set: { alpha: 60 }, hint: "The rectifier's output falls as cos α." },
  { id: "ee-f6", stage: 5, title: "Conveyor stalls", symptom: "A heavier conveyor belt was fitted. The motor now hums but doesn't turn.", set: { TL: 200 }, hint: "Compare the load torque with the breakdown torque. What raises T_max?" },
  { id: "ee-f7", stage: 6, title: "Energy bill doesn't add up", symptom: "The metered power is wildly inaccurate after a CT was replaced.", set: { ctPrimary: 150 }, hint: "How loaded is the CT? Accuracy is specified near rated current." },
  { id: "ee-f8", stage: 7, title: "Speed hunting", symptom: "A noisier encoder got a heavier filter. Now the speed oscillates.", set: { tauf: 60, Ki: 30 }, hint: "The filter's lag eats phase at crossover." },
];

// ======================================================================
// Design challenges
// ======================================================================

export const EE_CHALLENGES: DesignChallenge<EeParams>[] = [
  { id: "ee-c1", stage: 0, title: "Smaller, stronger choke", brief: "Shrink the core to 6 cm² and rate the inductor for 24 A peak, without saturating or upsetting the converter.", start: { Acore: 6, Irated: 24 }, goal: "A ≤ 6 cm², rated ≥ 24 A, every stage passing", check: (o, p) => p.Acore <= 6 && p.Irated >= 24 && o.every((s) => s.level === "ok") },
  { id: "ee-c2", stage: 1, title: "Zero regulation", brief: "Find the load power factor that gives zero voltage regulation.", start: { pfType: "lead", pf: 0.9 }, goal: "|VR| < 0.2% at full load", check: (o, p) => Math.abs(o[1].VR as number) < 0.002 && p.load >= 1 },
  { id: "ee-c3", stage: 2, title: "Push more power", brief: "Raise the generator's output to 1.2 pu and still survive a 200 ms fault. Which machine or network parameter would you change?", start: { Pm: 1.2, tc: 200 }, goal: "P_m ≥ 1.2 pu, t_c ≥ 200 ms, stable", check: (o, p) => p.Pm >= 1.2 && p.tc >= 200 && (o[2].stable as boolean) },
  { id: "ee-c4", stage: 3, title: "Trap the 7th", brief: "The 7th harmonic (350 Hz) is now the problem. Retune the trap (the check uses f_r alone).", start: {}, goal: "f_r = 350 Hz ± 2%", check: (o) => Math.abs((o[3].fTrap as number) - 350) / 350 <= 0.02 },
  { id: "ee-c5", stage: 4, title: "Cut switching losses", brief: "Drop the switching frequency to 2 kHz. The ripple grows - keep the inductor within its rating and the boost in CCM.", start: { fsw: 2 }, goal: "f_s ≤ 2 kHz, every stage passing", check: (o, p) => p.fsw <= 2 && o.every((s) => s.level === "ok") },
  { id: "ee-c6", stage: 5, title: "Full-torque start", brief: "The load needs maximum torque at standstill. Choose the rotor resistance.", start: { R2: 0.4 }, goal: "Maximum torque at s = 1 (s_maxT within 0.98-1.02)", check: (o) => Math.abs((o[5].smax as number) - 1) <= 0.02 },
  { id: "ee-c7", stage: 6, title: "Right-size the CT", brief: "Pick a CT so it runs between 50% and 100% of its rating.", start: { ctPrimary: 100 }, goal: "CT loading 50-100%", check: (o) => (o[6].ctLoad as number) >= 0.5 && (o[6].ctLoad as number) <= 1 },
  { id: "ee-c8", stage: 7, title: "Heavy flywheel", brief: "A flywheel raises the inertia to 0.3 kg·m². Retune for a well-damped loop.", start: { J: 0.3 }, goal: "J ≥ 0.3, phase margin ≥ 60°, overshoot ≤ 15%", check: (o, p) => p.J >= 0.3 && ((o[7].pm as number | null) ?? 0) >= 60 && (o[7].mp as number) <= 15 },
];

// ======================================================================
// Randomised practice
// ======================================================================

export const EE_PRACTICE: PracticeGen[] = [
  (r) => {
    const N = randStep(r, 50, 200, 10), lg = randStep(r, 0.5, 3, 0.5), A = randStep(r, 4, 20, 2);
    const Rg = (lg * 1e-3) / (MU0 * A * 1e-4), L = (N * N) / Rg;
    return {
      stage: 0, title: "Air-gap inductance",
      prompt: `An inductor has N = ${N} turns on a core of area ${A} cm² with an air gap of ${lg} mm. Treat the core as infinitely permeable. Find the gap reluctance (×10⁵ A-t/Wb) and the inductance (mH).`,
      fields: [{ label: "ℛ_gap", unit: "×10⁵ A-t/Wb", answer: Rg / 1e5 }, { label: "L", unit: "mH", answer: L * 1e3 }],
      steps: [`ℛ = l_g/(µ₀A) = ${lg}×10⁻³ / (4π×10⁻⁷ × ${A}×10⁻⁴) = ${fx(Rg / 1e5, 3)}×10⁵`, `L = N²/ℛ = ${N}² / ${fx(Rg, 0)} = ${fx(L * 1e3, 3)} mH`],
    };
  },
  (r) => {
    const R = randStep(r, 0.01, 0.04, 0.005), X = randStep(r, 0.04, 0.1, 0.01), pf = pick(r, [0.8, 0.6, 0.9]), lag = r() < 0.6;
    const ph = Math.acos(pf), vr = (R * pf + (lag ? 1 : -1) * X * Math.sin(ph)) * 100;
    return {
      stage: 1, title: "Voltage regulation",
      prompt: `A transformer has R_eq = ${R} pu and X_eq = ${X} pu. Using VR ≈ R cos φ ± X sin φ, find the full-load regulation (%) at ${pf} power factor ${lag ? "lagging" : "leading"}.`,
      fields: [{ label: "VR", unit: "%", answer: vr }],
      steps: [`sin φ = ${fx(Math.sin(ph), 3)}`, `VR = ${R}×${pf} ${lag ? "+" : "−"} ${X}×${fx(Math.sin(ph), 3)} = ${fx(vr / 100, 4)} pu = ${fx(vr)}%`],
    };
  },
  (r) => {
    const Pmax = pick(r, [1.5, 2, 2.5]), Pm = randStep(r, 0.5, 1.0, 0.1);
    const d0 = Math.asin(Pm / Pmax), dm = Math.PI - d0, dcr = Math.acos((dm - d0) * Math.sin(d0) - Math.cos(d0));
    return {
      stage: 2, title: "Critical clearing angle",
      prompt: `A generator delivers P_m = ${Pm} pu to an infinite bus with P_max = ${Pmax} pu. A three-phase fault at its terminals makes P_e = 0; clearing restores the original network. Find δ₀ and the critical clearing angle (degrees).`,
      fields: [{ label: "δ₀", unit: "°", answer: deg(d0) }, { label: "δ_cr", unit: "°", answer: deg(dcr) }],
      steps: [`δ₀ = sin⁻¹(${Pm}/${Pmax}) = ${fx(deg(d0))}° = ${fx(d0, 4)} rad`, `δ_max = π − δ₀ = ${fx(dm, 4)} rad`, `cos δ_cr = (δ_max − δ₀)sin δ₀ − cos δ₀ = ${fx(Math.cos(dcr), 4)} → δ_cr = ${fx(deg(dcr))}°`],
    };
  },
  (r) => {
    const L = randStep(r, 2, 20, 1), f = pick(r, [250, 350]);
    const C = 1 / ((2 * Math.PI * f) ** 2 * L * 1e-3) * 1e6;
    return {
      stage: 3, title: "Harmonic trap",
      prompt: `A series LC trap with L = ${L} mH must resonate at the ${f === 250 ? "5th" : "7th"} harmonic of 50 Hz. Find C (µF).`,
      fields: [{ label: "C", unit: "µF", answer: C }],
      steps: [`f = ${f} Hz, ω = 2π × ${f} = ${fx(2 * Math.PI * f, 1)} rad/s`, `C = 1/(ω²L) = ${fx(C, 2)} µF`],
    };
  },
  (r) => {
    const V = pick(r, [400, 415, 440]), a = pick(r, [0, 30, 45, 60]), D = randStep(r, 0.2, 0.6, 0.05);
    const Vr = 1.3505 * V * Math.cos((a * Math.PI) / 180);
    return {
      stage: 4, title: "Rectifier + boost",
      prompt: `A 3-phase fully controlled bridge on a ${V} V (line) supply is fired at α = ${a}°. Its output feeds an ideal boost converter in CCM at D = ${D}. Find the rectifier output and the boost output (V).`,
      fields: [{ label: "V_rec", unit: "V", answer: Vr }, { label: "V_o", unit: "V", answer: Vr / (1 - D) }],
      steps: [`V_rec = (3√2/π)·V_LL·cos α = 1.35 × ${V} × ${fx(Math.cos((a * Math.PI) / 180), 3)} = ${fx(Vr, 1)} V`, `V_o = V_rec/(1 − D) = ${fx(Vr / (1 - D), 1)} V`],
    };
  },
  (r) => {
    const P = pick(r, [4, 6]), f = 50, s = randStep(r, 0.02, 0.06, 0.01);
    const Ns = (120 * f) / P;
    return {
      stage: 5, title: "Slip and rotor frequency",
      prompt: `A ${P}-pole, 50 Hz induction motor runs at slip ${s}. Find its speed (rpm) and the rotor current frequency (Hz).`,
      fields: [{ label: "N", unit: "rpm", answer: Ns * (1 - s) }, { label: "f_r", unit: "Hz", answer: s * f }],
      steps: [`N_s = 120 × 50/${P} = ${Ns} rpm`, `N = (1 − s)N_s = ${fx(Ns * (1 - s), 1)} rpm`, `f_r = s·f = ${fx(s * f)} Hz`],
    };
  },
  (r) => {
    const VL = 400, IL = randStep(r, 5, 20, 1), pfd = pick(r, [20, 30, 45, 60, 70]);
    const p = (pfd * Math.PI) / 180;
    const W1 = (VL * IL * Math.cos(Math.PI / 6 - p)) / 1000, W2 = (VL * IL * Math.cos(Math.PI / 6 + p)) / 1000;
    return {
      stage: 6, title: "Two-wattmeter readings",
      prompt: `A balanced 3-phase load draws ${IL} A from a ${VL} V supply at a power-factor angle of ${pfd}° lagging. Find the two wattmeter readings W₁ and W₂ (kW).`,
      fields: [{ label: "W₁", unit: "kW", answer: W1 }, { label: "W₂", unit: "kW", answer: W2 }],
      steps: [`W₁ = V_L I_L cos(30° − φ) = ${VL}×${IL}×cos ${30 - pfd}° = ${fx(W1, 3)} kW`, `W₂ = V_L I_L cos(30° + φ) = ${VL}×${IL}×cos ${30 + pfd}° = ${fx(W2, 3)} kW`, pfd > 60 ? "φ > 60°, so W₂ reads negative." : `Check: W₁ + W₂ = √3 V_L I_L cos φ = ${fx(W1 + W2, 3)} kW`],
    };
  },
  (r) => {
    const J = pick(r, [0.02, 0.05, 0.1]), Ki = randStep(r, 2, 20, 2), Kp = randStep(r, 0.2, 2, 0.2);
    const wn = Math.sqrt(Ki / J), z = Kp / (2 * Math.sqrt(J * Ki));
    return {
      stage: 7, title: "PI speed loop",
      prompt: `A PI speed controller K_p + K_i/s drives a mechanical plant 1/(Js) with J = ${J} kg·m² (friction neglected), unity feedback. With K_p = ${Kp} and K_i = ${Ki}, find ω_n (rad/s) and ζ of the characteristic equation.`,
      fields: [{ label: "ω_n", unit: "rad/s", answer: wn }, { label: "ζ", unit: "", answer: z }],
      steps: [`Characteristic: Js² + K_p s + K_i = 0 → s² + (K_p/J)s + K_i/J = 0`, `ω_n = √(K_i/J) = ${fx(wn)} rad/s`, `ζ = K_p/(2√(JK_i)) = ${fx(z, 3)}`],
    };
  },
];
