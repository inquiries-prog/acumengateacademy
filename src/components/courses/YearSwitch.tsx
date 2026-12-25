"use client";

/**
 * The GATE-year switch on course pages (batch list and hero price card).
 *
 * A soft off-white track; the chosen year is a white card that slides under
 * it (one element moved with a transform, so the slide stays smooth on
 * low-end phones), with a red calendar mark and a thin red underline. Each
 * option says which exam it is and how long there is to prepare - GATE is
 * held every February.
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
  const cols = { gridTemplateColumns: `repeat(${years.length}, minmax(0, 1fr))` };

  // Compact: underline tabs, so it reads apart from the format toggle below it.
  if (!lg) {
    return (
      <div role="group" aria-label="GATE exam year" className={`relative grid border-b border-line ${className}`} style={cols}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-px left-0 h-[3px] rounded-full bg-red-sheen transition-transform duration-500 ease-smooth"
          style={{ width: `${100 / years.length}%`, transform: `translateX(${index * 100}%)` }}
        />
        {years.map((y) => {
          const active = y === value;
          return (
            <button
              key={y || "other"}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(y)}
              className="group flex min-h-[54px] flex-col items-center justify-center pb-2.5 pt-1"
            >
              <span
                className={`font-display text-[17px] font-extrabold leading-tight tracking-tight transition-colors duration-300 ${
                  active ? "text-charcoal" : "text-charcoal/40 group-hover:text-charcoal/70"
                }`}
              >
                {y ? (
                  <>
                    GATE <span className={active ? "text-red" : ""}>{y}</span>
                  </>
                ) : (
                  "Other"
                )}
              </span>
              {y && (
                <span className={`mt-0.5 text-[11px] font-semibold transition-colors duration-300 ${active ? "text-body" : "text-muted/70"}`}>
                  Exam Feb {y}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="GATE exam year"
      className={`relative grid rounded-[20px] border border-line bg-offwhite p-1.5 shadow-[inset_0_1px_2px_rgba(35,31,32,0.06)] ${
        "w-full max-w-2xl"
      } ${className}`}
      style={cols}
    >
      {/* The sliding card under the chosen year. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-1.5 left-1.5 overflow-hidden rounded-2xl bg-white shadow-[0_10px_28px_-12px_rgba(35,31,32,0.35),0_0_0_1px_rgba(227,30,36,0.14)] transition-transform duration-500 ease-smooth"
        style={{
          width: `calc((100% - 0.75rem) / ${years.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      >
        <span className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-red-sheen" />
      </span>

      {years.map((y) => {
        const active = y === value;
        const prep = monthsToPrepare(y);
        return (
          <button
            key={y || "other"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(y)}
            className={`relative z-10 flex items-center justify-center gap-3 rounded-2xl text-left transition-colors duration-300 active:scale-[0.98] ${
              lg ? "min-h-[68px] px-3 sm:justify-start sm:px-4" : "min-h-[56px] px-2.5"
            }`}
          >
            {lg && (
              <span
                aria-hidden="true"
                className={`hidden h-10 w-10 shrink-0 place-items-center rounded-xl transition-all duration-500 ease-smooth sm:grid ${
                  active ? "bg-red-sheen text-white shadow-red-glow" : "border border-line bg-white text-muted"
                }`}
              >
                <CalendarIcon />
              </span>
            )}
            <span className={`min-w-0 ${lg ? "" : "text-center"}`}>
              <span
                className={`block whitespace-nowrap font-display font-extrabold leading-tight tracking-tight transition-colors duration-300 ${
                  lg ? "text-lg" : "text-[15px]"
                } ${active ? "text-charcoal" : "text-charcoal/45"}`}
              >
                {y ? (
                  <>
                    GATE <span className={active ? "text-red" : ""}>{y}</span>
                  </>
                ) : (
                  "Other batches"
                )}
              </span>
              {y && (
                <span
                  suppressHydrationWarning
                  className={`mt-0.5 block font-semibold leading-snug transition-colors duration-300 ${
                    lg ? "text-xs" : "text-[11px]"
                  } ${active ? "text-body" : "text-muted/70"}`}
                >
                  Exam Feb {y}
                  {prep && (
                    <span className="block sm:inline">
                      <span className="hidden sm:inline"> · </span>
                      {prep}
                    </span>
                  )}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** "14 months to go" until February of that GATE year; null if past or unknown. */
function monthsToPrepare(year: string): string | null {
  const y = Number(year);
  if (!Number.isInteger(y)) return null;
  const now = new Date();
  const months = (y - now.getFullYear()) * 12 + (1 - now.getMonth());
  if (months < 1) return null;
  return `${months} month${months === 1 ? "" : "s"} to go`;
}

function CalendarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
      <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
      <path d="M8.5 14.5l2.2 2.2 4.8-4.7" />
    </svg>
  );
}
