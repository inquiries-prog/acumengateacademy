/**
 * Drawing helpers for the Engineering Mathematics labs: an x-y plane that
 * fits whatever size the canvas is (phone or laptop), with gridlines, axes,
 * arrows and a pointer -> world mapping for dragging things around.
 */

import { LAB_COLORS, MONO, line } from "../plot";

export interface Plane {
  /** Canvas px of the world origin. */
  ox: number;
  oy: number;
  /** Pixels per world unit. */
  s: number;
  w: number;
  h: number;
  X: (x: number) => number;
  Y: (y: number) => number;
  invX: (px: number) => number;
  invY: (py: number) => number;
  /** Visible world box. */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * A plane centred on (cx, cy) showing at least `span` world units either
 * side of it in both directions; the longer canvas side shows more.
 */
export function plane(
  w: number,
  h: number,
  { cx = 0, cy = 0, span = 5, box }: { cx?: number; cy?: number; span?: number; box?: { x: number; y: number; w: number; h: number } } = {},
): Plane {
  const bx = box?.x ?? 0;
  const by = box?.y ?? 0;
  const bw = box?.w ?? w;
  const bh = box?.h ?? h;
  const s = Math.min(bw, bh) / (2 * span);
  const ox = bx + bw / 2 - cx * s;
  const oy = by + bh / 2 + cy * s;
  const X = (x: number) => ox + x * s;
  const Y = (y: number) => oy - y * s;
  const invX = (px: number) => (px - ox) / s;
  const invY = (py: number) => (oy - py) / s;
  return { ox, oy, s, w, h, X, Y, invX, invY, x0: invX(bx), x1: invX(bx + bw), y0: invY(by + bh), y1: invY(by) };
}

/** Unit gridlines (every `step`), the two axes and light tick labels. */
export function drawPlaneGrid(ctx: CanvasRenderingContext2D, p: Plane, { step = 1, labels = true, box }: { step?: number; labels?: boolean; box?: { x: number; y: number; w: number; h: number } } = {}) {
  const bx = box?.x ?? 0;
  const by = box?.y ?? 0;
  const bw = box?.w ?? p.w;
  const bh = box?.h ?? p.h;
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by, bw, bh);
  ctx.clip();
  ctx.lineWidth = 1;
  ctx.strokeStyle = LAB_COLORS.grid;
  for (let v = Math.ceil(p.x0 / step) * step; v <= p.x1; v += step) line(ctx, p.X(v), by, p.X(v), by + bh);
  for (let v = Math.ceil(p.y0 / step) * step; v <= p.y1; v += step) line(ctx, bx, p.Y(v), bx + bw, p.Y(v));
  ctx.strokeStyle = LAB_COLORS.axis;
  line(ctx, bx, p.Y(0), bx + bw, p.Y(0));
  line(ctx, p.X(0), by, p.X(0), by + bh);
  if (labels) {
    ctx.font = MONO;
    ctx.fillStyle = LAB_COLORS.tick;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const every = p.s * step < 26 ? 2 : 1;
    const yLab = Math.min(Math.max(p.Y(0) + 4, by + 2), by + bh - 14);
    for (let i = Math.ceil(p.x0 / step); i * step <= p.x1; i++) {
      if (i === 0 || i % every) continue;
      const px = p.X(i * step);
      if (px > bx + 10 && px < bx + bw - 10) ctx.fillText(fmtTick(i * step), px, yLab);
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const xLab = Math.min(Math.max(p.X(0) + 5, bx + 3), bx + bw - 24);
    for (let j = Math.ceil(p.y0 / step); j * step <= p.y1; j++) {
      if (j === 0 || j % every) continue;
      const py = p.Y(j * step);
      if (py > by + 8 && py < by + bh - 8) ctx.fillText(fmtTick(j * step), xLab, py);
    }
  }
  ctx.restore();
}

const fmtTick = (v: number) => String(Number(v.toPrecision(3)));

/** A straight arrow from (x1, y1) to (x2, y2) in canvas px. */
export function arrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 2.5, head = 9) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return;
  const a = Math.atan2(dy, dx);
  const hd = Math.min(head, len * 0.6);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(a) * hd * 0.6, y2 - Math.sin(a) * hd * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hd * Math.cos(a - 0.42), y2 - hd * Math.sin(a - 0.42));
  ctx.lineTo(x2 - hd * Math.cos(a + 0.42), y2 - hd * Math.sin(a + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A round drag handle, bigger on touch screens so a finger can find it. */
export function handle(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, label?: string) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.22;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#1c1819";
  ctx.stroke();
  if (label) {
    ctx.font = "700 12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = color;
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(label, x + 10, y - 6);
  }
  ctx.restore();
}

/** A text label with a dark backing so it reads over gridlines and fills. */
export function label(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string, align: CanvasTextAlign = "left") {
  ctx.save();
  ctx.font = "700 11px ui-monospace, SFMono-Regular, Menlo, monospace";
  const w = ctx.measureText(text).width;
  const bx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  ctx.fillStyle = "rgba(28,24,25,0.78)";
  ctx.fillRect(bx - 4, y - 8, w + 8, 16);
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, bx, y);
  ctx.restore();
}

/** Pointer position in canvas CSS px. */
export function pointerXY(e: React.PointerEvent<HTMLCanvasElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

/** How close (px) a pointer must be to grab a handle - wider for a finger. */
export function grabRadius(e: React.PointerEvent) {
  return e.pointerType === "touch" ? 30 : 16;
}

/** Number formatting for readouts: trims trailing zeros, shows −0 as 0. */
export function fmt(v: number, d = 3): string {
  if (!Number.isFinite(v)) return v > 0 ? "∞" : v < 0 ? "−∞" : "-";
  const r = Number(v.toFixed(d));
  return (Object.is(r, -0) ? 0 : r).toString().replace("-", "−");
}

/** A signed term for building expressions: "+ 2", "− 3". */
export function sgn(v: number, d = 3): string {
  return v < 0 ? `− ${fmt(-v, d)}` : `+ ${fmt(v, d)}`;
}

export const C = {
  ...LAB_COLORS,
  violet: "#C4B5FD",
  pink: "#F9A8D4",
  muted: "rgba(255,255,255,0.45)",
};
