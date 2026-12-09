import Link from "next/link";
import { FORM_META, getDashboard, type Dashboard, type Range } from "@/lib/analytics/dashboard";
import { GA_EVENTS } from "@/lib/track";
import TrafficChart from "@/components/admin/dashboard/TrafficChart";
import {
  BarList,
  Delta,
  duration,
  Empty,
  fmt,
  FunnelSteps,
  HeroStat,
  Icon,
  type IconName,
  Panel,
  RangeTabs,
  Section,
  SegmentBar,
  StatTile,
  timeAgo,
} from "@/components/admin/dashboard/Widgets";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ range?: string }>;

/**
 * Admin dashboard (SRS 9.1).
 *
 * Reads top to bottom as answers to the questions the team actually asks:
 * how are we doing (header), what should I know or do today (insights),
 * how many came and when (traffic), who are they, do they become leads,
 * who do I call, and are the labs and course pages working.
 *
 * Leads and payments come from Supabase and are always shown. Visitor numbers
 * and on-site actions come from Google Analytics 4 (docs/ANALYTICS.md); until
 * it's connected those panels say so instead of showing zeros.
 */
export default async function AdminDashboard({ searchParams }: { searchParams: SearchParams }) {
  const { range: r } = await searchParams;
  const range: Range = r === "7" ? 7 : r === "90" ? 90 : 30;
  const d = await getDashboard(range);
  const ga = d.ga.status === "ok" ? d.ga : null;
  const ev = (name: string) => ga?.events[name] ?? 0;
  const leadRate = ga && ga.visitors > 0 ? (d.leads.total / ga.visitors) * 100 : null;

  const now = new Date();
  const hour = Number(now.toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });

  const insights = buildInsights(d);
  // GA collects instantly (the live strip) but builds daily totals later;
  // a brand-new property can show 0 for up to a day.
  const processing = Boolean(ga && ga.visitors === 0);

  return (
    <div className="space-y-10">
      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="relative isolate overflow-hidden rounded-3xl bg-charcoal bg-dark-sheen p-5 text-white shadow-lifted sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 -z-10 h-72 w-72 rounded-full bg-red/30 blur-3xl" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "radial-gradient(ellipse at top right, black, transparent 70%)",
          }}
        />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/50">{today}</p>
            <h1 className="mt-1 font-display text-2xl font-bold !text-white sm:text-3xl">{greeting} 👋</h1>
            <p className="mt-1 text-sm text-white/65">
              Here&apos;s how the website did in the last {range} days.
            </p>
          </div>
          <RangeTabs range={range} />
        </div>

        {ga && (
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-white/[0.06] px-4 py-3 text-sm ring-1 ring-white/10">
            <span className="flex items-center gap-2 font-semibold">
              <span className="relative flex h-2.5 w-2.5">
                {ga.live.users > 0 && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                )}
                <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${ga.live.users > 0 ? "bg-emerald-400" : "bg-white/25"}`} />
              </span>
              {ga.live.users > 0
                ? `${fmt(ga.live.users)} on the site right now`
                : "Nobody on the site right now"}
            </span>
            {ga.live.pages.length > 0 && (
              <span className="flex min-w-0 flex-wrap gap-1.5">
                {ga.live.pages.filter((p) => p.label !== "(other)").slice(0, 4).map((p) => (
                  <span key={p.label} className="max-w-[16rem] truncate rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/80">
                    {p.label}
                    {p.value > 1 && <b className="ml-1 text-white">×{p.value}</b>}
                  </span>
                ))}
              </span>
            )}
            <span className="ml-auto text-[11px] text-white/40">last 30 min</span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          <HeroStat
            label="Visitors"
            value={ga ? fmt(ga.visitors) : "—"}
            delta={ga ? <Delta dark now={ga.visitors} before={ga.visitorsPrev} /> : undefined}
            sub={processing ? "Google is still counting…" : ga ? `${fmt(ga.views)} page views` : "needs Google Analytics"}
            trend={ga?.perDay.filter((v): v is number => v !== null)}
          />
          <HeroStat
            label="Leads"
            value={fmt(d.leads.total)}
            delta={<Delta dark now={d.leads.total} before={d.leads.previous} />}
            sub={d.leads.toCallCount > 0 ? `${d.leads.toCallCount} still to call` : "all followed up"}
            trend={d.leads.perDay}
            tone="white"
          />
          <HeroStat
            label="Lead rate"
            value={leadRate === null ? "—" : `${leadRate < 10 ? leadRate.toFixed(1) : Math.round(leadRate)}%`}
            sub={!ga ? "needs Google Analytics" : leadRate === null ? "no visitors yet" : d.leads.total === 0 ? "no leads yet" : `1 in ${Math.max(1, Math.round(100 / leadRate))} visitors`}
          />
          <HeroStat
            label="Paid enrollments"
            value={fmt(d.payments.paid)}
            sub={d.payments.paidAmount > 0 ? `₹${fmt(d.payments.paidAmount)} collected` : "no payments yet"}
            href="/admin/leads/enrollments"
          />
        </div>
      </header>

      <GaNotice d={d} />

      {processing && (
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4 text-sm shadow-card">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-offwhite text-red">
            <Icon name="eye" />
          </span>
          <div>
            <p className="font-semibold text-charcoal">Visits are being recorded; Google is still adding them up</p>
            <p className="mt-0.5 text-xs leading-relaxed text-body">
              Google Analytics collects every visit instantly (that&apos;s the live count above), but builds the daily
              totals later. For a new setup the first totals can take up to 24 hours; after that they update every
              few hours.
            </p>
          </div>
        </div>
      )}

      {/* Jump menu */}
      <nav aria-label="Dashboard sections" className="-mt-4 flex gap-2 overflow-x-auto pb-1 text-xs font-semibold [scrollbar-width:none]">
        {[
          ["#insights", "Insights"],
          ["#traffic", "Traffic"],
          ["#visitors", "Visitors"],
          ["#leads", "Leads"],
          ["#call", "To call"],
          ["#labs", "Concept Lab"],
          ["#courses", "Courses"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="shrink-0 rounded-full border border-line bg-white px-3.5 py-1.5 text-charcoal shadow-chip transition-colors hover:border-red/40 hover:text-red">
            {label}
          </a>
        ))}
      </nav>

      {/* ── Insights ───────────────────────────────────────────── */}
      <Section id="insights" icon="spark" title="What's happening" note="The numbers below, in plain words, with what to do next.">
        {insights.length > 0 ? (
          <ul className="grid gap-2.5 md:grid-cols-2">
            {insights.map((it) => (
              <li key={it.text}>
                <InsightCard {...it} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Insights appear here as visitors and leads come in.</Empty>
        )}
      </Section>

      {/* ── Traffic ────────────────────────────────────────────── */}
      <Section id="traffic" icon="eye" title="Traffic" note="Visitors and leads per day. Hover or tap the chart to read a day.">
        <Panel>
          <TrafficChart days={d.days} visitors={ga ? ga.perDay : null} leads={d.leads.perDay} />
          {!ga && <p className="mt-3 text-xs text-muted">The visitors line appears once Google Analytics is connected.</p>}
        </Panel>
        {ga && (
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Visits" value={fmt(ga.sessions)} hint={`${fmt(ga.views)} page views`} />
            <StatTile label="Pages per visit" value={ga.sessions > 0 ? (ga.views / ga.sessions).toFixed(1) : "—"} />
            <StatTile label="Time on site" value={duration(ga.avgEngagement)} hint="average per visitor" />
            <StatTile label="Engaged visits" value={`${Math.round(ga.engagedRate * 100)}%`} hint="stayed 10s+ or clicked" />
          </div>
        )}
      </Section>

      {/* ── Who visits ─────────────────────────────────────────── */}
      <Section id="visitors" icon="users" title="Who visits" note="Where visitors come from, what they use, and what they read.">
        {ga ? (
          <div className="grid gap-3 lg:grid-cols-3">
            <Panel title="Found us through" className="lg:col-span-2">
              <BarList items={ga.channels.map((c) => ({ ...c, label: channelName(c.label) }))} />
            </Panel>
            <Panel title="Device">
              <SegmentBar items={ga.devices} />
            </Panel>
            <Panel title="Most visited pages" className="lg:col-span-2">
              <BarList items={ga.pages.slice(0, 8)} showShare={false} />
            </Panel>
            <Panel title="Top cities">
              <BarList items={ga.cities} />
            </Panel>
            <Panel title="New vs returning" hint="Returning = this phone or browser has been on the site before." className="lg:col-span-3">
              <Audience a={ga.audience} />
            </Panel>
          </div>
        ) : (
          <NeedsGa />
        )}
      </Section>

      {/* ── Leads ──────────────────────────────────────────────── */}
      <Section id="leads" icon="funnel" title="From visitor to lead" note="How many visitors try a form, how many finish, and what brings them in.">
        {ga ? (
          <Panel>
            <FunnelSteps
              steps={[
                { label: "visited the website", value: ga.visitors, icon: "users" },
                { label: "opened or started a form", value: ga.formUsers, icon: "doc" },
                { label: "sent their details", value: ga.leadUsers, icon: "bolt" },
              ]}
            />
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 sm:grid-cols-4">
              <Mini icon="phone" label="WhatsApp taps" value={ev(GA_EVENTS.clickWhatsApp)} />
              <Mini icon="phone" label="Call taps" value={ev(GA_EVENTS.clickCall)} />
              <Mini icon="doc" label="Demo panel opened" value={ev(GA_EVENTS.openDemo)} />
              <Mini icon="doc" label="Enquiry form opened" value={ev(GA_EVENTS.openEnquiry)} />
            </div>
            <p className="mt-3 text-[11px] text-muted">
              Steps are counted by Google Analytics, which misses visitors with ad blockers; the Leads total at the top is exact.
            </p>
          </Panel>
        ) : null}
        <div className={`grid gap-3 md:grid-cols-2 ${ga ? "mt-3" : ""}`}>
          <Panel title="Leads by form">
            <BarList items={d.leads.byForm} tone="charcoal" empty="No leads in this period yet." />
          </Panel>
          <Panel title="Leads by branch">
            <BarList items={d.leads.byBranch} tone="charcoal" empty="No leads in this period yet." />
          </Panel>
          <Panel title="Buttons that brought leads" hint="Enquiries and demo bookings, by where on the site the button was.">
            <BarList items={d.leads.byButton} tone="charcoal" empty="No enquiries or demo bookings yet." />
          </Panel>
          {ga ? (
            <Panel title="Where leads came from" hint="How the visitors who left their details found the site.">
              <BarList
                items={ga.leadChannels.map((c) => ({ ...c, label: channelName(c.label) }))}
                tone="charcoal"
                empty="No leads tracked by Google Analytics yet."
              />
            </Panel>
          ) : null}
        </div>
      </Section>

      {/* ── Follow-up ──────────────────────────────────────────── */}
      <Section
        id="call"
        icon="phone"
        title="To call back"
        note={
          d.leads.toCallCount > 0
            ? `${d.leads.toCallCount} lead${d.leads.toCallCount === 1 ? "" : "s"} not marked as contacted yet. Newest first.`
            : "Leads you haven't marked as contacted show up here."
        }
      >
        <ToCall d={d} />
      </Section>

      {/* ── Concept Lab ────────────────────────────────────────── */}
      <Section id="labs" icon="flask" title="Concept Lab" note="Which labs students open and how far they go.">
        <LabTable d={d} />
      </Section>

      {/* ── Courses ────────────────────────────────────────────── */}
      <Section id="courses" icon="book" title="Courses & batches" note="Interest in each course page, and how many go on to pay.">
        <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Enroll pressed" value={ga ? fmt(ev(GA_EVENTS.openEnroll)) : "—"} />
          <StatTile label="Payments started" value={fmt(d.payments.started)} href="/admin/leads/enrollments" />
          <StatTile label="Paid" value={fmt(d.payments.paid)} href="/admin/leads/enrollments" />
          <StatTile
            label="Didn't finish paying"
            value={fmt(d.payments.unfinished)}
            hint={d.payments.unfinished > 0 ? "worth a call" : undefined}
            href="/admin/leads/enrollments"
            accent={d.payments.unfinished > 0}
          />
        </div>
        {ga ? (
          <Panel>
            {ga.courses.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wide text-muted">
                      <th className="pb-2 font-semibold">Page</th>
                      <th className="pb-2 text-right font-semibold">Views</th>
                      <th className="pb-2 text-right font-semibold">Enroll pressed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {ga.courses.map((c) => {
                      const max = Math.max(1, ...ga.courses.map((x) => x.views));
                      return (
                        <tr key={c.path} className="hover:bg-offwhite/60">
                          <td className="py-2.5 pr-3">
                            <p className="text-charcoal">{c.title || c.path}</p>
                            <div className="mt-1 h-1 rounded-full bg-offwhite">
                              <div className="h-1 rounded-full bg-red/70" style={{ width: `${(c.views / max) * 100}%` }} />
                            </div>
                          </td>
                          <td className="py-2.5 text-right font-semibold tabular-nums">{fmt(c.views)}</td>
                          <td className="py-2.5 text-right tabular-nums">{fmt(c.enrollClicks)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No course page views in this period yet.</Empty>
            )}
          </Panel>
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

/* ------------------------------------------------------------- insights */

type Insight = { tone: "good" | "info" | "action"; icon: IconName; text: string; href?: string; cta?: string };

/**
 * Turns the numbers into a handful of plain-language findings. Only says
 * something when there's enough data for it to mean anything.
 */
function buildInsights(d: Dashboard): Insight[] {
  const out: Insight[] = [];
  const ga = d.ga.status === "ok" ? d.ga : null;
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

  if (d.leads.toCallCount > 0) {
    const oldest = d.leads.toCall[d.leads.toCall.length - 1];
    out.push({
      tone: "action",
      icon: "phone",
      text: `${d.leads.toCallCount} lead${d.leads.toCallCount === 1 ? " is" : "s are"} waiting for a call${oldest ? `; the oldest shown came in ${timeAgo(oldest.created_at)}` : ""}.`,
      href: "#call",
      cta: "See who",
    });
  }
  if (d.payments.unfinished > 0) {
    out.push({
      tone: "action",
      icon: "bolt",
      text: `${d.payments.unfinished} student${d.payments.unfinished === 1 ? "" : "s"} started paying but didn't finish. A quick call often closes these.`,
      href: "/admin/leads/enrollments",
      cta: "Open payments",
    });
  }

  if (ga && ga.visitors >= 10) {
    if (ga.visitorsPrev > 0) {
      const change = Math.round(((ga.visitors - ga.visitorsPrev) / ga.visitorsPrev) * 100);
      if (Math.abs(change) >= 10) {
        out.push({
          tone: change > 0 ? "good" : "info",
          icon: "eye",
          text: `Visitors are ${change > 0 ? "up" : "down"} ${Math.abs(change)}% compared with the previous ${d.range} days.`,
        });
      }
    }
    const topCh = ga.channels[0];
    if (topCh) {
      out.push({
        tone: "info",
        icon: "users",
        text: `${pct(topCh.value, ga.channels.reduce((a, b) => a + b.value, 0))}% of visitors found the site through ${channelName(topCh.label).toLowerCase()}.`,
      });
    }
    const phone = ga.devices.find((x) => x.label === "Phone");
    const devTotal = ga.devices.reduce((a, b) => a + b.value, 0);
    if (phone && pct(phone.value, devTotal) >= 50) {
      out.push({
        tone: "info",
        icon: "phone",
        text: `${pct(phone.value, devTotal)}% visit on a phone, so check new pages and posters on mobile first.`,
      });
    }
    const city = ga.cities[0];
    if (city) {
      out.push({ tone: "info", icon: "users", text: `Most visitors are in ${city.label} (${fmt(city.value)}), followed by ${ga.cities[1]?.label ?? "other cities"}.` });
    }
    const page = ga.pages.find((p) => p.sub !== "/");
    if (page) {
      out.push({ tone: "info", icon: "doc", text: `After the homepage, the most-read page is “${page.label}” (${fmt(page.value)} views).` });
    }
    if (d.leads.total > 0) {
      out.push({
        tone: "good",
        icon: "funnel",
        text: `1 in ${Math.max(1, Math.round(ga.visitors / d.leads.total))} visitors left their details.`,
      });
    }
    const au = ga.audience;
    const auTotal = au.newUsers + au.returning;
    if (au.returning > 0 && auTotal >= 10) {
      out.push({
        tone: "info",
        icon: "users",
        text: `${pct(au.returning, auTotal)}% of visitors (${fmt(au.returning)}) came back for another look.`,
      });
      const rRate = au.returning > 0 ? au.returningLeads / au.returning : 0;
      const nRate = au.newUsers > 0 ? au.newLeads / au.newUsers : 0;
      if (au.returningLeads + au.newLeads >= 3 && nRate > 0 && rRate / nRate >= 1.5) {
        out.push({
          tone: "good",
          icon: "funnel",
          text: `Returning visitors are ${(rRate / nRate).toFixed(1)}× more likely to leave their details than first-timers, so reminders that bring people back (WhatsApp, Instagram) pay off.`,
        });
      }
    }
    const lab = ga.labs[0];
    if (lab && lab.views > 0) {
      out.push({ tone: "good", icon: "flask", text: `“${lab.title}” is the most-opened Concept Lab (${fmt(lab.views)} views).`, href: "#labs", cta: "All labs" });
    }
    const course = ga.courses.find((c) => c.path !== "/courses");
    if (course) {
      out.push({
        tone: "info",
        icon: "book",
        text: `“${course.title}” is the most-viewed course page (${fmt(course.views)} views, Enroll pressed ${fmt(course.enrollClicks)} times).`,
      });
    }
  }

  const btn = d.leads.byButton[0];
  if (btn && d.leads.total >= 3) {
    out.push({ tone: "good", icon: "bolt", text: `The “${btn.label}” button brought the most leads (${fmt(btn.value)}).` });
  }
  const branch = d.leads.byBranch.find((b) => b.label !== "Not given");
  if (branch && d.leads.total >= 3) {
    out.push({ tone: "info", icon: "book", text: `Most leads are for ${branch.label} (${fmt(branch.value)}).` });
  }

  return out.slice(0, 8);
}

