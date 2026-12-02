/**
 * Control-systems maths for the Concept Lab: second-order step response,
 * root locus and frequency response (Bode / Nyquist). Plain functions, no
 * drawing - tested on their own against textbook results.
 */

// --------------------------------------------------------------- complex

export interface C {
  re: number;
  im: number;
}
export const c = (re: number, im = 0): C => ({ re, im });
export const add = (a: C, b: C): C => c(a.re + b.re, a.im + b.im);
export const sub = (a: C, b: C): C => c(a.re - b.re, a.im - b.im);
export const mul = (a: C, b: C): C => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const div = (a: C, b: C): C => {
  const d = b.re * b.re + b.im * b.im;
  return c((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
};
export const abs = (a: C) => Math.hypot(a.re, a.im);
export const arg = (a: C) => Math.atan2(a.im, a.re);
const deg = (r: number) => (r * 180) / Math.PI;

// ------------------------------------------------- second-order step response

/** Unit-step response of ωn² / (s² + 2ζωn s + ωn²), every damping case. */
export function secondOrderStep(t: number, z: number, wn: number): number {
  if (t <= 0) return 0;
  if (z < 1e-9) return 1 - Math.cos(wn * t);
  if (z < 1 - 1e-6) {
    const r = Math.sqrt(1 - z * z);
    const wd = wn * r;
    return 1 - (Math.exp(-z * wn * t) / r) * Math.sin(wd * t + Math.acos(z));
  }
  if (Math.abs(z - 1) <= 1e-6) return 1 - Math.exp(-wn * t) * (1 + wn * t);
  const q = Math.sqrt(z * z - 1);
  const s1 = wn * (z - q);
  const s2 = wn * (z + q);
  return 1 - (s2 * Math.exp(-s1 * t) - s1 * Math.exp(-s2 * t)) / (s2 - s1);
}

export interface SecondOrderMetrics {
  regime: "undamped" | "underdamped" | "critically damped" | "overdamped";
  poles: [C, C];
  /** Percentage peak overshoot (underdamped only). */
  mp: number | null;
  tp: number | null;
  /** 0-100% rise time (π − θ)/ωd, the GATE definition for underdamped systems. */
  tr100: number | null;
  /** 10-90% rise time, found numerically. */
  tr1090: number | null;
  /** 2% settling time, found numerically. */
  ts2: number | null;
  /** The standard approximations 4/ζωn (2%) and 3/ζωn (5%). */
  ts2Approx: number | null;
  ts5Approx: number | null;
  wd: number | null;
  /** Angle of the poles from the negative real axis, θ = cos⁻¹ζ (degrees). */
  theta: number | null;
}

export function secondOrderMetrics(z: number, wn: number): SecondOrderMetrics {
  const regime = z < 1e-9 ? "undamped" : z < 1 - 1e-6 ? "underdamped" : Math.abs(z - 1) <= 1e-6 ? "critically damped" : "overdamped";
  let poles: [C, C];
  if (z < 1) {
    const wd = wn * Math.sqrt(1 - z * z);
    poles = [c(-z * wn, wd), c(-z * wn, -wd)];
  } else {
    const q = Math.sqrt(z * z - 1);
    poles = [c(-wn * (z - q)), c(-wn * (z + q))];
  }
  const under = z > 0 && z < 1;
  const wd = z < 1 ? wn * Math.sqrt(1 - z * z) : null;
  const theta = z <= 1 ? deg(Math.acos(Math.min(1, z))) : null;

  // Numerical rise and settling times.
  let tr1090: number | null = null;
  let ts2: number | null = null;
  if (z > 0) {
    const tmax = Math.max(20 / wn, 14 / (Math.max(z, 0.02) * wn));
    const dt = tmax / 40000;
    let t10: number | null = null;
    let t90: number | null = null;
    let lastOut = 0;
    for (let t = 0; t <= tmax; t += dt) {
      const y = secondOrderStep(t, z, wn);
      if (t10 === null && y >= 0.1) t10 = t;
      if (t90 === null && y >= 0.9) t90 = t;
      if (Math.abs(y - 1) > 0.02) lastOut = t;
    }
    tr1090 = t10 !== null && t90 !== null ? t90 - t10 : null;
    ts2 = lastOut;
  }
  return {
    regime,
    poles,
    mp: z < 1 ? 100 * Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) : null,
    tp: wd ? Math.PI / wd : null,
    tr100: under && wd ? (Math.PI - Math.acos(z)) / wd : null,
    tr1090,
    ts2,
    ts2Approx: z > 0 ? 4 / (z * wn) : null,
    ts5Approx: z > 0 ? 3 / (z * wn) : null,
    wd,
    theta,
  };
}

// ------------------------------------------------------------- polynomials

/** Coefficients (highest power first) of Π(s − r) for roots in conjugate pairs; imaginary parts cancel. */
export function polyFromRoots(roots: C[]): number[] {
  let p: C[] = [c(1)];
  for (const r of roots) {
    const next: C[] = Array.from({ length: p.length + 1 }, () => c(0));
    for (let i = 0; i < p.length; i++) {
      next[i] = add(next[i], p[i]);
      next[i + 1] = sub(next[i + 1], mul(p[i], r));
    }
    p = next;
  }
  return p.map((x) => x.re);
}

export function polyAdd(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length);
  const A = [...Array(n - a.length).fill(0), ...a];
  const B = [...Array(n - b.length).fill(0), ...b];
  return A.map((x, i) => x + B[i]);
}

