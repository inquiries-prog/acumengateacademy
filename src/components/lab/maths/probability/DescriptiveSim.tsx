"use client";

import { useRef, useState } from "react";
import { describe } from "@/lib/lab/maths/stats";
import LabFrame, { LabCanvas, Legend, type TourStep } from "../../LabFrame";
import { LabSlider, useLabAnimation } from "../../LabKit";
import { useTabLoad } from "../ChapterLab";
import { C, fmt, label, pointerXY } from "../plane";
import { MONO } from "../../plot";
import { Segmented } from "../ui";

/**
 * Mean, median, mode and standard deviation on data you tap in: a stacked
 * dot plot over a histogram, with the three averages marked, the ±σ band
 * and a box plot (quartiles as medians of the two halves). Buttons add a
 * constant to every value or scale them, to show what each statistic does.
 */

const X0 = 0;
const X1 = 20;

const PRESETS: { key: string; label: string; data: number[] }[] = [
  { key: "sym", label: "Symmetric", data: [6, 7, 7, 8, 8, 8, 9, 9, 9, 9, 10, 10, 10, 11, 11, 12] },
  { key: "right", label: "Right-skewed", data: [3, 4, 4, 4, 5, 5, 5, 5, 6, 6, 7, 8, 9, 11, 14, 17] },
  { key: "left", label: "Left-skewed", data: [3, 6, 9, 11, 12, 13, 13, 14, 14, 14, 15, 15, 15, 15, 16, 16] },
  { key: "bi", label: "Bimodal", data: [4, 5, 5, 5, 6, 6, 7, 12, 13, 13, 14, 14, 14, 15] },
  { key: "outlier", label: "One outlier", data: [6, 7, 7, 8, 8, 8, 9, 9, 10, 19.5] },
  { key: "gate", label: "GATE-style list", data: [2, 4, 4, 4, 5, 5, 7, 9] },
];

const TOUR: TourStep[] = [
  {
    stage: "Basics",
    title: "Three kinds of 'average'",
    body: "Mean = sum ÷ n. Median = the middle value once sorted (the mean of the middle two for even n). Mode = the most frequent value. For symmetric data all three sit together.",
    preset: "sym",
  },
  {
    stage: "Basics",
    title: "Standard deviation: typical distance from the mean",
    body: "σ² = (1/n) Σ (x − x̄)² = (mean of x²) − (mean of x)². For 2, 4, 4, 4, 5, 5, 7, 9: mean 5, mean of squares 29, so σ² = 4 and σ = 2. The shaded band is x̄ ± σ.",
    preset: "gate",
  },
  {
    stage: "Core",
    title: "Skew pulls the mean",
    body: "A long right tail drags the mean past the median, and the median past the mode: mode < median < mean. For moderate skew, mean − mode ≈ 3(mean − median) (an empirical rule, not exact).",
    preset: "right",
  },
  {
    stage: "Core",
    title: "One outlier",
    body: "Add a single value at 19.5: the mean and σ jump, the median barely moves. The median and the IQR (Q3 − Q1) are 'robust' - outliers can't push them far.",
    preset: "outlier",
  },
  {
    stage: "Advanced",
    title: "Shifting and scaling",
    body: "Press 'Add 2 to every value': mean, median and mode all go up by 2, but σ doesn't change. Press 'Double': every average doubles and so does σ (the variance ×4). That's Var(aX + b) = a²Var(X).",
    preset: "gate",
  },
  {
    stage: "Advanced",
    title: "Two modes",
    body: "A bimodal set has two peaks; the mean can land in the gap where there is hardly any data. The mean isn't always a 'typical' value.",
    preset: "bi",
  },
];

