/**
 * Probability and statistics for the Probability & Statistics chapter lab:
 * descriptive statistics, the standard distributions (pmf / pdf / cdf), and
 * least-squares regression. Formulas are the textbook ones GATE uses.
 */

// ---------- Descriptive statistics ----------

export function describe(data: number[]) {
  const n = data.length;
  if (!n) return null;
  const s = [...data].sort((a, b) => a - b);
  const mean = s.reduce((a, b) => a + b, 0) / n;
  const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  const freq = new Map<number, number>();
  for (const v of s) freq.set(v, (freq.get(v) ?? 0) + 1);
  const top = Math.max(...freq.values());
  const modes = top > 1 ? [...freq].filter(([, f]) => f === top).map(([v]) => v) : [];
  const ss = s.reduce((a, v) => a + (v - mean) ** 2, 0);
  const varPop = ss / n;
  const varSample = n > 1 ? ss / (n - 1) : NaN;
  // Quartiles as the medians of the lower and upper halves (the method most textbooks use).
  const med = (a: number[]) => (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2);
  const lower = s.slice(0, Math.floor(n / 2));
  const upper = s.slice(Math.ceil(n / 2));
  const q1 = lower.length ? med(lower) : s[0];
  const q3 = upper.length ? med(upper) : s[n - 1];
  return { n, sorted: s, mean, median, modes, varPop, sdPop: Math.sqrt(varPop), varSample, sdSample: Math.sqrt(varSample), q1, q3, min: s[0], max: s[n - 1], sumSq: s.reduce((a, v) => a + v * v, 0) };
}

// ---------- Special functions ----------

/** erf(x), Abramowitz & Stegun 7.1.26 (error < 1.5e-7). */
export function erf(x: number): number {
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
export const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

function logFact(n: number) {
  let s = 0;
  for (let i = 2; i <= n; i++) s += Math.log(i);
  return s;
}
export function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  return Math.round(Math.exp(logFact(n) - logFact(r) - logFact(n - r)));
}
export function nPr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  return Math.round(Math.exp(logFact(n) - logFact(n - r)));
}

// ---------- Distributions ----------

export type DistKey = "binom" | "poisson" | "geom" | "uniform" | "exp" | "normal";

export interface Dist {
  key: DistKey;
  label: string;
  discrete: boolean;
  params: { key: string; label: string; min: number; max: number; step: number; init: number }[];
  /** pmf (discrete) or pdf (continuous). */
  f: (x: number, p: number[]) => number;
  cdf: (x: number, p: number[]) => number;
  mean: (p: number[]) => number;
  variance: (p: number[]) => number;
  range: (p: number[]) => [number, number];
  formula: string;
}