export function polyEval(p: number[], s: C): C {
  let r = c(0);
  for (const k of p) r = add(mul(r, s), c(k));
  return r;
}

export function polyDeriv(p: number[]): number[] {
  const n = p.length - 1;
  return p.slice(0, -1).map((k, i) => k * (n - i));
}

/** All roots of a real polynomial (Durand-Kerner), sorted by real then imaginary part. */
export function polyRoots(pIn: number[]): C[] {
  let p = [...pIn];
  while (p.length > 1 && Math.abs(p[0]) < 1e-12) p = p.slice(1);
  const n = p.length - 1;
  if (n < 1) return [];
  const a = p.map((k) => k / p[0]);
  const scale = 1 + Math.max(...a.slice(1).map(Math.abs));
  let z: C[] = Array.from({ length: n }, (_, k) => {
    const ang = (2 * Math.PI * k) / n + 0.4;
    return c(scale * 0.9 * Math.cos(ang), scale * 0.9 * Math.sin(ang));
  });
  for (let iter = 0; iter < 500; iter++) {
    let moved = 0;
    z = z.map((zi, i) => {
      let den = c(1);
      for (let j = 0; j < n; j++) if (j !== i) den = mul(den, sub(zi, z[j]));
      const step = div(polyEval(a, zi), den);
      moved = Math.max(moved, abs(step));
      return sub(zi, step);
    });
    if (moved < 1e-12) break;
  }
  return z
    .map((r) => c(Math.abs(r.re) < 1e-9 ? 0 : r.re, Math.abs(r.im) < 1e-7 ? 0 : r.im))
    .sort((x, y) => x.re - y.re || x.im - y.im);
}

// --------------------------------------------------------------- root locus

export interface LocusRules {
  n: number;
  m: number;
  centroid: number | null;
  asymptoteAngles: number[];
  /** Real-axis stretches on the locus, [from, to] with -Infinity allowed. */
  realSegments: [number, number][];
  breakaways: { s: number; K: number }[];
  /** Departure angles from complex poles and arrival angles at complex zeros (degrees, 0-360). */
  departures: { at: C; angle: number }[];
  arrivals: { at: C; angle: number }[];
  /** Where the locus crosses the jω axis (ω > 0) and the gain there. */
  jwCrossings: { w: number; K: number }[];
}

