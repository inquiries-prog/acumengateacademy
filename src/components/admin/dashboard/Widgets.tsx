import Link from "next/link";
import type { Named } from "@/lib/analytics/dashboard";

/**
 * Building blocks for the admin dashboard. Server components with no client
 * JavaScript: hover tooltips are plain CSS, so the dashboard stays light.
 *
 * Charts use one hue (the brand red) for the main measure and charcoal for
 * leads. Every bar also carries its number in text, so nothing depends on
 * colour alone.
 */

const nf = new Intl.NumberFormat("en-IN");
export const fmt = (n: number) => nf.format(Math.round(n));

export function Section({
  title,
  note,
  children,
  action,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted">{title}</h2>
          {note && <p className="mt-0.5 text-xs text-body">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`card p-4 sm:p-5 ${className}`}>
      {title && <h3 className="mb-3 text-sm font-bold text-charcoal">{title}</h3>}
      {children}
    </div>
  );
}

/** Change vs the previous period of the same length. */
export function Delta({ now, before }: { now: number; before: number }) {
  if (before === 0 && now === 0) return null;
  if (before === 0) return <span className="text-[11px] font-semibold text-green-700">new</span>;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return <span className="text-[11px] font-semibold text-muted">same as before</span>;
  const up = pct > 0;
  return (
    <span className={`text-[11px] font-semibold ${up ? "text-green-700" : "text-red-dark"}`}>
      {up ? "▲" : "▼"} {Math.abs(pct)}% <span className="font-normal text-muted">vs previous</span>
    </span>
  );
}

export function StatTile({
  label,
  value,
  hint,
  delta,
  href,
}: {
  label: string;
  value: string;
  hint?: React.ReactNode;
  delta?: React.ReactNode;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold tabular-nums text-charcoal">{value}</p>
      <div className="mt-1 min-h-4 space-x-1.5 text-xs text-body">
        {delta}
        {hint && <span>{hint}</span>}
      </div>
    </>
  );
  return href ? (
    <Link href={href} className="card block p-4 transition-shadow hover:shadow-md">
      {body}
    </Link>
  ) : (
    <div className="card p-4">{body}</div>
  );
}

function shortDay(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

/**
 * One measure per day as thin bars, with a CSS tooltip on hover/focus.
 * Small multiples (visitors above, leads below) instead of one dual-axis chart.
 */
export function DayBars({
  days,
  values,
  label,
  tone = "red",
  height = 120,
}: {
  days: string[];
  values: number[];
  label: string;
  tone?: "red" | "charcoal";
  height?: number;
}) {
  const max = Math.max(1, ...values);
  const total = values.reduce((a, b) => a + b, 0);
  const bar = tone === "red" ? "bg-red" : "bg-charcoal";
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <p className="text-xs font-semibold text-charcoal">{label}</p>
        <p className="text-xs tabular-nums text-muted">
          {fmt(total)} total · best day {fmt(Math.max(0, ...values))}
        </p>
      </div>
      <div className="relative" style={{ height }}>
        {/* Recessive guide lines at the top and middle. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line" />
        <div className="absolute inset-0 flex items-end gap-[2px] border-b border-line">
          {values.map((v, i) => (
            <div key={days[i]} tabIndex={0} className="group relative flex h-full flex-1 items-end outline-none">
              <div
                className={`w-full rounded-t-[3px] ${bar} transition-opacity group-hover:opacity-80`}
                style={{ height: v > 0 ? `max(2px, ${(v / max) * 100}%)` : 0 }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-charcoal px-2 py-1 text-[11px] font-semibold text-white shadow-lg group-hover:block group-focus:block">
                {shortDay(days[i])}: {fmt(v)}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted">
        <span>{shortDay(days[0])}</span>
        {days.length > 2 && <span>{shortDay(days[Math.floor(days.length / 2)])}</span>}
        <span>{shortDay(days[days.length - 1])}</span>
      </div>
    </div>
  );
}

/** Ranked horizontal bars: label, bar, number (and share of total). */
export function BarList({
  items,
  empty = "Nothing yet in this period.",
  tone = "red",
  showShare = true,
}: {
  items: Named[];
  empty?: string;
  tone?: "red" | "charcoal";
  showShare?: boolean;
}) {
  if (items.length === 0) return <p className="py-3 text-sm text-muted">{empty}</p>;
  const max = Math.max(1, ...items.map((i) => i.value));
  const total = items.reduce((a, b) => a + b.value, 0);
  const bar = tone === "red" ? "bg-red/75" : "bg-charcoal/70";
  return (
    <ul className="space-y-2.5">
      {items.map((it) => (
        <li key={it.label + (it.sub ?? "")} title={`${it.label}: ${fmt(it.value)}`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-charcoal">
              {it.label}
              {it.sub && <span className="ml-1.5 text-xs text-muted">{it.sub}</span>}
            </span>
            <span className="shrink-0 tabular-nums text-charcoal">
              <b>{fmt(it.value)}</b>
              {showShare && total > 0 && (
                <span className="ml-1.5 text-xs text-muted">{Math.round((it.value / total) * 100)}%</span>
              )}
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-offwhite">
            <div className={`h-1.5 rounded-full ${bar}`} style={{ width: `${Math.max(2, (it.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Visitors -> engaged with a form -> left their details. */
export function Funnel({ steps }: { steps: { label: string; value: number; note?: string }[] }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const prev = i > 0 ? steps[i - 1].value : 0;
        const rate = i > 0 && prev > 0 ? Math.round((s.value / prev) * 1000) / 10 : null;
        return (
          <li key={s.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-charcoal">
                <span className="mr-2 inline-grid h-5 w-5 place-items-center rounded-full bg-offwhite text-[11px] font-bold text-muted">
                  {i + 1}
                </span>
                {s.label}
              </span>
              <span className="tabular-nums">
                <b className="text-charcoal">{fmt(s.value)}</b>
                {rate !== null && <span className="ml-1.5 text-xs text-muted">{rate}% of step {i}</span>}
              </span>
            </div>
            <div className="mt-1.5 h-3 rounded-md bg-offwhite">
              <div
                className="h-3 rounded-md bg-red"
                style={{ width: `${Math.max(1.5, (s.value / top) * 100)}%`, opacity: 1 - i * 0.22 }}
              />
            </div>
            {s.note && <p className="mt-1 text-[11px] text-muted">{s.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

export function RangeTabs({ range }: { range: number }) {
  const opts = [
    { v: 7, label: "7 days" },
    { v: 30, label: "30 days" },
    { v: 90, label: "90 days" },
  ];
  return (
    <nav aria-label="Time range" className="inline-flex rounded-xl border border-line bg-white p-1">
      {opts.map((o) => (
        <Link
          key={o.v}
          href={`/admin?range=${o.v}`}
          aria-current={o.v === range ? "page" : undefined}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            o.v === range ? "bg-charcoal text-white" : "text-body hover:text-charcoal"
          }`}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

export function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

export function duration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.round(secs % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
