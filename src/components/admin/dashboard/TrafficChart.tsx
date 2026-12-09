"use client";

import { useId, useState } from "react";

/**
 * Visitors per day as a soft area chart, with leads per day as a thin strip
 * underneath on the same day axis (two small multiples, never a dual axis).
 *
 * Hovering, tapping or arrowing across the chart moves one crosshair through
 * both, and a single tooltip reads out that day's visitors and leads.
 */

const nf = new Intl.NumberFormat("en-IN");

function dayLabel(iso: string, long = false) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-IN", {
    weekday: long ? "short" : undefined,
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function niceMax(v: number) {
  if (v <= 4) return 4;
  const mag = 10 ** Math.floor(Math.log10(v));
  const n = v / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}

export default function TrafficChart({
  days,
  visitors,
  leads,
}: {
  days: string[];
  /** null when Google Analytics isn't connected: only the leads strip shows. */
  visitors: number[] | null;
  leads: number[];
}) {
  const [active, setActive] = useState<number | null>(null);
  const gid = useId().replace(/:/g, "");
  const n = days.length;
  const W = 1000;
  const H = 220;
  const vMax = niceMax(Math.max(0, ...(visitors ?? [0])));
  const lMax = Math.max(1, ...leads);
  const x = (i: number) => (n === 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => H - (v / vMax) * (H - 12);

  const line = visitors ? visitors.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ") : "";
  const area = visitors ? `${line} L${x(n - 1)},${H} L${x(0)},${H} Z` : "";
  const totalV = visitors?.reduce((a, b) => a + b, 0) ?? 0;
  const totalL = leads.reduce((a, b) => a + b, 0);

  function pick(clientX: number, el: HTMLElement) {
    const r = el.getBoundingClientRect();
    const i = Math.round(((clientX - r.left) / r.width) * (n - 1));
    setActive(Math.max(0, Math.min(n - 1, i)));
  }

  const a = active;
  const tipLeft = a === null ? 0 : (x(a) / W) * 100;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-body">
        {visitors && (
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red" /> Visitors{" "}
            <b className="tabular-nums text-charcoal">{nf.format(totalV)}</b>
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-charcoal" /> Leads{" "}
          <b className="tabular-nums text-charcoal">{nf.format(totalL)}</b>
        </span>
      </div>

      <div
        role="img"
        aria-label={`Visitors and leads per day, ${dayLabel(days[0])} to ${dayLabel(days[n - 1])}`}
        tabIndex={0}
        className="relative cursor-crosshair touch-pan-y outline-none"
        onMouseMove={(e) => pick(e.clientX, e.currentTarget)}
        onMouseLeave={() => setActive(null)}
        onTouchStart={(e) => pick(e.touches[0].clientX, e.currentTarget)}
        onTouchMove={(e) => pick(e.touches[0].clientX, e.currentTarget)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setActive((v) => Math.min(n - 1, (v ?? -1) + 1));
          if (e.key === "ArrowLeft") setActive((v) => Math.max(0, (v ?? n) - 1));
          if (e.key === "Escape") setActive(null);
        }}
        onBlur={() => setActive(null)}
      >
        {visitors ? (
          <div className="relative">
            {/* y-axis guide labels */}
            <div className="pointer-events-none absolute inset-y-0 left-0 flex flex-col justify-between pb-0.5 text-[10px] tabular-nums text-muted">
              <span>{nf.format(vMax)}</span>
              <span>{nf.format(vMax / 2)}</span>
              <span className="opacity-0">0</span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="ml-7 block h-48 w-[calc(100%-1.75rem)] overflow-visible sm:h-56">
              <defs>
                <linearGradient id={`fill-${gid}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#E31E24" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#E31E24" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0, 0.5, 1].map((t) => (
                <line key={t} x1="0" x2={W} y1={y(vMax * t)} y2={y(vMax * t)} stroke="#EDEBE9" strokeDasharray={t === 0 ? undefined : "4 6"} vectorEffect="non-scaling-stroke" />
              ))}
              <path d={area} fill={`url(#fill-${gid})`} />
              <path d={line} fill="none" stroke="#E31E24" strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              {a !== null && (
                <line x1={x(a)} x2={x(a)} y1="0" y2={H} stroke="#231F20" strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />
              )}
            </svg>
            {a !== null && (
              <span
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-red shadow"
                style={{
                  left: `calc(1.75rem + ${tipLeft / 100} * (100% - 1.75rem))`,
                  top: `${(y(visitors[a]) / H) * 100}%`,
                }}
              />
            )}
          </div>
        ) : null}

        {/* Leads strip */}
        <div className={`relative ${visitors ? "ml-7 mt-3" : ""}`}>
          <div className="flex h-10 items-end gap-[2px] border-b border-line">
            {leads.map((v, i) => (
              <div key={days[i]} className="flex h-full flex-1 items-end">
                <div
                  className={`w-full rounded-t-[2px] ${a === i ? "bg-red" : "bg-charcoal/80"}`}
                  style={{ height: v > 0 ? `${Math.max(12, (v / lMax) * 100)}%` : 0 }}
                />
              </div>
            ))}
          </div>
        </div>

        {a !== null && (
          <div
            className="pointer-events-none absolute -top-3 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl bg-charcoal px-3 py-2 text-xs text-white shadow-lifted"
            style={{
              left: visitors
                ? `calc(1.75rem + ${tipLeft / 100} * (100% - 1.75rem))`
                : `${((a + 0.5) / n) * 100}%`,
            }}
          >
            <p className="font-semibold">{dayLabel(days[a], true)}</p>
            {visitors && (
              <p className="mt-0.5 flex items-center gap-1.5 text-white/85">
                <span className="h-2 w-2 rounded-full bg-red" />
                <b className="tabular-nums text-white">{nf.format(visitors[a])}</b> visitor{visitors[a] === 1 ? "" : "s"}
              </p>
            )}
            <p className="flex items-center gap-1.5 text-white/85">
              <span className="h-2 w-2 rounded-sm bg-white/70" />
              <b className="tabular-nums text-white">{nf.format(leads[a])}</b> lead{leads[a] === 1 ? "" : "s"}
            </p>
          </div>
        )}
      </div>

      <div className={`mt-1.5 flex justify-between text-[10px] text-muted ${visitors ? "ml-7" : ""}`}>
        <span>{dayLabel(days[0])}</span>
        {n > 2 && <span>{dayLabel(days[Math.floor(n / 2)])}</span>}
        <span>{dayLabel(days[n - 1])}</span>
      </div>
    </div>
  );
}
