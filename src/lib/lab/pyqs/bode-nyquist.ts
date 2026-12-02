import type { Pyq } from "../pyq";

/** Frequency-response PYQs (Bode, Nyquist, margins), GATE EE/EC 2022-2025 (official papers and keys). */
export const BODE_NYQUIST_PYQS: Pyq[] = [
  {
    id: "ec-2024-q12",
    source: "GATE 2024 · EC · Q.12",
    year: 2024,
    type: "MCQ",
    marks: 1,
    question: "In the context of Bode magnitude plots, 40 dB/decade is the same as _______.",
    options: [
      { key: "A", text: "12 dB/octave" },
      { key: "B", text: "6 dB/octave" },
      { key: "C", text: "20 dB/octave" },
      { key: "D", text: "10 dB/octave" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "A decade is a factor of 10 in frequency; an octave is a factor of 2.",
      "A slope of 40 dB/decade means 40·log₁₀(ω₂/ω₁) dB.",
      "Over one octave: 40 × log₁₀2 = 40 × 0.301 = 12.04 dB.",
      "Answer: (A) 12 dB/octave.",
    ],
  },
  {
    id: "ee-2022-q17",
    source: "GATE 2022 · EE · Q.17",
    year: 2022,
    type: "MCQ",
    marks: 1,
    question:
      "The Bode magnitude plot of a first order stable system is constant with frequency. The asymptotic value of the high frequency phase, for the system, is −180°. This system has",
    options: [
      { key: "A", text: "one LHP pole and one RHP zero at the same frequency." },
      { key: "B", text: "one LHP pole and one LHP zero at the same frequency." },
      { key: "C", text: "two LHP poles and one RHP zero." },
      { key: "D", text: "two RHP poles and one LHP zero." },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Constant magnitude at every frequency means a pole and a zero at the same corner frequency (their slopes cancel).",
      "Stable means the pole is in the left half-plane.",
      "An LHP zero would cancel the pole's phase too (net 0°). A right-half-plane zero adds −90° instead, so the phase goes 0° → −180°.",
      "That is the all-pass system (a − s)/(a + s). Answer: (A).",
    ],
  },
  {
    id: "ee-2023-q13",
    source: "GATE 2023 · EE · Q.13",
    year: 2023,
    type: "MCQ",
    marks: 1,
    question:
      "In the Nyquist plot of the open-loop transfer function G(s)H(s) = (3s + 5)/(s − 1) of a negative feedback loop, the infinite semi-circular arc of the Nyquist contour in the s-plane is mapped into a point at",
    options: [
      { key: "A", text: "G(s)H(s) = ∞" },
      { key: "B", text: "G(s)H(s) = 0" },
      { key: "C", text: "G(s)H(s) = 3" },
      { key: "D", text: "G(s)H(s) = −5" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "On the infinite arc, s = R·e^(jθ) with R → ∞.",
      "G(s)H(s) = (3s + 5)/(s − 1) → 3s/s = 3 as |s| → ∞ (equal numerator and denominator degree).",
      "So the whole arc maps to the single point 3. Answer: (C).",
    ],
  },
  {
    id: "ee-2023-q38",
    source: "GATE 2023 · EE · Q.38",
    year: 2023,
    type: "MCQ",
    marks: 2,
    question:
      "Consider a lead compensator of the form K(s) = (1 + s/a) / (1 + s/(βa)), β > 1, a > 0. The frequency at which this compensator produces maximum phase lead is 4 rad/s. At this frequency, the gain amplification provided by the controller, assuming asymptotic Bode-magnitude plot of K(s), is 6 dB. The values of a, β, respectively, are",
    options: [
      { key: "A", text: "1, 16" },
      { key: "B", text: "2, 4" },
      { key: "C", text: "3, 5" },
      { key: "D", text: "2.66, 2.25" },
    ],
    answer: { letters: ["B"] },
    solution: [
      "The zero is at ω = a and the pole at ω = βa. Maximum phase lead is at their geometric mean: ωm = a√β = 4.",
      "On the asymptotic plot the magnitude rises at +20 dB/decade from a to βa, so at ωm the gain is 20·log₁₀(ωm/a) = 20·log₁₀√β = 10·log₁₀β.",
      "10·log₁₀β = 6 → β = 10^0.6 ≈ 3.98 ≈ 4.",
      "a = 4/√β = 4/2 = 2. Answer: (B) a = 2, β = 4.",
    ],
  },
  {
    id: "ee-2024-q58",
    source: "GATE 2024 · EE · Q.58",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "Consider a stable unity negative feedback closed-loop system with open-loop transfer function G(s). The asymptotic Bode magnitude plot of G(s) has a constant slope of −20 dB/decade at least till 100 rad/sec with the gain crossover frequency being 10 rad/sec. The asymptotic Bode phase plot remains constant at −90° at least till ω = 10 rad/sec. The steady-state error of the closed-loop system for a unit ramp input is ______________ (rounded off to 2 decimal places).",
    answer: { min: 0.09, max: 0.11 },
    solution: [
      "A constant −20 dB/decade slope with a constant −90° phase means one integrator and no poles or zeros in that range: G(s) = K/s.",
      "Gain crossover at 10 rad/s: |K/(jω)| = 1 at ω = 10 → K = 10.",
      "Velocity error constant Kv = lim s·G(s) = 10.",
      "Ramp error e_ss = 1/Kv = 0.1  (official key: 0.09 to 0.11).",
    ],
  },
  {
    id: "ee-2025-q65",
    source: "GATE 2025 · EE · Q.65",
    year: 2025,
    type: "NAT",
    marks: 2,
    question:
      "A controller D(s) of the form (1 + K_D s) is to be designed for the plant G(s) = 1000√2 / (s(s + 10)²), connected in series with unity negative feedback. The value of K_D that yields a phase margin of 45° at the gain cross-over frequency of 10 rad/sec is ________________ (round off to one decimal place).",
    answer: { min: 0.1, max: 0.1 },
    solution: [
      "Plant at ω = 10: |G| = 1000√2 / (10 × (√200)²) = 1000√2 / 2000 = 1/√2.  ∠G = −90° − 2 × 45° = −180°.",
      "For PM = 45° at ω = 10 the controller must add +45°: ∠D = tan⁻¹(10 K_D) = 45° → K_D = 0.1.",
      "Check the crossover: |D(j10)| = √(1 + 1) = √2, so |D·G| = √2 × 1/√2 = 1 - the crossover is indeed at 10 rad/s.",
      "Answer: K_D = 0.1  (official key: 0.1).",
    ],
    load: { preset: 5 },
    loadLabel: "Load the compensated loop into the lab",
  },
];
