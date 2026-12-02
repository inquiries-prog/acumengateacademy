/**
 * Open-channel hydraulics for the Hydraulic Jump lab.
 *
 * A wide rectangular channel of unit width, with Manning friction:
 *   q = (1/n) y^(5/3) S^(1/2)   (hydraulic radius R ≈ y for a wide channel)
 *
 * The channel has two long reaches meeting at a slope break (x = 0): slope S1
 * upstream, S2 downstream. Far upstream the flow is uniform at yn1, far
 * downstream at yn2. Between them the water surface follows a gradually
 * varied flow (GVF) profile, or a hydraulic jump where supercritical flow has
 * to become subcritical. Everything here is the textbook theory a GATE Civil
 * student is examined on - nothing is scaled for looks.
 *
 *   yc = (q²/g)^(1/3)                     critical depth
 *   yn = (q n / √S)^(3/5)                 normal depth
 *   Sc = g n² / yc^(1/3)                  critical slope (yn = yc)
 *   Fr = q / √(g y³)                      Froude number
 *   y2 = (y1/2)(√(1 + 8 Fr1²) − 1)        sequent depth (Bélanger)
 *   ΔE = (y2 − y1)³ / (4 y1 y2)           head loss in the jump
 *   Lj ≈ 6.9 (y2 − y1)                    length of the jump
 *   dy/dx = (S0 − Sf) / (1 − Fr²),  Sf = n² q² / y^(10/3)   GVF equation
 */

export const G = 9.81;

export type SlopeKind = "mild" | "steep" | "critical";

export const criticalDepth = (q: number) => Math.cbrt((q * q) / G);
export const normalDepth = (q: number, n: number, S: number) => Math.pow((q * n) / Math.sqrt(S), 0.6);
export const criticalSlope = (q: number, n: number) => (G * n * n) / Math.cbrt(criticalDepth(q));
export const froude = (q: number, y: number) => q / Math.sqrt(G * y * y * y);
export const velocity = (q: number, y: number) => q / y;
export const specificEnergy = (q: number, y: number) => y + (q * q) / (2 * G * y * y);
export const frictionSlope = (q: number, n: number, y: number) => (n * n * q * q) / Math.pow(y, 10 / 3);
/** The depth on the other side of a jump (works in both directions). */
export const sequentDepth = (q: number, y: number) => {
  const fr = froude(q, y);
  return (y / 2) * (Math.sqrt(1 + 8 * fr * fr) - 1);
};
export const jumpHeadLoss = (y1: number, y2: number) => Math.pow(y2 - y1, 3) / (4 * y1 * y2);
export const jumpLength = (y1: number, y2: number) => 6.9 * (y2 - y1);

export function slopeKind(q: number, n: number, S: number): SlopeKind {
  const r = normalDepth(q, n, S) / criticalDepth(q);
  if (Math.abs(r - 1) < 0.005) return "critical";
  return r > 1 ? "mild" : "steep";
}

