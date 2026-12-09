import Link from "next/link";
import { FORM_META, getDashboard, type Dashboard, type Range } from "@/lib/analytics/dashboard";
import { GA_EVENTS } from "@/lib/track";
import {
  BarList,
  DayBars,
  Delta,
  duration,
  fmt,
  Funnel,
  Panel,
  RangeTabs,
  Section,
  StatTile,
  timeAgo,
} from "@/components/admin/dashboard/Widgets";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ range?: string }>;

/**
 * Admin dashboard (SRS 9.1).
 *
 * Answers, in order: how many people came, what they did, who to call back
 * now, and which parts of the site (pages, buttons, labs, courses) are
 * actually bringing students in.
 *
 * Leads and payments come from Supabase and are always shown. Visitor numbers
 * and on-site actions come from Google Analytics 4 once it's connected (see
 * docs/ANALYTICS.md); until then those panels say so instead of showing zeros.
 */
export default async function AdminDashboard({ searchParams }: { searchParams: SearchParams }) {
  const { range: r } = await searchParams;
  const range: Range = r === "7" ? 7 : r === "90" ? 90 : 30;
  const d = await getDashboard(range);
  const ga = d.ga.status === "ok" ? d.ga : null;
  const ev = (name: string) => ga?.events[name] ?? 0;
  const leadRate = ga && ga.visitors > 0 ? (d.leads.total / ga.visitors) * 100 : null;

  return (
    <div className="space-y-9">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="mt-1.5 text-sm text-body">
            {ga ? `${fmt(ga.visitors)} visitor${ga.visitors === 1 ? "" : "s"} and ` : ""}
            {fmt(d.leads.total)} lead{d.leads.total === 1 ? "" : "s"} in the last {range} days
            {d.leads.toCallCount > 0 ? ` · ${d.leads.toCallCount} still to call` : ""}.
          </p>
        </div>
        <RangeTabs range={range} />
      </header>

      <GaNotice d={d} />

      {ga && (
        <div className="card flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm">
          <span className="flex items-center gap-2 font-semibold text-charcoal">
            <span className="relative flex h-2.5 w-2.5">
              {ga.live.users > 0 && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-60" />
              )}
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${ga.live.users > 0 ? "bg-green-600" : "bg-line"}`}
              />
            </span>
            Right now: {fmt(ga.live.users)} visitor{ga.live.users === 1 ? "" : "s"}
            <span className="font-normal text-muted">(last 30 min)</span>
          </span>
          {ga.live.pages.length > 0 && (
            <span className="min-w-0 truncate text-xs text-body">
              on{" "}
              {ga.live.pages.map((p, i) => (
                <span key={p.label}>
                  {i > 0 && ", "}
                  <b className="font-semibold text-charcoal">{p.label}</b>
                  {p.value > 1 && ` (${p.value})`}
                </span>
              ))}
            </span>
          )}
        </div>
      )}

      {/* Headline numbers */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Visitors"
          value={ga ? fmt(ga.visitors) : "—"}
          delta={ga ? <Delta now={ga.visitors} before={ga.visitorsPrev} /> : undefined}
          hint={ga ? undefined : "needs Google Analytics"}
        />
        <StatTile
          label="Leads"
          value={fmt(d.leads.total)}
          delta={<Delta now={d.leads.total} before={d.leads.previous} />}
        />
        <StatTile
          label="Lead rate"
          value={leadRate === null ? "—" : `${leadRate < 10 ? leadRate.toFixed(1) : Math.round(leadRate)}%`}
          hint={!ga ? "needs Google Analytics" : leadRate === null ? "no visitors yet" : "leads ÷ visitors"}
        />
        <StatTile
          label="Paid enrollments"
          value={fmt(d.payments.paid)}
          hint={d.payments.paidAmount > 0 ? `₹${fmt(d.payments.paidAmount)} collected` : undefined}
          href="/admin/leads/enrollments"
        />
      </div>

      {/* Traffic over time */}
      <Section title="Day by day" note="Hover or tap a bar to see the day.">
        <Panel>
          <div className="space-y-6">
            {ga ? (
              <DayBars days={d.days} values={ga.perDay} label="Visitors" />
            ) : (
              <p className="text-sm text-muted">The visitors chart appears once Google Analytics is connected.</p>
            )}
            <DayBars days={d.days} values={d.leads.perDay} label="Leads (all forms)" tone="charcoal" height={70} />
          </div>
        </Panel>
      </Section>

      {/* Who visits */}
      <Section title="Who visits" note="Where visitors arrive from, what they use, and where they are.">
        {ga ? (
          <div className="grid gap-3 md:grid-cols-3">
            <Panel title="Arrived from">
              <BarList items={ga.channels.map((c) => ({ ...c, label: channelName(c.label) }))} />
            </Panel>
            <Panel title="Device">
              <BarList items={ga.devices} />
            </Panel>
            <Panel title="City">
              <BarList items={ga.cities} />
            </Panel>
          </div>
        ) : (
          <NeedsGa />
        )}
        {ga && (
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Page views" value={fmt(ga.views)} hint={`${fmt(ga.sessions)} visits`} />
            <StatTile
              label="Pages per visit"
              value={ga.sessions > 0 ? (ga.views / ga.sessions).toFixed(1) : "—"}
            />
            <StatTile label="Time on site" value={duration(ga.avgEngagement)} hint="per visitor" />
            <StatTile
              label="Engaged visits"
              value={`${Math.round(ga.engagedRate * 100)}%`}
              hint="stayed 10s+ or clicked"
            />
          </div>
        )}
      </Section>

      {/* Pages */}
      <Section title="Most visited pages">
        {ga ? (
          <Panel>
            <BarList items={ga.pages} showShare={false} />
          </Panel>
        ) : (
          <NeedsGa />
        )}
      </Section>

      {/* Leads */}
      <Section title="From visitor to lead" note="How many visitors try a form, how many finish it, and what brings them.">
        <div className="grid gap-3 md:grid-cols-2">
          <Panel title="Funnel">
            {ga ? (
              <Funnel
                steps={[
                  { label: "Visited the site", value: ga.visitors },
                  { label: "Opened or started a form", value: ga.formUsers },
                  {
                    label: "Sent their details",
                    value: ga.leadUsers,
                    note: "Counted by Google Analytics, so ad-blocked visitors are missing; the Leads total above is exact.",
                  },
                ]}
              />
            ) : (
              <p className="text-sm text-muted">The funnel appears once Google Analytics is connected.</p>
            )}
          </Panel>
          <Panel title="Leads by form">
            <BarList items={d.leads.byForm} tone="charcoal" />
            {ga && (
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3 text-sm">
                <Mini label="WhatsApp taps" value={ev(GA_EVENTS.clickWhatsApp)} />
                <Mini label="Call taps" value={ev(GA_EVENTS.clickCall)} />
                <Mini label="Demo panel opened" value={ev(GA_EVENTS.openDemo)} />
                <Mini label="Enquiry form opened" value={ev(GA_EVENTS.openEnquiry)} />
              </div>
            )}
          </Panel>
          <Panel title="Buttons that brought leads">
            <BarList
              items={d.leads.byButton}
              tone="charcoal"
              empty="No enquiries or demo bookings in this period."
            />
            <p className="mt-3 text-[11px] text-muted">Enquiries and demo bookings, grouped by where the button was.</p>
          </Panel>
          <Panel title="Leads by branch">
            <BarList items={d.leads.byBranch} tone="charcoal" />
          </Panel>
          {ga && (
            <Panel title="Where leads arrived from" className="md:col-span-2">
              <BarList
                items={ga.leadChannels.map((c) => ({ ...c, label: channelName(c.label) }))}
                tone="charcoal"
                empty="No leads tracked by Google Analytics yet in this period."
              />
            </Panel>
          )}
        </div>
      </Section>

      {/* Follow-up */}
      <Section
        title="To call back"
        note={
          d.leads.toCallCount > 0
            ? `${d.leads.toCallCount} lead${d.leads.toCallCount === 1 ? "" : "s"} not marked as contacted yet. Newest first.`
            : undefined
        }
      >
        <ToCall d={d} />
      </Section>

      {/* Concept Lab */}
      <Section title="Concept Lab" note="Which labs students open and how far they go.">
        <LabTable d={d} />
      </Section>

      {/* Courses */}
      <Section title="Courses & batches" note="Interest in each course page, and how many go on to pay.">
        <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Enroll buttons pressed" value={ga ? fmt(ev(GA_EVENTS.openEnroll)) : "—"} />
          <StatTile label="Payments started" value={fmt(d.payments.started)} href="/admin/leads/enrollments" />
          <StatTile label="Paid" value={fmt(d.payments.paid)} href="/admin/leads/enrollments" />
          <StatTile
            label="Didn't finish paying"
            value={fmt(d.payments.unfinished)}
            hint={d.payments.unfinished > 0 ? "worth a call" : undefined}
            href="/admin/leads/enrollments"
          />
        </div>
        {ga ? (
          ga.courses.length > 0 ? (
            <Panel>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-muted">
                    <th className="pb-2 font-semibold">Page</th>
                    <th className="pb-2 text-right font-semibold">Views</th>
                    <th className="pb-2 text-right font-semibold">Enroll pressed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {ga.courses.map((c) => (
                    <tr key={c.path}>
                      <td className="py-2 pr-3">
                        <span className="text-charcoal">{c.title || c.path}</span>
                        <span className="ml-1.5 text-xs text-muted">{c.path}</span>
                      </td>
                      <td className="py-2 text-right tabular-nums font-semibold">{fmt(c.views)}</td>
                      <td className="py-2 text-right tabular-nums">{fmt(c.enrollClicks)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          ) : (
            <Panel>
              <p className="text-sm text-muted">No course page views in this period.</p>
            </Panel>
          )
        ) : (
          <NeedsGa />
        )}
      </Section>

      <Section title="Quick actions">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <QuickLink href="/admin/settings" title="Change the announcement banner" />
          <QuickLink href="/admin/batches" title="Update a batch date or fee" />
          <QuickLink href="/admin/c/course-pages" title="Edit a course page" />
          <QuickLink href="/admin/c/faq" title="Add a question to the FAQ" />
          <QuickLink href="/admin/c/news" title="Post a recruitment update" />
          <QuickLink href="/admin/results" title="Add this year's results" />
          <QuickLink href="/admin/c/gallery" title="Upload result or press images" />
          <QuickLink href="/admin/c/seminar-offers" title="Change a college's seminar offer" />
        </div>
      </Section>
    </div>
  );
}

/** GA4's channel names, in plain words. */
function channelName(c: string): string {
  const map: Record<string, string> = {
    "Organic Search": "Google search",
    Direct: "Direct / bookmark",
    "Organic Social": "Social media",
    Referral: "Other websites",
    "Paid Search": "Google ads",
    "Paid Social": "Social media ads",
    Email: "Email",
    "Organic Video": "YouTube",
    Unassigned: "Unknown (often WhatsApp)",
  };
  return map[c] ?? c;
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-[11px] text-muted">{label}</p>
      <p className="font-bold tabular-nums text-charcoal">{fmt(value)}</p>
    </div>
  );
}

function NeedsGa() {
  return (
    <div className="card border-dashed p-5 text-sm text-muted">
      Shows once Google Analytics is connected.
    </div>
  );
}

function GaNotice({ d }: { d: Dashboard }) {
  if (d.ga.status === "ok") return null;
  if (d.ga.status === "error") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <p className="font-semibold">Couldn&apos;t load Google Analytics right now.</p>
        <p className="mt-1 text-xs">Google said: {d.ga.message}</p>
        <p className="mt-1 text-xs">Lead numbers below are unaffected.</p>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-line bg-white p-4 text-sm text-body">
      <p className="font-semibold text-charcoal">Visitor numbers aren&apos;t connected yet</p>
      <p className="mt-1 text-xs leading-relaxed">
        Leads and payments below are live. Visitors, pages, devices, the funnel and Concept Lab activity
        appear once Google Analytics is set up (steps in <code>docs/ANALYTICS.md</code>).
      </p>
    </div>
  );
}

function ToCall({ d }: { d: Dashboard }) {
  if (d.leads.toCall.length === 0) {
    return (
      <Panel>
        <p className="text-sm text-muted">Everyone has been contacted. 🎉</p>
      </Panel>
    );
  }
  return (
    <ul className="card divide-y divide-line">
      {d.leads.toCall.map((l) => (
        <li key={`${l.form}-${l.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-charcoal">
              {l.name}
              <a href={`tel:${l.phone.replace(/\s/g, "")}`} className="ml-2 text-xs font-normal text-red hover:underline">
                {l.phone}
              </a>
            </p>
            <p className="truncate text-xs text-body">
              <Link href={FORM_META[l.form].href} className="font-semibold text-charcoal hover:text-red">
                {FORM_META[l.form].label}
              </Link>
              {l.detail && ` · ${l.detail}`}
            </p>
          </div>
          <span className="shrink-0 text-xs text-muted">{timeAgo(l.created_at)}</span>
        </li>
      ))}
    </ul>
  );
}

