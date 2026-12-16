/**
 * 2-D vector fields for the Vector Calculus chapter lab: each field with
 * its exact divergence ∂P/∂x + ∂Q/∂y and curl (k-component) ∂Q/∂x − ∂P/∂y,
 * a potential φ where one exists, and numerical circulation / flux round a
 * circle for checking Green's and Gauss's theorems.
 */

export interface Field2 {
  key: string;
  label: string;
  F: (x: number, y: number) => [number, number];
  div: (x: number, y: number) => number;
  curl: (x: number, y: number) => number;
  divText: string;
  curlText: string;
  /** F = ∇φ when the field is conservative. */
  phi?: (x: number, y: number) => number;
  phiText?: string;
}

export const FIELDS: Field2[] = [
  { key: "vortex", label: "(−y, x): rotation", F: (x, y) => [-y, x], div: () => 0, curl: () => 2, divText: "0", curlText: "2" },
  { key: "source", label: "(x, y): source", F: (x, y) => [x, y], div: () => 2, curl: () => 0, divText: "2", curlText: "0", phi: (x, y) => (x * x + y * y) / 2, phiText: "(x² + y²)/2" },
  { key: "sink", label: "(−x, −y): sink", F: (x, y) => [-x, -y], div: () => -2, curl: () => 0, divText: "−2", curlText: "0", phi: (x, y) => -(x * x + y * y) / 2, phiText: "−(x² + y²)/2" },
  { key: "shear", label: "(y, 0): shear flow", F: (_x, y) => [y, 0], div: () => 0, curl: () => -1, divText: "0", curlText: "−1" },
  { key: "saddle", label: "(x, −y): saddle flow", F: (x, y) => [x, -y], div: () => 0, curl: () => 0, divText: "0", curlText: "0", phi: (x, y) => (x * x - y * y) / 2, phiText: "(x² − y²)/2" },
  { key: "spiral", label: "(x − y, x + y): spiral out", F: (x, y) => [x - y, x + y], div: () => 2, curl: () => 2, divText: "2", curlText: "2" },
  {
    key: "mixed",
    label: "(x² − y, x + y²)",
    F: (x, y) => [x * x - y, x + y * y],
    div: (x, y) => 2 * x + 2 * y,
    curl: () => 2,
    divText: "2x + 2y",
    curlText: "2",
  },
  {
    key: "wave",
    label: "(sin y, sin x)",
    F: (x, y) => [Math.sin(y), Math.sin(x)],
    div: () => 0,
    curl: (x, y) => Math.cos(x) - Math.cos(y),
    divText: "0",
    curlText: "cos x − cos y",
  },
];

/**
 * ∮ F·dr (circulation, anticlockwise) and ∮ F·n̂ ds (outward flux) round the
 * circle of radius R centred at (cx, cy), by the midpoint rule in θ.
 */
export function circleIntegrals(f: Field2, cx: number, cy: number, R: number, n = 720) {
  let circ = 0;
  let flux = 0;
  const d = (2 * Math.PI) / n;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * d;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const [P, Q] = f.F(cx + R * c, cy + R * s);
    circ += (P * -s + Q * c) * R * d;
    flux += (P * c + Q * s) * R * d;
  }
  return { circ, flux };
}

/** ∬ over the disk of g(x, y) dA, in polar coordinates (midpoint rule). */
export function diskIntegral(g: (x: number, y: number) => number, cx: number, cy: number, R: number, nr = 80, nt = 160) {
  let s = 0;
  const dr = R / nr;
  const dt = (2 * Math.PI) / nt;
  for (let i = 0; i < nr; i++) {
    const r = (i + 0.5) * dr;
    for (let j = 0; j < nt; j++) {
      const t = (j + 0.5) * dt;
      s += g(cx + r * Math.cos(t), cy + r * Math.sin(t)) * r * dr * dt;
    }
  }
  return s;
}
