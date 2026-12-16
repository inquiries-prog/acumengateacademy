/**
 * Differential equations for the Differential Equations chapter lab: the
 * Euler-Cauchy equation, first-order slope fields (RK4), the forced
 * second-order equation solved exactly as CF + PI, and Fourier-series
 * solutions of the 1-D heat and wave equations.
 */

import { simpson } from "./calculus";

// ---------- Euler-Cauchy: x²y″ + a·x·y′ + b·y = 0 (x > 0) ----------

export type EcRoots = { kind: "real"; m1: number; m2: number } | { kind: "repeated"; m: number } | { kind: "complex"; al: number; be: number };

/** Indicial equation m(m − 1) + a·m + b = 0, i.e. m² + (a − 1)m + b = 0. */
export function ecRoots(a: number, b: number): EcRoots {
  const p = a - 1;
  const disc = p * p - 4 * b;
  if (Math.abs(disc) < 1e-9) return { kind: "repeated", m: -p / 2 };
  if (disc > 0) {
    const s = Math.sqrt(disc);
    return { kind: "real", m1: (-p + s) / 2, m2: (-p - s) / 2 };
  }
  return { kind: "complex", al: -p / 2, be: Math.sqrt(-disc) / 2 };
}

/** The solution with y(1) = y0, y′(1) = v0. */
export function ecSolution(r: EcRoots, y0: number, v0: number): (x: number) => number {
  if (r.kind === "real") {
    // y = c1 x^m1 + c2 x^m2: y(1) = c1 + c2, y′(1) = m1 c1 + m2 c2
    const c2 = (v0 - r.m1 * y0) / (r.m2 - r.m1);
    const c1 = y0 - c2;
    return (x) => c1 * Math.pow(x, r.m1) + c2 * Math.pow(x, r.m2);
  }
  if (r.kind === "repeated") {
    // y = (c1 + c2 ln x) x^m: y(1) = c1, y′(1) = m c1 + c2
    const c1 = y0;
    const c2 = v0 - r.m * y0;
    return (x) => (c1 + c2 * Math.log(x)) * Math.pow(x, r.m);
  }
  // y = x^α [c1 cos(β ln x) + c2 sin(β ln x)]: y(1) = c1, y′(1) = α c1 + β c2
  const c1 = y0;
  const c2 = (v0 - r.al * y0) / r.be;
  return (x) => Math.pow(x, r.al) * (c1 * Math.cos(r.be * Math.log(x)) + c2 * Math.sin(r.be * Math.log(x)));
}

// ---------- First-order slope fields ----------

export interface FirstOrder {
  key: string;
  label: string;
  f: (x: number, y: number) => number;
  /** The general solution, as a GATE answer would write it. */
  general: string;
  kind: string;
}

export const FIRST_ORDER: FirstOrder[] = [
  { key: "lin", label: "y′ + y = sin x", f: (x, y) => Math.sin(x) - y, general: "y = Ce^(−x) + (sin x − cos x)/2", kind: "Linear: integrating factor e^x" },
  { key: "ymx", label: "y′ = y − x", f: (x, y) => y - x, general: "y = x + 1 + Ceˣ", kind: "Linear: integrating factor e^(−x)" },
  { key: "logi", label: "y′ = y(2 − y)", f: (_x, y) => y * (2 - y), general: "y = 2 / (1 + Ce^(−2x))", kind: "Separable (logistic): equilibria y = 0, 2" },
  { key: "circ", label: "y′ = −x / y", f: (x, y) => -x / y, general: "x² + y² = C", kind: "Separable / exact: circles" },
  { key: "xy", label: "y′ = xy", f: (x, y) => x * y, general: "y = Ce^(x²/2)", kind: "Separable" },
];

/** RK4 trajectory through (x0, y0), forwards and backwards, stopping when it leaves the box or blows up. */
export function trajectory(f: (x: number, y: number) => number, x0: number, y0: number, box: { x0: number; x1: number; y0: number; y1: number }, h = 0.02) {
  const run = (dir: 1 | -1) => {
    const pts: [number, number][] = [[x0, y0]];
    let x = x0;
    let y = y0;
    for (let i = 0; i < 2000; i++) {
      const k = dir * h;
      const k1 = f(x, y);
      const k2 = f(x + k / 2, y + (k * k1) / 2);
      const k3 = f(x + k / 2, y + (k * k2) / 2);
      const k4 = f(x + k, y + k * k3);
      const ny = y + (k * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
      if (!Number.isFinite(ny) || Math.abs(ny - y) > 2) break;
      x += k;
      y = ny;
      pts.push([x, y]);
      if (x < box.x0 - 0.5 || x > box.x1 + 0.5 || y < box.y0 - 2 || y > box.y1 + 2) break;
    }
    return pts;
  };
  return [...run(-1).reverse(), ...run(1).slice(1)];
}

// ---------- y″ + 2ζωₙ y′ + ωₙ² y = F₀ cos ωt ----------

export interface Forced {
  zeta: number;
  wn: number;
  w: number;
  F0: number;
  y0: number;
  v0: number;
}

/** Free response of y″ + 2ζωₙy′ + ωₙ²y = 0 from y(0) = Y, y′(0) = V; plus its Wronskian at t = 0 for the standard basis. */
export function homogeneous(zeta: number, wn: number, Y: number, V: number) {
  if (zeta < 1 - 1e-9) {
    const al = -zeta * wn;
    const be = wn * Math.sqrt(1 - zeta * zeta);
    return {
      kind: zeta === 0 ? ("undamped" as const) : ("under" as const),
      y: (t: number) => Math.exp(al * t) * (Y * Math.cos(be * t) + ((V - al * Y) / be) * Math.sin(be * t)),
      basis: "e^(−ζωₙt) cos ω_d t, e^(−ζωₙt) sin ω_d t",
      roots: `${al.toFixed(3)} ± ${be.toFixed(3)}i`,
      W0: be,
    };
  }
  if (zeta <= 1 + 1e-9) {
    return {
      kind: "critical" as const,
      y: (t: number) => (Y + (V + wn * Y) * t) * Math.exp(-wn * t),
      basis: "e^(−ωₙt), t·e^(−ωₙt)",
      roots: `${(-wn).toFixed(3)} (twice)`,
      W0: 1,
    };
  }
  const s = wn * Math.sqrt(zeta * zeta - 1);
  const r1 = -zeta * wn + s;
  const r2 = -zeta * wn - s;
  const c1 = (V - r2 * Y) / (r1 - r2);
  const c2 = Y - c1;
  return {
    kind: "over" as const,
    y: (t: number) => c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t),
    basis: `e^(${r1.toFixed(3)}t), e^(${r2.toFixed(3)}t)`,
    roots: `${r1.toFixed(3)}, ${r2.toFixed(3)}`,
    W0: r2 - r1,
  };
}