/** Gain K at which s is a closed-loop pole of 1 + K N(s)/D(s): K = −D(s)/N(s) (real, positive on the locus). */
export function gainAt(s: C, poles: C[], zeros: C[]): number {
  const D = polyEval(polyFromRoots(poles), s);
  const N = polyEval(polyFromRoots(zeros), s);
  const k = div(D, N);
  return -k.re;
}

export function closedLoopPoles(poles: C[], zeros: C[], K: number): C[] {
  return polyRoots(polyAdd(polyFromRoots(poles), polyFromRoots(zeros).map((k) => k * K)));
}

const norm360 = (d: number) => ((d % 360) + 360) % 360;

export function locusRules(poles: C[], zeros: C[]): LocusRules {
  const n = poles.length;
  const m = zeros.length;
  const q = n - m;
  const centroid = q > 0 ? (poles.reduce((s, p) => s + p.re, 0) - zeros.reduce((s, z) => s + z.re, 0)) / q : null;
  const asymptoteAngles = q > 0 ? Array.from({ length: q }, (_, k) => ((2 * k + 1) * 180) / q) : [];

  // Real axis: a point is on the locus when an odd number of real poles + zeros lie to its right.
  const reals = [...poles, ...zeros].filter((r) => Math.abs(r.im) < 1e-9).map((r) => r.re).sort((a, b) => b - a);
  const realSegments: [number, number][] = [];
  for (let i = 0; i < reals.length; i += 2) {
    realSegments.push([i + 1 < reals.length ? reals[i + 1] : -Infinity, reals[i]]);
  }

  // Breakaway / break-in: real roots of N D' − D N' = 0 that lie on the locus with K > 0.
  const D = polyFromRoots(poles);
  const N = polyFromRoots(zeros);
  const eq = polyAdd(
    polyMulReal(N, polyDeriv(D)),
    polyMulReal(D, polyDeriv(N)).map((k) => -k),
  );
  const breakaways = polyRoots(eq)
    .filter((r) => Math.abs(r.im) < 1e-6)
    .map((r) => ({ s: r.re, K: gainAt(c(r.re), poles, zeros) }))
    .filter((b) => b.K > 1e-9 && realSegments.some(([a, bb]) => b.s >= a - 1e-9 && b.s <= bb + 1e-9));

  const angleAt = (pt: C, exclude: C, sign: 1 | -1) => {
    // Departure from a pole: 180 − Σ∠(from other poles) + Σ∠(from zeros). Arrival at a zero: 180 + Σ∠poles − Σ∠(other zeros).
    let sum = 0;
    for (const p of poles) if (p !== exclude) sum -= deg(arg(sub(pt, p)));
    for (const z of zeros) if (z !== exclude) sum += deg(arg(sub(pt, z)));
    return norm360(sign === 1 ? 180 + sum : 180 - sum);
  };
  const departures = poles.filter((p) => Math.abs(p.im) > 1e-9).map((p) => ({ at: p, angle: angleAt(p, p, 1) }));
  const arrivals = zeros.filter((z) => Math.abs(z.im) > 1e-9).map((z) => ({ at: z, angle: angleAt(z, z, -1) }));

  // jω crossings: scan ω for Im[D(jω) + K N(jω)] = 0 with K > 0 from the real part.
  const jwCrossings: { w: number; K: number }[] = [];
  let prev: number | null = null;
  const wMax = 50;
  const steps = 20000;
  for (let i = 1; i <= steps; i++) {
    const w = (wMax * i) / steps;
    const s = c(0, w);
    const Dv = polyEval(D, s);
    const Nv = polyEval(N, s);
    // K = −D/N must be real: angle condition. Track the imaginary part of D/N.
    const r = div(Dv, Nv);
    if (prev !== null && Math.sign(r.im) !== Math.sign(prev) && Math.abs(r.im) < 1e3) {
      // Refine by bisection on Im[D/N] between the two scan points.
      let lo = w - wMax / steps;
      let hi = w;
      const im = (x: number) => div(polyEval(D, c(0, x)), polyEval(N, c(0, x))).im;
      for (let k = 0; k < 50; k++) {
        const mid = (lo + hi) / 2;
        if (Math.sign(im(mid)) === Math.sign(im(lo))) lo = mid;
        else hi = mid;
      }
      const wc = (lo + hi) / 2;
      const K = -div(polyEval(D, c(0, wc)), polyEval(N, c(0, wc))).re;
      if (K > 1e-9) jwCrossings.push({ w: wc, K });
    }
    prev = r.im;
  }

  return { n, m, centroid, asymptoteAngles, realSegments, breakaways, departures, arrivals, jwCrossings };
}

