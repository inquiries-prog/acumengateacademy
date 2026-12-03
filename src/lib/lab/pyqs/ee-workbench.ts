import type { StagePyq } from "./ece-workbench";
import { BODE_NYQUIST_PYQS } from "./bode-nyquist";

/**
 * EE Workbench PYQs, GATE EE 2022-2026 (official papers and keys). Each was
 * re-solved and checked against the official key; questions that need a
 * figure to be solvable are left out.
 */
const ee25q65 = BODE_NYQUIST_PYQS.find((q) => q.id === "ee-2025-q65");

export const EE_WORKBENCH_PYQS: StagePyq[] = [
  // ----------------------------------------------------------- 1 magnetics
  {
    stage: 0,
    id: "ee-2023-q53",
    source: "GATE 2023 · EE · Q.53",
    year: 2023,
    type: "NAT",
    marks: 2,
    question:
      "When the winding c-d of a single-phase, 50 Hz, two winding transformer is supplied from an AC current source of frequency 50 Hz, the rated voltage of 200 V (rms), 50 Hz is obtained at the open-circuited terminals a-b. The cross sectional area of the core is 5000 mm² and the average core length traversed by the mutual flux is 500 mm. The maximum allowable flux density in the core is Bmax = 1 Wb/m² and the relative permeability of the core material is 5000. The leakage impedance of the winding a-b and winding c-d at 50 Hz are (5 + j100π×0.16) Ω and (11.25 + j100π×0.36) Ω, respectively. Considering the magnetizing characteristics to be linear and neglecting core loss, the self-inductance of the winding a-b in millihenry is ___________ (Round off to 1 decimal place).",
    answer: { min: 2150, max: 2250, unit: "mH" },
    solution: [
      "At rated voltage the core runs at Bmax: Φm = Bmax·A = 1 × 5000 × 10⁻⁶ = 5 × 10⁻³ Wb.",
      "Winding a-b is open, so its terminal voltage is the induced EMF: 200 = 4.44 × 50 × N × 5 × 10⁻³ → N ≈ 180.",
      "Reluctance ℛ = l/(µ₀µrA) = 0.5 / (4π × 10⁻⁷ × 5000 × 5 × 10⁻³) = 1.59 × 10⁴ A-t/Wb.",
      "Magnetizing inductance seen from a-b: Lm = N²/ℛ = 180² / 1.59 × 10⁴ ≈ 2.04 H.",
      "Self-inductance = magnetizing + leakage = 2.04 H + 0.16 H ≈ 2.20 H = 2200 mH.",
    ],
  },
  {
    stage: 0,
    id: "ee-2026-q31",
    source: "GATE 2026 · EE · Q.31",
    year: 2026,
    type: "MSQ",
    marks: 1,
    question:
      "A 220V/12V single-phase transformer is designed for use in India and rated 100 VA at 50 Hz. Later, this unit is shipped to the USA where it is used as a 110V/6V transformer at 60 Hz. Which of the following statements is/are correct?",
    options: [
      { key: "A", text: "No-load current drawn would be smaller for operation in the USA compared to that in India" },
      { key: "B", text: "For the same load current, the losses would be higher in the USA compared to that in India" },
      { key: "C", text: "The peak magnetic flux density in the core would be higher while operating in the USA compared to that in India" },
      { key: "D", text: "The eddy current losses in the core would be approximately 44% higher while operating in the USA compared to that in India" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Peak flux Φ ∝ V/f: India 220/50 = 4.4, USA 110/60 = 1.83. The flux density falls to 42% (C false).",
      "Lower flux needs less magnetizing current, so the no-load current is smaller (A true).",
      "Eddy loss ∝ B²f² ∝ V²: it falls to (110/220)² = 25% (D false).",
      "Copper loss is the same for the same current and core loss falls, so total losses are lower (B false).",
      "Answer: A only.",
    ],
  },

  // ----------------------------------------------------------- 2 transformer + generator
  {
    stage: 1,
    id: "ee-2026-q17",
    source: "GATE 2026 · EE · Q.17",
    year: 2026,
    type: "MCQ",
    marks: 1,
    question:
      "A 15 kVA, 1100 V/220 V, single-phase two-winding transformer is configured as a 1.32 kV/1.1 kV autotransformer. What will be the rating of the autotransformer?",
    options: [
      { key: "A", text: "60 kVA" },
      { key: "B", text: "75 kVA" },
      { key: "C", text: "90 kVA" },
      { key: "D", text: "100 kVA" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "The 220 V winding becomes the series winding (1100 + 220 = 1320 V). It can carry its rated current 15000/220 = 68.2 A.",
      "That current flows on the 1.32 kV side: rating = 1320 × 68.2 = 90 kVA.",
      "Answer: (C). Only 15 kVA is transformed; the other 75 kVA is conducted straight through.",
    ],
  },
  {
    stage: 1,
    id: "ee-2024-q40",
    source: "GATE 2024 · EE · Q.40",
    year: 2024,
    type: "MCQ",
    marks: 2,
    question:
      "A 3-phase, 11 kV, 10 MVA synchronous generator is connected to an inductive load of power factor (√3/2) via a lossless line with a per-phase inductive reactance of 5 Ω. The per-phase synchronous reactance of the generator is 30 Ω with negligible armature resistance. If the generator is producing the rated current at the rated voltage, then the power factor at the terminal of the generator is",
    options: [
      { key: "A", text: "0.63 lagging." },
      { key: "B", text: "0.87 lagging." },
      { key: "C", text: "0.63 leading." },
      { key: "D", text: "0.87 leading." },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Rated current I = 10 × 10⁶ / (√3 × 11 × 10³) = 524.9 A; rated phase voltage Vt = 6351 V.",
      "Take the load voltage as reference: I = 524.9∠−30°. The line drop jX·I = 5 × 524.9∠60° = 1312 + j2273 V.",
      "Vt = (V_load + 1312) + j2273 with |Vt| = 6351 → V_load + 1312 = √(6351² − 2273²) = 5931 V.",
      "Vt leads the load voltage by tan⁻¹(2273/5931) = 21.0°, so the angle between Vt and I is 30° + 21° = 51°.",
      "pf = cos 51° = 0.63 lagging. Answer: (A). (The 30 Ω synchronous reactance isn't needed - the terminal voltage is given.)",
    ],
  },
  {
    stage: 1,
    id: "ee-2026-q20",
    source: "GATE 2026 · EE · Q.20",
    year: 2026,
    type: "MCQ",
    marks: 1,
    question:
      "A certain application requires power at a frequency of 16.67 Hz, while the available grid frequency is 50 Hz. A 3-phase synchronous motor connected to the 50 Hz, 3-phase grid, driving a synchronous generator, is used for this application. Which one of the following combinations is a suitable choice for the number of poles in the motor and generator, respectively?",
    options: [
      { key: "A", text: "2, 6" },
      { key: "B", text: "6, 2" },
      { key: "C", text: "4, 6" },
      { key: "D", text: "6, 4" },
    ],
    answer: { letters: ["B"] },
    solution: [
      "Shared shaft speed N = 120 × 50 / Pm.",
      "Generator frequency f = Pg·N/120 = 50·Pg/Pm = 16.67 → Pg/Pm = 1/3.",
      "Pm = 6, Pg = 2. Answer: (B).",
    ],
  },
  {
    stage: 1,
    id: "ee-2023-q47",
    source: "GATE 2023 · EE · Q.47",
    year: 2023,
    type: "NAT",
    marks: 2,
    question:
      "A three-phase synchronous motor with synchronous impedance of 0.1 + j0.3 per unit per phase has a static stability limit of 2.5 per unit. The corresponding excitation voltage in per unit is ___________ (Round off to 2 decimal places).",
    answer: { min: 1.58, max: 1.59, unit: "pu" },
    solution: [
      "With resistance, the maximum mechanical power developed is Pmax = E·V/|Zs| − E²·R/|Zs|² (V = 1 pu).",
      "|Zs| = √(0.1² + 0.3²) = 0.3162, |Zs|² = 0.1.",
      "2.5 = E/0.3162 − E² × 0.1/0.1 → E² − 3.162E + 2.5 = 0.",
      "The discriminant is 10 − 10 = 0, so E = 3.162/2 = 1.58 pu.",
    ],
  },

  // ----------------------------------------------------------- 3 power systems
  {
    stage: 2,
    id: "ee-2022-q15",
    source: "GATE 2022 · EE · Q.15",
    year: 2022,
    type: "MCQ",
    marks: 1,
    question:
      "The valid positive, negative and zero sequence impedances (in p.u.), respectively, for a 220 kV, fully transposed three-phase transmission line, from the given choices are",
    options: [
      { key: "A", text: "1.1, 0.15 and 0.08" },
      { key: "B", text: "0.15, 0.15 and 0.35" },
      { key: "C", text: "0.2, 0.2 and 0.2" },
      { key: "D", text: "0.1, 0.3 and 0.1" },
    ],
    answer: { letters: ["B"] },
    solution: [
      "A transposed line is a static, symmetric element: Z₁ = Z₂ (rules out A and D).",
      "Zero-sequence current returns through earth and ground wires, so Z₀ is much larger than Z₁ - typically 2-3.5 times (rules out C).",
      "Answer: (B) 0.15, 0.15, 0.35.",
    ],
  },
  {
    stage: 2,
    id: "ee-2022-q57",
    source: "GATE 2022 · EE · Q.57",
    year: 2022,
    type: "NAT",
    marks: 2,
    question:
      "A 20 MVA, 11.2 kV, 4-pole, 50 Hz alternator has an inertia constant of 15 MJ/MVA. If the input and output powers of the alternator are 15 MW and 10 MW, respectively, the angular acceleration in mechanical degree/s² is __________. (round off to nearest integer)",
    answer: { min: 74, max: 76, unit: "mech °/s²" },
    solution: [
      "Stored energy GH = 20 × 15 = 300 MJ. Accelerating power Pa = 15 − 10 = 5 MW.",
      "Swing equation: (GH/180f)·d²δ/dt² = Pa → d²δ/dt² = 5 × 180 × 50 / 300 = 150 electrical °/s².",
      "4 poles = 2 pole pairs: mechanical = 150/2 = 75 °/s².",
    ],
  },
  {
    stage: 2,
    id: "ee-2026-q19",
    source: "GATE 2026 · EE · Q.19",
    year: 2026,
    type: "MCQ",
    marks: 1,
    question:
      "A set of three-phase voltage phasors V̄A, V̄B and V̄C at a bus (Case-1) has a non-zero zero sequence component. Due to a disturbance, all three phasors change in phase by the same small angle Δθ while their magnitudes remain the same (Case-2). Which one of the following statements is correct about the zero sequence components?",
    options: [
      { key: "A", text: "The zero sequence components in Case-1 and Case-2 have the same phase angle and magnitude" },
      { key: "B", text: "The magnitude of the zero sequence component in Case-1 is greater than that in Case-2" },
      { key: "C", text: "The magnitude of the zero sequence component in Case-2 is greater than that in Case-1" },
      { key: "D", text: "The zero sequence components in Case-1 and Case-2 have the same magnitude but different phase angles" },
    ],
    answer: { letters: ["D"] },
    solution: [
      "V₀ = (V̄A + V̄B + V̄C)/3.",
      "Rotating every phasor by Δθ multiplies each by e^(jΔθ), so V₀ becomes V₀·e^(jΔθ).",
      "Same magnitude, phase shifted by Δθ. Answer: (D).",
    ],
  },

  // ----------------------------------------------------------- 4 circuits
  {
    stage: 3,
    id: "ee-2022-q21",
    source: "GATE 2022 · EE · Q.21",
    year: 2022,
    type: "MCQ",
    marks: 1,
    question:
      "A three-phase star-connected unbalanced load is connected to a balanced three-phase supply of 100√3 V with phase sequence ABC. The star connected load has ZA = 10 Ω and ZB = 20∠60° Ω. The value of ZC in Ω, for which the voltage difference between the supply neutral n and the load neutral n′ is zero, is",
    options: [
      { key: "A", text: "20∠−30°" },
      { key: "B", text: "20∠30°" },
      { key: "C", text: "20∠−60°" },
      { key: "D", text: "20∠60°" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "Millman: V_n′n = (VA/ZA + VB/ZB + VC/ZC)/(1/ZA + 1/ZB + 1/ZC). It is zero when VA/ZA + VB/ZB + VC/ZC = 0.",
      "Phase voltage = 100 V: VA = 100∠0°, VB = 100∠−120°, VC = 100∠120°.",
      "VA/ZA = 10∠0°, VB/ZB = 5∠−180° = −5. So VC/ZC = −5 = 5∠180°.",
      "ZC = 100∠120° / 5∠180° = 20∠−60° Ω. Answer: (C).",
    ],
  },

  // ----------------------------------------------------------- 5 power electronics
  {
    stage: 4,
    id: "ee-2022-q32",
    source: "GATE 2022 · EE · Q.32",
    year: 2022,
    type: "NAT",
    marks: 1,
    question:
      "A single-phase full-bridge diode rectifier feeds a resistive load of 50 Ω from a 200 V, 50 Hz single phase AC supply. If the diodes are ideal, then the active power, in watts, drawn by the load is _____________. (round off to nearest integer).",
    answer: { min: 795, max: 805, unit: "W" },
    solution: [
      "The bridge puts |v(t)| across the load. Its rms value equals the supply rms, 200 V.",
      "P = V²rms/R = 200²/50 = 800 W.",
      "Trap: using the average Vdc = 0.9 × 200 = 180 V gives 648 W - power needs the rms value.",
    ],
  },
  {
    stage: 4,
    id: "ee-2024-q63",
    source: "GATE 2024 · EE · Q.63",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "A single-phase full bridge voltage source inverter (VSI) feeds a purely inductive load. The inverter output voltage is a square wave in 180° conduction mode. The fundamental frequency of the output voltage is 50 Hz. If the DC input voltage of the inverter is 100 V and the value of the load inductance is 20 mH, the peak-to-peak load current in amperes is _________ (rounded off to the nearest integer).",
    answer: { min: 50, max: 50, unit: "A" },
    solution: [
      "The load sees +100 V for half a cycle (10 ms), then −100 V.",
      "With a pure inductor the current ramps linearly: di/dt = V/L = 100/0.02 = 5000 A/s.",
      "Peak-to-peak = 5000 × 0.01 = 50 A (a triangle centred on zero).",
    ],
  },
  {
    stage: 4,
    id: "ee-2026-q48",
    source: "GATE 2026 · EE · Q.48",
    year: 2026,
    type: "MCQ",
    marks: 2,
    question:
      "Consider a boost converter with ideal semiconductor devices. In steady state, the inductor current rises linearly from 0 A to 6 A in the first 10 µs and then falls linearly from 6 A to 0 A in the next 10 µs of every switching cycle. The load resistance R is 10 Ω and the capacitance C is 500 µF. Neglect the ripple in the output voltage. What is the input voltage Vdc?",
    options: [
      { key: "A", text: "10.0 V" },
      { key: "B", text: "15.0 V" },
      { key: "C", text: "7.5 V" },
      { key: "D", text: "12.5 V" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "Equal rise and fall times: D = 0.5 at the CCM/DCM boundary, so Vo = Vdc/(1 − D) = 2Vdc.",
      "The input current is the average inductor current: (0 + 6)/2 = 3 A.",
      "Power balance: Vdc × 3 = Vo²/R = (2Vdc)²/10 → 3 = 0.4Vdc → Vdc = 7.5 V.",
      "Answer: (C).",
    ],
  },
  {
    stage: 4,
    id: "ee-2025-q46",
    source: "GATE 2025 · EE · Q.46",
    year: 2025,
    type: "MCQ",
    marks: 2,
    question:
      "The 3-phase modulating waveforms used in sinusoidal PWM in a Voltage Source Inverter (VSI) are va(t) = 0.8 sin(ωt) V, vb(t) = 0.8 sin(ωt − 2π/3) V and vc(t) = 0.8 sin(ωt + 2π/3) V, where ω = 2π × 40 rad/s is the fundamental frequency. The modulating waveforms are compared with a 10 kHz triangular carrier whose magnitude varies between +1 and −1. The VSI has a DC link voltage of 600 V and feeds a star connected motor. The per phase fundamental RMS motor voltage, in volts, is closest to",
    options: [
      { key: "A", text: "169.71" },
      { key: "B", text: "300.00" },
      { key: "C", text: "424.26" },
      { key: "D", text: "212.13" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Modulation index ma = 0.8/1 = 0.8 (linear region).",
      "Peak fundamental phase voltage = ma·Vdc/2 = 0.8 × 300 = 240 V.",
      "RMS = 240/√2 = 169.71 V. Answer: (A).",
    ],
  },

  // ----------------------------------------------------------- 6 machines
  {
    stage: 5,
    id: "ee-2022-q35",
    source: "GATE 2022 · EE · Q.35",
    year: 2022,
    type: "NAT",
    marks: 1,
    question:
      "The frequencies of the stator and rotor currents flowing in a three-phase 8-pole induction motor are 40 Hz and 1 Hz, respectively. The motor speed, in rpm, is _________________. (round off to nearest integer)",
    answer: { min: 580, max: 590, unit: "rpm" },
    solution: [
      "Rotor frequency = s·f → s = 1/40 = 0.025.",
      "Ns = 120 × 40/8 = 600 rpm.",
      "N = (1 − s)Ns = 0.975 × 600 = 585 rpm.",
    ],
  },
  {
    stage: 5,
    id: "ee-2024-q17",
    source: "GATE 2024 · EE · Q.17",
    year: 2024,
    type: "MCQ",
    marks: 1,
    question:
      "A three phase, 50 Hz, 6 pole induction motor runs at 960 rpm. The stator copper loss, core loss, and the rotational loss of the motor can be neglected. The percentage efficiency of the motor is",
    options: [
      { key: "A", text: "92" },
      { key: "B", text: "94" },
      { key: "C", text: "96" },
      { key: "D", text: "98" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "Ns = 1000 rpm, s = 0.04.",
      "With only rotor copper loss left, air-gap power splits as Pcu2 = s·Pag and Pmech = (1 − s)Pag.",
      "η = 1 − s = 96%. Answer: (C).",
    ],
  },
  {
    stage: 5,
    id: "ee-2023-q48",
    source: "GATE 2023 · EE · Q.48",
    year: 2023,
    type: "NAT",
    marks: 2,
    question:
      "A three phase 415 V, 50 Hz, 6-pole, 960 RPM, 4 HP squirrel cage induction motor drives a constant torque load at rated speed operating from rated supply and delivering rated output. If the supply voltage and frequency are reduced by 20%, the resultant speed of the motor in RPM (neglecting the stator leakage impedance and rotational losses) is __________ (Round off to the nearest integer).",
    answer: { min: 760, max: 760, unit: "rpm" },
    solution: [
      "Equal reduction in V and f keeps V/f, and so the air-gap flux, constant.",
      "At constant flux the torque depends only on the slip speed (Ns − N). Constant load torque → constant slip speed = 1000 − 960 = 40 rpm.",
      "New Ns = 0.8 × 1000 = 800 rpm → N = 800 − 40 = 760 rpm.",
    ],
  },
  {
    stage: 5,
    id: "ee-2025-q45",
    source: "GATE 2025 · EE · Q.45",
    year: 2025,
    type: "MCQ",
    marks: 2,
    question:
      "A 3-phase, 400 V, 4 pole, 50 Hz star connected induction motor has the following parameters referred to the stator: R′r = 1 Ω, Xs = X′r = 2 Ω. Stator resistance, magnetizing reactance and core loss of the motor are neglected. The motor is run with constant V/f control from a drive. For maximum starting torque, the voltage and frequency output, respectively, from the drive, is closest to",
    options: [
      { key: "A", text: "400 V and 50 Hz" },
      { key: "B", text: "200 V and 25 Hz" },
      { key: "C", text: "100 V and 12.5 Hz" },
      { key: "D", text: "300 V and 37.5 Hz" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "Maximum torque occurs at s_max = R′r/(Xs + X′r). Reactances scale with frequency: X_total = 4 × (f/50) Ω.",
      "Starting torque is maximum when s_max = 1: 1 = 1/(4f/50) → f = 12.5 Hz.",
      "Constant V/f: V = 400 × 12.5/50 = 100 V. Answer: (C).",
    ],
  },
  {
    stage: 5,
    id: "ee-2026-q59",
    source: "GATE 2026 · EE · Q.59",
    year: 2026,
    type: "NAT",
    marks: 2,
    question:
      "A balanced three-phase supply is given to a 30 kW, 4-pole, 400 V, 50 Hz, wound rotor induction motor with Y-connected stator and rotor windings. The motor is driving a constant torque load. With shorted sliprings, the machine runs at 1476 rpm. When an external non-inductive resistance of 0.27 Ω per phase is connected in series in the rotor circuit, the steady-state speed drops to 1404 rpm. Neglecting rotational losses, the actual per phase rotor winding resistance is ____ Ω (Round off to two decimal places)",
    answer: { min: 0.09, max: 0.09, unit: "Ω" },
    solution: [
      "s₁ = (1500 − 1476)/1500 = 0.016, s₂ = (1500 − 1404)/1500 = 0.064.",
      "In the low-slip region torque ∝ s/R₂, so constant torque needs R/s constant: R₂/0.016 = (R₂ + 0.27)/0.064.",
      "0.064R₂ = 0.016R₂ + 0.00432 → R₂ = 0.09 Ω.",
    ],
  },
  {
    stage: 5,
    id: "ee-2024-q54",
    source: "GATE 2024 · EE · Q.54",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "A 3-phase star connected slip ring induction motor has the following parameters referred to the stator: Rs = 3 Ω, Xs = 2 Ω, X′r = 2 Ω, R′r = 2.5 Ω. The per phase stator to rotor effective turns ratio is 3:1. The rotor winding is also star connected. The magnetizing reactance and core loss of the motor can be neglected. To have maximum torque at starting, the value of the extra resistance in ohms (referred to the rotor side) to be connected in series with each phase of the rotor winding is _________ (rounded off to two decimal places).",
    answer: { min: 0.26, max: 0.29, unit: "Ω" },
    solution: [
      "With stator resistance, maximum torque occurs where R′r/s = √(Rs² + (Xs + X′r)²) = √(9 + 16) = 5 Ω.",
      "At starting s = 1, so the total rotor resistance (stator side) must be 5 Ω: extra = 5 − 2.5 = 2.5 Ω.",
      "Referred to the rotor: divide by the turns ratio squared, 2.5/9 = 0.28 Ω.",
    ],
  },

  // ----------------------------------------------------------- 7 measurements
  {
    stage: 6,
    id: "ee-2024-q23",
    source: "GATE 2024 · EE · Q.23",
    year: 2024,
    type: "MCQ",
    marks: 1,
    question:
      "Two instrument transformers - X) Current Transformer (CT) and Y) Potential Transformer (PT) - are to be matched with the features: P) Primary is connected in parallel to the grid; Q) Open circuited secondary is not desirable; R) Primary current is the line current; S) Secondary burden affects the primary current. The correct matching is",
    options: [
      { key: "A", text: "X matches with P and Q; Y matches with R and S." },
      { key: "B", text: "X matches with P and R; Y matches with Q and S." },
      { key: "C", text: "X matches with Q and R; Y matches with P and S." },
      { key: "D", text: "X matches with Q and S; Y matches with P and R." },
    ],
    answer: { letters: ["C"] },
    solution: [
      "A CT is in series with the line, so its primary current is the line current, set by the load - not by the CT's burden (R).",
      "Open-circuiting a CT secondary removes the opposing MMF: the core saturates and dangerous voltages appear (Q).",
      "A PT is connected across (in parallel with) the line (P), and like any ordinary transformer its primary current rises with secondary burden (S).",
      "Answer: (C).",
    ],
  },
  {
    stage: 6,
    id: "ee-2025-q28",
    source: "GATE 2025 · EE · Q.28",
    year: 2025,
    type: "MSQ",
    marks: 1,
    question: "Instrument(s) required to synchronize an alternator to the grid is/are",
    options: [
      { key: "A", text: "Voltmeter" },
      { key: "B", text: "Wattmeter" },
      { key: "C", text: "Synchroscope" },
      { key: "D", text: "Stroboscope" },
    ],
    answer: { letters: ["A", "C"] },
    solution: [
      "Synchronizing needs equal voltage (voltmeters), equal frequency and phase (synchroscope), and the same phase sequence.",
      "A wattmeter measures power after the machine is connected; a stroboscope measures shaft speed, not phase with the grid.",
      "Answer: A and C.",
    ],
  },

  // ----------------------------------------------------------- 8 control
  {
    stage: 7,
    id: "ee-2024-q58",
    source: "GATE 2024 · EE · Q.58",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "Consider a stable unity negative feedback system with open-loop G(s). The asymptotic Bode magnitude plot of G(s) has a constant slope of −20 dB/decade at least till 100 rad/sec with the gain crossover frequency being 10 rad/sec. The asymptotic Bode phase plot remains constant at −90° at least till ω = 10 rad/sec. The steady-state error of the closed-loop system for a unit ramp input is ______________ (rounded off to 2 decimal places).",
    answer: { min: 0.09, max: 0.11 },
    solution: [
      "A constant −20 dB/decade slope with −90° phase means G(s) ≈ K/s over that range (type 1).",
      "|G(j10)| = 1 → K/10 = 1 → K = 10, so Kv = 10.",
      "Ramp error ess = 1/Kv = 0.1.",
    ],
  },
  {
    stage: 7,
    id: "ee-2024-q59",
    source: "GATE 2024 · EE · Q.59",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "A stable unity negative feedback loop has an integral controller K_I/s in series with a plant G(s). The magnitude and phase of G(jω) are: at ω = 0.5 rad/s, −7 dB and −40°; at ω = 1.0, −10 dB and −80°; at ω = 2.0, −18 dB and −130°; at ω = 10.0, −40 dB and −200°. The value of the gain K_I (> 0) for a 50° phase margin is _______ (rounded off to 2 decimal places).",
    answer: { min: 1.11, max: 1.13 },
    solution: [
      "50° phase margin needs total phase −130° at crossover. The integrator gives −90°, so G must give −40° → ω = 0.5 rad/s.",
      "There |G| = −7 dB = 0.4467. Crossover: (K_I/0.5) × 0.4467 = 1.",
      "K_I = 0.5/0.4467 = 1.12.",
    ],
  },
  {
    stage: 7,
    id: "ee-2025-q41",
    source: "GATE 2025 · EE · Q.41",
    year: 2025,
    type: "MCQ",
    marks: 2,
    question:
      "Let G(s) = 1/[(s + 1)(s + 2)]. A unity negative feedback system has the forward path K(s − 1)G(s). The closed-loop system is",
    options: [
      { key: "A", text: "stable for all K > 2." },
      { key: "B", text: "unstable for all K > 2." },
      { key: "C", text: "unstable for all K > 1." },
      { key: "D", text: "stable for all K > 1." },
    ],
    answer: { letters: ["B"] },
    solution: [
      "Characteristic equation: (s + 1)(s + 2) + K(s − 1) = s² + (3 + K)s + (2 − K) = 0.",
      "A second-order polynomial is stable only if every coefficient is positive: K > −3 and K < 2.",
      "For K > 2 the constant term is negative - one root is in the right half-plane. Answer: (B).",
    ],
  },
  ...(ee25q65 ? [{ ...ee25q65, stage: 7, load: undefined, loadLabel: undefined }] : []),
];