export const DISTS: Dist[] = [
  {
    key: "binom",
    label: "Binomial B(n, p)",
    discrete: true,
    params: [
      { key: "n", label: "Trials n", min: 1, max: 40, step: 1, init: 10 },
      { key: "p", label: "Success probability p", min: 0.01, max: 0.99, step: 0.01, init: 0.5 },
    ],
    f: (k, [n, p]) => (k < 0 || k > n || k % 1 ? 0 : nCr(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k)),
    cdf: (x, [n, p]) => {
      let s = 0;
      for (let k = 0; k <= Math.min(n, Math.floor(x)); k++) s += nCr(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
      return s;
    },
    mean: ([n, p]) => n * p,
    variance: ([n, p]) => n * p * (1 - p),
    range: ([n]) => [0, n],
    formula: "P(X = k) = ⁿCₖ pᵏ (1 − p)ⁿ⁻ᵏ",
  },
  {
    key: "poisson",
    label: "Poisson(λ)",
    discrete: true,
    params: [{ key: "l", label: "Rate λ", min: 0.2, max: 15, step: 0.1, init: 3 }],
    f: (k, [l]) => (k < 0 || k % 1 ? 0 : Math.exp(-l + k * Math.log(l) - logFact(k))),
    cdf: (x, [l]) => {
      let s = 0;
      for (let k = 0; k <= Math.floor(x); k++) s += Math.exp(-l + k * Math.log(l) - logFact(k));
      return s;
    },
    mean: ([l]) => l,
    variance: ([l]) => l,
    range: ([l]) => [0, Math.max(8, Math.ceil(l + 4.5 * Math.sqrt(l)))],
    formula: "P(X = k) = e^(−λ) λᵏ / k!",
  },
  {
    key: "geom",
    label: "Geometric (trials to 1st success)",
    discrete: true,
    params: [{ key: "p", label: "Success probability p", min: 0.05, max: 0.95, step: 0.01, init: 0.3 }],
    f: (k, [p]) => (k < 1 || k % 1 ? 0 : Math.pow(1 - p, k - 1) * p),
    cdf: (x, [p]) => (x < 1 ? 0 : 1 - Math.pow(1 - p, Math.floor(x))),
    mean: ([p]) => 1 / p,
    variance: ([p]) => (1 - p) / (p * p),
    range: ([p]) => [1, Math.max(8, Math.ceil(5 / p))],
    formula: "P(X = k) = (1 − p)ᵏ⁻¹ p, k = 1, 2, …",
  },
  {
    key: "uniform",
    label: "Uniform U(a, b)",
    discrete: false,
    params: [
      { key: "a", label: "a", min: -5, max: 4, step: 0.5, init: 0 },
      { key: "b", label: "b", min: -4, max: 6, step: 0.5, init: 4 },
    ],
    f: (x, [a, b]) => (b > a && x >= a && x <= b ? 1 / (b - a) : 0),
    cdf: (x, [a, b]) => (b <= a ? NaN : x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a)),
    mean: ([a, b]) => (a + b) / 2,
    variance: ([a, b]) => ((b - a) * (b - a)) / 12,
    range: ([a, b]) => [Math.min(a, b) - 1, Math.max(a, b) + 1],
    formula: "f(x) = 1/(b − a) on [a, b]",
  },
  {
    key: "exp",
    label: "Exponential(λ)",
    discrete: false,
    params: [{ key: "l", label: "Rate λ", min: 0.1, max: 3, step: 0.05, init: 1 }],
    f: (x, [l]) => (x < 0 ? 0 : l * Math.exp(-l * x)),
    cdf: (x, [l]) => (x < 0 ? 0 : 1 - Math.exp(-l * x)),
    mean: ([l]) => 1 / l,
    variance: ([l]) => 1 / (l * l),
    range: ([l]) => [0, Math.max(3, 6 / l)],
    formula: "f(x) = λe^(−λx), x ≥ 0 · memoryless",
  },
  {
    key: "normal",
    label: "Normal N(μ, σ²)",
    discrete: false,
    params: [
      { key: "m", label: "Mean μ", min: -3, max: 3, step: 0.1, init: 0 },
      { key: "s", label: "Std dev σ", min: 0.2, max: 3, step: 0.05, init: 1 },
    ],
    f: (x, [m, s]) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI)),
    cdf: (x, [m, s]) => Phi((x - m) / s),
    mean: ([m]) => m,
    variance: ([, s]) => s * s,
    range: ([m, s]) => [m - 4 * s, m + 4 * s],
    formula: "f(x) = e^(−(x − μ)²/2σ²) / (σ√(2π))",
  },
];

/** P(a ≤ X ≤ b) - for a discrete X both ends are included. */
export function intervalProb(d: Dist, p: number[], a: number, b: number): number {
  if (b < a) return 0;
  if (d.discrete) return d.cdf(Math.floor(b), p) - d.cdf(Math.ceil(a) - 1, p);
  return d.cdf(b, p) - d.cdf(a, p);
}

// ---------- Regression ----------

export function regression(pts: [number, number][]) {
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of pts) {
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
    sxy += (x - mx) * (y - my);
  }
  const byx = sxx > 1e-12 ? sxy / sxx : NaN;
  const bxy = syy > 1e-12 ? sxy / syy : NaN;
  const r = sxx > 1e-12 && syy > 1e-12 ? sxy / Math.sqrt(sxx * syy) : NaN;
  const sse = Number.isFinite(byx) ? pts.reduce((s, [x, y]) => s + (y - (my + byx * (x - mx))) ** 2, 0) : NaN;
  return { n, mx, my, sxx, syy, sxy, cov: sxy / n, sx: Math.sqrt(sxx / n), sy: Math.sqrt(syy / n), byx, bxy, r, sse };
}

/** A small deterministic pseudo-random generator, so preset data is the same every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