function polyMulReal(a: number[], b: number[]): number[] {
  const out = Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return out;
}

/** Locus branches for K from 0 to Kmax, roots matched step to step so each branch is continuous. */
export function locusBranches(poles: C[], zeros: C[], Kmax: number, steps = 400): C[][] {
  const n = poles.length;
  const branches: C[][] = Array.from({ length: n }, () => []);
  let prev = [...poles].sort((a, b) => a.re - b.re || a.im - b.im);
  prev.forEach((p, i) => branches[i].push(p));
  for (let i = 1; i <= steps; i++) {
    // Denser near K = 0, where the locus moves fastest.
    const K = Kmax * Math.pow(i / steps, 2.2);
    const roots = closedLoopPoles(poles, zeros, K);
    const used = new Set<number>();
    const next = prev.map((p) => {
      let best = -1;
      let bestD = Infinity;
      roots.forEach((r, j) => {
        if (used.has(j)) return;
        const d = abs(sub(r, p));
        if (d < bestD) {
          bestD = d;
          best = j;
        }
      });
      used.add(best);
      return roots[best] ?? p;
    });
    next.forEach((r, k) => branches[k].push(r));
    prev = next;
  }
  return branches;
}

// ----------------------------------------------------------- frequency response

/**
 * An open-loop transfer function in the form GATE writes for Bode plots:
 *   L(s) = K · Π(1 + s/zᵢ) · e^(−sτ) / [ s^type · Π(1 + s/pᵢ) ]
 * Corner frequencies are positive (left-half-plane poles and zeros).
 */
export interface BodeSystem {
  K: number;
  type: number;
  poles: number[];
  zeros: number[];
  delay: number;
}

export interface FreqPoint {
  w: number;
  mag: number;
  db: number;
  /** Unwrapped phase in degrees. */
  phase: number;
  re: number;
  im: number;
}

export function freqAt(sys: BodeSystem, w: number): FreqPoint {
  let mag = Math.abs(sys.K) / Math.pow(w, sys.type);
  let ph = -90 * sys.type + (sys.K < 0 ? -180 : 0);
  for (const p of sys.poles) {
    mag /= Math.hypot(1, w / p);
    ph -= deg(Math.atan(w / p));
  }
  for (const z of sys.zeros) {
    mag *= Math.hypot(1, w / z);
    ph += deg(Math.atan(w / z));
  }
  ph -= deg(w * sys.delay);
  const r = (ph * Math.PI) / 180;
  return { w, mag, db: 20 * Math.log10(Math.max(mag, 1e-300)), phase: ph, re: mag * Math.cos(r), im: mag * Math.sin(r) };
}

/** The straight-line (asymptotic) Bode magnitude in dB, the way it's drawn by hand. */
export function asymptoticDb(sys: BodeSystem, w: number): number {
  let db = 20 * Math.log10(Math.abs(sys.K)) - 20 * sys.type * Math.log10(w);
  for (const p of sys.poles) if (w > p) db -= 20 * Math.log10(w / p);
  for (const z of sys.zeros) if (w > z) db += 20 * Math.log10(w / z);
  return db;
}

export interface Margins {
  wgc: number | null;
  pm: number | null;
  wpc: number | null;
  /** Gain margin in dB (Infinity when the phase never reaches −180°). */
  gmDb: number | null;
}

