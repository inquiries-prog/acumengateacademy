import Link from "next/link";
import type { Named } from "@/lib/analytics/dashboard";

/**
 * Building blocks for the admin dashboard. Server components with no client
 * JavaScript except the traffic chart (TrafficChart.tsx).
 *
 * Colour: brand red is the one accent (visitors, the main measure); charcoal
 * carries leads. Every bar and segment also shows its number in text, so
 * nothing depends on colour alone.
 */

const nf = new Intl.NumberFormat("en-IN");
export const fmt = (n: number) => nf.format(Math.round(n));

/* ------------------------------------------------------------------ icons */

const ICONS = {
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  users: "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1 M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z M21 19v-1a4 4 0 0 0-3-3.9 M15.5 3.2a3.5 3.5 0 0 1 0 6.6",
  funnel: "M3 4h18l-7 8.5V19l-4 2v-8.5L3 4Z",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z",
  flask: "M9 3h6 M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3 M7.5 15h9",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z M4 19a2 2 0 0 1 2-2h13",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7l1-8Z",
  spark: "M12 3v4 M12 17v4 M3 12h4 M17 12h4 M5.6 5.6l2.8 2.8 M15.6 15.6l2.8 2.8 M5.6 18.4l2.8-2.8 M15.6 8.4l2.8-2.8",
  doc: "M7 3h7l5 5v13H7V3Z M14 3v5h5 M10 13h6 M10 17h6",
  arrow: "M5 12h14 M13 6l6 6-6 6",
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={ICONS[name]} />
    </svg>
  );
}

/* --------------------------------------------------------------- layout */

