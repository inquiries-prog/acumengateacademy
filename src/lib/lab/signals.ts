/**
 * Signals & systems maths for the Concept Lab: continuous-time convolution
 * of standard signals, Fourier series of standard waveforms and sampling /
 * aliasing. Plain functions, tested on their own against closed forms.
 */

// ------------------------------------------------------------- convolution

export type SignalKey = "rect" | "rect2" | "exp" | "exp2" | "tri" | "ramp" | "step";

export const SIGNALS: Record<SignalKey, { label: string; f: (t: number) => number; support: [number, number] }> = {
  rect: { label: "Rectangular pulse, width 1", f: (t) => (t >= 0 && t < 1 ? 1 : 0), support: [0, 1] },
  rect2: { label: "Rectangular pulse, width 2", f: (t) => (t >= 0 && t < 2 ? 1 : 0), support: [0, 2] },
  exp: { label: "e^(−t) u(t)", f: (t) => (t >= 0 ? Math.exp(-t) : 0), support: [0, 8] },
  exp2: { label: "e^(−2t) u(t)", f: (t) => (t >= 0 ? Math.exp(-2 * t) : 0), support: [0, 5] },
  tri: { label: "Triangle, width 2", f: (t) => (t >= 0 && t < 2 ? 1 - Math.abs(t - 1) : 0), support: [0, 2] },
  ramp: { label: "Ramp t on [0, 1)", f: (t) => (t >= 0 && t < 1 ? t : 0), support: [0, 1] },
  step: { label: "Unit step u(t)", f: (t) => (t >= 0 ? 1 : 0), support: [0, 20] },
};

/**
 * y(t) = ∫ x(τ) h(t − τ) dτ over the overlap, by the midpoint rule - it never
 * samples exactly on a pulse edge, where the integrand jumps.
 */
export function convolveAt(x: SignalKey, h: SignalKey, t: number, steps = 800): number {
  const X = SIGNALS[x];
  const H = SIGNALS[h];
  // τ ranges where both are non-zero: τ ∈ [x.a, x.b] ∩ [t − h.b, t − h.a]
  const a = Math.max(X.support[0], t - H.support[1]);
  const b = Math.min(X.support[1], t - H.support[0]);
  if (b <= a) return 0;
  const dt = (b - a) / steps;
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const tau = a + (i + 0.5) * dt;
    sum += X.f(tau) * H.f(t - tau);
  }
  return sum * dt;
}

/** The overlap interval of the product x(τ)h(t − τ), for shading. */
export function overlap(x: SignalKey, h: SignalKey, t: number): [number, number] | null {
  const X = SIGNALS[x];
  const H = SIGNALS[h];
  const a = Math.max(X.support[0], t - H.support[1]);
  const b = Math.min(X.support[1], t - H.support[0]);
  return b > a ? [a, b] : null;
}

// ------------------------------------------------------------ Fourier series

export type WaveKey = "square" | "triangle" | "sawtooth" | "halfwave";

/**
 * Trigonometric Fourier series of standard waves with period 2π, amplitude 1:
 *   f(x) = a0 + Σ [an cos(nx) + bn sin(nx)]
 */
export const WAVES: Record<WaveKey, { label: string; f: (x: number) => number; a0: number; an: (n: number) => number; bn: (n: number) => number; note: string }> = {
  square: {
    label: "Square wave (odd, ±1)",
    f: (x) => (mod2pi(x) < Math.PI ? 1 : -1),
    a0: 0,
    an: () => 0,
    bn: (n) => (n % 2 ? 4 / (n * Math.PI) : 0),
    note: "Odd and half-wave symmetric: only odd sine terms, 4/(nπ).",
  },
  triangle: {
    label: "Triangle wave (even, ±1)",
    f: (x) => {
      const u = mod2pi(x);
      return u < Math.PI ? 1 - (2 * u) / Math.PI : -3 + (2 * u) / Math.PI;
    },
    a0: 0,
    an: (n) => (n % 2 ? 8 / (n * n * Math.PI * Math.PI) : 0),
    bn: () => 0,
    note: "Even and half-wave symmetric: only odd cosine terms, falling as 1/n².",
  },
  sawtooth: {
    label: "Sawtooth (odd, ±1)",
    f: (x) => {
      const u = mod2pi(x + Math.PI) - Math.PI;
      return u / Math.PI;
    },
    a0: 0,
    an: () => 0,
    bn: (n) => (2 / (n * Math.PI)) * (n % 2 ? 1 : -1),
    note: "Odd: sine terms of every order, alternating in sign, falling as 1/n.",
  },
  halfwave: {
    label: "Half-wave rectified sine",
    f: (x) => Math.max(0, Math.sin(x)),
    a0: 1 / Math.PI,
    an: (n) => (n === 1 ? 0 : n % 2 ? 0 : -2 / (Math.PI * (n * n - 1))),
    bn: (n) => (n === 1 ? 0.5 : 0),
    note: "DC of 1/π, a fundamental sine of ½, then even cosine harmonics.",
  },
};

function mod2pi(x: number) {
  const t = 2 * Math.PI;
  return ((x % t) + t) % t;
}

export function partialSum(w: WaveKey, x: number, N: number): number {
  const W = WAVES[w];
  let s = W.a0;
  for (let n = 1; n <= N; n++) s += W.an(n) * Math.cos(n * x) + W.bn(n) * Math.sin(n * x);
  return s;
}

/** Peak of the N-term partial sum near a jump of the square wave, as a fraction of the jump (→ 8.95%). */
export function gibbsOvershoot(N: number): number {
  let peak = -Infinity;
  for (let i = 1; i <= 4000; i++) {
    const x = (Math.PI * i) / 4000;
    peak = Math.max(peak, partialSum("square", x, N));
  }
  return (peak - 1) / 2; // jump from −1 to +1 is 2
}

// ----------------------------------------------------------------- sampling

/** The frequency a sampled sinusoid of frequency f appears at after ideal reconstruction (0 … fs/2). */
export function aliasFrequency(f: number, fs: number): number {
  const r = ((f % fs) + fs) % fs;
  return Math.min(r, fs - r);
}

/** Ideal (sinc) reconstruction from samples x[n] = x(nTs), n = n0 … n1. */
export function sincReconstruct(samples: { t: number; v: number }[], Ts: number, t: number): number {
  let s = 0;
  for (const p of samples) {
    const u = (t - p.t) / Ts;
    s += p.v * (Math.abs(u) < 1e-9 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));
  }
  return s;
}
