import type { Pyq } from "../pyq";

/** Fourier series PYQs, GATE CE/EC/EE 2023-2026 (official papers and keys). */
export const FOURIER_SERIES_PYQS: Pyq[] = [
  {
    id: "ce-2026-s2-q13",
    source: "GATE 2026 · CE (Set 2) · Q.13",
    year: 2026,
    type: "MCQ",
    marks: 1,
    question:
      "A periodic function f(x) is given: f(x) = −1 when −π < x < 0, and 1 when 0 < x < π; f(x + 2π) = f(x). The CORRECT option representing the Fourier series expansion of f(x) is:",
    options: [
      { key: "A", text: "f(x) = (4/π)[sin x + sin 3x/3 + sin 5x/5 + …]" },
      { key: "B", text: "f(x) = −(4/π)[sin x + sin 3x/3 + sin 5x/5 + …]" },
      { key: "C", text: "f(x) = 1 + (4/π)[sin x + sin 3x/3 + sin 5x/5 + …]" },
      { key: "D", text: "f(x) = 1 − (4/π)[sin x + sin 3x/3 + sin 5x/5 + …]" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "f is odd, so a₀ = aₙ = 0: only sine terms.",
      "bₙ = (2/π) ∫₀^π sin nx dx = (2/(nπ))(1 − cos nπ) = 4/(nπ) for odd n, 0 for even n.",
      "f(x) = (4/π)[sin x + sin 3x/3 + sin 5x/5 + …]. It must be positive just after x = 0, which rules out (B).",
      "Answer: (A).",
    ],
    load: { preset: 1 },
    loadLabel: "See this series in the lab",
  },
  {
    id: "ee-2026-q36",
    source: "GATE 2026 · EE · Q.36",
    year: 2026,
    type: "MCQ",
    marks: 2,
    question:
      "A time-limited waveform g(x) is specified as: g(x) = −k for −π < x ≤ 0, +k for 0 < x ≤ π, 0 otherwise. A new waveform f(x) is constructed from g(x) as f(x) = Σ g(x + 2πm) for all real x (sum over all integers m). The sum of the coefficients of the third harmonics of the sine and cosine terms in the trigonometric Fourier series expansion of f(x) is 2/(3π). What is the value of k?",
    options: [
      { key: "A", text: "1" },
      { key: "B", text: "1/2" },
      { key: "C", text: "1/3" },
      { key: "D", text: "1/4" },
    ],
    answer: { letters: ["B"] },
    solution: [
      "f(x) is the periodic square wave of height ±k and period 2π.",
      "It is odd, so the cosine coefficient a₃ = 0.",
      "Sine coefficient: b₃ = 4k/(3π) (the square wave's bₙ = 4k/(nπ) for odd n).",
      "a₃ + b₃ = 4k/(3π) = 2/(3π) → k = 1/2. Answer: (B).",
    ],
  },
  {
    id: "ce-2025-s1-q13",
    source: "GATE 2025 · CE (Set 1) · Q.13",
    year: 2025,
    type: "MCQ",
    marks: 1,
    question:
      "Which one of the following options is the correct Fourier series of the periodic function f(x) described below: f(x) = 0 if −2 < x < −1; 2k if −1 < x < 1; 0 if 1 < x < 2; period = 4.",
    options: [
      { key: "A", text: "f(x) = k/2 + (2k/π)(cos(πx/2) − (1/3)cos(3πx/2) + (1/5)cos(5πx/2) − + …)" },
      { key: "B", text: "f(x) = k/2 + (2k/π)(sin(πx/2) − (1/3)sin(3πx/2) + (1/5)sin(5πx/2) − + …)" },
      { key: "C", text: "f(x) = k + (4k/π)(cos(πx/2) − (1/3)cos(3πx/2) + (1/5)cos(5πx/2) − + …)" },
      { key: "D", text: "f(x) = k + (4k/π)(sin(πx/2) − (1/3)sin(3πx/2) + (1/5)sin(5πx/2) − + …)" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "f is even (symmetric about x = 0), so there are only cosine terms - (B) and (D) are out.",
      "Half-period L = 2. DC term a₀ = average = (2k × 2)/4 = k.",
      "aₙ = (1/L)∫ f cos(nπx/L) dx = (1/2)∫₋₁¹ 2k cos(nπx/2) dx = (4k/(nπ)) sin(nπ/2).",
      "sin(nπ/2) = 1, 0, −1, 0, 1… → (4k/π)(cos(πx/2) − (1/3)cos(3πx/2) + …). Answer: (C).",
    ],
  },
  {
    id: "ec-2026-q37",
    source: "GATE 2026 · EC · Q.37",
    year: 2026,
    type: "MCQ",
    marks: 2,
    question:
      "The continuous time signal x(t) is real, periodic with period T and satisfies the Dirichlet conditions. The Fourier series representation is x(t) = Σ aₙ e^(j2πnt/T), and x(t) satisfies x(t − T/2) = −x(t). For any integer m, which of the following options is correct?",
    options: [
      { key: "A", text: "a₂ₘ = 0" },
      { key: "B", text: "a₂ₘ = 1" },
      { key: "C", text: "a₂ₘ = a₂ₘ₊₁" },
      { key: "D", text: "a₂ₘ = −1" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Shifting by T/2 multiplies each coefficient by e^(−jπn) = (−1)ⁿ: x(t − T/2) has coefficients (−1)ⁿ aₙ.",
      "x(t − T/2) = −x(t) means (−1)ⁿ aₙ = −aₙ for every n.",
      "For even n this gives aₙ = −aₙ → aₙ = 0. Half-wave symmetry leaves only odd harmonics.",
      "Answer: (A). (The square wave in the lab is an example.)",
    ],
    load: { preset: 1 },
    loadLabel: "See half-wave symmetry in the lab",
  },
  {
    id: "ce-2023-s1-q25",
    source: "GATE 2023 · CE (Set 1) · Q.25",
    year: 2023,
    type: "MSQ",
    marks: 1,
    question:
      "The following function is defined over the interval [−L, L]: f(x) = px⁴ + qx⁵. If it is expressed as a Fourier series, f(x) = a₀ + Σ {aₙ sin(πx/L) + bₙ cos(πx/L)}, which options amongst the following are true?",
    options: [
      { key: "A", text: "aₙ, n = 1, 2, …, ∞ depend on p" },
      { key: "B", text: "aₙ, n = 1, 2, …, ∞ depend on q" },
      { key: "C", text: "bₙ, n = 1, 2, …, ∞ depend on p" },
      { key: "D", text: "bₙ, n = 1, 2, …, ∞ depend on q" },
    ],
    answer: { letters: ["B", "C"] },
    solution: [
      "Careful: here aₙ multiplies the SINE terms and bₙ the COSINE terms (the reverse of the usual names).",
      "px⁴ is even → it contributes only cosine terms (and a₀).",
      "qx⁵ is odd → it contributes only sine terms.",
      "So the sine coefficients aₙ depend on q, and the cosine coefficients bₙ depend on p. Answer: (B) and (C).",
    ],
  },
  {
    id: "ec-2025-q55",
    source: "GATE 2025 · EC · Q.55",
    year: 2025,
    type: "MSQ",
    marks: 2,
    question:
      "Let f(t) be a periodic signal with fundamental period T₀ > 0. Consider the signal y(t) = f(αt), where α > 1. The Fourier series expansions of f(t) and y(t) are f(t) = Σ cₖ e^(j2πkt/T₀) and y(t) = Σ dₖ e^(j2παkt/T₀). Which of the following statements is/are TRUE?",
    options: [
      { key: "A", text: "cₖ = dₖ for all k" },
      { key: "B", text: "y(t) is periodic with a fundamental period αT₀" },
      { key: "C", text: "cₖ = dₖ/α for all k" },
      { key: "D", text: "y(t) is periodic with a fundamental period T₀/α" },
    ],
    answer: { letters: ["A", "D"] },
    solution: [
      "y(t) = f(αt) = Σ cₖ e^(j2πk(αt)/T₀) - the same coefficients on exponentials at α times the frequency.",
      "Comparing with y(t) = Σ dₖ e^(j2παkt/T₀) gives dₖ = cₖ → (A) true, (C) false.",
      "Compressing time by α shortens the period: T₀/α → (D) true, (B) false.",
      "Answer: (A) and (D).",
    ],
  },
];
