import type { Pyq } from "../pyq";

/** Time-response PYQs, GATE EE/EC 2022-2026 (official papers and keys). */
export const STEP_RESPONSE_PYQS: Pyq[] = [
  {
    id: "ee-2024-q21",
    source: "GATE 2024 · EE · Q.21",
    year: 2024,
    type: "MCQ",
    marks: 1,
    question:
      "Consider the standard second-order system of the form ωn² / (s² + 2ζωn s + ωn²) with the poles p and p* having negative real parts. The poles make an angle θ with the negative real axis. Now consider two such second-order systems: System 1: ωn = 3 rad/sec and θ = 60°. System 2: ωn = 1 rad/sec and θ = 70°. Which one of the following statements is correct?",
    options: [
      { key: "A", text: "Settling time of System 1 is more than that of System 2." },
      { key: "B", text: "Settling time of System 2 is more than that of System 1." },
      { key: "C", text: "Settling times of both the systems are the same." },
      { key: "D", text: "Settling time cannot be computed from the given information." },
    ],
    answer: { letters: ["B"] },
    solution: [
      "The pole angle from the negative real axis is θ = cos⁻¹ζ, so ζ = cos θ.",
      "Settling time ts ≈ 4/(ζωn) = 4/(ωn cos θ).",
      "System 1: ζωn = 3 × cos 60° = 1.5 → ts ≈ 2.67 s.",
      "System 2: ζωn = 1 × cos 70° = 0.342 → ts ≈ 11.7 s.",
      "System 2 takes longer. Answer: (B).",
    ],
    load: { z: 0.342, wn: 1 },
    loadLabel: "Load System 2",
  },
  {
    id: "ec-2022-q50",
    source: "GATE 2022 · EC · Q.50",
    year: 2022,
    type: "MSQ",
    marks: 2,
    question:
      "Two linear time-invariant systems with transfer functions G₁(s) = 10 / (s² + s + 1) and G₂(s) = 10 / (s² + √10 s + 10) have unit step responses y₁(t) and y₂(t), respectively. Which of the following statements is/are true?",
    options: [
      { key: "A", text: "y₁(t) and y₂(t) have the same percentage peak overshoot." },
      { key: "B", text: "y₁(t) and y₂(t) have the same steady-state value." },
      { key: "C", text: "y₁(t) and y₂(t) have the same damped frequency of oscillation." },
      { key: "D", text: "y₁(t) and y₂(t) have the same 2% settling time." },
    ],
    answer: { letters: ["A"] },
    solution: [
      "G₁: ωn² = 1 → ωn = 1, 2ζωn = 1 → ζ = 0.5.",
      "G₂: ωn² = 10 → ωn = √10, 2ζωn = √10 → ζ = 0.5.",
      "Overshoot depends only on ζ, so it's the same (16.3%) → (A) true.",
      "Steady state = G(0): 10/1 = 10 versus 10/10 = 1 → (B) false.",
      "ωd = ωn√(1−ζ²): 0.866 versus 2.74 rad/s → (C) false.",
      "ts ≈ 4/(ζωn): 8 s versus 2.53 s → (D) false. Answer: (A).",
    ],
    load: { z: 0.5, wn: 1 },
    loadLabel: "Load G₁ (ζ = 0.5, ωn = 1)",
  },
  {
    id: "ee-2026-q13",
    source: "GATE 2026 · EE · Q.13",
    year: 2026,
    type: "MCQ",
    marks: 1,
    question:
      "The Laplace transform of the step response of a system is given by Y(s) = 100 / (s(s + 100)). The rise time is defined as the time taken for the response to go from 0.1 to 0.9 of its final value. The settling time is defined as the time taken for the response to reach 0.98 of its final value. For this system, the rise time (Tr), settling time (Ts), and time constant (Tc), all expressed in seconds, are",
    options: [
      { key: "A", text: "Tr = 0.022, Ts = 0.04, Tc = 0.01" },
      { key: "B", text: "Tr = 0.22, Ts = 0.404, Tc = 0.01" },
      { key: "C", text: "Tr = 2.2, Ts = 4.04, Tc = 1.01" },
      { key: "D", text: "Tr = 22, Ts = 40.4, Tc = 10.1" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Y(s) = 100/(s(s+100)) is the step response of the first-order system 1/(1 + s/100): y(t) = 1 − e^(−t/τ).",
      "Time constant τ = 1/100 = 0.01 s.",
      "10% → 90%: t = τ ln 9 = 2.197τ ≈ 0.022 s.",
      "98%: t = τ ln 50 ≈ 3.91τ ≈ 0.04 s (the 4τ rule).",
      "Answer: (A).",
    ],
  },
  {
    id: "ec-2025-q36",
    source: "GATE 2025 · EC · Q.36",
    year: 2025,
    type: "MCQ",
    marks: 2,
    question:
      "Let G(s) = 1/(10s²) be the transfer function of a second-order system. A controller M(s) is connected to the system G(s) in series, with unity negative feedback. Consider the following statements. (i) There exists no controller of the form M(s) = K_I/s, where K_I is a positive real number, such that the closed loop system is stable. (ii) There exists at least one controller of the form M(s) = K_P + sK_D, where K_P and K_D are positive real numbers, such that the closed loop system is stable. Which one of the following options is correct?",
    options: [
      { key: "A", text: "(i) is TRUE and (ii) is FALSE" },
      { key: "B", text: "(i) is FALSE and (ii) is TRUE" },
      { key: "C", text: "Both (i) and (ii) are FALSE" },
      { key: "D", text: "Both (i) and (ii) are TRUE" },
    ],
    answer: { letters: ["D"] },
    solution: [
      "Closed-loop characteristic equation: 1 + M(s)G(s) = 0.",
      "(i) M = K_I/s: 10s³ + K_I = 0. The s² and s terms are missing, so by Routh it can never be stable → (i) TRUE.",
      "(ii) M = K_P + sK_D: 10s² + K_D s + K_P = 0. A second-order polynomial with all coefficients positive is stable → (ii) TRUE.",
      "In second-order form: ωn² = K_P/10 and 2ζωn = K_D/10, so the derivative gain sets the damping.",
      "Answer: (D).",
    ],
  },
];
