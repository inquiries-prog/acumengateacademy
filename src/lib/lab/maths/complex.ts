/**
 * Complex numbers for the Complex Analysis chapter lab: arithmetic, the
 * maps drawn in the conformal-mapping simulator (with whether each is
 * analytic), contour integrals round circles, residues at poles and the
 * series used in the convergence simulator.
 */

export type Cx = [number, number];

export const add = (a: Cx, b: Cx): Cx => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Cx, b: Cx): Cx => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const div = (a: Cx, b: Cx): Cx => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
export const cexp = (z: Cx): Cx => [Math.exp(z[0]) * Math.cos(z[1]), Math.exp(z[0]) * Math.sin(z[1])];
export const abs = (z: Cx) => Math.hypot(z[0], z[1]);

export function fmtC(z: Cx, d = 3): string {
  const r = (v: number) => {
    const x = Number(v.toFixed(d));
    return Object.is(x, -0) ? 0 : x;
  };
  const re = r(z[0]);
  const im = r(z[1]);
  if (im === 0) return String(re).replace("-", "−");
  if (re === 0) return `${String(im).replace("-", "−")}i`;
  return `${String(re).replace("-", "−")} ${im < 0 ? "−" : "+"} ${Math.abs(im)}i`;
}

// ---------- Maps for the conformal-mapping view ----------

export interface CMap {
  key: string;
  label: string;
  f: (z: Cx) => Cx;
  /** Where it is analytic, in words. "nowhere" for z̄ and |z|². */
  analytic: string;
  /** Analytic at this point? */
  isAnalyticAt: (z: Cx) => boolean;
  /** f′(z) where analytic. */
  df?: (z: Cx) => Cx;
}

export const MAPS: CMap[] = [
  { key: "sq", label: "z²", f: (z) => mul(z, z), analytic: "everywhere (entire)", isAnalyticAt: () => true, df: (z) => [2 * z[0], 2 * z[1]] },
  { key: "exp", label: "eᶻ", f: cexp, analytic: "everywhere (entire)", isAnalyticAt: () => true, df: cexp },
  { key: "inv", label: "1/z", f: (z) => div([1, 0], z), analytic: "everywhere except z = 0", isAnalyticAt: (z) => abs(z) > 1e-9, df: (z) => div([-1, 0], mul(z, z)) },
  {
    key: "sin",
    label: "sin z",
    f: (z) => [Math.sin(z[0]) * Math.cosh(z[1]), Math.cos(z[0]) * Math.sinh(z[1])],
    analytic: "everywhere (entire)",
    isAnalyticAt: () => true,
    df: (z) => [Math.cos(z[0]) * Math.cosh(z[1]), -Math.sin(z[0]) * Math.sinh(z[1])],
  },
  {
    key: "mob",
    label: "(z − 1)/(z + 1)",
    f: (z) => div(sub(z, [1, 0]), add(z, [1, 0])),
    analytic: "everywhere except z = −1",
    isAnalyticAt: (z) => abs(add(z, [1, 0])) > 1e-9,
    df: (z) => div([2, 0], mul(add(z, [1, 0]), add(z, [1, 0]))),
  },
  { key: "conj", label: "z̄ = x − iy", f: (z) => [z[0], -z[1]], analytic: "nowhere (CR fails everywhere)", isAnalyticAt: () => false },
  { key: "mod2", label: "|z|² = x² + y²", f: (z) => [z[0] * z[0] + z[1] * z[1], 0], analytic: "nowhere (CR holds only at z = 0)", isAnalyticAt: () => false },
];

/** u, v partial derivatives by central differences. */
export function partials(f: (z: Cx) => Cx, z: Cx, h = 1e-5) {
  const [u1, v1] = f([z[0] + h, z[1]]);
  const [u2, v2] = f([z[0] - h, z[1]]);
  const [u3, v3] = f([z[0], z[1] + h]);
  const [u4, v4] = f([z[0], z[1] - h]);
  return { ux: (u1 - u2) / (2 * h), vx: (v1 - v2) / (2 * h), uy: (u3 - u4) / (2 * h), vy: (v3 - v4) / (2 * h) };
}

// ---------- Contour integrals ----------

/** ∮ g(z) dz round the circle |z − c| = R, anticlockwise (midpoint rule in θ - spectrally accurate for smooth g). */
export function circleIntegral(g: (z: Cx) => Cx, c: Cx, R: number, n = 1024): Cx {
  let s: Cx = [0, 0];
  const d = (2 * Math.PI) / n;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * d;
    const z: Cx = [c[0] + R * Math.cos(t), c[1] + R * Math.sin(t)];
    const dz: Cx = [-R * Math.sin(t) * d, R * Math.cos(t) * d];
    s = add(s, mul(g(z), dz));
  }
  return s;
}

/** Numerators f(z) for Cauchy's integral formula ∮ f(z)/(z − a)ⁿ dz = 2πi f⁽ⁿ⁻¹⁾(a)/(n − 1)!. */
export const NUMERATORS: { key: string; label: string; f: (z: Cx) => Cx; d1: (z: Cx) => Cx }[] = [
  { key: "one", label: "1", f: () => [1, 0], d1: () => [0, 0] },
  { key: "z", label: "z", f: (z) => z, d1: () => [1, 0] },
  { key: "z2", label: "z² + 1", f: (z) => add(mul(z, z), [1, 0]), d1: (z) => [2 * z[0], 2 * z[1]] },
  { key: "exp", label: "eᶻ", f: cexp, d1: cexp },
  { key: "cos", label: "cos z", f: (z) => [Math.cos(z[0]) * Math.cosh(z[1]), -Math.sin(z[0]) * Math.sinh(z[1])], d1: (z) => [-Math.sin(z[0]) * Math.cosh(z[1]), -Math.cos(z[0]) * Math.sinh(z[1])] },
];