export function Section({
  id,
  icon,
  title,
  note,
  children,
  action,
}: {
  id?: string;
  icon?: IconName;
  title: string;
  note?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-start gap-3">
          {icon && (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-red shadow-chip ring-1 ring-line">
              <Icon name={icon} className="h-[18px] w-[18px]" />
            </span>
          )}
          <div>
            <h2 className="font-display text-lg font-bold leading-tight text-charcoal">{title}</h2>
            {note && <p className="mt-0.5 text-[13px] text-body">{note}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Panel({
  title,
  hint,
  children,
  className = "",
}: {
  title?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5 ${className}`}>
      {title && (
        <div className="mb-4">
          <h3 className="text-sm font-bold text-charcoal">{title}</h3>
          {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
        </div>
      )}
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------- stats */

/** Change vs the previous period of the same length. */
export function Delta({ now, before, dark = false }: { now: number; before: number; dark?: boolean }) {
  if (before === 0 && now === 0) return null;
  const base = "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold";
  if (before === 0)
    return <span className={`${base} ${dark ? "bg-emerald-400/15 text-emerald-300" : "bg-green-50 text-green-700"}`}>new</span>;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return <span className={`${base} ${dark ? "bg-white/10 text-white/70" : "bg-offwhite text-muted"}`}>±0%</span>;
  const up = pct > 0;
  const tone = up
    ? dark
      ? "bg-emerald-400/15 text-emerald-300"
      : "bg-green-50 text-green-700"
    : dark
      ? "bg-red/25 text-[#FF9EA1]"
      : "bg-red/10 text-red-dark";
  return (
    <span className={`${base} ${tone}`} title="Compared with the previous period of the same length">
      {up ? "↑" : "↓"} {Math.abs(pct)}%
    </span>
  );
}

/** A tiny trend line for a headline tile. */
export function Sparkline({ values, className = "" }: { values: number[]; className?: string }) {
  if (values.length < 2 || values.every((v) => v === 0)) {
    return <div className={`h-9 border-b border-dashed border-white/15 ${className}`} />;
  }
  const max = Math.max(...values);
  const W = 120;
  const H = 36;
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * W).toFixed(1)},${(H - 2 - (v / max) * (H - 6)).toFixed(1)}`);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={`h-9 w-full ${className}`} aria-hidden="true">
      <polyline points={`0,${H} ${pts.join(" ")} ${W},${H}`} fill="currentColor" opacity="0.14" />
      <polyline points={pts.join(" ")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Headline number on the dark header panel. */
export function HeroStat({
  label,
  value,
  sub,
  delta,
  trend,
  tone = "red",
  href,
}: {
  label: string;
  value: string;
  sub?: React.ReactNode;
  delta?: React.ReactNode;
  trend?: number[];
  tone?: "red" | "white";
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/55">{label}</p>
        {delta}
      </div>
      <p className="mt-1.5 font-display text-[2rem] font-bold leading-none tabular-nums text-white">{value}</p>
      <p className="mt-1.5 min-h-4 text-xs text-white/55">{sub}</p>
      {trend && <Sparkline values={trend} className={`mt-2 ${tone === "red" ? "text-red" : "text-white/80"}`} />}
    </>
  );
  const cls =
    "block rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 backdrop-blur-sm transition-colors";
  return href ? (
    <Link href={href} className={`${cls} hover:bg-white/[0.1]`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  href,
  accent = false,
}: {
  label: string;
  value: string;
  hint?: React.ReactNode;
  href?: string;
  accent?: boolean;
}) {
  const body = (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{label}</p>
      <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${accent ? "text-red" : "text-charcoal"}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-body">{hint}</p>}
    </>
  );
  const cls = "block rounded-2xl border border-line bg-white p-4 shadow-card";
  return href ? (
    <Link href={href} className={`${cls} transition-shadow hover:shadow-card-hover`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* --------------------------------------------------------------- charts */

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
  if (items.length === 0) return <Empty>{empty}</Empty>;
  const max = Math.max(1, ...items.map((i) => i.value));
  const total = items.reduce((a, b) => a + b.value, 0);
  const bar = tone === "red" ? "bg-gradient-to-r from-red/60 to-red" : "bg-gradient-to-r from-charcoal/50 to-charcoal/85";
  return (
    <ul className="space-y-3">
      {items.map((it, i) => (
        <li key={it.label + (it.sub ?? "")} title={`${it.label}: ${fmt(it.value)}`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="w-4 shrink-0 text-right text-[11px] font-semibold tabular-nums text-muted">{i + 1}</span>
              <span className="min-w-0 truncate text-charcoal">
                {it.label}
                {it.sub && <span className="ml-1.5 text-xs text-muted">{it.sub}</span>}
              </span>
            </span>
            <span className="shrink-0 tabular-nums">
              <b className="text-charcoal">{fmt(it.value)}</b>
              {showShare && total > 0 && (
                <span className="ml-1.5 inline-block w-8 text-right text-xs text-muted">
                  {Math.round((it.value / total) * 100)}%
                </span>
              )}
            </span>
          </div>
          <div className="ml-6 mt-1.5 h-1.5 rounded-full bg-offwhite">
            <div className={`h-1.5 rounded-full ${bar}`} style={{ width: `${Math.max(2, (it.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** One bar split into parts (e.g. phone / laptop / tablet), labelled below. */
export function SegmentBar({ items }: { items: Named[] }) {
  const total = items.reduce((a, b) => a + b.value, 0);
  if (total === 0) return <Empty>Nothing yet in this period.</Empty>;
  const tones = ["bg-red", "bg-charcoal", "bg-[#B8B4AF]", "bg-[#DCD8D3]"];
  const dots = ["bg-red", "bg-charcoal", "bg-[#B8B4AF]", "bg-[#DCD8D3]"];
  return (
    <div>
      <div className="flex h-3.5 gap-[2px] overflow-hidden rounded-full">
        {items.slice(0, 4).map((it, i) => (
          <div
            key={it.label}
            className={`${tones[i]} first:rounded-l-full last:rounded-r-full`}
            style={{ width: `${(it.value / total) * 100}%` }}
            title={`${it.label}: ${fmt(it.value)}`}
          />
        ))}
      </div>
      <ul className="mt-4 space-y-2.5">
        {items.slice(0, 4).map((it, i) => (
          <li key={it.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-charcoal">
              <span className={`h-2.5 w-2.5 rounded-full ${dots[i]}`} />
              {it.label}
            </span>
            <span className="tabular-nums">
              <b className="text-charcoal">{Math.round((it.value / total) * 100)}%</b>
              <span className="ml-1.5 text-xs text-muted">{fmt(it.value)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Visitors -> tried a form -> sent details, as connected steps. */
export function FunnelSteps({ steps }: { steps: { label: string; value: number; icon: IconName }[] }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="grid gap-3 sm:grid-cols-3">
      {steps.map((s, i) => {
        const prev = i > 0 ? steps[i - 1].value : 0;
        const rate = i > 0 && prev > 0 ? (s.value / prev) * 100 : null;
        return (
          <li key={s.label} className="relative">
            <div className={`h-full rounded-2xl p-4 ${i === steps.length - 1 ? "bg-charcoal text-white" : "bg-offwhite text-charcoal"}`}>
              <div className="flex items-center justify-between">
                <span className={`grid h-8 w-8 place-items-center rounded-lg ${i === steps.length - 1 ? "bg-white/10 text-white" : "bg-white text-red shadow-chip"}`}>
                  <Icon name={s.icon} />
                </span>
                <span className={`text-[11px] font-semibold ${i === steps.length - 1 ? "text-white/55" : "text-muted"}`}>
                  {rate === null ? `Step ${i + 1}` : (
                    <span className={`rounded-full px-2 py-0.5 font-bold ${i === steps.length - 1 ? "bg-red text-white" : "bg-red/10 text-red"}`}>
                      {rate < 10 ? rate.toFixed(1) : Math.round(rate)}% of step {i}
                    </span>
                  )}
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums">{fmt(s.value)}</p>
              <p className={`mt-0.5 text-sm ${i === steps.length - 1 ? "text-white/75" : "text-body"}`}>{s.label}</p>
              <div className={`mt-3 h-1.5 rounded-full ${i === steps.length - 1 ? "bg-white/10" : "bg-white"}`}>
                <div className="h-1.5 rounded-full bg-red" style={{ width: `${Math.max(2, (s.value / top) * 100)}%` }} />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid place-items-center rounded-xl border border-dashed border-line bg-offwhite/60 px-4 py-6 text-center text-sm text-muted">
      {children}
    </div>
  );
}

/* ----------------------------------------------------------------- misc */

export function RangeTabs({ range }: { range: number }) {
  const opts = [
    { v: 7, label: "7 days" },
    { v: 30, label: "30 days" },
    { v: 90, label: "90 days" },
  ];
  return (
    <nav aria-label="Time range" className="inline-flex rounded-xl bg-white/[0.08] p-1 ring-1 ring-white/10">
      {opts.map((o) => (
        <Link
          key={o.v}
          href={`/admin?range=${o.v}`}
          aria-current={o.v === range ? "page" : undefined}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            o.v === range ? "bg-white text-charcoal shadow" : "text-white/70 hover:text-white"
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