/** USBR classification by the upstream Froude number. */
export function jumpType(fr1: number): { name: string; note: string } {
  if (fr1 < 1.7) return { name: "Undular jump", note: "Fr₁ 1 – 1.7: a train of standing waves, little energy lost." };
  if (fr1 < 2.5) return { name: "Weak jump", note: "Fr₁ 1.7 – 2.5: small rollers, smooth surface downstream." };
  if (fr1 < 4.5) return { name: "Oscillating jump", note: "Fr₁ 2.5 – 4.5: an unstable jet that sends waves downstream." };
  if (fr1 < 9) return { name: "Steady jump", note: "Fr₁ 4.5 – 9: well balanced, the best jump for stilling basins." };
  return { name: "Strong jump", note: "Fr₁ > 9: rough and choppy, dissipates up to 85% of the energy." };
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Integrates the GVF equation by the direct-step method, stepping in depth
 * from y0 towards yEnd. Returns points with x measured from the start, in the
 * direction the profile is traced (`dir` +1 = downstream, −1 = upstream).
 * Stops early once the profile is beyond `maxLength`.
 */
export function directStep(
  q: number,
  n: number,
  S0: number,
  y0: number,
  yEnd: number,
  dir: 1 | -1,
  maxLength = Infinity,
  steps = 160,
): Point[] {
  const pts: Point[] = [{ x: 0, y: y0 }];
  let x = 0;
  const dy = (yEnd - y0) / steps;
  for (let i = 1; i <= steps; i++) {
    const ya = y0 + (i - 1) * dy;
    const yb = y0 + i * dy;
    const dE = specificEnergy(q, yb) - specificEnergy(q, ya);
    const sf = (frictionSlope(q, n, ya) + frictionSlope(q, n, yb)) / 2;
    const dx = dE / (S0 - sf); // length along the flow, + downstream
    x += dir * dx; // tracing upstream flips the sign so x grows in the trace direction
    pts.push({ x: Math.abs(x), y: yb });
    if (Math.abs(x) > maxLength) break;
  }
  return pts;
}

export interface Profile {
  /** Water depth along x (m), x = 0 at the slope break, + downstream. Sorted by x. */
  surface: Point[];
  yc: number;
  Sc: number;
  yn1: number;
  yn2: number;
  kind1: SlopeKind;
  kind2: SlopeKind;
  fr1: number;
  fr2: number;
  /** Labels for the GVF curves present, e.g. ["M3 (rising, supercritical)"]. */
  curves: { name: string; from: number; to: number }[];
  jump: null | {
    /** Toe and end positions (m from the break). */
    xToe: number;
    xEnd: number;
    y1: number;
    y2: number;
    fr1: number;
    fr2: number;
    loss: number;
    length: number;
    efficiency: number;
    where: "at-break" | "upstream" | "downstream";
    type: { name: string; note: string };
  };
  /** Plain-language explanation of what controls the flow. */
  story: string;
  /** Half-widths of the view (m) upstream and downstream of the break. */
  viewUp: number;
  viewDown: number;
}

/**
 * Solves the water surface for a long channel with a slope break, for every
 * combination of mild and steep reaches.
 */
export function solveChannel(q: number, n: number, S1: number, S2: number): Profile {
  const yc = criticalDepth(q);
  const Sc = criticalSlope(q, n);
  const yn1 = normalDepth(q, n, S1);
  const yn2 = normalDepth(q, n, S2);
  const k1 = slopeKind(q, n, S1);
  const k2 = slopeKind(q, n, S2);
  const steep1 = yn1 < yc;
  const steep2 = yn2 < yc;
  const base = Math.max(30 * yc, 12);
  const cap = Math.max(140 * yc, 60);
  const curves: Profile["curves"] = [];
  let surface: Point[] = [];
  let jump: Profile["jump"] = null;
  let story = "";
  let viewUp = base;
  let viewDown = base;

  // Uniform flow beyond a profile is just a flat line at yn.
  // (Empty when the profile runs past the edge of the view, so it can't
  // overlap the curve and draw a false step.)
  const flat = (from: number, to: number, y: number): Point[] =>
    from < to
      ? [
          { x: from, y },
          { x: to, y },
        ]
      : [];

  if (!steep1 && !steep2) {
    // Mild -> mild: subcritical everywhere, control at the break from downstream.
    const up = directStep(q, n, S1, yn2, yn1 * (yn2 > yn1 ? 1.01 : 0.99), -1, cap);
    const len = up[up.length - 1].x;
    viewUp = Math.min(Math.max(base, len * 1.15), cap);
    surface = [...flat(-viewUp, -len, yn1), ...up.map((p) => ({ x: -p.x, y: p.y })).reverse(), ...flat(0, viewDown, yn2)];
    const name = yn2 > yn1 ? "M1 backwater" : "M2 drawdown";
    curves.push({ name, from: -len, to: 0 });
    story =
      yn2 > yn1
        ? "Both reaches are mild, so the flow is subcritical and controlled from downstream. The deeper uniform flow on the flatter reach backs water up the upstream reach as an M1 curve."
        : "Both reaches are mild, so the flow is subcritical and controlled from downstream. The shallower uniform flow on the steeper (but still mild) reach draws the surface down upstream as an M2 curve.";
  } else if (steep1 && steep2) {
    // Steep -> steep: supercritical everywhere, control from upstream.
    const down = directStep(q, n, S2, yn1, yn2 * (yn2 < yn1 ? 1.01 : 0.99), 1, cap);
    const len = down[down.length - 1].x;
    viewDown = Math.min(Math.max(base, len * 1.15), cap);
    surface = [...flat(-viewUp, 0, yn1), ...down, ...flat(len, viewDown, yn2)];
    curves.push({ name: yn2 < yn1 ? "S2 drawdown" : "S3 rising curve", from: 0, to: len });
    story =
      "Both reaches are steep, so the flow is supercritical and controlled from upstream - a disturbance can't travel against it. Downstream of the break the depth adjusts smoothly to the new normal depth. No jump forms.";
  } else if (!steep1 && steep2) {
    // Mild -> steep: the flow passes through critical depth at the break.
    const up = directStep(q, n, S1, yc * 1.002, yn1 * 0.99, -1, cap);
    const down = directStep(q, n, S2, yc * 0.998, yn2 * 1.01, 1, cap);
    const lu = up[up.length - 1].x;
    const ld = down[down.length - 1].x;
    viewUp = Math.min(Math.max(base, lu * 1.15), cap);
    viewDown = Math.min(Math.max(base, ld * 1.15), cap);
    surface = [
      ...flat(-viewUp, -lu, yn1),
      ...up.map((p) => ({ x: -p.x, y: p.y })).reverse(),
      ...down,
      ...flat(ld, viewDown, yn2),
    ];
    curves.push({ name: "M2 drawdown", from: -lu, to: 0 }, { name: "S2 drawdown", from: 0, to: ld });
    story =
      "Subcritical flow on the mild reach speeds up into supercritical flow on the steep reach. The change is smooth: the surface draws down (M2), passes through critical depth exactly at the break - a control section - and continues down (S2). No jump forms.";
  } else {
    // Steep -> mild: a hydraulic jump. Where it forms depends on the sequent depth.
    const y2s = sequentDepth(q, yn1);
    const y1r = sequentDepth(q, yn2); // depth needed just before a jump into yn2
    const tol = 0.01;
    if (Math.abs(y2s - yn2) / yn2 < tol) {
      const lj = jumpLength(yn1, yn2);
      surface = [...flat(-viewUp, 0, yn1), ...rampJump(0, lj, yn1, yn2), ...flat(lj, Math.max(viewDown, lj * 2), yn2)];
      viewDown = Math.max(viewDown, lj * 2);
      jump = makeJump(q, 0, lj, yn1, yn2, "at-break");
      story =
        "The sequent depth of the incoming flow equals the downstream normal depth, so the jump starts right at the slope break.";
    } else if (y2s < yn2) {
      // Downstream water is deeper than the jump needs: it pushes the jump up the steep reach (S1 curve).
      const s1 = directStep(q, n, S1, yn2, y2s, -1);
      const ls = s1[s1.length - 1].x;
      const lj = jumpLength(yn1, y2s);
      const xEnd = -ls;
      const xToe = xEnd - lj;
      viewUp = Math.max(base, (ls + lj) * 1.35);
      surface = [
        ...flat(-viewUp, xToe, yn1),
        ...rampJump(xToe, xEnd, yn1, y2s),
        ...s1.map((p) => ({ x: -p.x, y: p.y })).reverse(),
        ...flat(0, viewDown, yn2),
      ];
      curves.push({ name: "S1 rising curve", from: xEnd, to: 0 });
      jump = makeJump(q, xToe, xEnd, yn1, y2s, "upstream");
      story =
        "The downstream normal depth yn₂ is greater than the sequent depth y₂ of the incoming flow, so the tailwater is too deep for a jump at the break. It pushes the jump up onto the steep reach; after it the surface rises along an S1 curve to meet yn₂ at the break.";
    } else {
      // Downstream water is shallower than the jump needs: the flow runs on down the mild reach (M3) first.
      const m3 = directStep(q, n, S2, yn1, y1r, 1);
      const lm = m3[m3.length - 1].x;
      const lj = jumpLength(y1r, yn2);
      const xToe = lm;
      const xEnd = lm + lj;
      viewDown = Math.max(base, xEnd * 1.35);
      surface = [
        ...flat(-viewUp, 0, yn1),
        ...m3,
        ...rampJump(xToe, xEnd, y1r, yn2),
        ...flat(xEnd, viewDown, yn2),
      ];
      curves.push({ name: "M3 rising curve", from: 0, to: xToe });
      jump = makeJump(q, xToe, xEnd, y1r, yn2, "downstream");
      story =
        "The downstream normal depth yn₂ is less than the sequent depth y₂ the incoming flow would need, so the jump can't form at the break. The supercritical flow carries on down the mild reach, slowing and deepening along an M3 curve, until its depth y₁ is the one whose sequent depth equals yn₂ - and there the jump forms.";
    }
  }

  surface.sort((a, b) => a.x - b.x);
  return {
    surface,
    yc,
    Sc,
    yn1,
    yn2,
    kind1: k1,
    kind2: k2,
    fr1: froude(q, yn1),
    fr2: froude(q, yn2),
    curves,
    jump,
    story,
    viewUp,
    viewDown,
  };
}

/** The jump drawn as a smooth rise from y1 to y2 over its length (its real shape is a turbulent roller). */
function rampJump(x0: number, x1: number, y1: number, y2: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= 24; i++) {
    const s = i / 24;
    const e = 1 - Math.pow(1 - s, 2.2); // steep front, gentle tail
    pts.push({ x: x0 + (x1 - x0) * s, y: y1 + (y2 - y1) * e });
  }
  return pts;
}

function makeJump(
  q: number,
  xToe: number,
  xEnd: number,
  y1: number,
  y2: number,
  where: "at-break" | "upstream" | "downstream",
): NonNullable<Profile["jump"]> {
  const fr1 = froude(q, y1);
  const e1 = specificEnergy(q, y1);
  const loss = jumpHeadLoss(y1, y2);
  return {
    xToe,
    xEnd,
    y1,
    y2,
    fr1,
    fr2: froude(q, y2),
    loss,
    length: jumpLength(y1, y2),
    efficiency: (e1 - loss) / e1,
    where,
    type: jumpType(fr1),
  };
}

/** Depth at x by linear interpolation along the solved surface. */
export function depthAt(surface: Point[], x: number): number {
  if (x <= surface[0].x) return surface[0].y;
  for (let i = 1; i < surface.length; i++) {
    if (x <= surface[i].x) {
      const a = surface[i - 1];
      const b = surface[i];
      const t = b.x === a.x ? 0 : (x - a.x) / (b.x - a.x);
      return a.y + (b.y - a.y) * t;
    }
  }
  return surface[surface.length - 1].y;
}