function LabTable({ d }: { d: Dashboard }) {
  const ga = d.ga.status === "ok" ? d.ga : null;
  const unlocks = Object.values(d.labLeads).reduce((a, b) => a + b, 0);
  const rows = ga?.labs ?? [];
  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Lab hub views" value={ga ? fmt(ga.labHubViews) : "—"} />
        <StatTile label="Lab views" value={ga ? fmt(rows.reduce((a, l) => a + l.views, 0)) : "—"} />
        <StatTile
          label="GATE questions tried"
          value={ga ? fmt(rows.reduce((a, l) => a + l.pyqs, 0)) : "—"}
        />
        <StatTile label="Unlock leads" value={fmt(unlocks)} href="/admin/leads/lab" />
      </div>
      {ga ? (
        rows.length > 0 ? (
          <div className="card overflow-x-auto p-4 sm:p-5">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-muted">
                  <th className="pb-2 font-semibold">Lab</th>
                  <th className="pb-2 text-right font-semibold">Views</th>
                  <th className="pb-2 text-right font-semibold">Students</th>
                  <th className="pb-2 text-right font-semibold">Finished tour</th>
                  <th className="pb-2 text-right font-semibold">GATE Qs tried</th>
                  <th className="pb-2 text-right font-semibold">Unlocks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((l) => (
                  <tr key={l.slug}>
                    <td className="py-2 pr-3 text-charcoal">{l.title}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">{fmt(l.views)}</td>
                    <td className="py-2 text-right tabular-nums">{fmt(l.visitors)}</td>
                    <td className="py-2 text-right tabular-nums">{fmt(l.tours)}</td>
                    <td className="py-2 text-right tabular-nums">{fmt(l.pyqs)}</td>
                    <td className="py-2 text-right tabular-nums">{fmt(d.labLeads[l.slug] ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Panel>
            <p className="text-sm text-muted">No lab visits in this period.</p>
          </Panel>
        )
      ) : (
        <NeedsGa />
      )}
    </>
  );
}

function QuickLink({ href, title }: { href: string; title: string }) {
  return (
    <Link
      href={href}
      className="card flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-charcoal transition-colors hover:border-red/40 hover:text-red"
    >
      {title}
      <span aria-hidden="true">→</span>
    </Link>
  );
}
