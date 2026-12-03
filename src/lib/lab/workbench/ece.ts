/**
 * The ECE Engineering Workbench: one radio receiver chain in eight stages,
 * each a GATE EC subject. A stage's real output feeds the next only where
 * the physics actually connects them:
 *
 *   1 Electronic devices   NMOS transistor: Vth, ID, gm, ro
 *   2 Analog circuits      common-source amplifier + active RC low-pass
 *   3 Network theory       parallel RLC IF tank: f0, Q, bandwidth
 *   4 Digital circuits     ADC (SQNR from the real input level) + register timing
 *   5 Signals & systems    sampling (aliasing) + raised-cosine bandwidth
 *   6 Communications       BER, Shannon capacity, bandwidth fit
 *   7 Electromagnetics     single-stub match: Γ, VSWR, power delivered
 *   8 Control systems      type-2 PLL: ωn, ζ, phase margin with loop delay
 *
 * Real links: gm (1) sets the amplifier gain (2); the amplifier output (2) is
 * the ADC input (4); ADC bits × sample rate (4, 5) is the bit rate (6); the
 * modulation (6) sets the symbol rate and so the bandwidth the IF tank (3)
 * must pass; power delivered to the antenna (7) scales the PLL's phase-
 * detector gain (8). Assumptions are stated where they are made.
 */
import { margins, stepResponseTF } from "../control";
import { fx, pick, randStep, type DesignChallenge, type FaultScenario, type ParamSpec, type PracticeGen, type StageOut } from "./types";

export interface EceParams {
  // 1 MOSFET
  L: number; // µm channel length
  tox: number; // nm
  NA: number; // ×10¹⁶ cm⁻³
  VGS: number; // V
  WL: number; // W/L
  // 2 amplifier + filter
  VDD: number; // V
  RD: number; // kΩ
  RF: number; // kΩ (filter feedback resistor; input resistor is 10 kΩ)
  CF: number; // pF
  // 3 IF tank
  Lt: number; // µH
  Ct: number; // pF
  Rt: number; // kΩ (tank loss resistance in parallel, including the load)
  // 4 ADC + timing
  N: number; // bits
  Vref: number; // V full-scale range (bipolar ±Vref/2)
  fclk: number; // MHz
  tpd: number; // ns combinational delay
  tsu: number; // ns setup
  th: number; // ns hold
  // 5 sampling + pulse shaping
  fm: number; // kHz message bandwidth
  fs: number; // kHz sample rate
  alpha: number; // raised-cosine roll-off
  // 6 comms
  mod: "BPSK" | "QPSK" | "16QAM";
  ebn0: number; // dB
  Bch: number; // kHz channel bandwidth
  // 7 matching
  rL: number; // normalised load resistance
  xL: number; // normalised load reactance
  d: number; // stub position, wavelengths from the load
  ls: number; // short-circuited stub length, wavelengths
  // 8 PLL
  Kv: number; // VCO gain × phase-detector gain at full power (rad/s per rad)
  Kp: number;
  Ki: number;
  td: number; // ms loop delay
}

/** A healthy receiver: every stage passes. */
export const ECE_HEALTHY: EceParams = {
  L: 0.5, tox: 6, NA: 30, VGS: 0.7, WL: 25,
  VDD: 3.3, RD: 5, RF: 50, CF: 68,
  Lt: 2.2, Ct: 100, Rt: 4.7,
  N: 10, Vref: 2, fclk: 100, tpd: 5, tsu: 1.5, th: 1.0,
  fm: 20, fs: 50, alpha: 0.25,
  mod: "QPSK", ebn0: 11, Bch: 400,
  rL: 2, xL: -1, d: 0.125, ls: 0.125,
  Kv: 50, Kp: 1, Ki: 25, td: 2,
};

export const VIN_MV = 10; // amplifier input, mV peak
export const IF_TARGET_MHZ = 10.7; // standard FM IF
const R1_KOHM = 10; // filter input resistor
const TCQ = 1.2; // ns clock-to-Q
const TCD = 0.8; // ns contamination delay
const MU_N = 450; // cm²/V·s effective electron mobility (assumed)

const db = (x: number) => 20 * Math.log10(x);

/** Gaussian tail probability Q(x) = ½·erfc(x/√2). */
export function qfunc(x: number): number {
  return 0.5 * erfc(x / Math.SQRT2);
}
export function erfc(x: number): number {
  // Numerical Recipes erfcc (fractional error < 1.2e-7 everywhere)
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? r : 2 - r;
}

