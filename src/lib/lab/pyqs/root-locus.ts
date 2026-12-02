import type { Pyq } from "../pyq";

/** Root locus PYQs (official papers and keys). Figure-only questions are left out. */
export const ROOT_LOCUS_PYQS: Pyq[] = [
  {
    id: "ee-2024-q57",
    source: "GATE 2024 · EE · Q.57",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "Consider the unity negative feedback closed-loop system with G(s) = K(s² − 2s + 2) / (s² + 2s + 5). The root locus for the closed-loop system is to be drawn for 0 ≤ K < ∞. The angle of departure (between 0° and 360°) of the root locus branch drawn from the pole (−1 + j2), in degrees, is _________________ (rounded off to the nearest integer).",
    answer: { min: 4, max: 8, unit: "°" },
    solution: [
      "Poles: s² + 2s + 5 = 0 → −1 ± j2.  Zeros: s² − 2s + 2 = 0 → 1 ± j1.",
      "Angle of departure from p = −1 + j2: φd = 180° − Σ∠(from other poles) + Σ∠(from zeros).",
      "From the pole −1 − j2: vector (0, 4) → 90°.",
      "From the zero 1 + j1: vector (−2, 1) → 153.43°.  From the zero 1 − j1: vector (−2, 3) → 123.69°.",
      "φd = 180° − 90° + 153.43° + 123.69° = 367.12° → 7.12° (between 0° and 360°).",
      "Answer ≈ 7°  (official key: 4 to 8).",
    ],
    load: { preset: 4 },
    loadLabel: "Load this system into the lab",
  },
  {
    id: "ee-2025-q29",
    source: "GATE 2025 · EE · Q.29",
    year: 2025,
    type: "MSQ",
    marks: 1,
    question:
      "The open-loop transfer function of a unity negative feedback system is G(s) = K s(s + 2) / ((s + 5)(s + 7)). For K ≥ 0, which of the following real axis point(s) is/are on the root locus?",
    options: [
      { key: "A", text: "−1" },
      { key: "B", text: "−4" },
      { key: "C", text: "−6" },
      { key: "D", text: "−10" },
    ],
    answer: { letters: ["A", "C"] },
    solution: [
      "Real-axis rule: a point is on the locus if the number of real poles + zeros to its right is odd.",
      "Zeros at 0 and −2; poles at −5 and −7.",
      "−1: one (the zero at 0) to its right → odd → on the locus.",
      "−4: two (0, −2) → even → not on the locus.",
      "−6: three (0, −2, −5) → odd → on the locus.",
      "−10: four → even → not on the locus. Answer: (A) and (C).",
    ],
    load: { preset: 5 },
    loadLabel: "Load this system into the lab",
  },
];
