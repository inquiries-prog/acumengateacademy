"use client";

import { useState, type ReactNode } from "react";
import { LabStat } from "./LabKit";
import { GA_EVENTS, track } from "@/lib/track";

/**
 * The shared layout of a Concept Lab simulator: presets toolbar, the canvas
 * (or canvases) with its legend, the controls column with a live "what's
 * happening" box, a row of readouts, then the concept tour (Basics → Core →
 * Advanced) beside the formulas worked with the student's numbers.
 */

export interface TourStep {
  stage: "Basics" | "Core" | "Advanced";
  title: string;
  body: string;
  /** Optional preset key to load when the step opens. */
  preset?: string;
}

export interface Preset {
  key: string;
  label: string;
}

export default function LabFrame({
  presets,
  activePreset,
  onPreset,
  playing,
  onTogglePlay,
  canvas,
  legend,
  controls,
  story,
  stats,
  tour,
  onTourStep,
  formulas,
}: {
  presets: Preset[];
  activePreset: string;
  onPreset: (key: string) => void;
  playing?: boolean;
  onTogglePlay?: () => void;
  canvas: ReactNode;
  legend?: ReactNode;
  controls: ReactNode;
  story: { title: string; body: string; hot?: boolean };
  stats: { k: string; v: string; sub?: string; tone?: "amber" | "red"; small?: boolean }[];
  tour: TourStep[];
  onTourStep?: (i: number | null) => void;
  formulas: ReactNode;
}) {
  const [step, setStep] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const go = (i: number | null) => {
    if (i === null && step === tour.length - 1) {
      if (!finished) track(GA_EVENTS.labTourDone);
      setFinished(true);
    }
    setStep(i);
    if (i !== null && tour[i].preset) onPreset(tour[i].preset!);
    onTourStep?.(i);
  };

  return (
    <div className="overflow-hidden rounded-[1.75rem] bg-charcoal text-white shadow-[0_40px_120px_-40px_rgba(227,30,36,0.45)] ring-1 ring-white/10">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
        <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">Try</span>
        <div className="no-scrollbar -mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 [mask-image:linear-gradient(to_right,black_85%,transparent)] lg:[mask-image:none]">
          {presets.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => onPreset(p.key)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                activePreset === p.key ? "bg-red text-white shadow-red-glow" : "bg-white/[0.07] text-white/75 hover:bg-white/[0.12] hover:text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {onTogglePlay && (
          <button
            type="button"
            onClick={onTogglePlay}
            aria-pressed={!playing}
            className="shrink-0 rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-bold text-white/80 hover:bg-white/[0.12]"
          >
            {playing ? "❚❚ Pause" : "▶ Play"}
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-[1fr_320px]">
        <div className="relative flex min-w-0 flex-col border-white/10 lg:border-r">
          {canvas}
          {legend && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 px-4 py-2.5 text-[11px] font-semibold text-white/60 sm:px-5">
              {legend}
            </div>
          )}
        </div>
        <div className="space-y-5 border-t border-white/10 p-4 sm:p-5 lg:border-t-0">
          {controls}
          <div className={`rounded-2xl p-4 ring-1 ${story.hot ? "bg-red/[0.12] ring-red/30" : "bg-white/[0.05] ring-white/10"}`}>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">{story.title}</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-white/80">{story.body}</p>
          </div>
        </div>
      </div>

      <dl className={`grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 sm:grid-cols-4 ${stats.length > 4 ? "lg:grid-cols-8" : ""}`}>
        {stats.map((s) => (
          <LabStat key={s.k} {...s} />
        ))}
      </dl>

      <div className="grid gap-px border-t border-white/10 bg-white/10 lg:grid-cols-2">
        <div className="bg-charcoal p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">
              Concept tour {step !== null && `· ${step + 1} / ${tour.length}`}
            </p>
            {step !== null && (
              <button type="button" onClick={() => go(null)} className="text-xs font-semibold text-white/55 hover:text-white">
                End tour
              </button>
            )}
          </div>
          {step === null && finished ? (
            <div className="animate-reveal">
              <p className="mt-2 font-display text-lg font-bold text-white">Tour done - you&apos;ve got the idea ✓</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-white/75">
                Now see how GATE actually asks it. The official questions below are timed against GATE pace - the real test of
                whether it&apos;s stuck.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <a href="#pyqs" className="btn-primary btn-sm">
                  Try the GATE questions ↓
                </a>
                <button type="button" onClick={() => go(0)} className="text-xs font-semibold text-white/55 hover:text-white">
                  Replay the tour
                </button>
              </div>
            </div>
          ) : step === null ? (
            <>
              <p className="mt-2 text-[13px] leading-relaxed text-white/75">
                {tour.length} short steps, from the basics to the case GATE likes to test. Each step sets the lab up for you.
              </p>
              <button type="button" onClick={() => go(0)} className="btn-primary btn-sm mt-4">
                Start the tour
              </button>
            </>
          ) : (
            <div key={step} className="animate-reveal">
              <p className="mt-2 flex items-center gap-2 font-display text-lg font-bold text-white">
                <span
                  className={`rounded-full px-2 py-0.5 font-sans text-[10px] font-extrabold uppercase tracking-wide ${
                    tour[step].stage === "Basics"
                      ? "bg-emerald-400/15 text-emerald-200"
                      : tour[step].stage === "Core"
                        ? "bg-amber-300/15 text-amber-200"
                        : "bg-red/20 text-[#FF8A8D]"
                  }`}
                >
                  {tour[step].stage}
                </span>
                {tour[step].title}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-white/75">{tour[step].body}</p>
              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  disabled={step === 0}
                  onClick={() => go(step - 1)}
                  className="rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-bold text-white/80 hover:bg-white/[0.12] disabled:opacity-30"
                >
                  ← Back
                </button>
                <div className="flex gap-1.5">
                  {tour.map((_, i) => (
                    <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-5 bg-red" : "w-1.5 bg-white/25"}`} />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => go(step === tour.length - 1 ? null : step + 1)}
                  className="rounded-full bg-red px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-dark"
                >
                  {step === tour.length - 1 ? "Finish" : "Next →"}
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="bg-charcoal p-4 font-mono text-[12px] leading-relaxed text-white/75 sm:p-5 [&_b]:text-white">
          <p className="font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">Formulas, with your numbers</p>
          <div className="mt-2 space-y-0.5">{formulas}</div>
        </div>
      </div>
    </div>
  );
}

/** A canvas area that fills its column. */
export function LabCanvas({
  wrapRef,
  canvasRef,
  label,
  className = "h-[320px] sm:h-[400px] lg:h-auto lg:min-h-[460px] lg:flex-1",
  onPointerDown,
  onPointerMove,
  onPointerUp,
  cursor,
}: {
  wrapRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  label: string;
  className?: string;
  onPointerDown?: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerMove?: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerUp?: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  cursor?: string;
}) {
  return (
    <div ref={wrapRef} className={`relative w-full ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className="absolute inset-0 h-full w-full touch-none"
        style={{ cursor }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      />
    </div>
  );
}

export function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={`inline-block w-4 ${swatch}`} />
      {label}
    </span>
  );
}