export function computeEce(p: EceParams) {
  // ---------------------------------------------------------------- 1 MOSFET
  const eps0 = 8.854e-14;
  const epsOx = 3.9 * eps0;
  const epsSi = 11.7 * eps0;
  const q = 1.602e-19;
  const ni = 1.5e10;
  const kTq = 0.0259;
  const Cox = epsOx / (p.tox * 1e-7); // F/cm²
  const NA = p.NA * 1e16;
  const phiF = kTq * Math.log(NA / ni);
  const gamma = Math.sqrt(2 * q * epsSi * NA) / Cox;
  const phiMS = -(0.56 + phiF); // n⁺-poly gate on p-substrate
  const Vth = phiMS + 2 * phiF + gamma * Math.sqrt(2 * phiF); // no fixed oxide charge
  const kn = MU_N * Cox; // A/V²
  const Vov = p.VGS - Vth;
  const on = Vov > 0;
  const ID = on ? 0.5 * kn * p.WL * Vov * Vov : 0; // A
  const gm = on ? kn * p.WL * Vov : 0; // S
  const lambda = 0.05 / p.L; // V⁻¹, typical channel-length modulation (assumed)
  const ro = ID > 0 ? 1 / (lambda * ID) : Infinity; // Ω
  const s1: StageOut = {
    Cox, phiF, gamma, Vth, kn, Vov, ID, gm, ro, lambda,
    level: !on ? "err" : Vov < 0.1 ? "warn" : "ok",
    msg: !on
      ? `Cut off: V_GS = ${p.VGS.toFixed(2)} V is below V_th = ${Vth.toFixed(3)} V, so no drain current flows.`
      : Vov < 0.1
        ? `Barely on: overdrive V_ov = ${Vov.toFixed(3)} V gives a weak g_m of ${(gm * 1e3).toFixed(2)} mS.`
        : `Saturation (if V_DS > V_ov): I_D = ${(ID * 1e3).toFixed(3)} mA, g_m = ${(gm * 1e3).toFixed(2)} mS.`,
    handoff: on ? `gm ${(gm * 1e3).toFixed(2)} mS` : "OFF",
  };

  // ------------------------------------------------------ 2 amplifier + filter
  const RD = p.RD * 1e3;
  const VDS = p.VDD - ID * RD;
  const sat = on && VDS > Vov;
  const Rout = (RD * ro) / (RD + ro);
  const Av = sat ? -gm * Rout : 0;
  const fc = 1 / (2 * Math.PI * p.RF * 1e3 * p.CF * 1e-12); // Hz
  const filterGain = p.RF / R1_KOHM / Math.sqrt(1 + ((p.fm * 1e3) / fc) ** 2);
  const ampOut = (VIN_MV / 1000) * Math.abs(Av); // V peak at the drain
  // Symmetric swing at the drain: down to V_ov (triode edge), up to V_DD.
  const swing = sat ? Math.min(VDS - Vov, p.VDD - VDS) : 0;
  const clipped = ampOut > swing;
  const vout = Math.min(ampOut, swing) * filterGain; // V peak after the filter
  const s2: StageOut = {
    VDS, sat, Rout, Av, fc, filterGain, ampOut, swing, clipped, vout,
    level: !sat ? "err" : clipped ? "err" : fc < p.fm * 1e3 ? "warn" : "ok",
    msg: !on
      ? "No bias current: the amplifier has no gain."
      : !sat
        ? `Triode: V_DS = ${VDS.toFixed(2)} V is below V_ov = ${Vov.toFixed(2)} V - the transistor is no longer an amplifier. Lower R_D or the current.`
        : clipped
          ? `Clipping: the ${ampOut.toFixed(2)} V output swing exceeds the ${swing.toFixed(2)} V available around the Q-point.`
          : fc < p.fm * 1e3
            ? `Filter cut-off ${(fc / 1e3).toFixed(1)} kHz is below the ${p.fm} kHz message - it is attenuated.`
            : `|A_v| = ${Math.abs(Av).toFixed(1)} V/V, output ${vout.toFixed(3)} V peak, filter f_c = ${(fc / 1e3).toFixed(1)} kHz.`,
    handoff: `${vout.toFixed(2)} V pk`,
  };

  // -------------------------------------------------------------- 4 ADC (before 3 needs 5/6 data)
  const fullScale = p.Vref / 2; // peak of a full-scale sine (bipolar)
  const sqnrIdeal = 6.02 * p.N + 1.76;
  const adcClipped = vout > fullScale;
  const sqnr = adcClipped ? NaN : sqnrIdeal + db(Math.max(vout, 1e-9) / fullScale);
  const Tclk = 1000 / p.fclk; // ns
  const setupSlack = Tclk - (TCQ + p.tpd + p.tsu);
  const holdSlack = TCQ + TCD - p.th;
  const fmaxClk = 1000 / (TCQ + p.tpd + p.tsu);
  const s4: StageOut = {
    vin: vout, sqnrIdeal, sqnr, adcClipped, fullScale, lsb: p.Vref / 2 ** p.N, Tclk, setupSlack, holdSlack, fmaxClk,
    level: setupSlack < 0 || holdSlack < 0 || adcClipped ? "err" : sqnr < 40 ? "warn" : "ok",
    msg:
      setupSlack < 0
        ? `Setup violation: T_clk = ${Tclk.toFixed(2)} ns < t_cq + t_pd + t_su = ${(TCQ + p.tpd + p.tsu).toFixed(2)} ns. Max clock ${fmaxClk.toFixed(0)} MHz.`
        : holdSlack < 0
          ? `Hold violation: t_cq + t_cd = ${(TCQ + TCD).toFixed(2)} ns < t_h = ${p.th.toFixed(2)} ns.`
          : adcClipped
            ? `ADC overload: ${vout.toFixed(2)} V peak exceeds the ±${fullScale.toFixed(2)} V range.`
            : sqnr < 40
              ? `Low SQNR ${sqnr.toFixed(1)} dB: the signal uses only ${((vout / fullScale) * 100).toFixed(0)}% of the range.`
              : `SQNR ${sqnr.toFixed(1)} dB (ideal ${sqnrIdeal.toFixed(1)} dB), setup slack +${setupSlack.toFixed(2)} ns.`,
    handoff: `${p.N} b · ${Number.isFinite(sqnr) ? sqnr.toFixed(0) : "clip"} dB`,
  };

  // ------------------------------------------------ 5 sampling + pulse shaping
  const nyq = 2 * p.fm;
  const aliased = p.fs <= nyq;
  const r = ((p.fm % p.fs) + p.fs) % p.fs;
  const fApparent = Math.min(r, p.fs - r);
  const bitsPerSym = p.mod === "BPSK" ? 1 : p.mod === "QPSK" ? 2 : 4;
  const Rb = p.fs * p.N; // kbit/s: every sample is N bits
  const Rs = Rb / bitsPerSym; // ksym/s
  const BT = Rs * (1 + p.alpha); // kHz, passband raised-cosine bandwidth
  const s5: StageOut = {
    nyq, aliased, fApparent, Rb, Rs, BT, bitsPerSym,
    level: aliased ? "err" : "ok",
    msg: aliased
      ? `Aliasing: f_s = ${p.fs} kHz ≤ 2f_m = ${nyq} kHz, so the ${p.fm} kHz message folds to ${fApparent.toFixed(1)} kHz.`
      : `f_s = ${p.fs} kHz > ${nyq} kHz. ${p.N} bits/sample → R_b = ${Rb.toFixed(0)} kb/s; ${p.mod} → R_s = ${Rs.toFixed(0)} kBd, B_T = R_s(1 + α) = ${BT.toFixed(0)} kHz.`,
    handoff: `BT ${BT.toFixed(0)} kHz`,
  };

  // -------------------------------------------------------------- 6 comms
  const ebn0 = 10 ** (p.ebn0 / 10);
  const ber = p.mod === "16QAM" ? 0.75 * qfunc(Math.sqrt(0.8 * ebn0)) : qfunc(Math.sqrt(2 * ebn0));
  const snr = ebn0 * (Rb / p.Bch);
  const capacity = p.Bch * Math.log2(1 + snr); // kb/s
  const fits = BT <= p.Bch;
  const s6: StageOut = {
    ber, snr, capacity, fits, specEff: Rb / p.Bch,
    level: !fits || Rb > capacity ? "err" : ber > 1e-5 ? "warn" : "ok",
    msg: !fits
      ? `Too wide: the signal needs B_T = ${BT.toFixed(0)} kHz but the channel is ${p.Bch} kHz. Use a denser modulation, fewer bits or a lower sample rate.`
      : Rb > capacity
        ? `Above the Shannon limit: R_b = ${Rb.toFixed(0)} kb/s > C = ${capacity.toFixed(0)} kb/s - no code can make this reliable.`
        : ber > 1e-5
          ? `BER ${ber.toExponential(1)} is above the 10⁻⁵ target. Raise E_b/N₀ or use a more robust modulation.`
          : `${p.mod}: BER ${ber.toExponential(1)}, R_b = ${Rb.toFixed(0)} kb/s < C = ${capacity.toFixed(0)} kb/s.`,
    handoff: `BER ${ber.toExponential(0)}`,
  };

  // -------------------------------------------------------------- 3 IF tank
  const Lt = p.Lt * 1e-6;
  const Ct = p.Ct * 1e-12;
  const f0 = 1 / (2 * Math.PI * Math.sqrt(Lt * Ct)) / 1e6; // MHz
  const Qt = p.Rt * 1e3 * Math.sqrt(Ct / Lt);
  const bw = (f0 * 1e3) / Qt; // kHz
  const offTune = Math.abs(f0 - IF_TARGET_MHZ) / IF_TARGET_MHZ;
  const s3: StageOut = {
    f0, Q: Qt, bw, offTune, need: BT,
    level: offTune > 0.03 ? "err" : bw < BT ? "err" : Qt < 5 ? "warn" : "ok",
    msg:
      offTune > 0.03
        ? `Off-tune: f₀ = ${f0.toFixed(2)} MHz, the IF is ${IF_TARGET_MHZ} MHz (±3%).`
        : bw < BT
          ? `Too selective: bandwidth f₀/Q = ${bw.toFixed(0)} kHz cuts the ${BT.toFixed(0)} kHz signal. Lower Q (smaller R) to widen it.`
          : Qt < 5
            ? `Q = ${Qt.toFixed(1)} is low: the tank passes the signal but barely rejects neighbours.`
            : `f₀ = ${f0.toFixed(2)} MHz, Q = ${Qt.toFixed(1)}, bandwidth ${bw.toFixed(0)} kHz ≥ ${BT.toFixed(0)} kHz needed.`,
    handoff: `f0 ${f0.toFixed(2)} MHz`,
  };

  // -------------------------------------------------------------- 7 matching
  const zl = { re: p.rL, im: p.xL };
  const cdiv = (a: { re: number; im: number }, b: { re: number; im: number }) => {
    const dd = b.re * b.re + b.im * b.im;
    return { re: (a.re * b.re + a.im * b.im) / dd, im: (a.im * b.re - a.re * b.im) / dd };
  };
  const mag = (a: { re: number; im: number }) => Math.hypot(a.re, a.im);
  const gL = cdiv({ re: zl.re - 1, im: zl.im }, { re: zl.re + 1, im: zl.im });
  const rot = -4 * Math.PI * p.d;
  const gd = { re: gL.re * Math.cos(rot) - gL.im * Math.sin(rot), im: gL.re * Math.sin(rot) + gL.im * Math.cos(rot) };
  const yd = cdiv({ re: 1 - gd.re, im: -gd.im }, { re: 1 + gd.re, im: gd.im });
  const t = Math.tan(2 * Math.PI * p.ls);
  const bStub = Math.abs(t) < 1e-9 ? -1e9 : -1 / t; // short-circuited stub: y = −j cot βl
  const ytot = { re: yd.re, im: yd.im + bStub };
  const gin = cdiv({ re: 1 - ytot.re, im: -ytot.im }, { re: 1 + ytot.re, im: ytot.im });
  const gLm = mag(gL);
  const ginm = Math.min(mag(gin), 0.9999);
  const vswrLoad = (1 + gLm) / (1 - gLm);
  const vswr = (1 + ginm) / (1 - ginm);
  const delivered = 1 - ginm * ginm;
  const s7: StageOut = {
    gL, gd, gin, gLm, vswrLoad, yd, bStub, ginm, vswr, delivered,
    level: vswr > 2 ? "err" : vswr > 1.3 ? "warn" : "ok",
    msg:
      vswr > 2
        ? `Mismatch: VSWR ${vswr.toFixed(2)}, only ${(delivered * 100).toFixed(0)}% of the power reaches the antenna. Place the stub where g = 1, then cancel the susceptance.`
        : `VSWR ${vswr.toFixed(2)} (load alone ${vswrLoad.toFixed(2)}): ${(delivered * 100).toFixed(1)}% of the power delivered.`,
    handoff: `VSWR ${vswr.toFixed(2)}`,
  };

  // -------------------------------------------------------------- 8 PLL
  // Phase-detector gain is proportional to signal amplitude ∝ √(power delivered).
  const Kv = p.Kv * Math.sqrt(delivered);
  const wn = Math.sqrt(Kv * p.Ki);
  const zeta = (p.Kp / 2) * Math.sqrt(Kv / p.Ki);
  // Open loop Kv(Kp s + Ki)/s² · e^(−s td): in Bode form K = Kv·Ki, type 2, zero at Ki/Kp.
  const sys = { K: Kv * p.Ki, type: 2, poles: [], zeros: [p.Ki / p.Kp], delay: p.td / 1000 };
  const m = margins(sys, 0.01, 1e4);
  // Step response with the delay as a first-order Padé term (1 − sτ/2)/(1 + sτ/2).
  const tau = p.td / 1000;
  const tEnd = Math.min(Math.max(8 / Math.max(zeta * wn, 0.05), 0.5), 20);
  const resp =
    tau > 0
      ? stepResponseTF(
          [-Kv * p.Kp * (tau / 2), Kv * (p.Kp - (p.Ki * tau) / 2), Kv * p.Ki],
          [tau / 2, 1 - Kv * p.Kp * (tau / 2), Kv * (p.Kp - (p.Ki * tau) / 2), Kv * p.Ki],
          tEnd,
          400,
        )
      : stepResponseTF([Kv * p.Kp, Kv * p.Ki], [1, Kv * p.Kp, Kv * p.Ki], tEnd, 400);
  let peak = 0;
  for (const rr of resp) peak = Math.max(peak, rr.y);
  const unstable = m.pm === null || m.pm <= 0;
  const s8: StageOut = {
    Kv, wn, zeta, pm: m.pm, wgc: m.wgc, mp: Math.max(0, (peak - 1) * 100), resp, sys,
    level: unstable ? "err" : (m.pm ?? 0) < 45 ? "warn" : "ok",
    msg: unstable
      ? `Loss of lock: with ${p.td} ms of loop delay the phase margin is ${m.pm?.toFixed(1)}°. Reduce the delay or the loop gain.`
      : (m.pm ?? 0) < 45
        ? `Ringing: phase margin ${m.pm!.toFixed(1)}° (below 45°), ζ = ${zeta.toFixed(2)}.`
        : `Locked: ωn = ${wn.toFixed(1)} rad/s, ζ = ${zeta.toFixed(2)}, phase margin ${m.pm!.toFixed(1)}°.`,
    handoff: unstable ? "UNLOCKED" : `PM ${m.pm!.toFixed(0)}°`,
  };

  return [s1, s2, s3, s4, s5, s6, s7, s8];
}

