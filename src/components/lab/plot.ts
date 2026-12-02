/**
 * Small canvas plotting helpers shared by the Concept Lab simulators: a plot
 * frame with linear or log axes, gridlines, tick labels and curves, all in
 * the lab's dark palette.
 */

export const LAB_COLORS = {
  grid: "rgba(255,255,255,0.06)",
  axis: "rgba(255,255,255,0.28)",
  tick: "rgba(255,255,255,0.45)",
  label: "rgba(255,255,255,0.6)",
  red: "#FF5A5F",
  redSoft: "rgba(255,90,95,0.18)",
  amber: "#FCD34D",
  blue: "#7CC4FF",
  green: "#6EE7B7",
  white: "#FFFFFF",
};

export const MONO = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace";

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  logX?: boolean;
}

export function frame(f: Frame) {
  const lx = (v: number) => (f.logX ? Math.log10(v) : v);
  const X = (v: number) => f.x + ((lx(v) - lx(f.x0)) / (lx(f.x1) - lx(f.x0))) * f.w;
  const Y = (v: number) => f.y + (1 - (v - f.y0) / (f.y1 - f.y0)) * f.h;
  const invX = (px: number) => {
    const t = (px - f.x) / f.w;
    const v = lx(f.x0) + t * (lx(f.x1) - lx(f.x0));
    return f.logX ? Math.pow(10, v) : v;
  };
  const invY = (py: number) => f.y0 + (1 - (py - f.y) / f.h) * (f.y1 - f.y0);
  return { ...f, X, Y, invX, invY };
}

export type Plot = ReturnType<typeof frame>;

export function niceStep(span: number, target = 6) {
  const raw = span / target;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

const fmtTick = (v: number) => {
  if (Math.abs(v) < 1e-9) return "0";
  const a = Math.abs(v);
  if (a >= 1000 || a < 0.01) return v.toExponential(0).replace("e+", "e");
  return String(Number(v.toPrecision(3)));
};

/** Gridlines, the zero axes and tick labels. */
export function drawAxes(
  ctx: CanvasRenderingContext2D,
  p: Plot,
  opts: { xLabel?: string; yLabel?: string; xStep?: number; yStep?: number; yFmt?: (v: number) => string; xFmt?: (v: number) => string } = {},
) {
  ctx.save();
  ctx.font = MONO;
  ctx.lineWidth = 1;
  // X grid
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  if (p.logX) {
    for (let e = Math.floor(Math.log10(p.x0)); e <= Math.ceil(Math.log10(p.x1)); e++) {
      for (let k = 1; k < 10; k++) {
        const v = k * Math.pow(10, e);
        if (v < p.x0 || v > p.x1) continue;
        ctx.strokeStyle = k === 1 ? "rgba(255,255,255,0.1)" : LAB_COLORS.grid;
        line(ctx, p.X(v), p.y, p.X(v), p.y + p.h);
        if (k === 1) {
          ctx.fillStyle = LAB_COLORS.tick;
          ctx.fillText(opts.xFmt ? opts.xFmt(v) : fmtTick(v), p.X(v), p.y + p.h + 5);
        }
      }
    }
  } else {
    const st = opts.xStep ?? niceStep(p.x1 - p.x0);
    for (let v = Math.ceil(p.x0 / st) * st; v <= p.x1 + 1e-9; v += st) {
      ctx.strokeStyle = Math.abs(v) < 1e-9 ? LAB_COLORS.axis : LAB_COLORS.grid;
      line(ctx, p.X(v), p.y, p.X(v), p.y + p.h);
      ctx.fillStyle = LAB_COLORS.tick;
      ctx.fillText(opts.xFmt ? opts.xFmt(v) : fmtTick(v), p.X(v), p.y + p.h + 5);
    }
  }
  // Y grid
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  const sy = opts.yStep ?? niceStep(p.y1 - p.y0, 5);
  for (let v = Math.ceil(p.y0 / sy) * sy; v <= p.y1 + 1e-9; v += sy) {
    ctx.strokeStyle = Math.abs(v) < 1e-9 ? LAB_COLORS.axis : LAB_COLORS.grid;
    line(ctx, p.x, p.Y(v), p.x + p.w, p.Y(v));
    ctx.fillStyle = LAB_COLORS.tick;
    ctx.fillText(opts.yFmt ? opts.yFmt(v) : fmtTick(v), p.x - 6, p.Y(v));
  }
  ctx.fillStyle = LAB_COLORS.label;
  if (opts.xLabel) {
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(opts.xLabel, p.x + p.w, p.y + p.h - 4);
  }
  if (opts.yLabel) {
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(opts.yLabel, p.x + 6, p.y + 4);
  }
  ctx.restore();
}

export function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** A polyline through data points, clipped to the frame. */
export function curve(
  ctx: CanvasRenderingContext2D,
  p: Plot,
  pts: { x: number; y: number }[],
  color: string,
  width = 2,
  dash: number[] = [],
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(p.x, p.y - 2, p.w, p.h + 4);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  for (const pt of pts) {
    if (!Number.isFinite(pt.y) || !Number.isFinite(pt.x)) {
      started = false;
      continue;
    }
    const X = p.X(pt.x);
    const Y = p.Y(Math.max(Math.min(pt.y, p.y1 + (p.y1 - p.y0) * 4), p.y0 - (p.y1 - p.y0) * 4));
    if (!started) {
      ctx.moveTo(X, Y);
      started = true;
    } else ctx.lineTo(X, Y);
  }
  ctx.stroke();
  ctx.restore();
}

export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, ring = "#1c1819") {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ring;
  ctx.stroke();
}

export function cross(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, width = 2.2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  line(ctx, x - r, y - r, x + r, y + r);
  line(ctx, x - r, y + r, x + r, y - r);
  ctx.restore();
}

export function tag(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string, bounds: { w: number; h: number }, strong = false) {
  ctx.save();
  ctx.font = `${strong ? 700 : 600} 10.5px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const w = ctx.measureText(text).width + 12;
  const h = 18;
  const bx = Math.min(Math.max(x - w / 2, 4), bounds.w - w - 4);
  const by = Math.min(Math.max(y - h / 2, 4), bounds.h - h - 4);
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 9);
  ctx.fillStyle = strong ? "rgba(227,30,36,0.92)" : "rgba(28,24,25,0.9)";
  ctx.fill();
  if (!strong) {
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = strong ? "#fff" : color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, bx + w / 2, by + h / 2 + 0.5);
  ctx.restore();
}

export function panelTitle(ctx: CanvasRenderingContext2D, x: number, y: number, text: string) {
  ctx.save();
  ctx.font = "700 10px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(text, x, y);
  ctx.restore();
}
