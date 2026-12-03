import type { Pyq } from "../pyq";

/** Levelling PYQs, GATE CE 2024-2026 (official papers and keys). */
export const LEVELLING_PYQS: Pyq[] = [
  {
    id: "ce-2026-s1-q35",
    source: "GATE 2026 · CE (Set 1) · Q.35",
    year: 2026,
    type: "NAT",
    marks: 1,
    question:
      "The height of the plane of collimation of a levelling instrument is 100.000 m from a datum. The levelling instrument measures a Back Sight of 1.500 m on a vertically held staff at a ground point P. The reduced level (in m) of the ground point P with respect to the datum is ________________ (rounded off to three decimal places).",
    answer: { min: 98.5, max: 98.5, unit: "m" },
    solution: [
      "The plane of collimation is the height of instrument: HI = 100.000 m.",
      "The staff is upright, so P lies 1.500 m below the line of sight.",
      "RL of P = HI − reading = 100.000 − 1.500 = 98.500 m.",
      "(Being a back sight doesn't change the arithmetic - it only means P is where this setup's levelling continues from.)",
    ],
  },
  {
    id: "ce-2026-s1-q62",
    source: "GATE 2026 · CE (Set 1) · Q.62",
    year: 2026,
    type: "NAT",
    marks: 2,
    question:
      "The following consecutive readings (in m) were taken with a dumpy level and a levelling staff at a common interval of 20 m: 0.385; 1.030; 1.925; 2.825; 3.730; 4.850; 1.045; 2.005; 3.330; 4.580. The dumpy level was shifted after taking the sixth reading. The gradient (in %) of the ground between the first and the last location of the reading is ______ (in integer).",
    answer: { min: -5, max: -5, unit: "%" },
    solution: [
      "Book the readings: 0.385 is the first BS; 4.850 is an FS (the level moved after it); 1.045 is the BS on the same point; 4.580, the last, is an FS.",
      "ΣBS − ΣFS = (0.385 + 1.045) − (4.850 + 4.580) = 1.430 − 9.430 = −8.000 m. So the last point is 8 m below the first.",
      "Locations: the 6th and 7th readings are on the same change point, so 10 readings cover 9 points - 8 intervals of 20 m = 160 m.",
      "Gradient = −8.000 / 160 = −0.05 = −5 % (a falling gradient; the key also accepts 5).",
    ],
    load: { scenario: 4 },
    loadLabel: "Load this field book",
  },
  {
    id: "ce-2024-s2-q65",
    source: "GATE 2024 · CE (Set 2) · Q.65",
    year: 2024,
    type: "NAT",
    marks: 2,
    question:
      "Differential levelling is carried out from point P (BM: +200.000 m) to point R. The readings taken are: at P, back sight (−)2.050 (BM: +200.000 m); at Q, back sight 1.050 and fore sight 0.950 (Q is a change point); at R, fore sight (−)1.655. Reduced Level (in meters) of the point R is _____ (rounded off to 3 decimal places).",
    answer: { min: 199.704, max: 199.706, unit: "m" },
    solution: [
      "The negative readings at P and R mean the staff was inverted against overhead points.",
      "HI₁ = RL(P) + BS = 200.000 + (−2.050) = 197.950 m.",
      "RL(Q) = HI₁ − FS = 197.950 − 0.950 = 197.000 m.",
      "HI₂ = RL(Q) + BS = 197.000 + 1.050 = 198.050 m.",
      "RL(R) = HI₂ − FS = 198.050 − (−1.655) = 199.705 m.",
      "Check: ΣBS = −2.050 + 1.050 = −1.000 and ΣFS = 0.950 + (−1.655) = −0.705, so ΣBS − ΣFS = −0.295 m = 199.705 − 200.000 ✓.",
    ],
    load: { scenario: 5 },
    loadLabel: "Load this field book",
  },
  {
    id: "ce-2025-s1-q64",
    source: "GATE 2025 · CE (Set 1) · Q.64",
    year: 2025,
    type: "NAT",
    marks: 2,
    question:
      "In levelling between two points A and B on the opposite banks of a river, the readings are taken by setting the instrument both at A and B. With the level at A, the staff readings on A and B are 1.800 and 1.350; with the level at B, the staff readings on A and B are 1.450 and 0.950. If the RL of A is 150.000 m, the RL of B (in m) is _______________ (rounded off to 3 decimal places).",
    answer: { min: 150.47, max: 150.48, unit: "m" },
    solution: [
      "This is reciprocal levelling: average the two apparent differences to cancel collimation, curvature and refraction errors.",
      "Level at A: a₁ − b₁ = 1.800 − 1.350 = 0.450 m.",
      "Level at B: a₂ − b₂ = 1.450 − 0.950 = 0.500 m.",
      "True difference H = ½ (0.450 + 0.500) = 0.475 m; B reads less, so B is higher.",
      "RL(B) = 150.000 + 0.475 = 150.475 m.",
    ],
  },
  {
    id: "ce-2026-s1-q43",
    source: "GATE 2026 · CE (Set 1) · Q.43",
    year: 2026,
    type: "MCQ",
    marks: 2,
    question:
      "Locations P and Q are separated by a wide valley. The difference in levels of locations P and Q measured by a levelling instrument stationed near P is 3.0 m. The same instrument stationed near Q measures the difference in levels of locations P and Q as −1.0 m. Assume that the atmospheric refraction is same during the measurements. The true difference in levels (in m) of locations P and Q is",
    options: [
      { key: "A", text: "1.0" },
      { key: "B", text: "1.5" },
      { key: "C", text: "2.0" },
      { key: "D", text: "4.0" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Reciprocal levelling: the error e from collimation, curvature and refraction enters the two setups with opposite signs.",
      "Near P: H + e = 3.0. Near Q: H − e = −1.0.",
      "Adding: 2H = 2.0, so H = 1.0 m (and the error e = 2.0 m).",
      "Answer: (A).",
    ],
  },
  {
    id: "ce-2026-s2-q26",
    source: "GATE 2026 · CE (Set 2) · Q.26",
    year: 2026,
    type: "MCQ",
    marks: 1,
    question: "Which one of the following statements is TRUE with respect to levelling survey?",
    options: [
      { key: "A", text: "A level surface at all points is normal to the direction of the force of gravity." },
      { key: "B", text: "Two level surfaces can cross each other." },
      { key: "C", text: "Ellipsoid is an irregular surface approximating the physical surface of the Earth." },
      { key: "D", text: "Geoid is a regular surface approximating the physical surface of the Earth." },
    ],
    answer: { letters: ["A"] },
    solution: [
      "A level surface is an equipotential surface of gravity, so it is normal to the plumb line at every point - (A) is true.",
      "Two equipotential surfaces never meet, so (B) is false.",
      "The ellipsoid is the regular mathematical surface; the geoid is the irregular one (mean sea level extended under the land). (C) and (D) swap them.",
      "Answer: (A).",
    ],
  },
  {
    id: "ce-2025-s1-q26",
    source: "GATE 2025 · CE (Set 1) · Q.26",
    year: 2025,
    type: "MCQ",
    marks: 1,
    question:
      "If the horizontal distance between a staff point and the point of observation is d, the error due to the curvature of earth is proportional to",
    options: [
      { key: "A", text: "d" },
      { key: "B", text: "1/d" },
      { key: "C", text: "d²" },
      { key: "D", text: "1/d²" },
    ],
    answer: { letters: ["C"] },
    solution: [
      "The line of sight is tangent to the level surface; over distance d it rises above it by c, with (R + c)² = R² + d².",
      "So c ≈ d² / 2R (c is tiny compared with R) - proportional to d².",
      "With R = 6370 km: Cc = 0.0785 d² m for d in km.",
      "Answer: (C).",
    ],
  },
];