// ======================================================================
// Stage metadata: controls, readouts, formulas
// ======================================================================

type O = StageOut & Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const mS = (v: number) => `${(v * 1e3).toFixed(2)} mS`;

export const ECE_STAGES: import("./types").StageMeta<EceParams>[] = [
  {
    subject: "Electronic Devices",
    title: "NMOS front-end transistor",
    brief: "The receiver's first transistor. Doping and oxide thickness set its threshold; the gate bias and W/L set the current and the transconductance gm that every later stage inherits.",
    params: [
      { key: "NA", label: "Substrate doping N_A", unit: "×10¹⁶ cm⁻³", min: 1, max: 100, step: 1, digits: 0 },
      { key: "tox", label: "Oxide thickness t_ox", unit: "nm", min: 2, max: 20, step: 0.5, digits: 1 },
      { key: "VGS", label: "Gate bias V_GS", unit: "V", min: 0, max: 2, step: 0.01, digits: 2 },
      { key: "WL", label: "Aspect ratio W/L", min: 1, max: 100, step: 1, digits: 0 },
      { key: "L", label: "Channel length L", unit: "µm", min: 0.18, max: 2, step: 0.02, digits: 2, hint: "Shorter channels have stronger channel-length modulation (λ ∝ 1/L)." },
    ],
    readouts: (o: O) => [
      { k: "V_th", v: `${o.Vth.toFixed(3)} V` },
      { k: "V_ov", v: `${o.Vov.toFixed(3)} V`, ok: o.Vov > 0.1 },
      { k: "I_D", v: `${(o.ID * 1e3).toFixed(3)} mA` },
      { k: "g_m", v: mS(o.gm), ok: o.gm > 0 },
      { k: "r_o", v: Number.isFinite(o.ro) ? `${(o.ro / 1e3).toFixed(1)} kΩ` : "∞" },
      { k: "C_ox", v: `${(o.Cox * 1e9).toFixed(0)} nF/cm²` },
    ],
    formulas: (o: O, p) => [
      `φ_F = (kT/q)·ln(N_A/n_i) = ${o.phiF.toFixed(3)} V,  γ = √(2qε_si·N_A)/C_ox = ${o.gamma.toFixed(3)} √V`,
      `V_th = φ_ms + 2φ_F + γ√(2φ_F) = ${o.Vth.toFixed(3)} V   (n⁺-poly gate: φ_ms = −0.56 − φ_F)`,
      `I_D = ½·µnC_ox·(W/L)·V_ov² = ½ × ${(o.kn * 1e6).toFixed(0)} µA/V² × ${p.WL} × ${o.Vov.toFixed(3)}² = ${(o.ID * 1e3).toFixed(3)} mA`,
      `g_m = µnC_ox·(W/L)·V_ov = 2I_D/V_ov = ${mS(o.gm)},  r_o = 1/(λI_D) = ${Number.isFinite(o.ro) ? (o.ro / 1e3).toFixed(1) + " kΩ" : "∞"}`,
    ],
    link: "g_m, r_o → amplifier gain",
  },
  {
    subject: "Analog Circuits",
    title: "Common-source amplifier + active low-pass",
    brief: `A 10 mV signal is amplified by the common-source stage, then an inverting active RC filter (R₁ = 10 kΩ) removes out-of-band noise. The Q-point must leave room for the signal to swing.`,
    params: [
      { key: "VDD", label: "Supply V_DD", unit: "V", min: 1.8, max: 5, step: 0.1, digits: 1 },
      { key: "RD", label: "Drain resistor R_D", unit: "kΩ", min: 0.5, max: 20, step: 0.1, digits: 1 },
      { key: "RF", label: "Filter feedback R_F", unit: "kΩ", min: 5, max: 200, step: 1, digits: 0 },
      { key: "CF", label: "Filter capacitor C_F", unit: "pF", min: 10, max: 1000, step: 1, digits: 0 },
    ],
    readouts: (o: O) => [
      { k: "V_DS", v: `${o.VDS.toFixed(2)} V`, ok: o.sat },
      { k: "|A_v|", v: `${Math.abs(o.Av).toFixed(1)} V/V` },
      { k: "Swing room", v: `±${o.swing.toFixed(2)} V`, ok: !o.clipped },
      { k: "Amp out", v: `${o.ampOut.toFixed(3)} V pk`, ok: !o.clipped },
      { k: "f_c", v: `${(o.fc / 1e3).toFixed(1)} kHz` },
      { k: "To ADC", v: `${o.vout.toFixed(3)} V pk` },
    ],
    formulas: (o: O, p) => [
      `V_DS = V_DD − I_D·R_D = ${p.VDD} − ${((o.VDS - p.VDD) / -1).toFixed(2)} = ${o.VDS.toFixed(2)} V  (saturation needs V_DS > V_ov)`,
      `A_v = −g_m(R_D ‖ r_o) = −${o.Rout ? (Math.abs(o.Av) / (o.Rout || 1) * 1e3).toFixed(2) : "0"} mS × ${(o.Rout / 1e3).toFixed(2)} kΩ = ${o.Av.toFixed(1)}`,
      `f_c = 1/(2πR_F·C_F) = ${(o.fc / 1e3).toFixed(1)} kHz,  passband gain R_F/R₁ = ${(p.RF / 10).toFixed(1)}`,
      `Filter gain at f_m: (R_F/R₁)/√(1 + (f_m/f_c)²) = ${o.filterGain.toFixed(2)}`,
    ],
    link: "output amplitude → ADC input",
  },
  {
    subject: "Network Theory",
    title: "Parallel RLC IF tank (10.7 MHz)",
    brief: "The intermediate-frequency tank must sit on 10.7 MHz and be just wide enough for the transmitted signal - too selective and it cuts the signal, too wide and it lets neighbours in.",
    params: [
      { key: "Lt", label: "Inductance L", unit: "µH", min: 0.5, max: 10, step: 0.05, digits: 2 },
      { key: "Ct", label: "Capacitance C", unit: "pF", min: 20, max: 500, step: 1, digits: 0 },
      { key: "Rt", label: "Parallel resistance R", unit: "kΩ", min: 0.1, max: 30, step: 0.1, digits: 1, hint: "Includes the load on the tank. A larger R means a higher Q." },
    ],
    readouts: (o: O, p) => [
      { k: "f₀", v: `${o.f0.toFixed(3)} MHz`, ok: o.offTune <= 0.03 },
      { k: "Q", v: o.Q.toFixed(1) },
      { k: "Bandwidth", v: `${o.bw.toFixed(0)} kHz` },
      { k: "Needs", v: `≥ ${(computeBT(p)).toFixed(0)} kHz`, ok: o.bw >= computeBT(p) },
    ],
    formulas: (o: O, p) => [
      `f₀ = 1/(2π√(LC)) = 1/(2π√(${p.Lt} µH × ${p.Ct} pF)) = ${o.f0.toFixed(3)} MHz`,
      `Q = R√(C/L) = ${p.Rt} kΩ × √(${p.Ct} pF / ${p.Lt} µH) = ${o.Q.toFixed(1)}`,
      `BW = f₀/Q = ${o.bw.toFixed(0)} kHz   (must be ≥ B_T from stage 5)`,
    ],
  },
  {
    subject: "Digital Circuits",
    title: "ADC + capture register timing",
    brief: "The filtered signal is digitised (bipolar range ±V_ref/2) and latched by a register clocked at f_clk. Flip-flop: t_cq = 1.2 ns, contamination delay t_cd = 0.8 ns.",
    params: [
      { key: "N", label: "Resolution N", unit: "bits", min: 4, max: 16, step: 1, digits: 0 },
      { key: "Vref", label: "Full-scale range V_ref", unit: "V p-p", min: 0.2, max: 5, step: 0.1, digits: 1 },
      { key: "fclk", label: "Clock f_clk", unit: "MHz", min: 10, max: 250, step: 1, digits: 0 },
      { key: "tpd", label: "Logic delay t_pd", unit: "ns", min: 0.5, max: 15, step: 0.1, digits: 1 },
      { key: "tsu", label: "Setup time t_su", unit: "ns", min: 0.1, max: 5, step: 0.1, digits: 1 },
      { key: "th", label: "Hold time t_h", unit: "ns", min: 0, max: 4, step: 0.1, digits: 1 },
    ],
    readouts: (o: O) => [
      { k: "SQNR", v: o.adcClipped ? "overload" : `${o.sqnr.toFixed(1)} dB`, ok: !o.adcClipped && o.sqnr >= 40 },
      { k: "Ideal", v: `${o.sqnrIdeal.toFixed(1)} dB` },
      { k: "LSB", v: `${(o.lsb * 1e3).toFixed(2)} mV` },
      { k: "Setup slack", v: `${o.setupSlack.toFixed(2)} ns`, ok: o.setupSlack >= 0 },
      { k: "Hold slack", v: `${o.holdSlack.toFixed(2)} ns`, ok: o.holdSlack >= 0 },
      { k: "f_max", v: `${o.fmaxClk.toFixed(0)} MHz` },
    ],
    formulas: (o: O, p) => [
      `SQNR = 6.02N + 1.76 + 20·log(A/A_FS) = ${o.sqnrIdeal.toFixed(2)} ${o.adcClipped ? "" : `${(o.sqnr - o.sqnrIdeal).toFixed(1)} = ${o.sqnr.toFixed(1)}`} dB`,
      `Setup: T_clk − (t_cq + t_pd + t_su) = ${o.Tclk.toFixed(2)} − ${(1.2 + p.tpd + p.tsu).toFixed(2)} = ${o.setupSlack.toFixed(2)} ns`,
      `Hold: (t_cq + t_cd) − t_h = 2.00 − ${p.th.toFixed(2)} = ${o.holdSlack.toFixed(2)} ns   (the clock period doesn't help hold)`,
    ],
    link: "N bits per sample → bit rate",
  },
  {
    subject: "Signals & Systems",
    title: "Sampling + raised-cosine pulse shaping",
    brief: "The message is sampled at f_s; each sample becomes N bits. The modulator (stage 6) packs them into symbols, and raised-cosine pulses with roll-off α set the occupied bandwidth.",
    params: [
      { key: "fm", label: "Message bandwidth f_m", unit: "kHz", min: 1, max: 60, step: 1, digits: 0 },
      { key: "fs", label: "Sample rate f_s", unit: "kHz", min: 5, max: 200, step: 1, digits: 0 },
      { key: "alpha", label: "Roll-off α", min: 0, max: 1, step: 0.05, digits: 2 },
    ],
    readouts: (o: O) => [
      { k: "Nyquist", v: `${o.nyq} kHz` },
      { k: "Alias", v: o.aliased ? `${o.fApparent.toFixed(1)} kHz` : "none", ok: !o.aliased },
      { k: "R_b", v: `${o.Rb.toFixed(0)} kb/s` },
      { k: "R_s", v: `${o.Rs.toFixed(0)} kBd` },
      { k: "B_T", v: `${o.BT.toFixed(0)} kHz` },
    ],
    formulas: (o: O, p) => [
      `Nyquist: f_s > 2f_m = ${o.nyq} kHz${o.aliased ? `  ✗ → f_m folds to |f_m − k·f_s| = ${o.fApparent.toFixed(1)} kHz` : "  ✓"}`,
      `R_b = f_s × N = ${p.fs} × ${p.N} = ${o.Rb.toFixed(0)} kb/s,  R_s = R_b / log₂M = ${o.Rs.toFixed(0)} kBd`,
      `B_T = R_s(1 + α) = ${o.Rs.toFixed(0)} × ${(1 + p.alpha).toFixed(2)} = ${o.BT.toFixed(0)} kHz (passband)`,
    ],
    link: "B_T → IF tank and channel",
  },
  {
    subject: "Communications",
    title: "Digital link: BER and capacity",
    brief: "Over an AWGN channel of bandwidth B_ch the link must fit the signal, stay below the Shannon limit, and reach a bit error rate of 10⁻⁵ or better.",
    params: [
      {
        key: "mod",
        label: "Modulation",
        options: [
          { value: "BPSK", label: "BPSK" },
          { value: "QPSK", label: "QPSK" },
          { value: "16QAM", label: "16-QAM" },
        ],
      },
      { key: "ebn0", label: "E_b/N₀", unit: "dB", min: 0, max: 20, step: 0.1, digits: 1 },
      { key: "Bch", label: "Channel bandwidth B_ch", unit: "kHz", min: 50, max: 1000, step: 10, digits: 0 },
    ],
    readouts: (o: O) => [
      { k: "BER", v: o.ber.toExponential(1), ok: o.ber <= 1e-5 },
      { k: "Fits channel", v: o.fits ? "yes" : "no", ok: o.fits },
      { k: "SNR", v: `${(10 * Math.log10(o.snr)).toFixed(1)} dB` },
      { k: "Capacity C", v: `${o.capacity.toFixed(0)} kb/s` },
      { k: "R_b/B", v: `${o.specEff.toFixed(2)} b/s/Hz` },
    ],
    formulas: (o: O, p) => [
      p.mod === "16QAM"
        ? `16-QAM (Gray): P_b ≈ ¾·Q(√(0.8·E_b/N₀)) = ${o.ber.toExponential(2)}`
        : `${p.mod} (Gray): P_b = Q(√(2E_b/N₀)) = ${o.ber.toExponential(2)}   - QPSK has the same P_b as BPSK at half the bandwidth`,
      `SNR = (E_b/N₀)·(R_b/B) = ${o.snr.toFixed(1)},  C = B·log₂(1 + SNR) = ${o.capacity.toFixed(0)} kb/s`,
    ],
  },
  {
    subject: "Electromagnetics",
    title: "Single-stub antenna match",
    brief: "The antenna (normalised z_L) doesn't match the 50 Ω line. Place a short-circuited stub d from the load where the admittance's real part is 1, with a length that cancels the susceptance.",
    params: [
      { key: "rL", label: "Load r_L (normalised)", min: 0.2, max: 5, step: 0.05, digits: 2 },
      { key: "xL", label: "Load x_L (normalised)", min: -3, max: 3, step: 0.05, digits: 2 },
      { key: "d", label: "Stub position d", unit: "λ", min: 0, max: 0.5, step: 0.001, digits: 3 },
      { key: "ls", label: "Stub length l", unit: "λ", min: 0.001, max: 0.5, step: 0.001, digits: 3 },
    ],
    readouts: (o: O) => [
      { k: "|Γ_L|", v: o.gLm.toFixed(3) },
      { k: "VSWR (load)", v: o.vswrLoad.toFixed(2) },
      { k: "y(d)", v: `${o.yd.re.toFixed(2)} ${o.yd.im >= 0 ? "+" : "−"} j${Math.abs(o.yd.im).toFixed(2)}`, ok: Math.abs(o.yd.re - 1) < 0.05 },
      { k: "Stub b", v: `${o.bStub < 0 ? "−" : "+"}j${Math.abs(o.bStub).toFixed(2)}` },
      { k: "VSWR", v: o.vswr.toFixed(2), ok: o.vswr <= 1.3 },
      { k: "Delivered", v: `${(o.delivered * 100).toFixed(1)}%` },
    ],
    formulas: (o: O, p) => [
      `Γ_L = (z_L − 1)/(z_L + 1) = ${o.gL.re.toFixed(3)} ${o.gL.im >= 0 ? "+" : "−"} j${Math.abs(o.gL.im).toFixed(3)},  VSWR = (1 + |Γ|)/(1 − |Γ|) = ${o.vswrLoad.toFixed(2)}`,
      `Moving d towards the generator: Γ(d) = Γ_L·e^(−j4πd/λ), y(d) = (1 − Γ)/(1 + Γ) = ${o.yd.re.toFixed(3)} ${o.yd.im >= 0 ? "+" : "−"} j${Math.abs(o.yd.im).toFixed(3)}`,
      `Short-circuited stub: y = −j·cot(2πl/λ) = ${o.bStub < 0 ? "−" : "+"}j${Math.abs(o.bStub).toFixed(3)}  →  power delivered 1 − |Γ_in|² = ${(o.delivered * 100).toFixed(1)}%`,
    ],
    link: "received power → PLL detector gain",
  },
  {
    subject: "Control Systems",
    title: "Type-2 carrier PLL",
    brief: "A PI loop filter locks the VCO to the carrier. The phase detector's gain grows with signal amplitude, so a poor match in stage 7 slows the loop. Delay in the loop erodes phase margin.",
    params: [
      { key: "Kv", label: "Loop gain K_v (full signal)", unit: "s⁻¹", min: 5, max: 200, step: 1, digits: 0 },
      { key: "Kp", label: "Proportional K_p", min: 0.1, max: 10, step: 0.1, digits: 1 },
      { key: "Ki", label: "Integral K_i", unit: "s⁻¹", min: 1, max: 100, step: 1, digits: 0 },
      { key: "td", label: "Loop delay τ_d", unit: "ms", min: 0, max: 40, step: 0.5, digits: 1 },
    ],
    readouts: (o: O) => [
      { k: "K_v (eff.)", v: o.Kv.toFixed(1) },
      { k: "ω_n", v: `${o.wn.toFixed(1)} rad/s` },
      { k: "ζ", v: o.zeta.toFixed(2) },
      { k: "Phase margin", v: o.pm === null ? "-" : `${o.pm.toFixed(1)}°`, ok: (o.pm ?? 0) >= 45 },
      { k: "Overshoot", v: `${o.mp.toFixed(0)}%` },
    ],
    formulas: (o: O, p) => [
      `L(s) = K_v(K_p s + K_i)·e^(−sτ)/s²,  K_v,eff = K_v·√(P_delivered) = ${o.Kv.toFixed(1)}`,
      `Without delay: s² + K_vK_p s + K_vK_i = 0 → ω_n = √(K_vK_i) = ${o.wn.toFixed(1)} rad/s, ζ = (K_p/2)√(K_v/K_i) = ${o.zeta.toFixed(2)}`,
      `Delay adds −ωτ of phase: PM = ${o.pm === null ? "-" : o.pm.toFixed(1)}° at ω_gc = ${o.wgc ? o.wgc.toFixed(1) : "-"} rad/s (τ = ${p.td} ms)`,
    ],
  },
];

