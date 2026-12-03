import type { Pyq } from "../pyq";

/** A PYQ tagged with the workbench stage (0-7) whose topic it tests. */
export type StagePyq = Pyq & { stage: number };

/**
 * ECE Workbench PYQs, GATE EC 2022-2026 (official papers and keys). Each was
 * re-solved and checked against the official key; questions that need a
 * figure to be solvable are left out.
 */
export const ECE_WORKBENCH_PYQS: StagePyq[] = [
  // ----------------------------------------------------------- 1 devices
  {
    stage: 0,
    id: "ec-2022-q40",
    source: "GATE 2022 · EC · Q.40",
    year: 2022,
    type: "MCQ",
    marks: 2,
    question:
      "Consider an ideal long channel nMOSFET (enhancement-mode) with gate length 10 µm and width 100 µm. The product of electron mobility and oxide capacitance per unit area is µnCox = 1 mA/V². The threshold voltage of the transistor is 1 V. For a gate-to-source voltage VGS = [2 − sin(2t)] V and drain-to-source voltage VDS = 1 V (substrate connected to the source), the maximum value of the drain-to-source current is ________.",
    options: [
      { key: "A", text: "40 mA" },
      { key: "B", text: "20 mA" },
      { key: "C", text: "15 mA" },
      { key: "D", text: "5 mA" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "W/L = 100/10 = 10, so µnCox(W/L) = 10 mA/V².",
      "VGS swings between 1 V and 3 V, so the overdrive Vov = VGS − 1 swings between 0 and 2 V.",
      "The current is largest at Vov = 2 V. There VDS = 1 V < Vov, so the device is in the linear (triode) region.",
      "ID = µnCox(W/L)[Vov·VDS − VDS²/2] = 10 × (2 × 1 − 0.5) = 15 mA.",
      "Answer: (C) 15 mA.",
    ],
  },
  {
    stage: 0,
    id: "ec-2024-q64",
    source: "GATE 2024 · EC · Q.64",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "An NMOS transistor operating in the linear region has IDS of 5 µA at VDS of 0.1 V. Keeping VGS constant, the VDS is increased to 1.5 V. Given that µnCox(W/L) = 50 µA/V², the transconductance at the new operating point (in µA/V, rounded off to two decimal places) is ______.",
    answer: { min: 52.4, max: 52.6, unit: "µA/V" },
    solution: [
      "Linear region: IDS = k[Vov·VDS − VDS²/2] with k = 50 µA/V².",
      "5 = 50[Vov(0.1) − 0.005] → 0.1·Vov = 0.105 → Vov = 1.05 V.",
      "At VDS = 1.5 V > Vov the transistor is in saturation.",
      "gm = k·Vov = 50 × 1.05 = 52.5 µA/V.",
    ],
  },
  {
    stage: 0,
    id: "ec-2022-q34",
    source: "GATE 2022 · EC · Q.34",
    year: 2022,
    type: "NAT",
    marks: 1,
    question:
      "An ideal MOS capacitor (p-type semiconductor) is under strong inversion with VG = 2 V. The corresponding inversion charge density (QIN) is 2.2 µC/cm². Assume oxide capacitance per unit area as COX = 1.7 µF/cm². For VG = 4 V, the value of QIN is ______ µC/cm² (rounded off to one decimal place).",
    answer: { min: 5.5, max: 5.7, unit: "µC/cm²" },
    solution: [
      "In strong inversion the inversion charge grows linearly with gate voltage: |QIN| = COX(VG − VT).",
      "2.2 = 1.7(2 − VT) → VT = 2 − 1.294 = 0.706 V.",
      "At VG = 4 V: QIN = 1.7 × (4 − 0.706) = 5.6 µC/cm².",
    ],
  },

  // ----------------------------------------------------------- 2 analog
  {
    stage: 1,
    id: "ec-2025-q30",
    source: "GATE 2025 · EC · Q.30",
    year: 2025,
    type: "MSQ",
    marks: 1,
    question:
      "Which of the following statements is/are TRUE with respect to ideal MOSFET-based DC-coupled single-stage amplifiers having finite load resistors?",
    options: [
      { key: "A", text: "The common-gate amplifier has an infinite input resistance" },
      { key: "B", text: "The common-source amplifier has an infinite input resistance" },
      { key: "C", text: "The input and output voltages of the common-source amplifier are in phase" },
      { key: "D", text: "The input and output voltages of the common-drain amplifier are in phase" },
    ],
    answer: { letters: ["B", "D"] },
    solution: [
      "Common source: the input is the insulated gate, so Rin → ∞ (B true). Gain −gm·RD is inverting (C false).",
      "Common gate: the input is the source, whose resistance is about 1/gm - finite (A false).",
      "Common drain (source follower): gain gmRS/(1 + gmRS) is positive, so output follows input in phase (D true).",
      "Answer: B and D.",
    ],
  },
  {
    stage: 1,
    id: "ec-2025-q29",
    source: "GATE 2025 · EC · Q.29",
    year: 2025,
    type: "MSQ",
    marks: 1,
    question: "Which of the following statements is/are TRUE with respect to an ideal opamp?",
    options: [
      { key: "A", text: "It has an infinite input resistance" },
      { key: "B", text: "It has an infinite output resistance" },
      { key: "C", text: "It has an infinite open-loop differential gain" },
      { key: "D", text: "It has an infinite open-loop common-mode gain" },
    ],
    answer: { letters: ["A", "C"] },
    solution: [
      "An ideal opamp draws no input current (Rin = ∞) and has infinite differential gain.",
      "Its output resistance is zero, so it can drive any load (B false).",
      "It rejects common-mode signals completely: common-mode gain is zero and CMRR is infinite (D false).",
      "Answer: A and C.",
    ],
  },

  // ----------------------------------------------------------- 3 networks
  {
    stage: 2,
    id: "ec-2023-q18",
    source: "GATE 2023 · EC · Q.18",
    year: 2023,
    type: "MCQ",
    marks: 1,
    question: "A series RLC circuit has a quality factor Q of 1000 at a center frequency of 10⁶ rad/s. The possible values of R, L and C are",
    options: [
      { key: "A", text: "R = 1 Ω, L = 1 µH and C = 1 µF" },
      { key: "B", text: "R = 0.1 Ω, L = 1 µH and C = 1 µF" },
      { key: "C", text: "R = 0.01 Ω, L = 1 µH and C = 1 µF" },
      { key: "D", text: "R = 0.001 Ω, L = 1 µH and C = 1 µF" },
    ],
    answer: { letters: ["D"] },
    solution: [
      "Every option has L = C = 1 µ, so ω₀ = 1/√(LC) = 1/10⁻⁶ = 10⁶ rad/s - all match the centre frequency.",
      "Series RLC: Q = (1/R)√(L/C) = (1/R) × 1.",
      "Q = 1000 → R = 0.001 Ω.",
      "Answer: (D). (A parallel RLC is the opposite: Q = R√(C/L), so a larger R gives a higher Q.)",
    ],
  },

  // ----------------------------------------------------------- 4 digital / ADC
  {
    stage: 3,
    id: "ec-2023-q31",
    source: "GATE 2023 · EC · Q.31",
    year: 2023,
    type: "NAT",
    marks: 1,
    question:
      "The signal-to-noise ratio (SNR) of an ADC with a full-scale sinusoidal input is given to be 61.96 dB. The resolution of the ADC is ________ bits (rounded off to the nearest integer).",
    answer: { min: 10, max: 10, unit: "bits" },
    solution: ["For a full-scale sine, SQNR = 6.02N + 1.76 dB.", "6.02N = 61.96 − 1.76 = 60.2 → N = 10 bits."],
  },
  {
    stage: 3,
    id: "ec-2024-q46",
    source: "GATE 2024 · EC · Q.46",
    year: 2024,
    type: "MCQ",
    marks: 2,
    question:
      "A full scale sinusoidal signal is applied to a 10-bit ADC. The fundamental signal component in the ADC output has a normalized power of 1 W, and the total noise and distortion normalized power is 10 µW. The effective number of bits (rounded off to the nearest integer) of the ADC is _______.",
    options: [
      { key: "A", text: "7" },
      { key: "B", text: "8" },
      { key: "C", text: "9" },
      { key: "D", text: "10" },
    ],
    answer: { letters: ["B"] },
    solution: [
      "SINAD = 10·log₁₀(1 / 10⁻⁵) = 50 dB.",
      "ENOB = (SINAD − 1.76)/6.02 = 48.24/6.02 = 8.01.",
      "Answer: (B) 8. Noise and distortion cost two of the ten bits.",
    ],
  },
  {
    stage: 3,
    id: "ec-2024-q57",
    source: "GATE 2024 · EC · Q.57",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "Let X(t) = A cos(2πf₀t + θ) be a random process, where amplitude A and phase θ are independent of each other, and are uniformly distributed in the intervals [−2, 2] and [0, 2π], respectively. X(t) is fed to an 8-bit uniform mid-rise type quantizer. Given that the autocorrelation of X(t) is R_X(τ) = (2/3)cos(2πf₀τ), the signal to quantization noise ratio (in dB, rounded off to two decimal places) at the output of the quantizer is __________.",
    answer: { min: 45.0, max: 45.3, unit: "dB" },
    solution: [
      "Signal power = R_X(0) = 2/3.",
      "|X| never exceeds 2, so the quantizer spans [−2, 2]: Δ = 4/2⁸ = 1/64.",
      "Quantization noise power = Δ²/12 = 1/(4096 × 12) = 2.035 × 10⁻⁵.",
      "SQNR = (2/3)/(2.035 × 10⁻⁵) = 32768 → 10·log₁₀(32768) = 45.15 dB.",
      "Note it is not 6.02N + 1.76 = 49.9 dB: that formula assumes a full-scale sine, and this signal's amplitude is random.",
    ],
  },

  // ----------------------------------------------------------- 5 signals / pulse shaping
  {
    stage: 4,
    id: "ec-2025-q44",
    source: "GATE 2025 · EC · Q.44",
    year: 2025,
    type: "MCQ",
    marks: 2,
    question:
      "A 10-bit analog-to-digital converter (ADC) has a sampling frequency of 1 MHz and a full scale voltage of 3.3 V. For an input sinusoidal signal with frequency 500 kHz, the maximum SNR (in dB, rounded off to two decimal places) and the data rate (in Mbps) at the output of the ADC are ________, respectively.",
    options: [
      { key: "A", text: "61.96 and 10" },
      { key: "B", text: "61.96 and 5" },
      { key: "C", text: "33.36 and 10" },
      { key: "D", text: "33.36 and 5" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Maximum SNR (full-scale sine) = 6.02 × 10 + 1.76 = 61.96 dB. The full-scale voltage and input frequency don't change it.",
      "Every sample produces 10 bits: data rate = 10 × 1 MHz = 10 Mbps.",
      "Answer: (A).",
    ],
  },
  {
    stage: 4,
    id: "ec-2026-q32",
    source: "GATE 2026 · EC · Q.32",
    year: 2026,
    type: "NAT",
    marks: 1,
    question:
      "A wireless digital transmission scheme is using 16-QAM over an additive white Gaussian noise channel and a maximum-likelihood receiver. Consider the information bit rate from source to be 4 × 10⁶ bits per second. The minimum transmission bandwidth (in MHz) of the modulated signal necessary for optimum recovery of information at the receiver is __. (rounded off to two decimal places)",
    answer: { min: 0.95, max: 1.05, unit: "MHz" },
    solution: [
      "16-QAM carries log₂16 = 4 bits per symbol: Rs = 4 × 10⁶ / 4 = 1 Msymbol/s.",
      "The minimum (Nyquist, roll-off α = 0) passband bandwidth is B = Rs(1 + α) = Rs = 1 MHz.",
    ],
  },

  // ----------------------------------------------------------- 6 communications
  {
    stage: 5,
    id: "ec-2022-q35",
    source: "GATE 2022 · EC · Q.35",
    year: 2022,
    type: "NAT",
    marks: 1,
    question:
      "A symbol stream contains alternate QPSK and 16-QAM symbols. If symbols from this stream are transmitted at the rate of 1 mega-symbols per second, the raw (uncoded) data rate is _______ mega-bits per second (rounded off to one decimal place).",
    answer: { min: 2.99, max: 3.01, unit: "Mbps" },
    solution: [
      "QPSK carries 2 bits per symbol, 16-QAM carries 4.",
      "Alternating, the average is (2 + 4)/2 = 3 bits per symbol.",
      "Data rate = 3 × 1 Msymbol/s = 3.0 Mbps.",
    ],
  },
  {
    stage: 5,
    id: "ec-2026-q44",
    source: "GATE 2026 · EC · Q.44",
    year: 2026,
    type: "MCQ",
    marks: 2,
    question:
      "A QPSK modulated signal from an additive white Gaussian noise (AWGN) channel is received with an Eb/No = 8.4 dB at the input of a coherent QPSK demodulator. A maximum-likelihood reception method is used in the demodulator. Assume the complementary error function erfc(u) ≅ [1/(u√π)]exp(−u²). Which is the nearest bit error rate (BER) at the output of the demodulator?",
    options: [
      { key: "A", text: "10⁻³" },
      { key: "B", text: "10⁻⁴" },
      { key: "C", text: "10⁻⁵" },
      { key: "D", text: "10⁻⁶" },
    ],
    answer: { letters: ["B"] },
    solution: [
      "Gray-coded QPSK has the same bit error rate as BPSK: BER = ½·erfc(√(Eb/N₀)).",
      "Eb/N₀ = 10^0.84 = 6.92, so u = √6.92 = 2.63.",
      "erfc(2.63) ≈ e^(−6.92) / (2.63 × 1.772) = 9.9 × 10⁻⁴ / 4.66 = 2.1 × 10⁻⁴.",
      "BER = ½ × 2.1 × 10⁻⁴ ≈ 1.1 × 10⁻⁴ → nearest is (B) 10⁻⁴.",
    ],
  },
  {
    stage: 5,
    id: "ec-2026-q55",
    source: "GATE 2026 · EC · Q.55",
    year: 2026,
    type: "MSQ",
    marks: 2,
    question:
      "Let the relevant bandwidth (B) of a digital communication system be 1 MHz and kT = −174 dBm/Hz, where k is Boltzmann's constant and T is the equivalent noise temperature of the receiver. The power (S) of signal received through an additive Gaussian channel is −80 dBm. Which of the following options is/are TRUE about Shannon capacity (C) of the channel?",
    options: [
      { key: "A", text: "C = B" },
      { key: "B", text: "C = 2B" },
      { key: "C", text: "C > 3B" },
      { key: "D", text: "C < B" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "Noise power N = kTB = −174 dBm/Hz + 10·log₁₀(10⁶) = −174 + 60 = −114 dBm.",
      "SNR = −80 − (−114) = 34 dB = 2512.",
      "C = B·log₂(1 + 2512) ≈ 11.3B, which is greater than 3B.",
      "Answer: (C) only.",
    ],
  },

  // ----------------------------------------------------------- 7 electromagnetics
  {
    stage: 6,
    id: "ec-2024-q58",
    source: "GATE 2024 · EC · Q.58",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "A lossless transmission line with characteristic impedance Z₀ = 50 Ω is terminated with an unknown load. The magnitude of the reflection co-efficient is |Γ| = 0.6. As one moves towards the generator from the load, the maximum value of the input impedance magnitude looking towards the load (in Ω) is _______.",
    answer: { min: 200, max: 200, unit: "Ω" },
    solution: [
      "Along a lossless line |Γ| is constant; the input impedance is purely resistive and largest at a voltage maximum.",
      "There Zmax = Z₀ × VSWR = Z₀(1 + |Γ|)/(1 − |Γ|).",
      "Zmax = 50 × 1.6/0.4 = 200 Ω.",
    ],
  },
  {
    stage: 6,
    id: "ec-2023-q52",
    source: "GATE 2023 · EC · Q.52",
    year: 2023,
    type: "MSQ",
    marks: 2,
    question:
      "The standing wave ratio on a 50 Ω lossless transmission line terminated in an unknown load impedance is found to be 2.0. The distance between successive voltage minima is 30 cm and the first minimum is located at 10 cm from the load. ZL can be replaced by an equivalent length lm and terminating resistance Rm of the same line. The value of Rm and lm, respectively, are",
    options: [
      { key: "A", text: "Rm = 100 Ω, lm = 20 cm" },
      { key: "B", text: "Rm = 25 Ω, lm = 20 cm" },
      { key: "C", text: "Rm = 100 Ω, lm = 5 cm" },
      { key: "D", text: "Rm = 25 Ω, lm = 5 cm" },
    ],
    answer: { letters: ["B", "C"] },
    solution: [
      "Successive minima are λ/2 apart: λ = 60 cm. Maxima sit λ/4 = 15 cm from each minimum.",
      "At a voltage minimum the line looks like Z₀/S = 25 Ω; at a maximum like Z₀·S = 100 Ω.",
      "A minimum lies 10 cm from the load towards the generator. The impedance repeats every λ/2 = 30 cm, so a 25 Ω resistor followed by 30 − 10 = 20 cm of line reproduces ZL: Rm = 25 Ω, lm = 20 cm.",
      "A maximum lies at 10 + 15 = 25 cm from the load, so a 100 Ω resistor followed by 30 − 25 = 5 cm of line also reproduces ZL: Rm = 100 Ω, lm = 5 cm.",
      "Answer: B and C.",
    ],
  },
  {
    stage: 6,
    id: "ec-2026-q52",
    source: "GATE 2026 · EC · Q.52",
    year: 2026,
    type: "MCQ",
    marks: 2,
    question:
      "A complex load is represented as ΓL = 0.5∠30° on the Smith chart. A co-axial cable with a characteristic impedance of 50 Ω is connected to the load. The new input impedance of the load now moves to a diametrically opposite point on the same Γ circle on the Smith chart. Which option is the nearest input impedance of the cable connected load (in Ω)?",
    options: [
      { key: "A", text: "20.7 − j5.1" },
      { key: "B", text: "17.7 − j11.8" },
      { key: "C", text: "97.5 − j65.0" },
      { key: "D", text: "97.5 + j65.0" },
    ],
    answer: { letters: ["B"] },
    solution: [
      "Diametrically opposite on the same circle: Γin = 0.5∠(30° + 180°) = 0.5∠210° = −0.433 − j0.25.",
      "(This is what a λ/4 length of cable does: it rotates Γ by 180°.)",
      "Zin = 50(1 + Γ)/(1 − Γ) = 50(0.567 − j0.25)/(1.433 + j0.25).",
      "= 50(0.75 − j0.5)/2.116 = 17.7 − j11.8 Ω.",
      "Answer: (B).",
    ],
  },

  // ----------------------------------------------------------- 8 control
  {
    stage: 7,
    id: "ec-2023-q25",
    source: "GATE 2023 · EC · Q.25",
    year: 2023,
    type: "MCQ",
    marks: 1,
    question:
      "The open loop transfer function of a unity negative feedback system is G(s) = k / [s(1 + sT₁)(1 + sT₂)], where k, T₁ and T₂ are positive constants. The phase cross-over frequency, in rad/s, is",
    options: [
      { key: "A", text: "1/√(T₁T₂)" },
      { key: "B", text: "1/(T₁T₂)" },
      { key: "C", text: "1/(T₁√T₂)" },
      { key: "D", text: "1/(T₂√T₁)" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Phase: −90° − tan⁻¹(ωT₁) − tan⁻¹(ωT₂) = −180° → tan⁻¹(ωT₁) + tan⁻¹(ωT₂) = 90°.",
      "Two angles add to 90° when the product of their tangents is 1: ω²T₁T₂ = 1.",
      "ω_pc = 1/√(T₁T₂). Answer: (A).",
    ],
  },
  {
    stage: 7,
    id: "ec-2023-q41",
    source: "GATE 2023 · EC · Q.41",
    year: 2023,
    type: "MCQ",
    marks: 2,
    question:
      "A unity negative feedback system has the forward path k/[s(s + 2)], where k > 0. The steady state error due to a ramp input R(s) = α/s² (α > 0) is given by",
    options: [
      { key: "A", text: "2α/k" },
      { key: "B", text: "α/k" },
      { key: "C", text: "α/(2k)" },
      { key: "D", text: "α/(4k)" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Type-1 system: velocity error constant Kv = lim(s→0) s·G(s) = k/2.",
      "A ramp of slope α gives ess = α/Kv = 2α/k.",
      "Answer: (A). A type-2 loop (like the PLL in this stage) would follow the ramp with zero error.",
    ],
  },
];
