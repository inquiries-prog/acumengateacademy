import type { Pyq } from "../pyq";

/** Convolution and impulse-response PYQs, GATE EC/EE 2022-2026 (official papers and keys). */
export const CONVOLUTION_PYQS: Pyq[] = [
  {
    id: "ec-2022-q33",
    source: "GATE 2022 · EC · Q.33",
    year: 2022,
    type: "NAT",
    marks: 1,
    question:
      "Let x₁(t) = e^(−t)u(t) and x₂(t) = u(t) − u(t − 2), where u(·) denotes the unit step function. If y(t) denotes the convolution of x₁(t) and x₂(t), then lim(t→∞) y(t) = _________ (rounded off to one decimal place).",
    answer: { min: 0, max: 0 },
    solution: [
      "x₂ is a pulse of height 1 on [0, 2]. For t > 2 the flipped pulse covers τ ∈ [t − 2, t].",
      "y(t) = ∫ from t−2 to t of e^(−τ) dτ = e^(−(t−2)) − e^(−t) = e^(−t)(e² − 1).",
      "As t → ∞, e^(−t) → 0, so y(t) → 0.",
      "Answer: 0.0  (official key: 0).",
    ],
    load: { preset: 5 },
    loadLabel: "Load this convolution into the lab",
  },
  {
    id: "ee-2025-q40",
    source: "GATE 2025 · EE · Q.40",
    year: 2025,
    type: "MCQ",
    marks: 2,
    question:
      "Let continuous-time signals x₁(t) and x₂(t) be: x₁(t) = 1 for t ∈ [0, 1], 2 − t for t ∈ [1, 2], 0 otherwise; and x₂(t) = t for t ∈ [0, 1], 2 − t for t ∈ [1, 2], 0 otherwise. Consider the convolution y(t) = x₁(t) ∗ x₂(t). Then ∫ y(t) dt (over all t) is",
    options: [
      { key: "A", text: "1.5" },
      { key: "B", text: "2.5" },
      { key: "C", text: "3.5" },
      { key: "D", text: "4" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "The area of a convolution is the product of the areas: ∫y dt = (∫x₁ dt)(∫x₂ dt).",
      "∫x₁ = 1 (rectangle on [0,1]) + 0.5 (triangle on [1,2]) = 1.5.",
      "∫x₂ = triangle of base 2 and height 1 = 1.",
      "∫y = 1.5 × 1 = 1.5. Answer: (A).",
    ],
  },
  {
    id: "ec-2024-q21",
    source: "GATE 2024 · EC · Q.21",
    year: 2024,
    type: "MCQ",
    marks: 1,
    question:
      "A causal and stable LTI system with impulse response h(t) produces an output y(t) for an input signal x(t). A signal x(0.5t) is applied to another causal and stable LTI system with impulse response h(0.5t). The resulting output is _____.",
    options: [
      { key: "A", text: "2y(0.5t)" },
      { key: "B", text: "4y(0.5t)" },
      { key: "C", text: "0.25y(2t)" },
      { key: "D", text: "0.25y(0.25t)" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Output = ∫ x(0.5τ) h(0.5(t − τ)) dτ.",
      "Substitute u = 0.5τ, dτ = 2 du: = 2 ∫ x(u) h(0.5t − u) du.",
      "The integral is y evaluated at 0.5t, so the output is 2y(0.5t).",
      "General rule: x(at) ∗ h(at) = (1/|a|) y(at). Answer: (A).",
    ],
  },
  {
    id: "ee-2024-q15",
    source: "GATE 2024 · EE · Q.15",
    year: 2024,
    type: "MCQ",
    marks: 1,
    question:
      "Suppose signal y(t) is obtained by the time-reversal of signal x(t), i.e., y(t) = x(−t), −∞ < t < ∞. Which one of the following options is always true for the convolution of x(t) and y(t)?",
    options: [
      { key: "A", text: "It is an even signal." },
      { key: "B", text: "It is an odd signal." },
      { key: "C", text: "It is a causal signal." },
      { key: "D", text: "It is an anti-causal signal." },
    ],
    answer: { letters: ["A"] },
    solution: [
      "z(t) = x(t) ∗ x(−t) = ∫ x(τ) x(τ − t) dτ - this is the autocorrelation of x.",
      "z(−t) = ∫ x(τ) x(τ + t) dτ. Substituting τ' = τ + t gives ∫ x(τ' − t) x(τ') dτ' = z(t).",
      "So z(−t) = z(t): always even. Answer: (A).",
    ],
  },
  {
    id: "ee-2023-q17",
    source: "GATE 2023 · EE · Q.17",
    year: 2023,
    type: "MCQ",
    marks: 1,
    question:
      "A continuous-time system that is initially at rest is described by dy(t)/dt + 3y(t) = 2x(t), where x(t) is the input voltage and y(t) is the output voltage. The impulse response of the system is",
    options: [
      { key: "A", text: "3e^(−2t)" },
      { key: "B", text: "(1/3)e^(−2t)u(t)" },
      { key: "C", text: "2e^(−3t)u(t)" },
      { key: "D", text: "2e^(−3t)" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "Laplace transform with zero initial conditions: sY + 3Y = 2X → H(s) = 2/(s + 3).",
      "Inverse transform (the system is causal, at rest): h(t) = 2e^(−3t)u(t).",
      "Answer: (C).",
    ],
  },
  {
    id: "ee-2022-q46",
    source: "GATE 2022 · EE · Q.46",
    year: 2022,
    type: "MCQ",
    marks: 2,
    question:
      "Let a causal LTI system be governed by the following differential equation: y(t) + (1/4) dy/dt = 2x(t), where x(t) and y(t) are the input and output respectively. Its impulse response is",
    options: [
      { key: "A", text: "2e^(−t/4)u(t)" },
      { key: "B", text: "2e^(−4t)u(t)" },
      { key: "C", text: "8e^(−t/4)u(t)" },
      { key: "D", text: "8e^(−4t)u(t)" },
    ],
    answer: { letters: ["D"] },
    solution: [
      "Laplace transform: Y + (s/4)Y = 2X → H(s) = 2 / (1 + s/4) = 8/(s + 4).",
      "h(t) = 8e^(−4t)u(t).",
      "Check: ∫h = H(0) = 2, the DC gain from the equation. Answer: (D).",
    ],
  },
  {
    id: "ec-2026-q13",
    source: "GATE 2026 · EC · Q.13",
    year: 2026,
    type: "MCQ",
    marks: 1,
    question:
      "The Laplace Transform of the signal x(t) = u(t − 2) ∗ (t u(t)) is given by which of the following expressions? [“∗” represents convolution operator]",
    options: [
      { key: "A", text: "e^(−2s) / (s²(s − 2))" },
      { key: "B", text: "e^(−2(s−2)) / s³" },
      { key: "C", text: "s e^(−2s) / (s − 2)²" },
      { key: "D", text: "e^(−2s) / s³" },
    ],
    answer: { letters: ["D"] },
    solution: [
      "Convolution in time is multiplication in the s-domain.",
      "L{u(t − 2)} = e^(−2s)/s (time shift).  L{t u(t)} = 1/s².",
      "Product: e^(−2s)/s³. Answer: (D).",
    ],
  },
];
