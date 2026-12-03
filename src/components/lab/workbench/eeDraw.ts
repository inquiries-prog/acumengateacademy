/* eslint-disable @typescript-eslint/no-explicit-any */
import type { EeParams } from "@/lib/lab/workbench/ee";
import { LAB_COLORS as K, MONO, curve, dot, drawAxes, frame, line, panelTitle, tag } from "../plot";
import type { StageDraw } from "./eceDraw";

const PAD = { l: 52, r: 16, t: 26, b: 34 };
const box = (w: number, h: number) => ({ x: PAD.l, y: PAD.t, w: w - PAD.l - PAD.r, h: h - PAD.t - PAD.b });
const B = (w: number, h: number) => ({ w, h });
const DEG = Math.PI / 180;

function arrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 2.4) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  line(ctx, x1, y1, x2, y2);
  const a = Math.atan2(y2 - y1, x2 - x1);
  if (Math.hypot(x2 - x1, y2 - y1) > 8) {
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 9 * Math.cos(a - 0.4), y2 - 9 * Math.sin(a - 0.4));
    ctx.lineTo(x2 - 9 * Math.cos(a + 0.4), y2 - 9 * Math.sin(a + 0.4));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Stage visuals for the EE workbench. */
export const EE_DRAW: StageDraw<EeParams>[] = [
  // 1 - B vs I: linear up to saturation, with the rated point
  (ctx, w, h, o, p) => {
    const Imax = p.Irated * 1.6;
    const slope = o.Bpk / p.Irated;
    // Past saturation the core adds nothing: the extra flux rises only at the air-core rate ℛ/ℛ_air.
    const airRatio = o.Rtot / ((0.2 + p.lg * 1e-3) / (4e-7 * Math.PI * p.Acore * 1e-4));
    const f = frame({ ...box(w, h), x0: 0, x1: Imax, y0: 0, y1: Math.max(1.9, Math.min(o.Bpk * 1.1, 4)) });
    drawAxes(ctx, f, { xLabel: "I (A)", yLabel: "B (T)" });
    panelTitle(ctx, 12, 8, "Core flux density vs current (the gap keeps the line shallow)");
    ctx.fillStyle = "rgba(255,90,95,0.08)";
    ctx.fillRect(f.x, f.y, f.w, f.Y(1.5) - f.y);
    curve(ctx, f, [{ x: 0, y: 1.5 }, { x: Imax, y: 1.5 }], "rgba(255,90,95,0.6)", 1.2, [4, 4]);
    tag(ctx, f.x + 50, f.Y(1.5) - 10, "B_sat 1.5 T", K.red, B(w, h));
    const pts = [];
    for (let k = 0; k <= 200; k++) {
      const I = (Imax * k) / 200;
      const lin = slope * I;
      pts.push({ x: I, y: lin <= 1.5 ? lin : 1.5 + (lin - 1.5) * airRatio });
    }
    curve(ctx, f, pts, K.blue, 2.4);
    const yb = Math.min(o.Bpk, 1.5 + (o.Bpk - 1.5) * airRatio);
    dot(ctx, f.X(p.Irated), f.Y(o.Bpk <= 1.5 ? o.Bpk : yb), 6, o.saturated ? K.red : K.amber);
    tag(ctx, f.X(p.Irated), f.Y(o.Bpk <= 1.5 ? o.Bpk : yb) - 18, o.saturated ? `needs ${o.Bpk.toFixed(2)} T - saturated` : `${o.Bpk.toFixed(2)} T at ${p.Irated} A`, K.white, B(w, h), o.saturated);
    // reluctance split bar
    const bx = f.x + f.w - 150, by = f.y + f.h - 30;
    ctx.font = MONO;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(bx, by, 140, 10);
    ctx.fillStyle = K.amber;
    ctx.fillRect(bx, by, 140 * o.gapShare, 10);
    ctx.fillStyle = K.label;
    ctx.fillText(`gap ${(o.gapShare * 100).toFixed(0)}% of ℛ`, bx, by - 6);
  },

  // 2 - phasor diagram V1 = V2 + I·R + jI·X
  (ctx, w, h, o, p) => {
    panelTitle(ctx, 12, 8, "Phasors (pu, drop magnified ×5 for visibility):  V₁ = V₂ + I·R + jI·X");
    const sc = Math.min(w - 120, (h - 60) * 2.2) / 1.1;
    const ox = 50, oy = h * 0.62;
    const sgn = p.pfType === "lag" ? -1 : 1;
    const ia = sgn * o.phi;
    const mag = 5;
    const IR = { x: p.load * p.Req * Math.cos(ia) * mag, y: p.load * p.Req * Math.sin(ia) * mag };
    const IX = { x: -p.load * p.Xeq * Math.sin(ia) * mag, y: p.load * p.Xeq * Math.cos(ia) * mag };
    const v2 = { x: o.V2, y: 0 };
    const P = (x: number, y: number) => [ox + x * sc, oy - y * sc] as const;
    const [ax, ay] = P(v2.x, 0);
    arrow(ctx, ox, oy, ax, ay, K.blue);
    tag(ctx, (ox + ax) / 2, oy + 14, `V₂ ${o.V2.toFixed(3)}`, K.blue, B(w, h));
    const [bx, by] = P(v2.x + IR.x, IR.y);
    arrow(ctx, ax, ay, bx, by, K.amber, 2);
    const [cx, cy] = P(v2.x + IR.x + IX.x, IR.y + IX.y);
    arrow(ctx, bx, by, cx, cy, K.red, 2);
    arrow(ctx, ox, oy, cx, cy, K.white, 2);
    tag(ctx, cx, cy - 14, "V₁ (×5 drop)", K.white, B(w, h));
    const [ix, iy] = P(0.45 * Math.cos(ia), 0.45 * Math.sin(ia));
    arrow(ctx, ox, oy, ix, iy, K.green, 2);
    tag(ctx, ix + 8, iy + (sgn < 0 ? 12 : -12), `I (${p.pfType}, φ ${(o.phi / DEG).toFixed(1)}°)`, K.green, B(w, h));
    tag(ctx, w - 90, 40, `VR ${(o.VR * 100).toFixed(2)}%`, K.white, B(w, h), true);
  },

  // 3 - power-angle curve with equal areas, and the swing curve
  (ctx, w, h, o, p) => {
    const left = { x: PAD.l, y: PAD.t, w: (w - PAD.l - PAD.r) * 0.58, h: h - PAD.t - PAD.b };
    const f = frame({ ...left, x0: 0, x1: 180, y0: 0, y1: Math.max(p.Pmax, p.Pm) * 1.15 });
    drawAxes(ctx, f, { xLabel: "δ (°)", yLabel: "P (pu)" });
    panelTitle(ctx, 12, 8, "Equal-area criterion: A₁ (accelerating) vs A₂ (decelerating)");
    const d0 = o.d0 / DEG, dc = Math.min(o.dc / DEG, 180), dmax = o.dmax / DEG;
    // A1: between Pm and 0 from δ0 to δc
    ctx.fillStyle = "rgba(255,90,95,0.25)";
    ctx.fillRect(f.X(d0), f.Y(p.Pm), f.X(Math.min(dc, 180)) - f.X(d0), f.Y(0) - f.Y(p.Pm));
    // A2: between Pmax sin δ and Pm from δc to δmax
    if (dc < dmax) {
      ctx.fillStyle = "rgba(110,231,183,0.22)";
      ctx.beginPath();
      ctx.moveTo(f.X(dc), f.Y(p.Pm));
      for (let d = dc; d <= dmax; d += 0.5) ctx.lineTo(f.X(d), f.Y(Math.max(p.Pmax * Math.sin(d * DEG), p.Pm)));
      ctx.lineTo(f.X(dmax), f.Y(p.Pm));
      ctx.closePath();
      ctx.fill();
    }
    const pts = [];
    for (let d = 0; d <= 180; d += 1) pts.push({ x: d, y: p.Pmax * Math.sin(d * DEG) });
    curve(ctx, f, pts, K.blue, 2.2);
    curve(ctx, f, [{ x: 0, y: p.Pm }, { x: 180, y: p.Pm }], K.amber, 1.6, [5, 4]);
    curve(ctx, f, [{ x: o.dcr / DEG, y: 0 }, { x: o.dcr / DEG, y: f.y1 }], "rgba(255,255,255,0.35)", 1, [3, 3]);
    tag(ctx, f.X(o.dcr / DEG), f.y + 10, `δ_cr ${(o.dcr / DEG).toFixed(0)}°`, K.label, B(w, h));
    if (Number.isFinite(dc)) tag(ctx, f.X(Math.min(dc, 178)), f.Y(0) - 12, `δ_c ${dc.toFixed(0)}°`, dc < o.dcr / DEG ? K.green : K.red, B(w, h), true);
    // swing curve
    const right = { x: left.x + left.w + 44, y: PAD.t, w: w - left.x - left.w - 44 - PAD.r, h: h - PAD.t - PAD.b };
    const sw = o.swing as { t: number; d: number }[];
    const g = frame({ ...right, x0: 0, x1: 2, y0: 0, y1: 200 });
    drawAxes(ctx, g, { xLabel: "t (s)", xStep: 0.5, yStep: 50 });
    curve(ctx, g, [{ x: p.tc / 1000, y: 0 }, { x: p.tc / 1000, y: 200 }], "rgba(255,255,255,0.3)", 1, [3, 3]);
    curve(ctx, g, sw.map((s) => ({ x: s.t, y: s.d })), o.stable ? K.green : K.red, 2);
    tag(ctx, g.x + g.w / 2, g.y + 10, o.stable ? "δ(t) swings back" : "δ(t) runs away", o.stable ? K.green : K.red, B(w, h));
  },

  // 4 - phase-voltage phasors with the shifted star point
  (ctx, w, h, o) => {
    panelTitle(ctx, 12, 8, "Supply star (n) and load star point (n′): each load phase sees V − V_n′n");
    const R = Math.min(w, h - 40) * 0.36;
    const cx = w / 2, cy = h / 2 + 12;
    const sc = R / o.Vph;
    const tips = [0, -120, 120].map((a) => [cx + R * Math.cos(a * DEG), cy - R * Math.sin(a * DEG)] as const);
    const nx = cx + o.vn.re * sc, ny = cy - o.vn.im * sc;
    ["A", "B", "C"].forEach((l, k) => {
      arrow(ctx, cx, cy, tips[k][0], tips[k][1], "rgba(255,255,255,0.3)", 1.4);
      arrow(ctx, nx, ny, tips[k][0], tips[k][1], [K.red, K.amber, K.blue][k], 2.4);
      tag(ctx, tips[k][0] + (k === 0 ? 24 : -8), tips[k][1] + (k === 1 ? 14 : -14), `${l} ${o.phaseV[k].toFixed(0)} V`, [K.red, K.amber, K.blue][k], B(w, h));
    });
    dot(ctx, cx, cy, 4, "#fff");
    dot(ctx, nx, ny, 6, o.vnMag > 0.05 * o.Vph ? K.red : K.green);
    if (o.vnMag > 1) tag(ctx, nx, ny + 18, `n′ shifted ${o.vnMag.toFixed(0)} V`, K.white, B(w, h), true);
    tag(ctx, w - 80, h - 20, `trap ${o.fTrap.toFixed(0)} Hz`, o.trapOff <= 0.03 ? K.green : K.red, B(w, h));
  },

  // 5 - boost inductor current over three switching periods
  (ctx, w, h, o, p) => {
    const T = 1 / (p.fsw * 1e3);
    const D = p.D;
    // DCM: falls to zero after D2·T, with D2 = D·V_rec/(V_dc − V_rec)
    const D2 = o.dcm ? Math.min((D * o.Vrec) / Math.max(o.Vdc - o.Vrec, 1e-6), 1 - D) : 1 - D;
    const Imin = o.dcm ? 0 : o.Iin - o.dIL / 2;
    const Ipk = o.dcm ? o.dIL : o.Iin + o.dIL / 2;
    const f = frame({ ...box(w, h), x0: 0, x1: 3 * T * 1e6, y0: 0, y1: Math.max(Ipk * 1.25, p.Irated * 1.1, 1) });
    drawAxes(ctx, f, { xLabel: "t (µs)", yLabel: "i_L (A)" });
    panelTitle(ctx, 12, 8, `Boost inductor current (${o.dcm ? "discontinuous" : "continuous"} conduction)`);
    curve(ctx, f, [{ x: 0, y: p.Irated }, { x: 3 * T * 1e6, y: p.Irated }], "rgba(255,90,95,0.6)", 1.2, [4, 4]);
    tag(ctx, f.x + 60, f.Y(p.Irated) - 10, `inductor rating ${p.Irated} A`, K.red, B(w, h));
    const pts = [];
    for (let k = 0; k < 3; k++) {
      const t0 = k * T * 1e6;
      pts.push({ x: t0, y: Imin }, { x: t0 + D * T * 1e6, y: Ipk }, { x: t0 + (D + D2) * T * 1e6, y: Imin });
      if (o.dcm) pts.push({ x: t0 + T * 1e6, y: 0 });
    }
    curve(ctx, f, pts, o.dcm || o.overRated ? K.red : K.blue, 2.4);
    if (!o.dcm) curve(ctx, f, [{ x: 0, y: o.Iin }, { x: 3 * T * 1e6, y: o.Iin }], "rgba(255,255,255,0.3)", 1, [2, 4]);
    tag(ctx, f.x + f.w - 120, f.y + 12, `V_rec ${o.Vrec.toFixed(0)} → V_dc ${o.Vdc.toFixed(0)} V`, K.white, B(w, h), true);
  },

  // 6 - torque-speed curve with the load line
  (ctx, w, h, o, p) => {
    const Vm = o.Vm, X = o.X, ws = o.wsync, R1 = 0.5;
    const T = (s: number) => (3 * Vm * Vm * (p.R2 / s)) / (ws * ((R1 + p.R2 / s) ** 2 + X * X));
    const ymax = Math.max(o.Tmax, p.TL, 10) * 1.2;
    const f = frame({ ...box(w, h), x0: 0, x1: o.Ns, y0: 0, y1: ymax });
    drawAxes(ctx, f, { xLabel: "speed (rpm)", yLabel: "T (N·m)" });
    panelTitle(ctx, 12, 8, `Torque-speed at ${p.f1} Hz, ${(Vm * Math.sqrt(3)).toFixed(0)} V`);
    const pts = [];
    for (let k = 1; k <= 400; k++) {
      const s = k / 400;
      pts.push({ x: o.Ns * (1 - s), y: T(s) });
    }
    curve(ctx, f, pts, K.blue, 2.4);
    curve(ctx, f, [{ x: 0, y: p.TL }, { x: o.Ns, y: p.TL }], K.amber, 1.6, [5, 4]);
    tag(ctx, f.x + 50, f.Y(p.TL) - 10, `load ${p.TL} N·m`, K.amber, B(w, h));
    const sm = Math.min(o.smax, 1);
    dot(ctx, f.X(o.Ns * (1 - sm)), f.Y(T(sm)), 4, K.label);
    tag(ctx, f.X(o.Ns * (1 - sm)), f.Y(T(sm)) - 14, `T_max ${o.Tmax.toFixed(0)}`, K.label, B(w, h));
    if (!o.stalled) {
      dot(ctx, f.X(o.speed), f.Y(p.TL), 6, K.green);
      tag(ctx, f.X(o.speed) - 40, f.Y(p.TL) + 18, `${o.speed.toFixed(0)} rpm`, K.white, B(w, h), true);
    } else tag(ctx, f.x + f.w / 2, f.y + 20, "STALLED - load above breakdown torque", K.red, B(w, h), true);
  },

  // 7 - wattmeter readings vs pf angle, with the operating point
  (ctx, w, h, o) => {
    if (!Number.isFinite(o.W1)) {
      tag(ctx, w / 2, h / 2, "Motor stalled - nothing to measure", K.red, B(w, h), true);
      return;
    }
    const S = Math.hypot(o.W1 + o.W2, Math.sqrt(3) * (o.W1 - o.W2)) / 1000 / Math.sqrt(3); // = V_L·I_L in kVA
    const f = frame({ ...box(w, h), x0: 0, x1: 90, y0: -S * 0.6, y1: S * 1.05 });
    drawAxes(ctx, f, { xLabel: "power-factor angle φ (°)", yLabel: "kW" });
    panelTitle(ctx, 12, 8, "Two-wattmeter readings for this V_L·I_L as φ varies");
    const w1 = [], w2 = [];
    for (let d = 0; d <= 90; d += 1) {
      w1.push({ x: d, y: S * Math.cos((30 - d) * DEG) });
      w2.push({ x: d, y: S * Math.cos((30 + d) * DEG) });
    }
    curve(ctx, f, [{ x: 0, y: 0 }, { x: 90, y: 0 }], "rgba(255,255,255,0.3)", 1);
    curve(ctx, f, w1, K.blue, 2.2);
    curve(ctx, f, w2, K.amber, 2.2);
    curve(ctx, f, [{ x: 60, y: f.y0 }, { x: 60, y: f.y1 }], "rgba(255,255,255,0.25)", 1, [3, 3]);
    tag(ctx, f.X(60), f.Y(f.y0) - 12, "W₂ = 0 at 60°", K.label, B(w, h));
    const phi = Math.acos(Math.min(1, o.pfFromW)) / DEG;
    dot(ctx, f.X(phi), f.Y(o.W1 / 1000), 6, K.blue);
    dot(ctx, f.X(phi), f.Y(o.W2 / 1000), 6, K.amber);
    tag(ctx, f.X(phi) + 50, f.Y(o.W1 / 1000) - 12, `W₁ ${(o.W1 / 1000).toFixed(2)}`, K.blue, B(w, h));
    tag(ctx, f.X(phi) + 50, f.Y(o.W2 / 1000) + 14, `W₂ ${(o.W2 / 1000).toFixed(2)}`, K.amber, B(w, h));
  },

  // 8 - speed step response
  (ctx, w, h, o) => {
    const resp = o.resp as { t: number; y: number }[];
    const tEnd = resp[resp.length - 1]?.t ?? 1;
    const ymax = Math.min(Math.max(1.4, ...resp.map((r) => r.y)) * 1.08, 3);
    const f = frame({ ...box(w, h), x0: 0, x1: tEnd, y0: Math.min(0, ...resp.map((r) => r.y), -0.1), y1: ymax });
    drawAxes(ctx, f, { xLabel: "t (s)", yLabel: "ω/ω_ref" });
    panelTitle(ctx, 12, 8, "Speed response to a step in the reference");
    curve(ctx, f, [{ x: 0, y: 1 }, { x: tEnd, y: 1 }], "rgba(255,255,255,0.3)", 1, [4, 4]);
    curve(ctx, f, resp.map((r) => ({ x: r.t, y: r.y })), o.level === "err" ? K.red : o.level === "warn" ? K.amber : K.green, 2.4);
    tag(ctx, f.x + f.w - 90, f.y + 12, o.pm === null ? "no crossover" : `PM ${o.pm.toFixed(1)}° · Mp ${o.mp.toFixed(0)}%`, K.white, B(w, h), o.level === "err");
  },
];
