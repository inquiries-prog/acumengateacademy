/**
 * Structural and geotechnical mechanics for the 3-D Structures lab (GATE CE):
 * an RC bridge girder under a moving point load (IS 456 limit state, M25 /
 * Fe415), the triaxial test with the Mohr-Coulomb envelope, Euler buckling of
 * an ISMB 250 column with yielding checked too, and a Warren truss solved by
 * the direct stiffness method. All loads are factored loads in kN.
 */

// ---------- RC girder: simply supported, point load P at a from the left ----------

export const GIRDER = {
  L: 8, // span, m
  b: 350, // mm
  D: 700, // mm
  d: 650, // effective depth, mm
  fck: 25, // MPa (M25)
  fy: 415, // MPa (Fe415)
  Ast: 4 * (Math.PI / 4) * 25 * 25, // 4 bars of 25 mm, mm²
  stirrup: { legs: 2, dia: 8, spacing: 150 }, // 2-legged 8 mm @ 150 mm c/c
};

export type GirderMode = "plain" | "rc" | "rcStirrups";

/** IS 456 Table 19 design shear strength τc (MPa) for M25, by pt = 100Ast/(bd). */
const TAU_C_M25: [number, number][] = [
  [0.15, 0.29],
  [0.25, 0.36],
  [0.5, 0.49],
  [0.75, 0.57],
  [1.0, 0.64],
  [1.25, 0.7],
  [1.5, 0.74],
  [1.75, 0.78],
  [2.0, 0.82],
  [2.25, 0.85],
  [2.5, 0.88],
  [2.75, 0.9],
  [3.0, 0.92],
];

export function tauC(pt: number): number {
  if (pt <= TAU_C_M25[0][0]) return TAU_C_M25[0][1];
  for (let i = 1; i < TAU_C_M25.length; i++) {
    const [p1, t1] = TAU_C_M25[i];
    if (pt <= p1) {
      const [p0, t0] = TAU_C_M25[i - 1];
      return t0 + ((pt - p0) / (p1 - p0)) * (t1 - t0);
    }
  }
  return TAU_C_M25[TAU_C_M25.length - 1][1];
}

export function girder(P: number, aFrac: number, mode: GirderMode) {
  const g = GIRDER;
  const a = aFrac * g.L;
  const bArm = g.L - a;
  const M = (P * a * bArm) / g.L; // kNm, under the load
  const Vl = (P * bArm) / g.L;
  const Vr = (P * a) / g.L;
  const V = Math.max(Vl, Vr); // kN, at the nearer support
  const I = (g.b * g.D ** 3) / 12; // mm⁴, gross
  const y = g.D / 2;
  const sigma = (M * 1e6 * y) / I; // MPa, gross uncracked section (top compression = bottom tension)
  const fcr = 0.7 * Math.sqrt(g.fck); // modulus of rupture, IS 456 cl. 6.2.2
  const Mcr = (fcr * I) / y / 1e6; // kNm
  // Limit-state moment of resistance (under-reinforced), IS 456 Annex G
  const xu = (0.87 * g.fy * g.Ast) / (0.36 * g.fck * g.b);
  const xuMax = 0.48 * g.d; // Fe415
  const Mu = (0.87 * g.fy * g.Ast * (g.d - 0.42 * Math.min(xu, xuMax))) / 1e6; // kNm
  const pt = (100 * g.Ast) / (g.b * g.d);
  const tc = tauC(pt);
  const tv = (V * 1e3) / (g.b * g.d);
  const Vc = (tc * g.b * g.d) / 1e3;
  const Asv = g.stirrup.legs * (Math.PI / 4) * g.stirrup.dia ** 2;
  const Vs = (0.87 * g.fy * Asv * g.d) / g.stirrup.spacing / 1e3;
  const Vcap = mode === "rcStirrups" ? Vc + Vs : Vc;
  const tcMax = 3.1; // M25
  const cracked = M > Mcr;
  let state: "uncracked" | "cracked" | "snap" | "flexure" | "shear";
  if (mode === "plain") state = cracked ? "snap" : V * 1e3 / (g.b * g.d) > tc ? "shear" : "uncracked";
  else if (V > Vcap || tv > tcMax) state = "shear";
  else if (M > Mu) state = "flexure";
  else state = cracked ? "cracked" : "uncracked";
  return { a, M, V, Vl, Vr, sigma, fcr, Mcr, Mu, xu, xuMax, pt, tc, tv, Vc, Vs, Vcap, cracked, state };
}

// ---------- Triaxial test, Mohr-Coulomb ----------

