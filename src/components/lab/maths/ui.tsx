"use client";

/** Small controls shared by the Engineering Mathematics simulators (dark lab panel). */

export function Select({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-white/85">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 h-10 w-full rounded-xl bg-white/[0.06] px-3 text-sm text-white ring-1 ring-white/15 focus:outline-none focus:ring-2 focus:ring-red/60 [&>option]:text-charcoal"
      >
        {options.map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

/** A row of mutually exclusive buttons - for switching a simulator's view. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  strong = true,
}: {
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
  /** Red for the main view switch; a quieter white for a secondary choice. */
  strong?: boolean;
}) {
  return (
    <div className="grid gap-1 rounded-xl bg-white/[0.06] p-1 text-xs font-bold" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([k, l]) => (
        <button
          key={k}
          type="button"
          aria-pressed={value === k}
          onClick={() => onChange(k)}
          className={`rounded-lg px-2 py-1.5 ${value === k ? (strong ? "bg-red text-white" : "bg-white/15 text-white") : "text-white/65 hover:text-white"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
