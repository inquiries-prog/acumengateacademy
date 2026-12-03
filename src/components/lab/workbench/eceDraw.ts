/* eslint-disable @typescript-eslint/no-explicit-any */
import type { EceParams } from "@/lib/lab/workbench/ece";
import { IF_TARGET_MHZ, VIN_MV, qfunc } from "@/lib/lab/workbench/ece";
import { LAB_COLORS as K, MONO, curve, dot, drawAxes, frame, line, panelTitle, tag } from "../plot";

export type StageDraw<P> = (ctx: CanvasRenderingContext2D, w: number, h: number, o: any, p: P, t: number) => void;

const PAD = { l: 52, r: 16, t: 26, b: 34 };
const box = (w: number, h: number) => ({ x: PAD.l, y: PAD.t, w: w - PAD.l - PAD.r, h: h - PAD.t - PAD.b });
const B = (w: number, h: number) => ({ w, h });

/** Stage visuals for the ECE workbench, one per stage. Each reads the stage's computed output. */
export const ECE_DRAW: StageDraw<EceParams>[] = [
  // 1 - transfer characteristic I_D vs V_GS with the operating point
  (ctx, w, h, o, p) => {
    const kWL = o.kn * p.WL;
    // Zoom so the operating point sits in the middle third, whatever the bias.
    const x1 = Math.min(2, Math.max(o.Vth + 0.3, p.VGS * 1.6, 0.6));
    const IDmax = Math.max(0.5 * kWL * Math.max(x1 - o.Vth, 0.05) ** 2 * 1e3, 0.01);
    const f = frame({ ...box(w, h), x0: 0, x1, y0: 0, y1: IDmax * 1.1 });
    drawAxes(ctx, f, { xLabel: "V_GS (V)", yLabel: "I_D (mA)" });
    panelTitle(ctx, 12, 8, "Saturation transfer curve  I_D = ½µnC_ox(W/L)(V_GS − V_th)²");
    const pts = [];
    for (let v = 0; v <= x1; v += x1 / 300) pts.push({ x: v, y: v > o.Vth ? 0.5 * kWL * (v - o.Vth) ** 2 * 1e3 : 0 });
    curve(ctx, f, pts, K.blue, 2.4);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.setLineDash([4, 4]);
    if (o.Vth > 0 && o.Vth < x1) line(ctx, f.X(o.Vth), f.y, f.X(o.Vth), f.y + f.h);
    ctx.setLineDash([]);
    if (o.Vth > 0 && o.Vth < x1) tag(ctx, f.X(o.Vth), f.y + 12, `V_th ${o.Vth.toFixed(2)} V`, K.label, B(w, h));
    const x = Math.min(p.VGS, x1), y = o.ID * 1e3;
    // tangent: slope = gm (mA/V)
    const gm = o.gm * 1e3;
    const dx = x1 * 0.12;
    if (gm > 0) curve(ctx, f, [{ x: x - dx, y: y - gm * dx }, { x: x + dx, y: y + gm * dx }], K.amber, 1.5, [5, 4]);
    dot(ctx, f.X(x), f.Y(y), 6, o.ID > 0 ? K.red : "#888");
    tag(ctx, f.X(x), f.Y(y) - 20, o.ID > 0 ? `Q: ${y.toFixed(3)} mA · slope g_m ${gm.toFixed(2)} mS` : "cut off", o.ID > 0 ? K.white : K.red, B(w, h), o.ID > 0);
  },

  // 2 - drain voltage waveform with the swing limits, plus the filtered output
  (ctx, w, h, o, p, t) => {
    const f = frame({ ...box(w, h), x0: 0, x1: 2, y0: -0.2, y1: p.VDD + 0.3 });
    drawAxes(ctx, f, { xLabel: "cycles", yLabel: "v_D (V)" });
    panelTitle(ctx, 12, 8, "Drain voltage: Q-point ± amplified signal, limited by the triode edge and V_DD");
    const lo = Math.max(0, (o.VDS ?? 0) - (o.swing ?? 0));
    const hi = Math.min(p.VDD, (o.VDS ?? 0) + (o.swing ?? 0));
    ctx.fillStyle = "rgba(255,90,95,0.07)";
    ctx.fillRect(f.x, f.Y(p.VDD), f.w, f.Y(hi) - f.Y(p.VDD));
    ctx.fillRect(f.x, f.Y(lo), f.w, f.Y(-0.2) - f.Y(lo));
    curve(ctx, f, [{ x: 0, y: p.VDD }, { x: 2, y: p.VDD }], "rgba(255,255,255,0.3)", 1, [4, 4]);
    tag(ctx, f.x + 40, f.Y(p.VDD) - 10, `V_DD ${p.VDD} V`, K.label, B(w, h));
    if (o.sat) {
      curve(ctx, f, [{ x: 0, y: o.VDS }, { x: 2, y: o.VDS }], "rgba(255,255,255,0.2)", 1, [2, 4]);
      const pts = [];
      for (let k = 0; k <= 300; k++) {
        const x = (k / 300) * 2;
        const raw = o.VDS - o.ampOut * Math.sin(2 * Math.PI * (x - t * 0.3));
        pts.push({ x, y: Math.min(Math.max(raw, lo), hi) });
      }
      curve(ctx, f, pts, o.clipped ? K.red : K.blue, 2.4);
      tag(ctx, f.x + f.w - 70, f.Y(o.VDS) - 12, `Q ${o.VDS.toFixed(2)} V`, K.white, B(w, h));
      tag(ctx, f.x + f.w / 2, f.y + 10, `${VIN_MV} mV in × ${Math.abs(o.Av).toFixed(1)} = ${o.ampOut.toFixed(3)} V pk${o.clipped ? " - CLIPPED" : ""}`, o.clipped ? K.red : K.label, B(w, h), o.clipped);
    } else tag(ctx, f.x + f.w / 2, f.y + f.h / 2, o.VDS <= 0 || !Number.isFinite(o.VDS) ? "No amplification - transistor off or in triode" : `Triode: V_DS = ${o.VDS.toFixed(2)} V`, K.red, B(w, h), true);
  },

  // 3 - tank impedance |Z|/R around 10.7 MHz with the signal band
  (ctx, w, h, o) => {
    const span = Math.max(1.2, (o.bw / 1e3) * 4, (o.f0 && Math.abs(o.f0 - IF_TARGET_MHZ) * 2.4) || 0);
    const c = IF_TARGET_MHZ;
    const f = frame({ ...box(w, h), x0: c - span / 2, x1: c + span / 2, y0: 0, y1: 1.12 });
    drawAxes(ctx, f, { xLabel: "f (MHz)", yLabel: "|Z|/R" });
    panelTitle(ctx, 12, 8, "Tank response vs the signal band (shaded: 10.7 MHz ± B_T/2)");
    const half = o.need / 2e3; // MHz
    ctx.fillStyle = o.bw >= o.need ? "rgba(110,231,183,0.1)" : "rgba(255,90,95,0.14)";
    ctx.fillRect(f.X(c - half), f.y, f.X(c + half) - f.X(c - half), f.h);
    tag(ctx, f.X(c), f.y + f.h - 12, `signal B_T ${o.need.toFixed(0)} kHz`, o.bw >= o.need ? K.green : K.red, B(w, h));
    const pts = [];
    for (let k = 0; k <= 400; k++) {
      const x = f.x0 + ((f.x1 - f.x0) * k) / 400;
      const u = x / o.f0 - o.f0 / x;
      pts.push({ x, y: 1 / Math.sqrt(1 + (o.Q * u) ** 2) });
    }
    curve(ctx, f, [{ x: f.x0, y: Math.SQRT1_2 }, { x: f.x1, y: Math.SQRT1_2 }], "rgba(255,255,255,0.22)", 1, [4, 4]);
    tag(ctx, f.x + 30, f.Y(Math.SQRT1_2) - 10, "−3 dB", K.label, B(w, h));
    curve(ctx, f, pts, K.blue, 2.4);
    dot(ctx, f.X(o.f0), f.Y(1), 5, K.amber);
    tag(ctx, f.X(o.f0), f.Y(1) - 16, `f₀ ${o.f0.toFixed(3)} MHz · Q ${o.Q.toFixed(1)}`, K.white, B(w, h));
  },

  // 4 - quantised sine and the timing budget
  (ctx, w, h, o, p, t) => {
    const top = { x: PAD.l, y: PAD.t, w: w - PAD.l - PAD.r, h: (h - PAD.t - PAD.b) * 0.62 };
    const fs = p.Vref / 2;
    const f = frame({ ...top, x0: 0, x1: 1, y0: -fs * 1.15, y1: fs * 1.15 });
    drawAxes(ctx, f, { yLabel: "V" });
    const shownBits = Math.min(p.N, 5);
    panelTitle(ctx, 12, 8, `ADC input and output (steps drawn at ${shownBits} bits${p.N > 5 ? ` - real ${p.N}-bit steps are too fine to see` : ""})`);
    const q = p.Vref / 2 ** shownBits;
    const A = Math.min(o.vin ?? 0, fs * 1.1);
    const sig = [], qs = [];
    for (let k = 0; k <= 400; k++) {
      const x = k / 400;
      const v = A * Math.sin(2 * Math.PI * 2 * (x - t * 0.15));
      sig.push({ x, y: v });
      const vc = Math.min(Math.max(v, -fs), fs - q);
      qs.push({ x, y: (Math.floor(vc / q) + 0.5) * q });
    }
    curve(ctx, f, [{ x: 0, y: fs }, { x: 1, y: fs }], "rgba(255,90,95,0.5)", 1, [4, 4]);
    curve(ctx, f, [{ x: 0, y: -fs }, { x: 1, y: -fs }], "rgba(255,90,95,0.5)", 1, [4, 4]);
    curve(ctx, f, qs, K.amber, 1.6);
    curve(ctx, f, sig, K.blue, 1.6);
    // timing bars
    const y0 = PAD.t + top.h + 26;
    const bw = w - PAD.l - PAD.r;
    const scale = bw / Math.max(o.Tclk, 1.2 + p.tpd + p.tsu) / 1.05;
    ctx.font = MONO;
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(PAD.l, y0, o.Tclk * scale, 12);
    ctx.fillStyle = K.label;
    ctx.fillText(`T_clk ${o.Tclk.toFixed(2)} ns`, PAD.l + 4, y0 - 9);
    let x = PAD.l;
    const segs: [number, string, string][] = [[1.2, "t_cq", "#7CC4FF"], [p.tpd, "t_pd", "#FCD34D"], [p.tsu, "t_su", "#FF5A5F"]];
    for (const [d, l, c] of segs) {
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(x, y0 + 18, d * scale, 12);
      ctx.globalAlpha = 1;
      if (d * scale > 26) {
        ctx.fillStyle = "#111";
        ctx.fillText(l, x + 3, y0 + 24);
      }
      x += d * scale;
    }
    ctx.strokeStyle = o.setupSlack >= 0 ? K.green : K.red;
    ctx.lineWidth = 2;
    line(ctx, PAD.l + o.Tclk * scale, y0 - 2, PAD.l + o.Tclk * scale, y0 + 34);
    ctx.fillStyle = o.setupSlack >= 0 ? K.green : K.red;
    ctx.fillText(`slack ${o.setupSlack.toFixed(2)} ns`, Math.min(PAD.l + o.Tclk * scale + 6, w - 110), y0 + 24);
  },

  // 5 - spectrum of the sampled message
  (ctx, w, h, o, p) => {
    const xmax = Math.max(3 * p.fs, 2.2 * p.fm);
    const f = frame({ ...box(w, h), x0: 0, x1: xmax, y0: 0, y1: 1.25 });
    drawAxes(ctx, f, { xLabel: "f (kHz)", yLabel: "|X_s(f)|" });
    panelTitle(ctx, 12, 8, "Sampled spectrum: the message and its images at k·f_s ± f_m");
    ctx.fillStyle = "rgba(124,196,255,0.07)";
    ctx.fillRect(f.X(0), f.y, f.X(p.fs / 2) - f.X(0), f.h);
    curve(ctx, f, [{ x: p.fs / 2, y: 0 }, { x: p.fs / 2, y: 1.25 }], "rgba(255,255,255,0.35)", 1, [4, 4]);
    tag(ctx, f.X(p.fs / 2), f.y + 10, `f_s/2 = ${(p.fs / 2).toFixed(1)}`, K.label, B(w, h));
    const spike = (x: number, hgt: number, c: string, lbl?: string) => {
      if (x < 0 || x > xmax) return;
      ctx.strokeStyle = c;
      ctx.lineWidth = 3;
      line(ctx, f.X(x), f.Y(0), f.X(x), f.Y(hgt));
      dot(ctx, f.X(x), f.Y(hgt), 4, c);
      if (lbl) tag(ctx, f.X(x), f.Y(hgt) - 14, lbl, c, B(w, h));
    };
    for (let k = 1; k * p.fs - p.fm <= xmax; k++) {
      spike(k * p.fs - p.fm, 0.8, k * p.fs - p.fm < p.fs / 2 ? K.red : "rgba(255,255,255,0.4)", k * p.fs - p.fm < p.fs / 2 ? `alias ${(k * p.fs - p.fm).toFixed(1)}` : undefined);
      spike(k * p.fs + p.fm, 0.8, "rgba(255,255,255,0.4)");
    }
    spike(p.fm, 1, K.blue, `f_m ${p.fm}`);
  },

  // 6 - BER curves
  (ctx, w, h, o, p) => {
    const f = frame({ ...box(w, h), x0: 0, x1: 20, y0: -8, y1: 0 });
    drawAxes(ctx, f, { xLabel: "E_b/N₀ (dB)", yLabel: "log₁₀ BER", yFmt: (v) => `1e${v}` });
    panelTitle(ctx, 12, 8, "Bit error rate over AWGN (Gray coding)");
    const ber = (m: string, db: number) => {
      const e = 10 ** (db / 10);
      return m === "16QAM" ? 0.75 * qfunc(Math.sqrt(0.8 * e)) : qfunc(Math.sqrt(2 * e));
    };
    const mk = (m: string) => {
      const pts = [];
      for (let x = 0; x <= 20; x += 0.1) pts.push({ x, y: Math.log10(Math.max(ber(m, x), 1e-12)) });
      return pts;
    };
    curve(ctx, f, [{ x: 0, y: -5 }, { x: 20, y: -5 }], "rgba(110,231,183,0.4)", 1, [4, 4]);
    tag(ctx, f.x + f.w - 50, f.Y(-5) - 10, "target 10⁻⁵", K.green, B(w, h));
    curve(ctx, f, mk("QPSK"), p.mod === "16QAM" ? "rgba(124,196,255,0.4)" : K.blue, 2.2);
    curve(ctx, f, mk("16QAM"), p.mod === "16QAM" ? K.amber : "rgba(252,211,77,0.4)", 2.2);
    tag(ctx, f.X(6), f.Y(Math.log10(ber("QPSK", 6))) - 14, "BPSK = QPSK", K.blue, B(w, h));
    tag(ctx, f.X(12), f.Y(Math.log10(ber("16QAM", 12))) + 16, "16-QAM", K.amber, B(w, h));
    const y = Math.log10(Math.max(o.ber, 1e-12));
    dot(ctx, f.X(p.ebn0), f.Y(Math.max(y, -8)), 6, K.red);
    tag(ctx, f.X(p.ebn0), f.Y(Math.max(y, -8)) - 18, `${p.mod} ${o.ber.toExponential(1)}`, K.white, B(w, h), true);
  },

  // 7 - Smith chart (Γ-plane) with the matching path
  (ctx, w, h, o) => {
    const R = Math.min(w - 40, h - 50) / 2;
    const cx = w / 2, cy = h / 2 + 10;
    const P = (g: { re: number; im: number }) => [cx + g.re * R, cy - g.im * R] as const;
    panelTitle(ctx, 12, 8, "Γ-plane (Smith chart): load → move d towards generator → add stub");
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    // constant-r circles and the g = 1 admittance circle
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    for (const r of [0.2, 0.5, 2, 5]) {
      ctx.beginPath();
      ctx.arc(cx + (r / (1 + r)) * R, cy, R / (1 + r), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.beginPath();
    ctx.arc(cx + 0.5 * R, cy, 0.5 * R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(110,231,183,0.55)";
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(cx - 0.5 * R, cy, 0.5 * R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    tag(ctx, cx - R * 0.5, cy - R * 0.5 - 12, "g = 1", K.green, B(w, h));
    line(ctx, cx - R, cy, cx + R, cy);
    // |Γ| circle and the rotation arc from Γ_L to Γ(d)
    const gm = o.gLm;
    ctx.strokeStyle = "rgba(124,196,255,0.25)";
    ctx.beginPath();
    ctx.arc(cx, cy, gm * R, 0, Math.PI * 2);
    ctx.stroke();
    const a0 = Math.atan2(o.gL.im, o.gL.re);
    const a1 = Math.atan2(o.gd.im, o.gd.re);
    let sweep = a0 - a1;
    while (sweep < 0) sweep += 2 * Math.PI;
    ctx.strokeStyle = K.blue;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, gm * R, -a0, -a0 + sweep, false);
    ctx.stroke();
    const [lx, ly] = P(o.gL), [dx, dy] = P(o.gd), [ix, iy] = P(o.gin);
    ctx.strokeStyle = K.amber;
    ctx.setLineDash([3, 3]);
    line(ctx, dx, dy, ix, iy);
    ctx.setLineDash([]);
    dot(ctx, lx, ly, 6, K.red);
    tag(ctx, lx, ly - 16, "Γ_L", K.red, B(w, h));
    dot(ctx, dx, dy, 5, K.blue);
    tag(ctx, dx, dy + 16, "Γ(d)", K.blue, B(w, h));
    dot(ctx, ix, iy, 6, o.vswr <= 1.3 ? K.green : K.amber);
    tag(ctx, ix + 30, iy - 14, `Γ_in · VSWR ${o.vswr.toFixed(2)}`, K.white, B(w, h), true);
  },

  // 8 - PLL phase step response
  (ctx, w, h, o) => {
    const resp = o.resp as { t: number; y: number }[];
    const tEnd = resp[resp.length - 1]?.t ?? 1;
    const ymax = Math.min(Math.max(1.4, ...resp.map((r) => r.y)) * 1.08, 3);
    const f = frame({ ...box(w, h), x0: 0, x1: tEnd, y0: Math.min(0, ...resp.map((r) => r.y), -0.1), y1: ymax });
    drawAxes(ctx, f, { xLabel: "t (s)", yLabel: "θ_out/θ_in" });
    panelTitle(ctx, 12, 8, "Phase step response (delay as a Padé term)");
    curve(ctx, f, [{ x: 0, y: 1 }, { x: tEnd, y: 1 }], "rgba(255,255,255,0.3)", 1, [4, 4]);
    curve(ctx, f, resp.map((r) => ({ x: r.t, y: r.y })), o.level === "err" ? K.red : o.level === "warn" ? K.amber : K.green, 2.4);
    tag(ctx, f.x + f.w - 90, f.y + 12, o.pm === null ? "no crossover" : `PM ${o.pm.toFixed(1)}° · Mp ${o.mp.toFixed(0)}%`, K.white, B(w, h), o.level === "err");
  },
];
