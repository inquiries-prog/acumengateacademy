import type { CampusPhoto } from "./types";

/**
 * Geometry of the red marker drawn on the Inside Acumen photos.
 *
 * The admin picks where the circle goes (and, if they like, the note); the
 * arrow is always worked out from those two, so it can't be left pointing at
 * nothing when a photo changes. Shared by the homepage and the admin preview,
 * which is what makes the preview exact.
 *
 * Stored positions are percentages of the photo. Drawing happens on a
 * 300 x 200 grid (photos are shown at 3:2).
 */

/** Longest note that still fits inside a photo on a narrow tablet. */
export const NOTE_MAX = 26;

/** Limits keep the marker clear of edges that are cropped on small screens. */
export const LIMITS = {
  circle_x: [18, 82],
  circle_y: [10, 75],
  circle_w: [6, 45],
  circle_h: [6, 60],
  note_x: [18, 82],
  note_y: [10, 70],
} as const;

export type MarkerKey = keyof typeof LIMITS;
export type MarkerValues = Record<MarkerKey, number>;

export function clampMarker(key: MarkerKey, value: unknown): number {
  const [min, max] = LIMITS[key];
  const n = Number(value);
  return Math.round(Math.min(max, Math.max(min, Number.isFinite(n) ? n : (min + max) / 2)) * 10) / 10;
}

export function markerOf(photo: Pick<CampusPhoto, MarkerKey>): MarkerValues {
  const out = {} as MarkerValues;
  for (const key of Object.keys(LIMITS) as MarkerKey[]) out[key] = clampMarker(key, photo[key]);
  return out;
}

/** Roughly half the drawn width of a note, in grid units. */
const halfWidth = (note: string) => Math.max(10, note.length * 2.9);

/** Keeps a note's whole text inside the part of the photo every screen shows. */
function fitNoteX(x: number, note: string): number {
  const half = halfWidth(note);
  const min = 42 + half;
  const max = 258 - half;
  return min > max ? 150 : Math.min(max, Math.max(min, x));
}

/** A good spot for the note: above the circle where there is room, else below. */
export function autoNote(m: MarkerValues, note: string): { note_x: number; note_y: number } {
  const cx = m.circle_x * 3;
  const top = (m.circle_y - m.circle_h / 2) * 2;
  const bottom = (m.circle_y + m.circle_h / 2) * 2;
  const x = fitNoteX(cx + (cx > 150 ? -45 : 45), note);
  const y = top >= 62 ? Math.max(24, top - 48) : Math.min(140, bottom + 46);
  return { note_x: clampMarker("note_x", x / 3), note_y: clampMarker("note_y", y / 2) };
}

const f = (n: number) => n.toFixed(1);

/** The SVG paths for one photo's marker. `arrow` is null when the note touches the circle. */
export function markerPaths(m: MarkerValues, note: string) {
  const cx = m.circle_x * 3;
  const cy = m.circle_y * 2;
  const rx = (m.circle_w * 3) / 2;
  const ry = m.circle_h;
  const nx = fitNoteX(m.note_x * 3, note);
  const ny = m.note_y * 2;

  // A loose, hand-drawn loop that overshoots its own start.
  const p = (x: number, y: number) => `${f(cx + rx * x)} ${f(cy + ry * y)}`;
  const circle =
    `M${p(0.5, -1.08)}C${p(-0.56, -1.3)} ${p(-1.1, -0.56)} ${p(-1.04, 0.08)}` +
    `C${p(-1, 0.8)} ${p(-0.56, 1.1)} ${p(0.06, 1.06)}` +
    `C${p(0.7, 1)} ${p(1.1, 0.56)} ${p(1.03, -0.12)}` +
    `C${p(0.95, -0.85)} ${p(0.3, -1.2)} ${p(-0.35, -0.98)}`;

  const base = { circle, noteX: nx, noteY: ny, arrow: null as string | null, head: null as string | null };
  if (!note) return base;

  // Leave the note from below, from above, or from its side when level.
  const toRight = cx >= nx ? 1 : -1;
  let sx = nx + toRight * Math.min(8, Math.abs(cx - nx) / 3);
  let sy: number;
  if (cy - ry > ny + 12) sy = ny + 8;
  else if (cy + ry < ny - 22) sy = ny - 16;
  else {
    sx = nx + toRight * (halfWidth(note) + 4);
    sy = ny - 5;
  }

  // Land just outside the circle, on the side facing the note.
  const angle = Math.atan2((sy - cy) / ry, (sx - cx) / rx);
  const ex = cx + Math.cos(angle) * (rx + 5);
  const ey = cy + Math.sin(angle) * (ry + 5);
  const len = Math.hypot(ex - sx, ey - sy);
  const inside = ((sx - cx) / rx) ** 2 + ((sy - cy) / ry) ** 2 <= 1.2;
  if (len < 10 || inside) return base;

  // Bow the line so it reads as drawn by hand; bend towards the circle's middle.
  const bend = 0.2 * (ex >= sx ? -1 : 1) * (ey >= sy ? 1 : -1);
  const qx = (sx + ex) / 2 + (ey - sy) * bend;
  const qy = (sy + ey) / 2 - (ex - sx) * bend;
  const dir = Math.atan2(ey - qy, ex - qx);
  const size = Math.min(11, len * 0.45);
  const wing = (turn: number) => `${f(ex - Math.cos(dir + turn) * size)} ${f(ey - Math.sin(dir + turn) * size)}`;

  return {
    ...base,
    arrow: `M${f(sx)} ${f(sy)}Q${f(qx)} ${f(qy)} ${f(ex)} ${f(ey)}`,
    head: `M${wing(0.5)}L${f(ex)} ${f(ey)}L${wing(-0.5)}`,
  };
}