function InsightCard({ tone, icon, text, href, cta }: Insight) {
  const ring =
    tone === "action" ? "border-red/25 bg-red/[0.04]" : tone === "good" ? "border-emerald-200 bg-emerald-50/60" : "border-line bg-white";
  const badge =
    tone === "action" ? "bg-red text-white" : tone === "good" ? "bg-emerald-600 text-white" : "bg-offwhite text-charcoal";
  return (
    <div className={`flex h-full items-start gap-3 rounded-2xl border p-4 shadow-card ${ring}`}>
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${badge}`}>
        <Icon name={icon} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-relaxed text-charcoal">{text}</p>
        {href && cta && (
          <Link href={href} className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-red hover:underline">
            {cta} <Icon name="arrow" className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- helpers */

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

function Mini({ icon, label, value }: { icon: IconName; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-offwhite px-3 py-2.5">
      <span className="text-muted">
        <Icon name={icon} />
      </span>
      <div>
        <p className="font-display text-lg font-bold leading-none tabular-nums text-charcoal">{fmt(value)}</p>
        <p className="mt-0.5 text-[11px] text-muted">{label}</p>
      </div>
    </div>
  );
}

function Audience({ a }: { a: { newUsers: number; returning: number; returningPrev: number; returningLeads: number; newLeads: number } }) {
  const total = a.newUsers + a.returning;
  if (total === 0) return <Empty>Nothing yet in this period.</Empty>;
  const rate = (leads: number, users: number) => (users > 0 ? `${((leads / users) * 100).toFixed(1)}%` : "—");
  return (
    <div className="grid gap-5 sm:grid-cols-2 sm:items-center">
      <SegmentBar
        items={[
          { label: "New visitors", value: a.newUsers },
          { label: "Returning visitors", value: a.returning },
        ].filter((x) => x.value > 0)}
      />
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-offwhite px-3 py-2.5">
          <p className="text-[11px] text-muted">Came back</p>
          <p className="mt-0.5 flex items-center gap-2 font-display text-xl font-bold tabular-nums text-charcoal">
            {fmt(a.returning)} <Delta now={a.returning} before={a.returningPrev} />
          </p>
        </div>
        <div className="rounded-xl bg-offwhite px-3 py-2.5">
          <p className="text-[11px] text-muted">Left details</p>
          <p className="mt-0.5 text-xs leading-relaxed text-body">
            <b className="text-charcoal">{rate(a.returningLeads, a.returning)}</b> of returning
            <br />
            <b className="text-charcoal">{rate(a.newLeads, a.newUsers)}</b> of new
          </p>
        </div>
      </div>
    </div>
  );
}

function NeedsGa() {
  return <Empty>Shows once Google Analytics is connected.</Empty>;
}

function GaNotice({ d }: { d: Dashboard }) {
  if (d.ga.status === "ok") return null;
  if (d.ga.status === "error") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <p className="font-semibold">Couldn&apos;t load Google Analytics right now.</p>
        <p className="mt-1 text-xs">Google said: {d.ga.message}</p>
        <p className="mt-1 text-xs">Lead numbers are unaffected.</p>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-line bg-white p-4 text-sm text-body">
      <p className="font-semibold text-charcoal">Visitor numbers aren&apos;t connected yet</p>
      <p className="mt-1 text-xs leading-relaxed">
        Leads and payments are live. Visitors, pages, devices, the funnel and Concept Lab activity appear once
        Google Analytics is set up (steps in <code>docs/ANALYTICS.md</code>).
      </p>
    </div>
  );
}

function ToCall({ d }: { d: Dashboard }) {
  if (d.leads.toCall.length === 0) {
    return <Empty>Everyone has been contacted. 🎉</Empty>;
  }
  return (
    <ul className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      {d.leads.toCall.map((l, i) => (
        <li
          key={`${l.form}-${l.id}`}
          className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 ${i > 0 ? "border-t border-line" : ""}`}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red/10 text-sm font-bold text-red">
            {(l.name.trim()[0] ?? "?").toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-charcoal">{l.name}</p>
            <p className="truncate text-xs text-body">
              <Link href={FORM_META[l.form].href} className="font-semibold text-charcoal hover:text-red">
                {FORM_META[l.form].label}
              </Link>
              {l.detail && ` · ${l.detail}`}
              <span className="text-muted"> · {timeAgo(l.created_at)}</span>
            </p>
          </div>
          <a
            href={`tel:${l.phone.replace(/\s/g, "")}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-charcoal px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red"
          >
            <Icon name="phone" className="h-3.5 w-3.5" />
            {l.phone}
          </a>
        </li>
      ))}
    </ul>
  );
}

function LabTable({ d }: { d: Dashboard }) {
  const ga = d.ga.status === "ok" ? d.ga : null;
  const unlocks = Object.values(d.labLeads).reduce((a, b) => a + b, 0);
  const rows = ga?.labs ?? [];
  const max = Math.max(1, ...rows.map((l) => l.views));
  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Lab hub views" value={ga ? fmt(ga.labHubViews) : "—"} />
        <StatTile label="Lab views" value={ga ? fmt(rows.reduce((a, l) => a + l.views, 0)) : "—"} />
        <StatTile label="GATE questions tried" value={ga ? fmt(rows.reduce((a, l) => a + l.pyqs, 0)) : "—"} />
        <StatTile label="Unlock leads" value={fmt(unlocks)} href="/admin/leads/lab" accent={unlocks > 0} />
      </div>
      {ga ? (
        rows.length > 0 ? (
          <div className="overflow-x-auto rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-muted">
                  <th className="pb-2 font-semibold">Lab</th>
                  <th className="pb-2 text-right font-semibold">Views</th>
                  <th className="pb-2 text-right font-semibold">Students</th>
                  <th className="pb-2 text-right font-semibold">Finished tour</th>
                  <th className="pb-2 text-right font-semibold">GATE Qs</th>
                  <th className="pb-2 text-right font-semibold">Unlocks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((l) => (
                  <tr key={l.slug} className="hover:bg-offwhite/60">
                    <td className="py-2.5 pr-3">
                      <p className="text-charcoal">{l.title}</p>
                      <div className="mt-1 h-1 rounded-full bg-offwhite">
                        <div className="h-1 rounded-full bg-red/70" style={{ width: `${(l.views / max) * 100}%` }} />
                      </div>
                    </td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">{fmt(l.views)}</td>
                    <td className="py-2.5 text-right tabular-nums">{fmt(l.visitors)}</td>
                    <td className="py-2.5 text-right tabular-nums">{fmt(l.tours)}</td>
                    <td className="py-2.5 text-right tabular-nums">{fmt(l.pyqs)}</td>
                    <td className="py-2.5 text-right tabular-nums">{fmt(d.labLeads[l.slug] ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No lab visits in this period yet.</Empty>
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
      className="group flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-sm font-semibold text-charcoal shadow-card transition-all hover:-translate-y-0.5 hover:border-red/40 hover:text-red"
    >
      {title}
      <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