export function triaxial(sig3: number, c: number, phiDeg: number, sig1: number) {
  const phi = (phiDeg * Math.PI) / 180;
  const t = Math.tan(Math.PI / 4 + phi / 2);
  const sig1f = sig3 * t * t + 2 * c * t;
  const thetaF = 45 + phiDeg / 2;
  // How close the current circle is to the envelope: radius / (distance from centre to the envelope)
  const centre = (sig1 + sig3) / 2;
  const radius = (sig1 - sig3) / 2;
  const reach = c * Math.cos(phi) + centre * Math.sin(phi);
  const ratio = reach > 0 ? radius / reach : Infinity;
  // Stresses on the failure plane at failure
  const cf = (sig1f + sig3) / 2;
  const rf = (sig1f - sig3) / 2;
  const sigN = cf - rf * Math.sin(phi);
  const tauF = rf * Math.cos(phi);
  return { sig1f, thetaF, deviatorF: sig1f - sig3, deviator: sig1 - sig3, ratio, failed: ratio >= 1 - 1e-9, sigN, tauF };
}

// ---------- Steel column: ISMB 250 ----------

export const ISMB250 = { A: 4755, Ixx: 51.3e6, Iyy: 3.34e6, E: 2e5, fy: 250 };

export const END_CONDITIONS = {
  pinPin: { k: 1, label: "Pinned - pinned", inflections: [] as number[] },
  fixFix: { k: 0.5, label: "Fixed - fixed", inflections: [0.25, 0.75] },
  fixPin: { k: 0.7, label: "Fixed - pinned", inflections: [0.3] }, // 0.7L below the pinned top
  fixFree: { k: 2, label: "Fixed - free (flagpole)", inflections: [] as number[] },
};
export type EndCondition = keyof typeof END_CONDITIONS;

/**
 * Euler load about each axis; a mid-height brace against weak-axis sway
 * halves the weak-axis length. The column fails at the smaller of the two
 * Euler loads and the squash load A·fy.
 */
export function column(L: number, end: EndCondition, braced: boolean) {
  const s = ISMB250;
  const k = END_CONDITIONS[end].k;
  const Le = k * L * 1000; // mm
  const LeWeak = braced ? Le / 2 : Le;
  const PcrStrong = (Math.PI ** 2 * s.E * s.Ixx) / (Le * Le) / 1e3; // kN
  const PcrWeak = (Math.PI ** 2 * s.E * s.Iyy) / (LeWeak * LeWeak) / 1e3;
  const Py = (s.A * s.fy) / 1e3;
  const rxx = Math.sqrt(s.Ixx / s.A);
  const ryy = Math.sqrt(s.Iyy / s.A);
  const governs = PcrWeak <= PcrStrong ? ("weak" as const) : ("strong" as const);
  const Pcr = Math.min(PcrWeak, PcrStrong);
  return {
    k,
    Le: Le / 1000,
    LeWeak: LeWeak / 1000,
    PcrStrong,
    PcrWeak,
    Pcr,
    Py,
    governs,
    lambdaWeak: LeWeak / ryy,
    lambdaStrong: Le / rxx,
    failsBy: Pcr < Py ? ("buckling" as const) : ("yielding" as const),
    Pfail: Math.min(Pcr, Py),
  };
}

/** Buckled shape (0 at the base, t = 0…1 up the column), normalised to max |w| = 1. */
export function modeShape(end: EndCondition, t: number, braced: boolean): number {
  if (end === "pinPin") return Math.sin(Math.PI * t * (braced ? 2 : 1));
  if (end === "fixFix") return braced ? Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * t) * 1.3 : 0.5 * (1 - Math.cos(2 * Math.PI * t));
  if (end === "fixFree") return 1 - Math.cos((Math.PI / 2) * t);
  // Fixed base, pinned top: w = sin(kx) − kL·cos(kx) − kx + kL with tan kL = kL (kL = 4.4934);
  // it satisfies w = w′ = 0 at the base and w = w″ = 0 at the top. Its peak is ≈ 6.28.
  const kL = 4.4934;
  return (Math.sin(kL * t) - kL * Math.cos(kL * t) - kL * t + kL) / 6.284;
}

// ---------- Plane trusses: direct stiffness ----------

export interface TrussGeom {
  key: string;
  label: string;
  joints: { x: number; y: number; sup?: "pin" | "roller" }[];
  members: [number, number][];
  /** Bottom-chord joints a deck load can sit on, left to right. */
  deck: number[];
}