function computeBT(p: EceParams) {
  const b = p.mod === "BPSK" ? 1 : p.mod === "QPSK" ? 2 : 4;
  return ((p.fs * p.N) / b) * (1 + p.alpha);
}

// ======================================================================
// Fault Lab: each fault breaks one stage; the symptom is what you'd see
// ======================================================================

export const ECE_FAULTS: FaultScenario<EceParams>[] = [
  { id: "ece-f1", stage: 0, title: "Dead front-end", symptom: "No signal anywhere in the chain - the ADC reads a flat line.", set: { VGS: 0.35 }, hint: "Compare the gate bias with the threshold voltage in stage 1." },
  { id: "ece-f2", stage: 1, title: "Squashed waveform", symptom: "After a board revision the amplifier output is crushed and the gain has collapsed.", set: { RD: 12, VDD: 2.2 }, hint: "Check V_DS against V_ov: is the transistor still in saturation?" },
  { id: "ece-f3", stage: 2, title: "Muffled IF", symptom: "The IF tank is perfectly tuned, but the decoded data is full of errors at the band edges.", set: { Rt: 15 }, hint: "Compare the tank bandwidth f₀/Q with B_T from stage 5." },
  { id: "ece-f4", stage: 3, title: "Random bit flips", symptom: "A faster clock was fitted; now captured samples are occasionally garbage.", set: { fclk: 150, tpd: 6 }, hint: "Work out the setup slack: T_clk − (t_cq + t_pd + t_su)." },
  { id: "ece-f5", stage: 4, title: "Phantom tone", symptom: "A 15 kHz tone appears that was never in the message.", set: { fs: 35 }, hint: "Compare f_s with 2f_m." },
  { id: "ece-f6", stage: 5, title: "Link won't fit", symptom: "The radio was switched to a 'more robust' modulation and now the signal spills outside its channel.", set: { mod: "BPSK" }, hint: "BPSK carries one bit per symbol. What does that do to R_s and B_T?" },
  { id: "ece-f7", stage: 6, title: "Hot feed line", symptom: "The antenna feed runs warm and the PLL has become sluggish.", set: { d: 0.02, ls: 0.03 }, hint: "Find where Re{y(d)} = 1 on the Smith chart, then cancel Im{y}." },
  { id: "ece-f8", stage: 7, title: "Loses lock", symptom: "After moving the loop filter into software, the receiver keeps losing carrier lock.", set: { td: 30 }, hint: "Software adds delay. Delay adds −ωτ of phase at crossover." },
];