export default function DescriptiveSim({ tab }: { tab: number }) {
  const [data, setData] = useState<number[]>(PRESETS[0].data);
  const [bin, setBin] = useState(2);
  const [tool, setTool] = useState<"add" | "remove">("add");
  const [preset, setPreset] = useState("sym");
  const d = describe(data);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const geo = useRef<{ x: number; w: number; base: number; dot: number } | null>(null);
  const st = useRef({ data, d, bin });
  st.current = { data, d, bin };

  useLabAnimation(wrapRef, canvasRef, (ctx, cw, ch) => {
    const s = st.current;
    ctx.clearRect(0, 0, cw, ch);
    const x = 30;
    const w = cw - 50;
    const X = (v: number) => x + ((v - X0) / (X1 - X0)) * w;
    const boxY = ch - 64;
    const base = boxY - 30;
    const dot = Math.max(7, Math.min(12, w / 70));
    geo.current = { x, w, base, dot };
    // Axis
    ctx.strokeStyle = C.axis;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x + w, base);
    ctx.stroke();
    ctx.font = MONO;
    ctx.fillStyle = C.tick;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let v = X0; v <= X1; v += 2) {
      ctx.fillText(String(v), X(v), base + 5);
      ctx.strokeStyle = C.grid;
      ctx.beginPath();
      ctx.moveTo(X(v), 20);
      ctx.lineTo(X(v), base);
      ctx.stroke();
    }
    if (!s.d) {
      label(ctx, cw / 2, base / 2, "Tap above the axis to add values", C.muted, "center");
      return;
    }
    // ±σ band
    ctx.fillStyle = "rgba(124,196,255,0.08)";
    ctx.fillRect(X(s.d.mean - s.d.sdPop), 20, X(s.d.mean + s.d.sdPop) - X(s.d.mean - s.d.sdPop), base - 20);
    // Histogram
    const counts = new Map<number, number>();
    for (const v of s.data) {
      const b = Math.floor((v - X0) / s.bin);
      counts.set(b, (counts.get(b) ?? 0) + 1);
    }
    const maxC = Math.max(...counts.values());
    const hScale = Math.min(26, (base - 60) / maxC);
    for (const [b, c] of counts) {
      const bx = X(X0 + b * s.bin);
      const bw = X(X0 + (b + 1) * s.bin) - bx;
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      ctx.fillRect(bx + 1, base - c * hScale, bw - 2, c * hScale);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.strokeRect(bx + 1, base - c * hScale, bw - 2, c * hScale);
    }
    // Stacked dots
    const stack = new Map<number, number>();
    for (const v of s.d.sorted) {
      const k = stack.get(v) ?? 0;
      stack.set(v, k + 1);
      ctx.beginPath();
      ctx.arc(X(v), base - dot * 0.6 - k * dot * 1.15, dot / 2, 0, Math.PI * 2);
      ctx.fillStyle = C.amber;
      ctx.fill();
    }
    // Markers
    const mark = (v: number, col: string, t: string, row: number) => {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.setLineDash(col === C.green ? [6, 4] : []);
      ctx.beginPath();
      ctx.moveTo(X(v), 26 + row * 18);
      ctx.lineTo(X(v), base);
      ctx.stroke();
      ctx.restore();
      label(ctx, X(v), 26 + row * 18, t, col, "center");
    };
    mark(s.d.mean, C.red, `mean ${fmt(s.d.mean, 2)}`, 0);
    mark(s.d.median, C.blue, `median ${fmt(s.d.median, 2)}`, 1);
    if (s.d.modes.length && s.d.modes.length <= 2) s.d.modes.forEach((m, i) => mark(m, C.green, `mode ${fmt(m, 1)}`, 2 + i));
    // Box plot
    const by = boxY + 14;
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(X(s.d.min), by);
    ctx.lineTo(X(s.d.q1), by);
    ctx.moveTo(X(s.d.q3), by);
    ctx.lineTo(X(s.d.max), by);
    ctx.moveTo(X(s.d.min), by - 6);
    ctx.lineTo(X(s.d.min), by + 6);
    ctx.moveTo(X(s.d.max), by - 6);
    ctx.lineTo(X(s.d.max), by + 6);
    ctx.stroke();
    ctx.fillStyle = "rgba(124,196,255,0.25)";
    ctx.fillRect(X(s.d.q1), by - 10, X(s.d.q3) - X(s.d.q1), 20);
    ctx.strokeRect(X(s.d.q1), by - 10, X(s.d.q3) - X(s.d.q1), 20);
    ctx.strokeStyle = C.blue;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(X(s.d.median), by - 10);
    ctx.lineTo(X(s.d.median), by + 10);
    ctx.stroke();
    ctx.font = MONO;
    ctx.fillStyle = C.tick;
    ctx.textAlign = "left";
    ctx.fillText(`Q1 ${fmt(s.d.q1, 2)} · Q3 ${fmt(s.d.q3, 2)} · IQR ${fmt(s.d.q3 - s.d.q1, 2)}`, x, by + 16);
  });

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const g = geo.current;
    if (!g) return;
    const { x, y } = pointerXY(e);
    if (y > g.base + 4) return;
    const v = Math.max(X0, Math.min(X1, Math.round((X0 + ((x - g.x) / g.w) * (X1 - X0)) * 2) / 2));
    if (tool === "add") setData((dd) => (dd.length >= 60 ? dd : [...dd, v]));
    else
      setData((dd) => {
        let bi = -1;
        let bd = 1;
        dd.forEach((q, i) => {
          if (Math.abs(q - v) < bd) {
            bd = Math.abs(q - v);
            bi = i;
          }
        });
        return bi >= 0 ? dd.filter((_, i) => i !== bi) : dd;
      });
    setPreset("");
  }
  function applyPreset(k: string) {
    const q = PRESETS.find((r) => r.key === k);
    if (!q) return;
    setData(q.data);
    setPreset(k);
  }
  useTabLoad(tab, (dd) => {
    if (typeof dd.preset === "number" && PRESETS[dd.preset]) applyPreset(PRESETS[dd.preset].key);
  });
  const shift = (f: (v: number) => number) => {
    setData((dd) => dd.map(f).filter((v) => v >= X0 && v <= X1));
    setPreset("");
  };

  const skew = d ? d.mean - d.median : 0;
  const story = !d
    ? { title: "No data yet", body: "Tap above the axis to add values (they snap to 0.5)." }
    : Math.abs(skew) < 0.15 * Math.max(d.sdPop, 0.01)
      ? { title: "Roughly symmetric", body: `Mean ${fmt(d.mean, 3)} and median ${fmt(d.median, 3)} almost coincide. σ = ${fmt(d.sdPop, 3)}: most values lie within one σ of the mean.` }
      : skew > 0
        ? { title: "Skewed right", body: `Mean (${fmt(d.mean, 2)}) > median (${fmt(d.median, 2)}): the long right tail pulls the mean up. The median is the better 'typical' value here.`, hot: true }
        : { title: "Skewed left", body: `Mean (${fmt(d.mean, 2)}) < median (${fmt(d.median, 2)}): the long left tail pulls the mean down.`, hot: true };

  return (
    <LabFrame
      presets={PRESETS}
      activePreset={preset}
      onPreset={applyPreset}
      canvas={<LabCanvas wrapRef={wrapRef} canvasRef={canvasRef} label={`Dot plot of ${data.length} values.`} onPointerDown={onDown} cursor={tool === "add" ? "copy" : "not-allowed"} />}
      legend={
        <>
          <Legend swatch="border-t-2 border-[#FF5A5F]" label="Mean" />
          <Legend swatch="border-t-2 border-[#7CC4FF]" label="Median" />
          <Legend swatch="border-t-2 border-dashed border-[#6EE7B7]" label="Mode" />
          <Legend swatch="border-t-4 border-[#7CC4FF]/30" label="Mean ± σ" />
        </>
      }
      controls={
        <>
          <Segmented value={tool} options={[["add", "Tap to add"], ["remove", "Tap to remove"]]} onChange={setTool} />
          <LabSlider label="Histogram bin width" value={bin} min={0.5} max={5} step={0.5} display={fmt(bin, 1)} onChange={setBin} />
          <div className="flex flex-wrap gap-2">
            {[
              ["Add 2 to every value", (v: number) => v + 2],
              ["Subtract 2", (v: number) => v - 2],
              ["Double", (v: number) => v * 2],
              ["Halve", (v: number) => Math.round(v * 2) / 4],
            ].map(([l, f]) => (
              <button key={l as string} type="button" onClick={() => shift(f as (v: number) => number)} className="rounded-full bg-white/[0.07] px-3 py-1.5 text-xs font-bold text-white/80 hover:bg-white/[0.12]">
                {l as string}
              </button>
            ))}
            <button type="button" onClick={() => { setData([]); setPreset(""); }} className="rounded-full bg-white/[0.07] px-3 py-1.5 text-xs font-bold text-white/60 hover:bg-white/[0.12]">
              Clear
            </button>
          </div>
        </>
      }
      story={story}
      stats={[
        { k: "Mean x̄", v: d ? fmt(d.mean, 3) : "-", tone: "red" },
        { k: "Median", v: d ? fmt(d.median, 3) : "-" },
        { k: "Mode", v: d ? (d.modes.length ? (d.modes.length > 3 ? "several" : d.modes.map((m) => fmt(m, 1)).join(", ")) : "none") : "-", small: true },
        { k: "σ (population)", v: d ? fmt(d.sdPop, 3) : "-", sub: d && d.n > 1 ? `s (sample, n − 1) = ${fmt(d.sdSample, 3)}` : undefined, tone: "amber" },
      ]}
      tour={TOUR}
      formulas={
        d ? (
          <>
            <p>
              n = {d.n}, Σx = {fmt(d.mean * d.n, 3)} → x̄ = <b>{fmt(d.mean, 4)}</b>
            </p>
            <p>
              Σx² / n = {fmt(d.sumSq / d.n, 4)} → σ² = Σx²/n − x̄² = <b>{fmt(d.varPop, 4)}</b>, σ = {fmt(d.sdPop, 4)}
            </p>
            <p>
              Sample: s² = Σ(x − x̄)²/(n − 1) = {fmt(d.varSample, 4)}
            </p>
            <p className="mt-2 text-white/50">Mean − mode ≈ 3(mean − median) (moderate skew; empirical)</p>
            <p className="text-white/50">x → ax + b: mean → a·mean + b, σ → |a|σ, variance → a²·variance</p>
          </>
        ) : (
          <p>Add some data to see the working.</p>
        )
      }
    />
  );
}
