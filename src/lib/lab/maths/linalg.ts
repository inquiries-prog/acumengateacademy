/**
 * Linear algebra for the Linear Algebra chapter lab: 2×2 eigen-analysis,
 * rank and reduced row echelon form of any small matrix, and classifying
 * Ax = b by the ranks of A and [A | b] (Rouché–Capelli).
 */

const EPS = 1e-9;

export type Vec2 = [number, number];
/** Row-major 2×2: [[a, b], [c, d]]. */
export type M2 = [[number, number], [number, number]];

export const det2 = (m: M2) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
export const tr2 = (m: M2) => m[0][0] + m[1][1];
export const apply2 = (m: M2, v: Vec2): Vec2 => [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];

const unit = (v: Vec2): Vec2 => {
  const n = Math.hypot(v[0], v[1]);
  return n < EPS ? [1, 0] : [v[0] / n, v[1] / n];
};

export type Eigen2 =
  | {
      kind: "real";
      l1: number;
      l2: number;
      v1: Vec2;
      /** Second independent eigenvector; null when A is defective (repeated λ, one direction). */
      v2: Vec2 | null;
      /** Repeated eigenvalue and A = λI: every direction is an eigenvector. */
      scalar: boolean;
    }
  | { kind: "complex"; re: number; im: number };

/**
 * Eigenvalues from λ² − tr(A)λ + det(A) = 0 and an eigenvector for each from
 * a row of (A − λI). Handles the repeated cases: A = λI (every vector is an
 * eigenvector) and the defective shear (only one eigen-direction).
 */
export function eigen2(m: M2): Eigen2 {
  const [[a, b], [c, d]] = m;
  const t = a + d;
  const D = a * d - b * c;
  const disc = t * t - 4 * D;
  const scale = Math.max(1, Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
  if (disc < -1e-9 * scale * scale) return { kind: "complex", re: t / 2, im: Math.sqrt(-disc) / 2 };
  const s = Math.sqrt(Math.max(0, disc));
  const l1 = (t + s) / 2;
  const l2 = (t - s) / 2;
  const vecFor = (l: number): Vec2 => {
    // (A − λI)v = 0: use whichever row of A − λI is not zero.
    const r1: Vec2 = [a - l, b];
    const r2: Vec2 = [c, d - l];
    const r = Math.hypot(...r1) >= Math.hypot(...r2) ? r1 : r2;
    if (Math.hypot(...r) < 1e-9 * scale) return [1, 0];
    // Same direction either way; show it with its first non-zero entry positive.
    const v = unit([-r[1], r[0]]);
    return v[0] < -1e-12 || (Math.abs(v[0]) <= 1e-12 && v[1] < 0) ? [-v[0], -v[1]] : v;
  };
  const repeated = s < 1e-7 * scale;
  if (!repeated) return { kind: "real", l1, l2, v1: vecFor(l1), v2: vecFor(l2), scalar: false };
  const scalar = Math.abs(b) < 1e-9 * scale && Math.abs(c) < 1e-9 * scale && Math.abs(a - d) < 1e-9 * scale;
  return { kind: "real", l1, l2: l1, v1: scalar ? [1, 0] : vecFor(l1), v2: scalar ? [0, 1] : null, scalar };
}

/** Gauss-Jordan elimination with partial pivoting: the RREF, its rank and the pivot columns. */
export function rref(rows: number[][], tol = 1e-9): { R: number[][]; rank: number; pivots: number[] } {
  const R = rows.map((r) => r.slice());
  const m = R.length;
  const n = m ? R[0].length : 0;
  const scale = Math.max(1, ...R.flat().map(Math.abs));
  const pivots: number[] = [];
  let r = 0;
  for (let col = 0; col < n && r < m; col++) {
    let p = r;
    for (let i = r + 1; i < m; i++) if (Math.abs(R[i][col]) > Math.abs(R[p][col])) p = i;
    if (Math.abs(R[p][col]) <= tol * scale) {
      for (let i = r; i < m; i++) R[i][col] = 0;
      continue;
    }
    [R[r], R[p]] = [R[p], R[r]];
    const div = R[r][col];
    for (let j = col; j < n; j++) R[r][j] /= div;
    for (let i = 0; i < m; i++) {
      if (i === r) continue;
      const f = R[i][col];
      if (f === 0) continue;
      for (let j = col; j < n; j++) R[i][j] -= f * R[r][j];
    }
    pivots.push(col);
    r++;
  }
  for (const row of R) for (let j = 0; j < n; j++) if (Math.abs(row[j]) < 1e-12) row[j] = 0;
  return { R, rank: r, pivots };
}

export const rank = (rows: number[][]) => rref(rows).rank;

export type SystemKind = "unique" | "infinite" | "none";

/**
 * Ax = b with n unknowns: consistent iff rank A = rank [A | b]; unique if
 * that rank is n, otherwise n − r free variables.
 */
export function classify(A: number[][], b: number[]): { kind: SystemKind; rA: number; rAb: number; free: number } {
  const n = A[0].length;
  const rA = rank(A);
  const rAb = rank(A.map((row, i) => [...row, b[i]]));
  if (rA < rAb) return { kind: "none", rA, rAb, free: 0 };
  return { kind: rA === n ? "unique" : "infinite", rA, rAb, free: n - rA };
}

/**
 * A basis vector of the null space of a rank-1 2×2 matrix (any non-zero
 * row r gives the direction perpendicular to it), or null if rank isn't 1.
 */
export function nullDir2(m: M2): Vec2 | null {
  const r = rank(m);
  if (r !== 1) return null;
  const row = Math.hypot(m[0][0], m[0][1]) >= Math.hypot(m[1][0], m[1][1]) ? m[0] : m[1];
  return unit([-row[1], row[0]]);
}

/** The column space direction of a rank-1 2×2 matrix (its non-zero column). */
export function colDir2(m: M2): Vec2 | null {
  if (rank(m) !== 1) return null;
  const c1: Vec2 = [m[0][0], m[1][0]];
  const c2: Vec2 = [m[0][1], m[1][1]];
  return unit(Math.hypot(...c1) >= Math.hypot(...c2) ? c1 : c2);
}
