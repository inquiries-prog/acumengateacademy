/**
 * Profile levelling: the field book, its reduction (HI and rise & fall),
 * the arithmetic checks and the earthwork along the alignment.
 *
 * Rebuilt from the client's demo with these corrections (Dec 2026):
 * - The instrument stands on the ground drawn under it (the demo's setup
 *   levels didn't match the terrain), so HI = ground at the setup + the
 *   tripod height and every reading is HI − RL.
 * - The culvert has a separate bed reading at the same chainage; the soffit
 *   (inverted staff) is not a ground point, so it is left out of the profile.
 * - The HI method's own check, Σ(HI × sights from it) − ΣIS − ΣFS = ΣRL
 *   (except the first), is added beside the usual three.
 * - Earthwork uses the average end-area (trapezoidal) rule with a formation
 *   width and side slope, split at grade points - and is labelled as such.
 * - The "missing data" puzzle hides real readings (recovered with the checks)
 *   instead of only the RLs, and is not labelled as a GATE question.
 * - Two scenarios are the official GATE field books (CE 2026 Q.62, CE 2024
 *   Q.65), so their readings are fixed.
 */

export type Role = "BS" | "IS" | "FS";

export interface StationDef {
  id: string;
  ch: number;
  /** Ground RL for derived scenarios (or the soffit RL when inverted). */
  rl?: number;
  /** Fixed readings for the GATE field books, keyed by role. */
  read?: Partial<Record<Role, number>>;
  /** Setup index each reading is taken from. */
  bs?: number;
  is?: number;
  fs?: number;
  /** Staff held upside down against an overhead soffit: reading is negative. */
  inverted?: boolean;
  remark: string;
  /** Hidden reading(s) in the missing-data puzzle. */
  hide?: Role[];
  /** RL printed in the puzzle as given. */
  givenRL?: boolean;
}

export interface ScenarioDef {
  key: string;
  label: string;
  /** Benchmark RL, the first station. */
  bm: number;
  /** Instrument stations, by chainage. */
  setups: { ch: number; hi?: number }[];
  stations: StationDef[];
  /** Readings are fixed to a GATE paper: the tripod slider is locked. */
  fixed?: boolean;
  puzzle?: boolean;
  /** Formation defaults. */
  fl0: number;
  grade: number;
  note: string;
}

