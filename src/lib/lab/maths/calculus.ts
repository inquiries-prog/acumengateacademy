/**
 * Calculus for the Calculus chapter lab: mean-value points, improper
 * integrals, stationary points of f(x, y), line and double integrals, and
 * Taylor coefficients. Everything here is exact or converged numerics - the
 * labs draw Riemann sums separately, so a student can see the approximation
 * next to the true value.
 */

/** Every root of g on [a, b], by sign changes on a fine grid refined with bisection. */
export function roots(g: (x: number) => number, a: number, b: number, n = 800): number[] {
  const out: number[] = [];
  let x0 = a;
  let g0 = g(x0);
  for (let i = 1; i <= n; i++) {
    const x1 = a + ((b - a) * i) / n;
    const g1 = g(x1);
    if (Number.isFinite(g0) && Number.isFinite(g1)) {
      if (g0 === 0) out.push(x0);
      else if (g0 * g1 < 0) {
        let lo = x0;
        let hi = x1;
        let glo = g0;
        for (let k = 0; k < 60; k++) {
          const mid = (lo + hi) / 2;
          const gm = g(mid);
          if (gm === 0) {
            lo = hi = mid;
            break;
          }
          if (glo * gm < 0) hi = mid;
          else {
            lo = mid;
            glo = gm;
          }
        }
        out.push((lo + hi) / 2);
      }
    }
    x0 = x1;
    g0 = g1;
  }
  // Drop near-duplicates (a root exactly on a grid point can be found twice).
  return out.filter((r, i) => i === 0 || Math.abs(r - out[i - 1]) > 1e-6);
}

/** Composite Simpson's rule (n even). */
export function simpson(f: (x: number) => number, a: number, b: number, n = 400): number {
  if (n % 2) n++;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}

/** ∫ from lo to hi of x^(−p) dx, for 0 < lo < hi. */
export function powerIntegral(p: number, lo: number, hi: number): number {
  if (Math.abs(p - 1) < 1e-12) return Math.log(hi / lo);
  return (Math.pow(hi, 1 - p) - Math.pow(lo, 1 - p)) / (1 - p);
}

// ---------- Functions of two variables ----------

export interface Surface {
  key: string;
  label: string;
  f: (x: number, y: number) => number;
  /** Exact first and second partials. */
  fx: (x: number, y: number) => number;
  fy: (x: number, y: number) => number;
  fxx: (x: number, y: number) => number;
  fyy: (x: number, y: number) => number;
  fxy: (x: number, y: number) => number;
  /** Every stationary point in the window, worked out by hand. */
  stationary: [number, number][];
  /** Half-width of the plotted square. */
  R: number;
}

export const SURFACES: Surface[] = [
  {
    key: "bowl",
    label: "x² + y²",
    f: (x, y) => x * x + y * y,
    fx: (x) => 2 * x,
    fy: (_x, y) => 2 * y,
    fxx: () => 2,
    fyy: () => 2,
    fxy: () => 0,
    stationary: [[0, 0]],
    R: 2,
  },
  {
    key: "saddle",
    label: "x² − y²",
    f: (x, y) => x * x - y * y,
    fx: (x) => 2 * x,
    fy: (_x, y) => -2 * y,
    fxx: () => 2,
    fyy: () => -2,
    fxy: () => 0,
    stationary: [[0, 0]],
    R: 2,
  },
  {
    key: "gate",
    label: "x³ + y³ − 3xy",
    f: (x, y) => x ** 3 + y ** 3 - 3 * x * y,
    fx: (x, y) => 3 * x * x - 3 * y,
    fy: (x, y) => 3 * y * y - 3 * x,
    fxx: (x) => 6 * x,
    fyy: (_x, y) => 6 * y,
    fxy: () => -3,
    stationary: [
      [0, 0],
      [1, 1],
    ],
    R: 1.8,
  },
  {
    key: "double",
    label: "x⁴ − 2x² + y²",
    f: (x, y) => x ** 4 - 2 * x * x + y * y,
    fx: (x) => 4 * x ** 3 - 4 * x,
    fy: (_x, y) => 2 * y,
    fxx: (x) => 12 * x * x - 4,
    fyy: () => 2,
    fxy: () => 0,
    stationary: [
      [-1, 0],
      [0, 0],
      [1, 0],
    ],
    R: 1.8,
  },
  {
    key: "dome",
    label: "4 − x² − 2y²",
    f: (x, y) => 4 - x * x - 2 * y * y,
    fx: (x) => -2 * x,
    fy: (_x, y) => -4 * y,
    fxx: () => -2,
    fyy: () => -4,
    fxy: () => 0,
    stationary: [[0, 0]],
    R: 2,
  },
  {
    key: "flat",
    label: "x⁴ + y⁴ (D = 0)",
    f: (x, y) => x ** 4 + y ** 4,
    fx: (x) => 4 * x ** 3,
    fy: (_x, y) => 4 * y ** 3,
    fxx: (x) => 12 * x * x,
    fyy: (_x, y) => 12 * y * y,
    fxy: () => 0,
    stationary: [[0, 0]],
    R: 1.5,
  },
];