// ---------- Residues of the Laurent-series functions ----------

export interface PoleFn {
  key: string;
  label: string;
  f: (z: Cx, a: Cx, b: Cx) => Cx;
  /** Residues at a and b (b may be unused). */
  res: (a: Cx, b: Cx) => [Cx, Cx | null];
  orders: [number, number | null];
}

export const POLE_FNS: PoleFn[] = [
  {
    key: "two",
    label: "1 / ((z − a)(z − b))",
    f: (z, a, b) => div([1, 0], mul(sub(z, a), sub(z, b))),
    res: (a, b) => [div([1, 0], sub(a, b)), div([1, 0], sub(b, a))],
    orders: [1, 1],
  },
  {
    key: "double",
    label: "1 / ((z − a)²(z − b))",
    f: (z, a, b) => div([1, 0], mul(mul(sub(z, a), sub(z, a)), sub(z, b))),
    // Res at the double pole a: d/dz [1/(z − b)] at a = −1/(a − b)²; at b: 1/(b − a)².
    res: (a, b) => {
      const d = sub(a, b);
      const d2 = mul(d, d);
      return [div([-1, 0], d2), div([1, 0], d2)];
    },
    orders: [2, 1],
  },
  {
    key: "exp",
    label: "eᶻ / (z − a)",
    f: (z, a) => div(cexp(z), sub(z, a)),
    res: (a) => [cexp(a), null],
    orders: [1, null],
  },
];

// ---------- Series ----------

export interface Series {
  key: string;
  label: string;
  param: { label: string; min: number; max: number; step: number; init: number };
  term: (n: number, p: number) => number;
  /** Whether Σ converges, and the test that decides it. */
  verdict: (p: number) => { conv: boolean; abs?: boolean; test: string; sum?: number };
  /** The ratio-test limit L = lim |aₙ₊₁/aₙ| (NaN if it doesn't apply cleanly). */
  L: (p: number) => number;
}

const fact = (n: number) => {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
};

export const SERIES: Series[] = [
  {
    key: "geo",
    label: "Geometric Σ rⁿ⁻¹",
    param: { label: "Ratio r", min: -1.5, max: 1.5, step: 0.05, init: 0.6 },
    term: (n, r) => Math.pow(r, n - 1),
    verdict: (r) => (Math.abs(r) < 1 ? { conv: true, abs: true, test: "|r| < 1", sum: 1 / (1 - r) } : { conv: false, test: "|r| ≥ 1: terms don't → 0" }),
    L: (r) => Math.abs(r),
  },
  {
    key: "p",
    label: "p-series Σ 1/nᵖ",
    param: { label: "Power p", min: 0.3, max: 3, step: 0.05, init: 2 },
    term: (n, p) => 1 / Math.pow(n, p),
    verdict: (p) => (p > 1 ? { conv: true, abs: true, test: "p-test: p > 1", sum: Math.abs(p - 2) < 1e-9 ? (Math.PI * Math.PI) / 6 : undefined } : { conv: false, test: "p-test: p ≤ 1 (p = 1 is the harmonic series)" }),
    L: () => 1,
  },
  {
    key: "alt",
    label: "Alternating Σ (−1)ⁿ⁺¹/nᵖ",
    param: { label: "Power p", min: 0.3, max: 3, step: 0.05, init: 1 },
    term: (n, p) => (n % 2 ? 1 : -1) / Math.pow(n, p),
    verdict: (p) =>
      p > 1
        ? { conv: true, abs: true, test: "absolutely (Σ 1/nᵖ converges)" }
        : { conv: true, abs: false, test: "Leibniz test: terms decrease to 0 - conditionally convergent", sum: Math.abs(p - 1) < 1e-9 ? Math.log(2) : undefined },
    L: () => 1,
  },
  {
    key: "nratio",
    label: "Σ n·xⁿ (ratio test)",
    param: { label: "x", min: 0.1, max: 1.3, step: 0.05, init: 0.5 },
    term: (n, x) => n * Math.pow(x, n),
    verdict: (x) => (x < 1 ? { conv: true, abs: true, test: "ratio test: L = x < 1", sum: x / ((1 - x) * (1 - x)) } : { conv: false, test: "ratio test: L = x ≥ 1 (terms don't → 0)" }),
    L: (x) => x,
  },
  {
    key: "fact",
    label: "Σ n!·rⁿ / nⁿ (ratio → r/e)",
    param: { label: "r", min: 0.5, max: 3.5, step: 0.05, init: 2 },
    term: (n, r) => {
      let v = 1;
      for (let k = 1; k <= n; k++) v *= (k * r) / n;
      return v;
    },
    verdict: (r) => (r < Math.E ? { conv: true, abs: true, test: `ratio test: L = r/e = ${(r / Math.E).toFixed(3)} < 1` } : { conv: false, test: `ratio test: L = r/e = ${(r / Math.E).toFixed(3)} ≥ 1` }),
    L: (r) => r / Math.E,
  },
  {
    key: "exp",
    label: "Σ rⁿ / n! (= eʳ − 1)",
    param: { label: "r", min: 0.5, max: 5, step: 0.1, init: 2 },
    term: (n, r) => Math.pow(r, n) / fact(n),
    verdict: (r) => ({ conv: true, abs: true, test: "ratio test: L = 0 for every r (R = ∞)", sum: Math.exp(r) - 1 }),
    L: () => 0,
  },
];