export const SCENARIOS: ScenarioDef[] = [
  {
    key: "standard",
    label: "Undulating ground",
    bm: 100,
    fl0: 99.9,
    grade: 0.008,
    setups: [{ ch: 30 }, { ch: 92 }],
    stations: [
      { id: "BM", ch: 0, rl: 100.0, bs: 0, remark: "Benchmark, RL 100.000" },
      { id: "A", ch: 20, rl: 99.65, is: 0, remark: "Valley dip" },
      { id: "B", ch: 40, rl: 100.12, is: 0, remark: "Rising ground" },
      { id: "CP1", ch: 60, rl: 100.48, fs: 0, bs: 1, remark: "Change point" },
      { id: "C", ch: 80, rl: 100.15, is: 1, remark: "Mid corridor" },
      { id: "D", ch: 100, rl: 100.62, is: 1, remark: "Approaching ridge" },
      { id: "E", ch: 120, rl: 100.95, fs: 1, remark: "End of section" },
    ],
    note: "Two instrument setups and one change point - the classic level book.",
  },
  {
    key: "steep",
    label: "Steep climb, 2 change points",
    bm: 250.5,
    fl0: 250.8,
    grade: 0.02,
    setups: [{ ch: 28 }, { ch: 68 }, { ch: 106 }],
    stations: [
      { id: "BM", ch: 0, rl: 250.5, bs: 0, remark: "Benchmark, RL 250.500" },
      { id: "A", ch: 20, rl: 251.18, is: 0, remark: "Lower slope" },
      { id: "CP1", ch: 40, rl: 251.92, fs: 0, bs: 1, remark: "Change point 1" },
      { id: "B", ch: 60, rl: 252.74, is: 1, remark: "Mid slope" },
      { id: "CP2", ch: 80, rl: 253.51, fs: 1, bs: 2, remark: "Change point 2" },
      { id: "C", ch: 100, rl: 254.32, is: 2, remark: "Upper slope" },
      { id: "D", ch: 120, rl: 255.05, fs: 2, remark: "Summit peg" },
    ],
    note: "On a steep climb the staff soon reads off the top of the instrument's view, so the level moves up twice.",
  },
  {
    key: "culvert",
    label: "Culvert: inverted staff",
    bm: 150,
    fl0: 150.1,
    grade: 0,
    setups: [{ ch: 30 }, { ch: 95 }],
    stations: [
      { id: "BM", ch: 0, rl: 150.0, bs: 0, remark: "Benchmark, RL 150.000" },
      { id: "A", ch: 20, rl: 149.68, is: 0, remark: "Approach" },
      { id: "B", ch: 40, rl: 149.32, is: 0, remark: "Stream bank" },
      { id: "Bed", ch: 60, rl: 149.15, is: 0, remark: "Stream bed under the culvert" },
      { id: "Soffit", ch: 60, rl: 153.1, is: 0, inverted: true, remark: "Culvert soffit - staff inverted" },
      { id: "CP1", ch: 80, rl: 149.55, fs: 0, bs: 1, remark: "Change point" },
      { id: "C", ch: 100, rl: 149.94, is: 1, remark: "Exit bank" },
      { id: "D", ch: 120, rl: 150.28, fs: 1, remark: "End peg" },
    ],
    note: "The soffit is above the line of sight, so the staff is held upside down and booked with a minus sign.",
  },
  {
    key: "missing",
    label: "Missing readings puzzle",
    bm: 100,
    fl0: 100,
    grade: 0.01,
    puzzle: true,
    setups: [{ ch: 30 }, { ch: 92 }],
    stations: [
      { id: "BM", ch: 0, rl: 100.0, bs: 0, remark: "Benchmark, RL 100.000" },
      { id: "A", ch: 20, rl: 99.62, is: 0, remark: "" },
      { id: "B", ch: 40, rl: 99.91, is: 0, hide: ["IS"], givenRL: true, remark: "RL given, reading lost" },
      { id: "CP1", ch: 60, rl: 100.34, fs: 0, bs: 1, hide: ["BS"], remark: "BS lost" },
      { id: "C", ch: 80, rl: 100.08, is: 1, givenRL: true, remark: "RL given" },
      { id: "D", ch: 100, rl: 100.46, is: 1, remark: "" },
      { id: "E", ch: 120, rl: 100.79, fs: 1, hide: ["FS"], givenRL: true, remark: "RL given, FS lost" },
    ],
    note: "Three readings were smudged in the field book. Recover them from the RLs that survived, then reduce the rest.",
  },
  {
    key: "gate26",
    label: "GATE 2026 field book",
    bm: 100,
    fl0: 99,
    grade: -0.05,
    fixed: true,
    setups: [{ ch: 31 }, { ch: 110 }],
    stations: [
      { id: "P1", ch: 0, read: { BS: 0.385 }, bs: 0, remark: "First reading (RL taken as 100.000)" },
      { id: "P2", ch: 20, read: { IS: 1.03 }, is: 0, remark: "" },
      { id: "P3", ch: 40, read: { IS: 1.925 }, is: 0, remark: "" },
      { id: "P4", ch: 60, read: { IS: 2.825 }, is: 0, remark: "" },
      { id: "P5", ch: 80, read: { IS: 3.73 }, is: 0, remark: "" },
      { id: "P6", ch: 100, read: { FS: 4.85, BS: 1.045 }, fs: 0, bs: 1, remark: "Level shifted after the 6th reading" },
      { id: "P7", ch: 120, read: { IS: 2.005 }, is: 1, remark: "" },
      { id: "P8", ch: 140, read: { IS: 3.33 }, is: 1, remark: "" },
      { id: "P9", ch: 160, read: { FS: 4.58 }, fs: 1, remark: "Last reading" },
    ],
    note: "GATE 2026 CE Q.62: ten readings at 20 m intervals, the level shifted after the sixth. The paper gives no RL, so the first point is taken as 100.000 - the gradient doesn't depend on it.",
  },
  {
    key: "gate24",
    label: "GATE 2024 inverted staff",
    bm: 200,
    fl0: 197,
    grade: 0,
    fixed: true,
    setups: [{ ch: 20 }, { ch: 60 }],
    stations: [
      { id: "P", ch: 0, read: { BS: -2.05 }, bs: 0, inverted: true, remark: "BM +200.000 on a soffit (staff inverted)" },
      { id: "Q", ch: 40, read: { FS: 0.95, BS: 1.05 }, fs: 0, bs: 1, remark: "Change point" },
      { id: "R", ch: 80, read: { FS: -1.655 }, fs: 1, inverted: true, remark: "Overhead point (staff inverted)" },
    ],
    note: "GATE 2024 CE Q.65: both ends of the line are overhead points, so their readings are negative.",
  },
];