// ======================================================================
// Design challenges (each a goal to reach - not a preset answer)
// ======================================================================

export const ECE_CHALLENGES: DesignChallenge<EceParams>[] = [
  {
    id: "ece-c1", stage: 0, title: "High-gm front-end", brief: "A low-noise front-end needs more transconductance without raising the bias above 0.8 V.",
    start: { VGS: 0.6, WL: 20 }, goal: "g_m ≥ 3 mS with V_GS ≤ 0.8 V, rest of chain passing",
    check: (o, p) => (o[0].gm as number) >= 3e-3 && p.VGS <= 0.8 && o.every((s) => s.level === "ok"),
  },
  {
    id: "ece-c2", stage: 1, title: "Maximum symmetric swing", brief: "Place the Q-point so the drain can swing equally up and down.",
    start: { RD: 3 }, goal: "Swing room ≥ 1.2 V each way",
    check: (o) => (o[1].swing as number) >= 1.2,
  },
  {
    id: "ece-c3", stage: 2, title: "Retune for 6.5 MHz", brief: "A TV sound receiver uses a 6.5 MHz IF. Retarget the tank (the check uses f₀ and Q alone).",
    start: {}, goal: "f₀ = 6.5 MHz ± 1% with Q between 20 and 60",
    check: (o) => Math.abs((o[2].f0 as number) - 6.5) / 6.5 <= 0.01 && (o[2].Q as number) >= 20 && (o[2].Q as number) <= 60,
  },
  {
    id: "ece-c4", stage: 3, title: "200 MHz capture", brief: "Double the clock without timing violations.",
    start: { fclk: 200 }, goal: "f_clk = 200 MHz with positive setup and hold slack",
    check: (o, p) => p.fclk >= 200 && (o[3].setupSlack as number) >= 0 && (o[3].holdSlack as number) >= 0,
  },
  {
    id: "ece-c5", stage: 4, title: "Tightest spectrum", brief: "Squeeze the signal into the narrowest bandwidth that still passes every stage.",
    start: {}, goal: "B_T ≤ 160 kHz with every stage passing",
    check: (o) => (o[4].BT as number) <= 160 && o.every((s) => s.level === "ok"),
  },
  {
    id: "ece-c6", stage: 5, title: "16-QAM at 10⁻⁵", brief: "Switch to 16-QAM and find the lowest E_b/N₀ that still meets the BER target.",
    start: { mod: "16QAM", ebn0: 10 }, goal: "16-QAM, BER ≤ 10⁻⁵, E_b/N₀ ≤ 13.5 dB",
    check: (o, p) => p.mod === "16QAM" && (o[5].ber as number) <= 1e-5 && p.ebn0 <= 13.5,
  },
  {
    id: "ece-c7", stage: 6, title: "Match a new antenna", brief: "The antenna was replaced: z_L = 0.5 + j0.5. Find a stub position and length that match it.",
    start: { rL: 0.5, xL: 0.5, d: 0.05, ls: 0.05 }, goal: "VSWR ≤ 1.1 with z_L = 0.5 + j0.5",
    check: (o, p) => p.rL === 0.5 && p.xL === 0.5 && (o[6].vswr as number) <= 1.1,
  },
  {
    id: "ece-c8", stage: 7, title: "Survive 10 ms of delay", brief: "The loop filter must run in software with 10 ms of delay. Retune it.",
    start: { td: 10 }, goal: "τ_d ≥ 10 ms with phase margin ≥ 50°",
    check: (o, p) => p.td >= 10 && ((o[7].pm as number | null) ?? 0) >= 50,
  },
];