export function margins(sys: BodeSystem, wMin = 1e-3, wMax = 1e4): Margins {
  const N = 6000;
  let wgc: number | null = null;
  let wpc: number | null = null;
  let prev = freqAt(sys, wMin);
  for (let i = 1; i <= N; i++) {
    const w = wMin * Math.pow(wMax / wMin, i / N);
    const f = freqAt(sys, w);
    if (wgc === null && (prev.db - 0) * (f.db - 0) <= 0 && prev.db !== f.db) {
      const t = prev.db / (prev.db - f.db);
      wgc = Math.exp(Math.log(prev.w) + t * (Math.log(w) - Math.log(prev.w)));
    }
    if (wpc === null && (prev.phase + 180) * (f.phase + 180) <= 0 && prev.phase !== f.phase) {
      const t = (prev.phase + 180) / (prev.phase - f.phase);
      wpc = Math.exp(Math.log(prev.w) + t * (Math.log(w) - Math.log(prev.w)));
    }
    prev = f;
  }
  return {
    wgc,
    pm: wgc !== null ? 180 + freqAt(sys, wgc).phase : null,
    wpc,
    gmDb: wpc !== null ? -freqAt(sys, wpc).db : Infinity,
  };
}

/**
 * Closed-loop stability for unity negative feedback, from the characteristic
 * equation (rational systems only - a time delay is checked through the
 * Nyquist plot / margins instead).
 */
export function closedLoopRoots(sys: BodeSystem): C[] | null {
  if (sys.delay > 0) return null;
  // L = K Π(1+s/z) / (s^type Π(1+s/p)) → numerator and denominator polynomials.
  let num = [sys.K];
  for (const z of sys.zeros) num = polyMulReal(num, [1 / z, 1]);
  let den = [1];
  for (let i = 0; i < sys.type; i++) den = polyMulReal(den, [1, 0]);
  for (const p of sys.poles) den = polyMulReal(den, [1 / p, 1]);
  return polyRoots(polyAdd(den, num));
}

// ------------------------------------------------------- closed-loop response

/**
 * Unit-step response of T(s) = num(s)/den(s) (deg num ≤ deg den), simulated
 * in controllable canonical form with RK4. Returns samples up to tEnd.
 * Values are capped so an unstable response stays drawable.
 */
export function stepResponseTF(numIn: number[], denIn: number[], tEnd: number, samples = 300): { t: number; y: number }[] {
  const a0 = denIn[0];
  const den = denIn.map((k) => k / a0);
  const n = den.length - 1;
  let num = numIn.map((k) => k / a0);
  num = [...Array(Math.max(0, n + 1 - num.length)).fill(0), ...num];
  // Split off the direct feedthrough d when deg num = deg den.
  const d = num[0];
  const b = num.slice(1).map((k, i) => k - d * den[i + 1]); // length n, highest power first
  const A = (x: number[], u: number) => {
    // ẋ1..ẋ(n-1) = x2..xn ; ẋn = −a_n x1 − … − a_1 xn + u  (x1 lowest order)
    const dx = x.slice(1);
    let last = u;
    for (let i = 0; i < n; i++) last -= den[n - i] * x[i];
    dx.push(last);
    return dx;
  };
  const out = (x: number[]) => {
    let y = d;
    for (let i = 0; i < n; i++) y += b[n - 1 - i] * x[i];
    return y;
  };
  let x = Array(n).fill(0);
  const res: { t: number; y: number }[] = [{ t: 0, y: out(x) }];
  const sub = 40;
  const h = tEnd / samples / sub;
  for (let s = 1; s <= samples; s++) {
    for (let k = 0; k < sub; k++) {
      const k1 = A(x, 1);
      const k2 = A(x.map((v, i) => v + (h / 2) * k1[i]), 1);
      const k3 = A(x.map((v, i) => v + (h / 2) * k2[i]), 1);
      const k4 = A(x.map((v, i) => v + h * k3[i]), 1);
      x = x.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
      if (x.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e9)) {
        return res;
      }
    }
    res.push({ t: (tEnd * s) / samples, y: out(x) });
  }
  return res;
}