export type Classification = "min" | "max" | "saddle" | "inconclusive" | "not stationary";

/** The second-derivative test at (x, y): r = fxx, s = fxy, t = fyy, D = rt − s². */
export function classify(sf: Surface, x: number, y: number) {
  const r = sf.fxx(x, y);
  const s = sf.fxy(x, y);
  const t = sf.fyy(x, y);
  const D = r * t - s * s;
  const g = Math.hypot(sf.fx(x, y), sf.fy(x, y));
  const stat = g < 1e-9;
  let c: Classification = "not stationary";
  if (stat) c = D > 1e-12 ? (r > 0 ? "min" : "max") : D < -1e-12 ? "saddle" : "inconclusive";
  return { r, s, t, D, c, grad: [sf.fx(x, y), sf.fy(x, y)] as [number, number] };
}

// ---------- Taylor series ----------

export interface TaylorFn {
  key: string;
  label: string;
  f: (x: number) => number;
  /** Taylor coefficients c₀ … c_N of f about a: f(x) = Σ cₖ (x − a)ᵏ. */
  coeffs: (a: number, N: number) => number[];
  /** Radius of convergence of the series about a (Infinity if entire). */
  R: (a: number) => number;
  /** Centres that make sense (inside the domain). */
  aMin: number;
  aMax: number;
  why: string;
}

const fact = (n: number) => {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
};

export const TAYLOR: TaylorFn[] = [
  {
    key: "exp",
    label: "eˣ",
    f: Math.exp,
    coeffs: (a, N) => Array.from({ length: N + 1 }, (_, k) => Math.exp(a) / fact(k)),
    R: () => Infinity,
    aMin: -2,
    aMax: 2,
    why: "eˣ is entire: its series converges for every x.",
  },
  {
    key: "sin",
    label: "sin x",
    f: Math.sin,
    coeffs: (a, N) => Array.from({ length: N + 1 }, (_, k) => [Math.sin(a), Math.cos(a), -Math.sin(a), -Math.cos(a)][k % 4] / fact(k)),
    R: () => Infinity,
    aMin: -3,
    aMax: 3,
    why: "sin x is entire, so R = ∞ - but you still need more terms the further you go.",
  },
  {
    key: "cos",
    label: "cos x",
    f: Math.cos,
    coeffs: (a, N) => Array.from({ length: N + 1 }, (_, k) => [Math.cos(a), -Math.sin(a), -Math.cos(a), Math.sin(a)][k % 4] / fact(k)),
    R: () => Infinity,
    aMin: -3,
    aMax: 3,
    why: "cos x is entire, and about 0 it has only even powers (it's an even function).",
  },
  {
    key: "ln",
    label: "ln(1 + x)",
    f: (x) => (x > -1 ? Math.log(1 + x) : NaN),
    coeffs: (a, N) => Array.from({ length: N + 1 }, (_, k) => (k === 0 ? Math.log(1 + a) : ((k % 2 ? 1 : -1) / k) / Math.pow(1 + a, k))),
    R: (a) => 1 + a,
    aMin: -0.6,
    aMax: 2,
    why: "ln(1 + x) blows up at x = −1, so the series about a reaches only |x − a| < 1 + a.",
  },
  {
    key: "geo",
    label: "1 / (1 − x)",
    f: (x) => (Math.abs(1 - x) > 1e-9 ? 1 / (1 - x) : NaN),
    coeffs: (a, N) => Array.from({ length: N + 1 }, (_, k) => 1 / Math.pow(1 - a, k + 1)),
    R: (a) => Math.abs(1 - a),
    aMin: -2,
    aMax: 0.6,
    why: "The geometric series: the pole at x = 1 limits it to |x − a| < |1 − a|.",
  },
  {
    key: "atan",
    label: "tan⁻¹ x",
    f: Math.atan,
    coeffs: (a, N) => {
      // f' = 1/(1 + x²) = 1/(q₀ + q₁h + q₂h²) with h = x − a; divide the series, then integrate.
      const q0 = 1 + a * a;
      const q1 = 2 * a;
      const d: number[] = [1 / q0];
      for (let n = 1; n < N; n++) d.push(-(q1 * d[n - 1] + (n >= 2 ? d[n - 2] : 0)) / q0);
      return [Math.atan(a), ...d.slice(0, N).map((v, k) => v / (k + 1))];
    },
    R: (a) => Math.sqrt(1 + a * a),
    aMin: -2,
    aMax: 2,
    why: "tan⁻¹ x is smooth for every real x, yet R is only √(1 + a²): the series 'sees' the complex poles of its derivative at ±i.",
  },
];

export function taylorEval(c: number[], a: number, x: number): number {
  let s = 0;
  let p = 1;
  for (const ck of c) {
    s += ck * p;
    p *= x - a;
  }
  return s;
}
