"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Shared pieces for every Concept Lab: the dark-panel controls and the canvas
 * animation loop.
 *
 * The loop sizes the canvas for the device's pixel ratio, redraws when the
 * container resizes, and only animates while the lab is on screen and the tab
 * is visible - an off-screen lab costs nothing. With "reduce motion" switched
 * on it starts paused; the student can still press Play.
 */
export function useLabAnimation(
  wrapRef: RefObject<HTMLDivElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, time: number, dt: number) => void,
) {
  const [playing, setPlaying] = useState(true);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let time = 0;
    let onScreen = true;

    const size = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();

    const frame = (ts: number) => {
      const dt = last ? Math.min((ts - last) / 1000, 0.05) : 0;
      last = ts;
      const moving = playingRef.current;
      if (moving) time += dt;
      drawRef.current(ctx, w, h, time, moving ? dt : 0);
      raf = onScreen && !document.hidden ? requestAnimationFrame(frame) : 0;
    };
    const start = () => {
      if (!raf && onScreen && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    const ro = new ResizeObserver(() => {
      size();
      drawRef.current(ctx, w, h, time, 0);
    });
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen) start();
    });
    io.observe(wrap);
    const onVis = () => start();
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [wrapRef, canvasRef]);

  return { playing, setPlaying };
}

export function LabSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  hint,
  badge,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  hint?: string;
  badge?: string;
  onChange: (v: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-semibold text-white/85">
          {label}
          {badge && (
            <span
              className={`ml-2 rounded-full px-2 py-0.5 align-middle text-[10px] font-extrabold uppercase tracking-wide ${
                badge === "steep" ? "bg-sky-400/15 text-sky-200" : badge === "mild" ? "bg-emerald-400/15 text-emerald-200" : "bg-amber-300/15 text-amber-200"
              }`}
            >
              {badge}
            </span>
          )}
        </span>
        <span className="font-mono text-[13px] font-bold tabular-nums text-white">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="lab-range mt-2.5 w-full"
        style={{ "--fill": `${pct}%` } as React.CSSProperties}
      />
      {hint && <span className="mt-1 block text-[11px] text-white/45">{hint}</span>}
    </label>
  );
}

export function LabToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/70 hover:text-white"
    >
      <span className={`relative h-3.5 w-6 rounded-full transition-colors ${checked ? "bg-red" : "bg-white/20"}`}>
        <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white transition-all ${checked ? "left-3" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}

export function LabStat({
  k,
  v,
  sub,
  tone,
  small,
}: {
  k: string;
  v: string;
  sub?: string;
  tone?: "amber" | "red";
  small?: boolean;
}) {
  return (
    <div className="bg-charcoal px-4 py-3">
      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/45">{k}</dt>
      <dd
        className={`mt-1 font-mono font-bold tabular-nums ${small ? "text-[13px] leading-snug" : "text-base"} ${
          tone === "amber" ? "text-amber-300" : tone === "red" ? "text-[#FF6B6F]" : "text-white"
        }`}
      >
        {v}
      </dd>
      {sub && <p className="mt-0.5 text-[11px] text-white/50">{sub}</p>}
    </div>
  );
}