export const TRUSSES: TrussGeom[] = [
  {
    key: "warren",
    label: "Warren truss (no verticals)",
    joints: [
      { x: 0, y: 0, sup: "pin" },
      { x: 4, y: 0 },
      { x: 8, y: 0 },
      { x: 12, y: 0 },
      { x: 16, y: 0, sup: "roller" },
      { x: 2, y: 3.5 },
      { x: 6, y: 3.5 },
      { x: 10, y: 3.5 },
      { x: 14, y: 3.5 },
    ],
    members: [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [5, 6], [6, 7], [7, 8],
      [0, 5], [5, 1], [1, 6], [6, 2], [2, 7], [7, 3], [3, 8], [8, 4],
    ],
    deck: [0, 1, 2, 3, 4],
  },
  {
    key: "pratt",
    label: "Pratt truss (with verticals)",
    joints: [
      { x: 0, y: 0, sup: "pin" },
      { x: 4, y: 0 },
      { x: 8, y: 0 },
      { x: 12, y: 0 },
      { x: 16, y: 0, sup: "roller" },
      { x: 4, y: 4 },
      { x: 8, y: 4 },
      { x: 12, y: 4 },
    ],
    members: [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [5, 6], [6, 7],
      [1, 5], [2, 6], [3, 7],
      [0, 5], [5, 2], [2, 7], [7, 4],
    ],
    deck: [0, 1, 2, 3, 4],
  },
];

/**
 * Member forces (kN, + tension) for vertical loads (kN, downward +) at the
 * joints. Members in `removed` are taken out; if the rest can't carry the
 * load the stiffness matrix is singular and the truss is a mechanism.
 */
export function solveTruss(T: TrussGeom, loads: number[], removed: Set<number>) {
  const J = T.joints;
  const n = J.length * 2;
  const K = Array.from({ length: n }, () => new Array(n).fill(0));
  const geom = T.members.map(([a, b]) => {
    const dx = J[b].x - J[a].x;
    const dy = J[b].y - J[a].y;
    const L = Math.hypot(dx, dy);
    return { a, b, c: dx / L, s: dy / L, L };
  });
  geom.forEach((m, i) => {
    if (removed.has(i)) return;
    const k = 1 / m.L; // EA = 1: forces don't depend on it in a determinate truss
    const v = [-m.c, -m.s, m.c, m.s];
    const idx = [2 * m.a, 2 * m.a + 1, 2 * m.b, 2 * m.b + 1];
    for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) K[idx[r]][idx[q]] += k * v[r] * v[q];
  });
  const F = new Array(n).fill(0);
  loads.forEach((p, j) => (F[2 * j + 1] = -p));
  const fixed = new Set<number>();
  J.forEach((j, i) => {
    if (j.sup === "pin") fixed.add(2 * i).add(2 * i + 1);
    if (j.sup === "roller") fixed.add(2 * i + 1);
  });
  const free = [...Array(n).keys()].filter((d) => !fixed.has(d));
  const A = free.map((r) => [...free.map((c) => K[r][c]), F[r]]);
  const m = free.length;
  const scale = Math.max(...A.flat().map(Math.abs)) || 1;
  for (let i = 0; i < m; i++) {
    let p = i;
    for (let r = i + 1; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    if (Math.abs(A[p][i]) < 1e-9 * scale) return { stable: false as const };
    [A[i], A[p]] = [A[p], A[i]];
    for (let r = i + 1; r < m; r++) {
      const f = A[r][i] / A[i][i];
      for (let c = i; c <= m; c++) A[r][c] -= f * A[i][c];
    }
  }
  const x = new Array(m).fill(0);
  for (let i = m - 1; i >= 0; i--) {
    let sum = A[i][m];
    for (let c = i + 1; c < m; c++) sum -= A[i][c] * x[c];
    x[i] = sum / A[i][i];
  }
  const U = new Array(n).fill(0);
  free.forEach((d, i) => (U[d] = x[i]));
  const forces = geom.map((g, i) => (removed.has(i) ? 0 : (g.c * (U[2 * g.b] - U[2 * g.a]) + g.s * (U[2 * g.b + 1] - U[2 * g.a + 1])) / g.L));
  const peak = Math.max(1e-9, ...forces.map(Math.abs));
  const clean = forces.map((f) => (Math.abs(f) < 1e-6 * peak ? 0 : f));
  const total = loads.reduce((s2, p) => s2 + p, 0);
  const span = J.find((j) => j.sup === "roller")!.x;
  const RB = loads.reduce((s2, p, j) => s2 + p * J[j].x, 0) / span;
  return { stable: true as const, forces: clean, RA: total - RB, RB };
}

/** Static determinacy of a plane truss: m + r vs 2j. */
export function determinacy(T: TrussGeom, removedCount: number) {
  const m = T.members.length - removedCount;
  const r = 3;
  const j = T.joints.length;
  return { m, r, j, degree: m + r - 2 * j };
}