/** Ground RL along the alignment, interpolated between ground stations. */
export function groundAt(stations: { ch: number; rl: number; inverted?: boolean }[], ch: number): number {
  const g = stations.filter((s) => !s.inverted);
  if (g.length === 0) return 0;
  if (ch <= g[0].ch) return g[0].rl;
  for (let i = 0; i < g.length - 1; i++) {
    if (ch >= g[i].ch && ch <= g[i + 1].ch) {
      const span = g[i + 1].ch - g[i].ch || 1;
      return g[i].rl + ((ch - g[i].ch) / span) * (g[i + 1].rl - g[i].rl);
    }
  }
  return g[g.length - 1].rl;
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;

export interface BookRow {
  idx: number;
  id: string;
  ch: number;
  bs: number | null;
  is: number | null;
  fs: number | null;
  /** Setup the row's BS (or its only reading) belongs to. */
  setupBS: number | null;
  setupOther: number | null;
  /** HI after this row (only on rows with a BS). */
  hi: number | null;
  rise: number | null;
  fall: number | null;
  rl: number;
  inverted: boolean;
  remark: string;
  hide: Role[];
  givenRL: boolean;
}

export interface Survey {
  sc: ScenarioDef;
  rows: BookRow[];
  setups: { ch: number; hi: number; ground: number }[];
  checks: {
    sumBS: number;
    sumFS: number;
    sumIS: number;
    sumRise: number;
    sumFall: number;
    first: number;
    last: number;
    /** HI method check: Σ(HI × sights from it) − ΣIS − ΣFS and ΣRL (except the first). */
    hiProducts: number;
    sumRLexFirst: number;
  };
}

/**
 * Build the level book for a scenario. Derived scenarios take readings from
 * the true RLs and the tripod height; the GATE field books take the printed
 * readings and reduce them.
 */
export function buildSurvey(sc: ScenarioDef, tripod: number): Survey {
  // 1. Readings for every station.
  const rls: number[] = [];
  const setupHI: number[] = [];
  const readings: { bs: number | null; is: number | null; fs: number | null }[] = [];

  if (sc.fixed) {
    // Reduce the printed readings by the HI method.
    let hi = NaN;
    sc.stations.forEach((s, i) => {
      const bs = s.read?.BS ?? null;
      const is = s.read?.IS ?? null;
      const fs = s.read?.FS ?? null;
      let rl: number;
      if (i === 0) rl = sc.bm;
      else rl = r3(hi - (fs ?? is ?? 0));
      if (bs !== null) {
        hi = r3(rl + bs);
        setupHI[s.bs!] = hi;
      }
      rls.push(rl);
      readings.push({ bs, is, fs });
    });
  } else {
    const ground = sc.stations.map((s) => ({ ch: s.ch, rl: s.rl!, inverted: s.inverted }));
    sc.setups.forEach((u, k) => (setupHI[k] = r3(groundAt(ground, u.ch) + tripod)));
    sc.stations.forEach((s) => {
      rls.push(s.rl!);
      readings.push({
        bs: s.bs !== undefined ? r3(setupHI[s.bs] - s.rl!) : null,
        is: s.is !== undefined ? r3(setupHI[s.is] - s.rl!) : null,
        fs: s.fs !== undefined ? r3(setupHI[s.fs] - s.rl!) : null,
      });
    });
  }

  // 2. Rise & fall: compare each reading with the previous one from the same setup.
  const rows: BookRow[] = [];
  let prevReading: number | null = null;
  let hi: number | null = null;
  sc.stations.forEach((s, i) => {
    const r = readings[i];
    let rise: number | null = null;
    let fall: number | null = null;
    const cur = r.fs ?? r.is;
    if (i > 0 && cur !== null && prevReading !== null) {
      const d = r3(prevReading - cur);
      if (d >= 0) rise = d;
      else fall = -d;
    }
    prevReading = r.bs ?? cur;
    if (r.bs !== null) hi = r3(rls[i] + r.bs);
    rows.push({
      idx: i,
      id: s.id,
      ch: s.ch,
      bs: r.bs,
      is: r.is,
      fs: r.fs,
      setupBS: s.bs ?? null,
      setupOther: s.fs ?? s.is ?? null,
      hi: r.bs !== null ? hi : null,
      rise,
      fall,
      rl: rls[i],
      inverted: !!s.inverted,
      remark: s.remark,
      hide: s.hide ?? [],
      givenRL: !!s.givenRL,
    });
  });

  // 3. Checks.
  const sum = (f: (r: BookRow) => number | null) => r3(rows.reduce((a, r) => a + (f(r) ?? 0), 0));
  const sightsPerSetup = new Map<number, number>();
  rows.forEach((r) => {
    if (r.setupOther !== null) sightsPerSetup.set(r.setupOther, (sightsPerSetup.get(r.setupOther) ?? 0) + 1);
  });
  let hiProducts = 0;
  sightsPerSetup.forEach((n, k) => (hiProducts += setupHI[k] * n));
  const sumIS = sum((r) => r.is);
  const sumFS = sum((r) => r.fs);

  const groundPts = rows.filter((r) => !r.inverted).map((r) => ({ ch: r.ch, rl: r.rl }));
  const setups = sc.setups.map((u, k) => ({
    ch: u.ch,
    hi: setupHI[k],
    ground: groundPts.length ? Math.min(groundAt(groundPts, u.ch), setupHI[k] - 0.5) : setupHI[k] - tripod,
  }));

  return {
    sc,
    rows,
    setups,
    checks: {
      sumBS: sum((r) => r.bs),
      sumFS,
      sumIS,
      sumRise: sum((r) => r.rise),
      sumFall: sum((r) => r.fall),
      first: rows[0].rl,
      last: rows[rows.length - 1].rl,
      hiProducts: r3(hiProducts - sumIS - sumFS),
      sumRLexFirst: sum((r) => (r.idx === 0 ? null : r.rl)),
    },
  };
}

/** The setup and reading a station is sighted with, for a chosen role. */
export function sightOf(row: BookRow, role: Role): { setup: number; reading: number } | null {
  if (role === "BS" && row.bs !== null && row.setupBS !== null) return { setup: row.setupBS, reading: row.bs };
  if (role === "IS" && row.is !== null && row.setupOther !== null) return { setup: row.setupOther, reading: row.is };
  if (role === "FS" && row.fs !== null && row.setupOther !== null) return { setup: row.setupOther, reading: row.fs };
  return null;
}

/** Roles available at a station, in field order (FS before BS at a change point). */
export function rolesOf(row: BookRow): Role[] {
  const out: Role[] = [];
  if (row.fs !== null) out.push("FS");
  if (row.is !== null) out.push("IS");
  if (row.bs !== null) out.push("BS");
  return out;
}

/* -------------------------------------------------------------- earthwork */

export interface Section {
  ch: number;
  gl: number;
  fl: number;
  /** + cut, − fill. */
  depth: number;
  area: number;
}

export interface Earthwork {
  sections: Section[];
  cut: number;
  fill: number;
  /** Chainages where the formation meets the ground. */
  gradePoints: number[];
}

/** Cross-section area for level ground across: A = (B + s·h)·h. */
export const sectionArea = (h: number, B: number, s: number) => (B + s * h) * h;

/**
 * Cut and fill along the alignment by the average end-area (trapezoidal)
 * rule, V = L·(A₁ + A₂)/2, with the reach split at a grade point where the
 * depth changes sign (each part then runs from a section to zero area).
 */
export function earthwork(rows: BookRow[], fl0: number, grade: number, B: number, s: number): Earthwork {
  const pts = rows.filter((r) => !r.inverted);
  const sections: Section[] = pts.map((r) => {
    const fl = fl0 + grade * r.ch;
    const depth = r.rl - fl;
    return { ch: r.ch, gl: r.rl, fl, depth, area: sectionArea(Math.abs(depth), B, s) };
  });
  let cut = 0;
  let fill = 0;
  const gradePoints: number[] = [];
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i];
    const b = sections[i + 1];
    const L = b.ch - a.ch;
    if (L <= 0) continue;
    if (a.depth * b.depth >= 0) {
      const v = (L * (a.area + b.area)) / 2;
      if (a.depth + b.depth >= 0) cut += v;
      else fill += v;
    } else {
      const t = Math.abs(a.depth) / (Math.abs(a.depth) + Math.abs(b.depth));
      gradePoints.push(a.ch + t * L);
      const v1 = (a.area / 2) * t * L;
      const v2 = (b.area / 2) * (1 - t) * L;
      if (a.depth > 0) {
        cut += v1;
        fill += v2;
      } else {
        fill += v1;
        cut += v2;
      }
    }
  }
  return { sections, cut, fill, gradePoints };
}
