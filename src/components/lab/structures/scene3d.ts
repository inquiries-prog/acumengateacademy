/**
 * A tiny software 3-D renderer for the Structures lab: perspective camera
 * that orbits (yaw / pitch, drag to turn), flat-shaded quads, boxes and
 * tubes sorted back to front (painter's algorithm), 3-D lines and labels.
 * Plenty for a beam, a soil sample, a column and a truss - no WebGL needed,
 * so it runs on any phone.
 */

export type V3 = [number, number, number];
export type RGB = [number, number, number];

export interface Camera {
  yaw: number;
  pitch: number;
  dist: number;
  /** World point the camera looks at. */
  target: V3;
}

interface Poly {
  pts: { x: number; y: number }[];
  depth: number;
  fill: string;
  stroke?: string;
  lw: number;
}
interface Line3 {
  a: { x: number; y: number };
  b: { x: number; y: number };
  depth: number;
  color: string;
  width: number;
  dash: number[];
}
interface Label3 {
  x: number;
  y: number;
  depth: number;
  text: string;
  color: string;
}

const LIGHT: V3 = norm([-0.4, 0.8, 0.6]);

function norm(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function sub(a: V3, b: V3): V3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export class Scene {
  polys: Poly[] = [];
  lines: Line3[] = [];
  labels: Label3[] = [];
  constructor(
    public w: number,
    public h: number,
    public cam: Camera,
    /** World units visible across the smaller canvas side at the target. */
    public view = 30,
  ) {}

  private camPos(): V3 {
    const { yaw, pitch, dist, target } = this.cam;
    return [target[0] + dist * Math.cos(pitch) * Math.sin(yaw), target[1] + dist * Math.sin(pitch), target[2] + dist * Math.cos(pitch) * Math.cos(yaw)];
  }

  project(p: V3) {
    const { yaw, pitch, dist, target } = this.cam;
    const x = p[0] - target[0];
    const y = p[1] - target[1];
    const z = p[2] - target[2];
    // rotate world into camera space
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    const depth = dist - z2; // distance in front of the camera
    const f = (Math.min(this.w, this.h) / this.view) * (dist / Math.max(depth, dist * 0.2));
    return { x: this.w / 2 + x1 * f, y: this.h / 2 - y2 * f, depth };
  }

  quad(pts: V3[], rgb: RGB, alpha = 1, stroke?: string, lw = 0.8) {
    const n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    // Light both faces (we don't cull), so shading uses |n·L|.
    const shade = 0.45 + 0.55 * Math.abs(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    const pr = pts.map((p) => this.project(p));
    this.polys.push({
      pts: pr,
      depth: pr.reduce((s, p) => s + p.depth, 0) / pr.length,
      fill: `rgba(${Math.round(rgb[0] * shade)},${Math.round(rgb[1] * shade)},${Math.round(rgb[2] * shade)},${alpha})`,
      stroke,
      lw,
    });
  }

  /** Axis-aligned box centred at c with size s. */
  box(c: V3, s: V3, rgb: RGB, alpha = 1, stroke = "rgba(0,0,0,0.35)") {
    const [x, y, z] = c;
    const [a, b, d] = [s[0] / 2, s[1] / 2, s[2] / 2];
    const v: V3[] = [
      [x - a, y - b, z - d], [x + a, y - b, z - d], [x + a, y + b, z - d], [x - a, y + b, z - d],
      [x - a, y - b, z + d], [x + a, y - b, z + d], [x + a, y + b, z + d], [x - a, y + b, z + d],
    ];
    const faces = [
      [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5],
    ];
    for (const f of faces) this.quad(f.map((i) => v[i]), rgb, alpha, stroke);
  }

  /** A cylinder (or tapered tube) from a to b. */
  tube(a: V3, b: V3, r: number, rgb: RGB, alpha = 1, segs = 12, rb = r) {
    const axis = norm(sub(b, a));
    const ref: V3 = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = norm(cross(axis, ref));
    const w = cross(axis, u);
    const ring = (c: V3, rr: number, t: number): V3 => [
      c[0] + rr * (u[0] * Math.cos(t) + w[0] * Math.sin(t)),
      c[1] + rr * (u[1] * Math.cos(t) + w[1] * Math.sin(t)),
      c[2] + rr * (u[2] * Math.cos(t) + w[2] * Math.sin(t)),
    ];
    for (let i = 0; i < segs; i++) {
      const t0 = (i / segs) * Math.PI * 2;
      const t1 = ((i + 1) / segs) * Math.PI * 2;
      this.quad([ring(a, r, t0), ring(a, r, t1), ring(b, rb, t1), ring(b, rb, t0)], rgb, alpha);
    }
  }

  line(a: V3, b: V3, color: string, width = 2, dash: number[] = []) {
    const pa = this.project(a);
    const pb = this.project(b);
    this.lines.push({ a: pa, b: pb, depth: Math.min(pa.depth, pb.depth) - 0.01, color, width, dash });
  }

  label(p: V3, text: string, color: string) {
    const q = this.project(p);
    this.labels.push({ x: q.x, y: q.y, depth: q.depth, text, color });
  }

  floor(y: number, size: number, step = 2) {
    for (let g = -size; g <= size + 1e-9; g += step) {
      this.line([g, y, -size], [g, y, size], "rgba(255,255,255,0.05)", 1);
      this.line([-size, y, g], [size, y, g], "rgba(255,255,255,0.05)", 1);
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    // Lines are drawn over the surfaces they're on: sort polygons and lines together by depth.
    type Item = { d: number; draw: () => void };
    const items: Item[] = [];
    for (const p of this.polys)
      items.push({
        d: p.depth,
        draw: () => {
          ctx.beginPath();
          p.pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
          ctx.closePath();
          ctx.fillStyle = p.fill;
          ctx.fill();
          if (p.stroke) {
            ctx.strokeStyle = p.stroke;
            ctx.lineWidth = p.lw;
            ctx.stroke();
          }
        },
      });
    for (const l of this.lines)
      items.push({
        d: l.depth,
        draw: () => {
          ctx.save();
          ctx.strokeStyle = l.color;
          ctx.lineWidth = l.width;
          ctx.lineCap = "round";
          ctx.setLineDash(l.dash);
          ctx.beginPath();
          ctx.moveTo(l.a.x, l.a.y);
          ctx.lineTo(l.b.x, l.b.y);
          ctx.stroke();
          ctx.restore();
        },
      });
    items.sort((a, b) => b.d - a.d).forEach((it) => it.draw());
    ctx.save();
    ctx.font = "700 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textBaseline = "middle";
    for (const lb of this.labels) {
      const w = ctx.measureText(lb.text).width;
      const x = Math.min(Math.max(lb.x - w / 2, 4), this.w - w - 4);
      ctx.fillStyle = "rgba(28,24,25,0.82)";
      ctx.fillRect(x - 4, lb.y - 9, w + 8, 18);
      ctx.fillStyle = lb.color;
      ctx.fillText(lb.text, x, lb.y);
    }
    ctx.restore();
  }
}

/** Stress colour: blue (compression, −1) → grey (0) → red (tension, +1). */
export function stressRGB(v: number): RGB {
  const t = Math.max(-1, Math.min(1, v));
  if (t >= 0) return [Math.round(120 + 135 * t), Math.round(120 - 50 * t), Math.round(125 - 45 * t)];
  return [Math.round(120 - 70 * -t), Math.round(120 + 40 * -t), Math.round(125 + 130 * -t)];
}