/** The particular integral for F₀ cos ωt (undetermined coefficients), incl. pure resonance (ζ = 0, ω = ωₙ). */
export function particular(p: Forced) {
  const re = p.wn * p.wn - p.w * p.w;
  const im = 2 * p.zeta * p.wn * p.w;
  const mag = Math.hypot(re, im);
  if (mag < 1e-9) {
    // Pure resonance: y_p = (F₀ / 2ωₙ) t sin ωₙt
    const k = p.F0 / (2 * p.wn);
    return {
      resonant: true,
      A: Infinity,
      phi: Math.PI / 2,
      y: (t: number) => k * t * Math.sin(p.wn * t),
      dy: (t: number) => k * (Math.sin(p.wn * t) + p.wn * t * Math.cos(p.wn * t)),
    };
  }
  const A = p.F0 / mag;
  const phi = Math.atan2(im, re);
  return {
    resonant: false,
    A,
    phi,
    y: (t: number) => A * Math.cos(p.w * t - phi),
    dy: (t: number) => -A * p.w * Math.sin(p.w * t - phi),
  };
}

/** Total y = CF + PI with the initial conditions applied to the total. */
export function forcedSolution(p: Forced) {
  const pi = particular(p);
  const cf = homogeneous(p.zeta, p.wn, p.y0 - pi.y(0), p.v0 - pi.dy(0));
  return { pi, cf, y: (t: number) => cf.y(t) + pi.y(t) };
}

/**
 * Variation of parameters with zero initial state, written as the
 * convolution of the forcing with the impulse response g (the solution of
 * the homogeneous equation with y(0) = 0, y′(0) = 1).
 */
export function vopSolution(p: Forced): (t: number) => number {
  const g = homogeneous(p.zeta, p.wn, 0, 1).y;
  return (t: number) => (t <= 0 ? 0 : simpson((tau) => g(t - tau) * p.F0 * Math.cos(p.w * tau), 0, t, 200));
}

// ---------- Heat and wave equations on 0 ≤ x ≤ 1, u = 0 at both ends ----------

export interface Shape {
  key: string;
  label: string;
  f: (x: number) => number;
}

export const SHAPES: Shape[] = [
  { key: "mode1", label: "One mode: sin πx", f: (x) => Math.sin(Math.PI * x) },
  { key: "pluck", label: "Plucked at the middle", f: (x) => (x < 0.5 ? 2 * x : 2 * (1 - x)) },
  { key: "pluck4", label: "Plucked at x = 0.25", f: (x) => (x < 0.25 ? x / 0.25 : (1 - x) / 0.75) },
  { key: "pulse", label: "Square pulse", f: (x) => (x > 0.3 && x < 0.7 ? 1 : 0) },
  { key: "two", label: "sin πx + 0.5 sin 3πx", f: (x) => Math.sin(Math.PI * x) + 0.5 * Math.sin(3 * Math.PI * x) },
  { key: "mode2", label: "One mode: sin 2πx", f: (x) => Math.sin(2 * Math.PI * x) },
];

/** Fourier sine coefficients Bₙ = 2∫₀¹ f(x) sin nπx dx, n = 1…N. */
export function sineCoeffs(f: (x: number) => number, N: number): number[] {
  return Array.from({ length: N }, (_, i) => {
    const n = i + 1;
    // Split at the kinks/jumps so Simpson stays exact-ish for piecewise shapes.
    const g = (x: number) => f(x) * Math.sin(n * Math.PI * x);
    const cuts = [0, 0.25, 0.3, 0.5, 0.7, 1];
    let s = 0;
    for (let k = 0; k < cuts.length - 1; k++) s += simpson(g, cuts[k] + 1e-12, cuts[k + 1] - 1e-12, 200);
    const v = 2 * s;
    return Math.abs(v) < 1e-10 ? 0 : v;
  });
}
