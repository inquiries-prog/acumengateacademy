import type { Pyq } from "../pyq";

/** Hydraulic jump and open-channel PYQs, GATE CE 2023-2026 (official papers and keys). */
export const HYDRAULIC_JUMP_PYQS: Pyq[] = [
  {
    id: "ce-2025-s2-q16",
    source: "GATE 2025 · CE (Set 2) · Q.16",
    year: 2025,
    type: "MCQ",
    marks: 1,
    question: "A hydraulic jump occurs in an open channel when the slope of the channel changes from ______.",
    options: [
      { key: "A", text: "MILD slope to STEEP slope" },
      { key: "B", text: "STEEP slope to MILD slope" },
      { key: "C", text: "MILD slope to ZERO slope" },
      { key: "D", text: "STEEP slope to a STEEPER slope" },
    ],
    answer: { letters: ["B"] },
    solution: [
      "A jump forms only where supercritical flow (y < yc) has to become subcritical (y > yc).",
      "On a steep slope the normal depth is below yc (supercritical); on a mild slope it is above yc (subcritical).",
      "Steep → mild therefore forces a jump.",
      "Mild → steep passes smoothly through yc (M2 then S2); steep → steeper stays supercritical; mild → zero slope stays subcritical.",
      "Answer: (B).",
    ],
    load: { q: 2.5, n: 0.015, S1: 0.03, S2: 0.0003 },
    loadLabel: "See a steep → mild channel",
  },
  {
    id: "ce-2026-s1-q40",
    source: "GATE 2026 · CE (Set 1) · Q.40",
    year: 2026,
    type: "MCQ",
    marks: 2,
    question:
      "For a hydraulic jump formed in a rectangular horizontal channel, the sequent depth ratio is 2. The Froude number of supercritical stream is",
    options: [
      { key: "A", text: "√3" },
      { key: "B", text: "√5" },
      { key: "C", text: "√6" },
      { key: "D", text: "√8" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Sequent depth ratio: y₂/y₁ = ½ (√(1 + 8Fr₁²) − 1).",
      "Set y₂/y₁ = 2:  √(1 + 8Fr₁²) − 1 = 4  →  √(1 + 8Fr₁²) = 5.",
      "1 + 8Fr₁² = 25  →  Fr₁² = 3  →  Fr₁ = √3.",
      "Answer: (A).",
    ],
  },
  {
    id: "ce-2024-s1-q58",
    source: "GATE 2024 · CE (Set 1) · Q.58",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "A spillway has unit discharge of 7.5 m³/s/m. The flow depth at the downstream horizontal apron is 0.5 m. The tail water depth (in meters) required to form a hydraulic jump is __________ (rounded off to 2 decimal places).",
    answer: { min: 4.4, max: 4.7, unit: "m" },
    solution: [
      "The tailwater depth needed is the sequent depth of the supercritical flow on the apron (y₁ = 0.5 m, q = 7.5 m²/s).",
      "Fr₁ = q / √(g y₁³) = 7.5 / √(9.81 × 0.125) = 6.77.",
      "y₂ = (y₁/2)(√(1 + 8Fr₁²) − 1) = 0.25 × (√(1 + 8 × 45.86) − 1) = 0.25 × (19.18 − 1).",
      "y₂ ≈ 4.55 m  (official key: 4.40 to 4.70).",
    ],
  },
  {
    id: "ce-2023-s1-q60",
    source: "GATE 2023 · CE (Set 1) · Q.60",
    year: 2023,
    type: "NAT",
    marks: 2,
    question:
      "A hydraulic jump occurs in a 1.0 m wide horizontal, frictionless, rectangular channel, with a pre-jump depth of 0.2 m and a post-jump depth of 1.0 m. The value of g may be taken as 10 m/s². The values of the specific force at the pre-jump and post-jump sections are same and are equal to (in m³, rounded off to two decimal places) _____________ .",
    answer: { min: 0.6, max: 0.64, unit: "m³" },
    solution: [
      "Specific force (per unit width): M = q²/(g y) + y²/2, equal on both sides of the jump.",
      "Find q from the sequent-depth relation: y₁y₂(y₁ + y₂) = 2q²/g  →  0.2 × 1.0 × 1.2 = 2q²/10  →  q² = 1.2 m⁴/s².",
      "After the jump: M = 1.2/(10 × 1.0) + 1.0²/2 = 0.12 + 0.50 = 0.62 m³.",
      "Check before the jump: 1.2/(10 × 0.2) + 0.2²/2 = 0.60 + 0.02 = 0.62 m³ ✓  (official key: 0.60 to 0.64).",
    ],
  },
  {
    id: "ce-2025-s1-q60",
    source: "GATE 2025 · CE (Set 1) · Q.60",
    year: 2025,
    type: "NAT",
    marks: 2,
    question:
      "A hydraulic jump is formed in a 5 m wide rectangular channel, which has a horizontal bed and is carrying a discharge of 15 m³/s. The depth of water upstream of the jump is 0.5 m. The power dissipated by the jump (in kW) is ___________ (rounded off to the nearest integer). Note: Acceleration due to gravity = 9.81 m/s². Density of water = 1000 kg/m³. Kinetic energy correction factor = 1.0.",
    answer: { min: 69, max: 75, unit: "kW" },
    solution: [
      "q = Q/b = 15/5 = 3 m²/s.  Fr₁ = q / √(g y₁³) = 3 / √(9.81 × 0.125) = 2.709.",
      "y₂ = (y₁/2)(√(1 + 8Fr₁²) − 1) = 0.25 × (√59.71 − 1) = 1.682 m.",
      "Head loss ΔE = (y₂ − y₁)³ / (4 y₁ y₂) = (1.182)³ / (4 × 0.5 × 1.682) = 0.491 m.",
      "Power P = ρ g Q ΔE = 1000 × 9.81 × 15 × 0.491 ≈ 72.2 kW  (official key: 69 to 75).",
    ],
  },
  {
    id: "ce-2023-s1-q43",
    source: "GATE 2023 · CE (Set 1) · Q.43",
    year: 2023,
    type: "MCQ",
    marks: 2,
    question:
      "A very wide rectangular channel carries a discharge (Q) of 70 m³/s per meter width. Its bed slope changes from 0.0001 to 0.0009 at a point P. The Manning's roughness coefficient of the channel is 0.01. What water surface profile(s) exist(s) near the point P?",
    options: [
      { key: "A", text: "M2 and S2" },
      { key: "B", text: "M2 only" },
      { key: "C", text: "S2 only" },
      { key: "D", text: "S2 and hydraulic jump" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Critical depth: yc = (q²/g)^(1/3) = (70² / 9.81)^(1/3) = 7.93 m.",
      "Normal depth (wide channel, Manning): yn = (q n / √S)^(3/5).",
      "Upstream, S = 0.0001: yn₁ = (70 × 0.01 / 0.01)^0.6 = 12.80 m > yc → mild.",
      "Downstream, S = 0.0009: yn₂ = (0.7 / 0.03)^0.6 = 6.62 m < yc → steep.",
      "Mild → steep: the flow passes through critical depth at P, drawing down along an M2 curve upstream and an S2 curve downstream. No jump.",
      "Answer: (A).",
    ],
    load: { q: 70, n: 0.01, S1: 0.0001, S2: 0.0009 },
    loadLabel: "Load this channel into the lab",
  },
];