// ======================================================================
// Randomised practice (labelled "Practice" - never presented as a PYQ)
// ======================================================================

export const ECE_PRACTICE: PracticeGen[] = [
  (r) => {
    const k = pick(r, [100, 200, 400]), WL = randStep(r, 10, 50, 5), Vt = 0.5, VGS = randStep(r, 0.8, 1.5, 0.1);
    const Vov = VGS - Vt, ID = 0.5 * k * WL * Vov * Vov / 1000, gm = (k * WL * Vov) / 1000;
    return {
      stage: 0, title: "Saturation current and gm",
      prompt: `An NMOS transistor in saturation has µnC_ox = ${k} µA/V², W/L = ${WL}, V_th = ${Vt} V and V_GS = ${VGS} V (λ = 0). Find I_D (mA) and g_m (mS).`,
      fields: [{ label: "I_D", unit: "mA", answer: ID }, { label: "g_m", unit: "mS", answer: gm }],
      steps: [`V_ov = ${VGS} − ${Vt} = ${fx(Vov)} V`, `I_D = ½ × ${k} µA/V² × ${WL} × ${fx(Vov)}² = ${fx(ID, 3)} mA`, `g_m = µnC_ox(W/L)V_ov = 2I_D/V_ov = ${fx(gm, 3)} mS`],
    };
  },
  (r) => {
    const gm = randStep(r, 2, 10, 1), RD = randStep(r, 2, 10, 1), ro = pick(r, [20, 40, 50]);
    const Rout = (RD * ro) / (RD + ro), Av = gm * Rout;
    return {
      stage: 1, title: "Common-source gain",
      prompt: `A common-source amplifier has g_m = ${gm} mS, R_D = ${RD} kΩ and r_o = ${ro} kΩ. Find the magnitude of the small-signal voltage gain.`,
      fields: [{ label: "|A_v|", unit: "V/V", answer: Av }],
      steps: [`R_D ‖ r_o = ${RD}×${ro}/(${RD}+${ro}) = ${fx(Rout, 3)} kΩ`, `|A_v| = g_m(R_D ‖ r_o) = ${gm} × ${fx(Rout, 3)} = ${fx(Av)}`],
    };
  },
  (r) => {
    const L = randStep(r, 1, 10, 1), C = randStep(r, 50, 400, 50), R = randStep(r, 1, 20, 1);
    const f0 = 1 / (2 * Math.PI * Math.sqrt(L * 1e-6 * C * 1e-12)) / 1e6, Q = R * 1e3 * Math.sqrt((C * 1e-12) / (L * 1e-6));
    return {
      stage: 2, title: "Tank resonance and Q",
      prompt: `A parallel RLC tank has L = ${L} µH, C = ${C} pF and R = ${R} kΩ. Find the resonant frequency (MHz) and the bandwidth (kHz).`,
      fields: [{ label: "f₀", unit: "MHz", answer: f0 }, { label: "BW", unit: "kHz", answer: (f0 * 1e3) / Q }],
      steps: [`f₀ = 1/(2π√(LC)) = ${fx(f0, 3)} MHz`, `Q = R√(C/L) = ${fx(Q, 2)} (parallel RLC: larger R, higher Q)`, `BW = f₀/Q = ${fx((f0 * 1e3) / Q, 1)} kHz`],
    };
  },
  (r) => {
    const N = randStep(r, 6, 14, 1), tpd = randStep(r, 2, 9, 0.5), tsu = pick(r, [0.5, 1, 1.5, 2]), tcq = pick(r, [0.5, 1, 1.5]);
    return {
      stage: 3, title: "SQNR and maximum clock",
      prompt: `An ${N}-bit ADC is driven by a full-scale sine. Its output is latched by flip-flops with t_cq = ${tcq} ns and t_su = ${tsu} ns through logic with t_pd = ${tpd} ns. Find the SQNR (dB) and the maximum clock frequency (MHz).`,
      fields: [{ label: "SQNR", unit: "dB", answer: 6.02 * N + 1.76 }, { label: "f_max", unit: "MHz", answer: 1000 / (tcq + tpd + tsu) }],
      steps: [`SQNR = 6.02 × ${N} + 1.76 = ${fx(6.02 * N + 1.76)} dB`, `T_min = t_cq + t_pd + t_su = ${fx(tcq + tpd + tsu)} ns → f_max = ${fx(1000 / (tcq + tpd + tsu), 1)} MHz`],
    };
  },
  (r) => {
    const fm = randStep(r, 20, 45, 5), fs = pick(r, [50, 60, 64, 70]);
    const rr = ((fm % fs) + fs) % fs, fa = Math.min(rr, fs - rr);
    const Rb = randStep(r, 2, 8, 2), M = pick(r, [4, 16]), a = pick(r, [0.25, 0.5]);
    const Rs = Rb / Math.log2(M);
    return {
      stage: 4, title: "Aliasing and raised-cosine bandwidth",
      prompt: `(a) A ${fm} kHz tone is sampled at ${fs} kHz. At what frequency does it appear after ideal reconstruction (kHz)? (b) ${Rb} Mb/s is sent with ${M}-ary modulation and raised-cosine pulses of roll-off ${a}. Find the passband bandwidth (MHz).`,
      fields: [{ label: "Apparent f", unit: "kHz", answer: fa }, { label: "B_T", unit: "MHz", answer: Rs * (1 + a) }],
      steps: [
        fs > 2 * fm ? `f_s > 2f_m, so no aliasing: ${fm} kHz` : `f_s < 2f_m: the tone folds to |f_m − k·f_s| below f_s/2 = ${fx(fa, 1)} kHz`,
        `R_s = ${Rb}/log₂${M} = ${fx(Rs)} MBd → B_T = R_s(1 + α) = ${fx(Rs * (1 + a), 3)} MHz`,
      ],
    };
  },
  (r) => {
    const B = randStep(r, 10, 100, 10), snrDb = pick(r, [10, 15, 20, 30]);
    const C = B * Math.log2(1 + 10 ** (snrDb / 10));
    return {
      stage: 5, title: "Shannon capacity",
      prompt: `An AWGN channel has bandwidth ${B} kHz and SNR ${snrDb} dB. Find the channel capacity (kb/s).`,
      fields: [{ label: "C", unit: "kb/s", answer: C }],
      steps: [`SNR = 10^(${snrDb}/10) = ${fx(10 ** (snrDb / 10), 1)}`, `C = B·log₂(1 + SNR) = ${B} × ${fx(Math.log2(1 + 10 ** (snrDb / 10)), 3)} = ${fx(C, 1)} kb/s`],
    };
  },
  (r) => {
    const Z0 = pick(r, [50, 75]), RL = randStep(r, 100, 300, 25);
    const g = (RL - Z0) / (RL + Z0), v = (1 + g) / (1 - g);
    return {
      stage: 6, title: "VSWR and power delivered",
      prompt: `A ${Z0} Ω lossless line feeds a ${RL} Ω resistive load. Find the VSWR and the percentage of incident power delivered to the load.`,
      fields: [{ label: "VSWR", unit: "", answer: v }, { label: "Delivered", unit: "%", answer: (1 - g * g) * 100 }],
      steps: [`Γ = (${RL} − ${Z0})/(${RL} + ${Z0}) = ${fx(g, 3)}`, `VSWR = (1 + |Γ|)/(1 − |Γ|) = ${fx(v)} (= R_L/Z₀ for a resistive load above Z₀)`, `Delivered = 1 − |Γ|² = ${fx((1 - g * g) * 100, 1)}%`],
    };
  },
  (r) => {
    const Kv = pick(r, [20, 40, 50, 80]), Ki = randStep(r, 10, 40, 5), Kp = randStep(r, 0.5, 3, 0.5);
    return {
      stage: 7, title: "PLL natural frequency and damping",
      prompt: `A type-2 PLL has characteristic equation s² + K_vK_p·s + K_vK_i = 0 with K_v = ${Kv}, K_p = ${Kp}, K_i = ${Ki}. Find ω_n (rad/s) and ζ.`,
      fields: [{ label: "ω_n", unit: "rad/s", answer: Math.sqrt(Kv * Ki) }, { label: "ζ", unit: "", answer: (Kp / 2) * Math.sqrt(Kv / Ki) }],
      steps: [`ω_n² = K_vK_i = ${Kv * Ki} → ω_n = ${fx(Math.sqrt(Kv * Ki))} rad/s`, `2ζω_n = K_vK_p → ζ = K_vK_p/(2ω_n) = ${fx((Kp / 2) * Math.sqrt(Kv / Ki), 3)}`],
    };
  },
];
