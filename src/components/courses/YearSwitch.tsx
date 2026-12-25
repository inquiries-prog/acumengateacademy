"use client";

/**
 * The GATE-year switch on course pages (batch list and hero price card): a
 * dark track with a red thumb that slides to the chosen year. Each option
 * reads "GATE" small above the year in large display type.
 *
 * The thumb is one absolutely-placed element moved with a transform, so the
 * slide stays smooth on low-end phones.
 */
export default function YearSwitch({
  years,
  value,
  onChange,
  size = "lg",
  className = "",
}: {
  years: string[];
  value: string;
  onChange: (year: string) => void;
  size?: "lg" | "sm";
  className?: string;
}) {
  const index = Math.max(0, years.indexOf(value));
  const lg = size === "lg";

  return (
    <div
      role="group"
      aria-label="GATE exam year"
      className={`relative isolate grid overflow-hidden rounded-2xl bg-charcoal bg-dark-sheen p-1.5 shadow-lifted ring-1 ring-white/10 ${
        lg ? "w-full max-w-md" : "w-full"
      } ${className}`}
      style={{ gridTemplateColumns: `repeat(${years.length}, minmax(0, 1fr))` }}
    >
      {/* Faint grid texture on the track, as on the dark hero. */}
      <span aria-hidden="true" className="grid-texture pointer-events-none absolute inset-0 -z-10 opacity-[0.06]" />

      {/* The sliding thumb. */}
      <span
        aria-hidden="true"
        className="absolute inset-y-1.5 left-1.5 -z-10 overflow-hidden rounded-xl bg-red-sheen shadow-red-glow transition-transform duration-500 ease-smooth"
        style={{
          width: `calc((100% - 0.75rem) / ${years.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      >
        <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
        <span className="absolute -inset-y-2 -left-1/2 w-1/3 rotate-12 bg-white/20 blur-md animate-[yearShine_3.2s_ease-in-out_infinite]" />
      </span>

      {years.map((y) => {
        const active = y === value;
        return (
          <button
            key={y || "other"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(y)}
            className={`group relative flex flex-col items-center justify-center rounded-xl transition-colors duration-300 active:scale-[0.97] ${
              lg ? "min-h-[64px] px-4" : "min-h-[52px] px-3"
            } ${active ? "text-white" : "text-white/55 hover:text-white"}`}
          >
            <span
              className={`font-bold uppercase leading-none tracking-[0.22em] ${lg ? "text-[10px]" : "text-[9px]"} ${
                active ? "text-white/85" : "text-white/40 group-hover:text-white/70"
              }`}
            >
              {y ? "GATE" : "Other"}
            </span>
            <span
              className={`mt-1 font-display font-extrabold leading-none tabular-nums transition-transform duration-500 ease-smooth ${
                lg ? "text-2xl" : "text-xl"
              } ${active ? "scale-105" : "scale-100"}`}
            >
              {y || "batches"}
            </span>
            {active && (
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_2px_rgba(255,255,255,0.7)]"
              />
            )}
          </button>
        );
      })}

      <style>{`@keyframes yearShine{0%,60%{transform:translateX(0) rotate(12deg)}100%{transform:translateX(450%) rotate(12deg)}}@media (prefers-reduced-motion:reduce){[class*="yearShine"]{animation:none}}`}</style>
    </div>
  );
}
