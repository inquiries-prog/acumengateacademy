import { getServiceClient } from "@/lib/supabase";
import { LABS } from "@/lib/labs";
import { GA_EVENTS } from "@/lib/track";
import { gaConfigured, runRealtime, runReports, type ReportRow } from "./ga";

/**
 * Everything the admin dashboard shows, gathered in one place.
 *
 * Two sources:
 *  - Supabase lead tables: the source of truth for leads and payments. Always
 *    available.
 *  - Google Analytics 4: visitors, pages, devices, channels and on-site
 *    actions (form opens, WhatsApp taps, lab activity). Only once connected.
 */

export type Range = 7 | 30 | 90;

/** The day the GA4 tag went live. Earlier days have no data (not zero visits). */
export const GA_TRACKING_START = "2026-12-09";

export interface Named {
  label: string;
  value: number;
  sub?: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  form: FormKey;
  detail: string;
  created_at: string;
  contacted: boolean;
}

export type FormKey = "enquiry" | "demo" | "seminar" | "lab" | "enroll";

export const FORM_META: Record<FormKey, { label: string; href: string }> = {
  enquiry: { label: "General enquiry", href: "/admin/leads/enquiries" },
  demo: { label: "Free demo booking", href: "/admin/leads/demo" },
  seminar: { label: "Seminar lead", href: "/admin/leads/seminar" },
  lab: { label: "Concept Lab unlock", href: "/admin/leads/lab" },
  enroll: { label: "Unfinished payment", href: "/admin/leads/enrollments" },
};

export interface Dashboard {
  range: Range;
  days: string[]; // YYYY-MM-DD, oldest first
  leads: {
    total: number;
    previous: number;
    byForm: Named[];
    byButton: Named[];
    byBranch: Named[];
    perDay: number[];
    toCall: Lead[];
    toCallCount: number;
  };
  payments: { paid: number; paidAmount: number; started: number; unfinished: number };
  labLeads: Record<string, number>;
  ga:
    | { status: "off" }
    | { status: "error"; message: string }
    | {
        status: "ok";
        visitors: number;
        visitorsPrev: number;
        sessions: number;
        views: number;
        engagedRate: number;
        avgEngagement: number; // seconds per visitor
        /** null on days before tracking started: no data, not zero visitors. */
        perDay: (number | null)[];
        channels: Named[];
        devices: Named[];
        cities: Named[];
        pages: Named[];
        formUsers: number;
        leadUsers: number;
        events: Record<string, number>;
        leadChannels: Named[];
        labs: { slug: string; title: string; views: number; visitors: number; tours: number; pyqs: number }[];
        labHubViews: number;
        /** New vs returning visitors (same browser/device seen before). */
        audience: { newUsers: number; returning: number; returningPrev: number; returningLeads: number; newLeads: number };
        live: { users: number; pages: Named[] };
        courses: { path: string; title: string; views: number; enrollClicks: number }[];
      };
}

const IST_OFFSET = 5.5 * 60 * 60 * 1000;

/** YYYY-MM-DD in India time. */
function istDay(d: Date | string): string {
  return new Date(new Date(d).getTime() + IST_OFFSET).toISOString().slice(0, 10);
}

function dayList(range: Range): string[] {
  const out: string[] = [];
  const now = Date.now();
  for (let i = range - 1; i >= 0; i--) out.push(istDay(new Date(now - i * 86_400_000)));
  return out;
}

function tally(values: string[], top = 8): Named[] {
  const m = new Map<string, number>();
  for (const v of values) {
    const k = v.trim() || "Not given";
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  const sorted = [...m.entries()].sort((a, b) => b[1] - a[1]);
  const head = sorted.slice(0, top).map(([label, value]) => ({ label, value }));
  const rest = sorted.slice(top).reduce((s, [, v]) => s + v, 0);
  return rest > 0 ? [...head, { label: "Other", value: rest }] : head;
}

/**
 * "Batches modal - Mechanical Engineering (ME) Offline" -> "Batches modal".
 * Buttons record where they were clicked plus a detail; the dashboard groups by
 * the place, which is what tells you which part of the site works.
 */
function buttonGroup(source: string): string {
  return source.split(/\s[-–—]\s|:/)[0].trim();
}

type Row = Record<string, unknown>;

async function rowsSince(table: string, columns: string, sinceIso: string): Promise<Row[]> {
  const supabase = getServiceClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from(table)
    .select(columns)
    .gte("created_at", sinceIso)
    .order("created_at", { ascending: false })
    .limit(5000);
  if (error) {
    console.error(`[dashboard] ${table}:`, error.message);
    return [];
  }
  return (data ?? []) as unknown as Row[];
}

async function uncontacted(table: string, columns: string): Promise<{ rows: Row[]; count: number }> {
  const supabase = getServiceClient();
  if (!supabase) return { rows: [], count: 0 };
  let q = supabase
    .from(table)
    .select(columns, { count: "exact" })
    .eq("contacted", false)
    .order("created_at", { ascending: false })
    .limit(8);
  if (table === "enrollments") q = q.in("status", ["initiated", "failed", "abandoned"]);
  const { data, count, error } = await q;
  if (error) return { rows: [], count: 0 };
  return { rows: (data ?? []) as unknown as Row[], count: count ?? 0 };
}

const LEAD_EVENTS = [
  GA_EVENTS.leadEnquiry,
  GA_EVENTS.leadDemo,
  GA_EVENTS.leadSeminar,
  GA_EVENTS.leadLab,
  GA_EVENTS.enrollSubmit,
];
const FORM_EVENTS = [
  GA_EVENTS.openEnquiry,
  GA_EVENTS.openDemo,
  GA_EVENTS.openSeminar,
  GA_EVENTS.openEnroll,
  ...LEAD_EVENTS,
];

export async function getDashboard(range: Range): Promise<Dashboard> {
  const days = dayList(range);
  const since = new Date(`${days[0]}T00:00:00+05:30`);
  const prevSince = new Date(since.getTime() - range * 86_400_000);
  const s = since.toISOString();
  const ps = prevSince.toISOString();

  const leadCols = "id, full_name, phone, branch, source, contacted, created_at";
  const [enq, demo, sem, lab, enr, prevCounts, toCallParts] = await Promise.all([
    rowsSince("general_enquiries", leadCols, s),
    rowsSince("demo_registrations", leadCols, s),
    rowsSince("seminar_leads", "id, full_name, mobile, branch, university, contacted, created_at", s),
    rowsSince("lab_leads", "id, full_name, phone, branch, lab, unlocked, contacted, created_at", s),
    rowsSince("enrollments", "id, full_name, phone, batch_label, status, total_amount, contacted, created_at", s),
    Promise.all(
      ["general_enquiries", "demo_registrations", "seminar_leads", "lab_leads"].map(async (t) => {
        const supabase = getServiceClient();
        if (!supabase) return 0;
        const { count } = await supabase
          .from(t)
          .select("*", { count: "exact", head: true })
          .gte("created_at", ps)
          .lt("created_at", s);
        return count ?? 0;
      }),
    ),
    Promise.all([
      uncontacted("general_enquiries", "id, full_name, phone, source, branch, contacted, created_at"),
      uncontacted("demo_registrations", "id, full_name, phone, source, branch, contacted, created_at"),
      uncontacted("seminar_leads", "id, full_name, mobile, university, branch, contacted, created_at"),
      uncontacted("lab_leads", "id, full_name, phone, lab, branch, contacted, created_at"),
      uncontacted("enrollments", "id, full_name, phone, batch_label, status, contacted, created_at"),
    ]),
  ]);

  const labTitle = (slug: string) => LABS.find((l) => l.slug === slug)?.title ?? slug;
  const str = (v: unknown) => (v == null ? "" : String(v));

  const forms: [FormKey, Row[]][] = [
    ["enquiry", enq],
    ["demo", demo],
    ["seminar", sem],
    ["lab", lab],
  ];
  const allLeads = forms.flatMap(([, rows]) => rows);
  const perDayMap = new Map(days.map((d) => [d, 0]));
  for (const r of allLeads) {
    const d = istDay(str(r.created_at));
    if (perDayMap.has(d)) perDayMap.set(d, perDayMap.get(d)! + 1);
  }

  const toCallKeys: FormKey[] = ["enquiry", "demo", "seminar", "lab", "enroll"];
  const toCall: Lead[] = toCallParts
    .flatMap((part, i) =>
      part.rows.map((r) => {
        const form = toCallKeys[i];
        const detail =
          form === "lab"
            ? labTitle(str(r.lab))
            : form === "seminar"
              ? str(r.university)
              : form === "enroll"
                ? str(r.batch_label)
                : [str(r.branch), str(r.source)].filter(Boolean).join(" · ");
        return {
          id: str(r.id),
          name: str(r.full_name),
          phone: str(r.phone ?? r.mobile),
          form,
          detail,
          created_at: str(r.created_at),
          contacted: false,
        };
      }),
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 8);

  const paidRows = enr.filter((r) => r.status === "paid");
  const labLeads: Record<string, number> = {};
  for (const r of lab) labLeads[str(r.lab)] = (labLeads[str(r.lab)] ?? 0) + 1;

  const dash: Dashboard = {
    range,
    days,
    leads: {
      total: allLeads.length,
      previous: prevCounts.reduce((a, b) => a + b, 0),
      byForm: forms
        .map(([k, rows]) => ({ label: FORM_META[k].label, value: rows.length }))
        .filter((x) => x.value > 0)
        .sort((a, b) => b.value - a.value),
      byButton: tally([...enq, ...demo].map((r) => buttonGroup(str(r.source)))),
      byBranch: tally(allLeads.map((r) => str(r.branch))),
      perDay: days.map((d) => perDayMap.get(d) ?? 0),
      toCall,
      toCallCount: toCallParts.reduce((a, p) => a + p.count, 0),
    },
    payments: {
      paid: paidRows.length,
      paidAmount: paidRows.reduce((a, r) => a + (Number(r.total_amount) || 0), 0),
      started: enr.length,
      unfinished: enr.filter((r) => r.status !== "paid").length,
    },
    labLeads,
    ga: { status: "off" },
  };

  if (!gaConfigured()) return dash;

  try {
    const [
      totals,
      daily,
      channels,
      devices,
      cities,
      pages,
      formUsers,
      leadUsers,
      events,
      leadChannels,
      labPages,
      labEvents,
      coursePages,
      courseEnroll,
      nvr,
      nvrLeads,
    ] = await runReports(range, [
      { metrics: ["activeUsers", "sessions", "screenPageViews", "engagementRate", "userEngagementDuration"] },
      { dimensions: ["date"], metrics: ["activeUsers"], orderBy: { dimension: "date" }, limit: 120 },
      { dimensions: ["sessionDefaultChannelGroup"], metrics: ["activeUsers"], orderBy: { metric: "activeUsers" }, limit: 10 },
      { dimensions: ["deviceCategory"], metrics: ["activeUsers"], orderBy: { metric: "activeUsers" } },
      { dimensions: ["city"], metrics: ["activeUsers"], orderBy: { metric: "activeUsers" }, limit: 9 },
      { dimensions: ["pagePath", "pageTitle"], metrics: ["screenPageViews", "activeUsers"], orderBy: { metric: "screenPageViews" }, limit: 12 },
      { metrics: ["activeUsers"], events: FORM_EVENTS },
      { metrics: ["activeUsers"], events: LEAD_EVENTS },
      { dimensions: ["eventName"], metrics: ["eventCount"], events: Object.values(GA_EVENTS) },
      { dimensions: ["sessionDefaultChannelGroup"], metrics: ["eventCount"], events: LEAD_EVENTS, orderBy: { metric: "eventCount" } },
      { dimensions: ["pagePath"], metrics: ["screenPageViews", "activeUsers"], pathPrefix: "/lab", limit: 60 },
      { dimensions: ["pagePath", "eventName"], metrics: ["eventCount"], events: [GA_EVENTS.labTourDone, GA_EVENTS.labPyqAttempt], pathPrefix: "/lab/", limit: 200 },
      { dimensions: ["pagePath", "pageTitle"], metrics: ["screenPageViews"], pathPrefix: "/courses", orderBy: { metric: "screenPageViews" }, limit: 30 },
      { dimensions: ["pagePath"], metrics: ["eventCount"], events: [GA_EVENTS.openEnroll], pathPrefix: "/courses", limit: 60 },
      { dimensions: ["newVsReturning"], metrics: ["activeUsers"] },
      { dimensions: ["newVsReturning"], metrics: ["activeUsers"], events: LEAD_EVENTS },
    ]);
    const [[prevTotals, prevNvr], live] = await Promise.all([
      runReports(range, [{ metrics: ["activeUsers"] }, { dimensions: ["newVsReturning"], metrics: ["activeUsers"] }], range),
      runRealtime().catch(() => ({ users: 0, pages: [] as ReportRow[] })),
    ]);

    const t = totals[0]?.m ?? [0, 0, 0, 0, 0];
    const dailyMap = new Map(daily.map((r) => [`${r.d[0].slice(0, 4)}-${r.d[0].slice(4, 6)}-${r.d[0].slice(6, 8)}`, r.m[0]]));
    const named = (rows: ReportRow[], fix?: (s: string) => string): Named[] =>
      rows.map((r) => ({ label: fix ? fix(r.d[0]) : r.d[0], value: r.m[0] })).filter((x) => x.value > 0);

    // Lab pages: strip query strings and trailing slashes so one lab is one row.
    const cleanPath = (p: string) => p.split("?")[0].replace(/\/+$/, "") || "/";
    const labMap = new Map<string, { views: number; visitors: number; tours: number; pyqs: number }>();
    let labHubViews = 0;
    for (const r of labPages) {
      const p = cleanPath(r.d[0]);
      if (p === "/lab") {
        labHubViews += r.m[0];
        continue;
      }
      const slug = p.replace(/^\/lab\//, "");
      if (!LABS.some((l) => l.slug === slug)) continue;
      const e = labMap.get(slug) ?? { views: 0, visitors: 0, tours: 0, pyqs: 0 };
      e.views += r.m[0];
      e.visitors += r.m[1];
      labMap.set(slug, e);
    }
    for (const r of labEvents) {
      const slug = cleanPath(r.d[0]).replace(/^\/lab\//, "");
      const e = labMap.get(slug);
      if (!e) continue;
      if (r.d[1] === GA_EVENTS.labTourDone) e.tours += r.m[0];
      else e.pyqs += r.m[0];
    }
    for (const slug of Object.keys(labLeads)) {
      if (!labMap.has(slug) && LABS.some((l) => l.slug === slug)) {
        labMap.set(slug, { views: 0, visitors: 0, tours: 0, pyqs: 0 });
      }
    }

    const enrollByPath = new Map<string, number>();
    for (const r of courseEnroll) {
      const p = cleanPath(r.d[0]);
      enrollByPath.set(p, (enrollByPath.get(p) ?? 0) + r.m[0]);
    }
    const courseMap = new Map<string, { title: string; views: number }>();
    for (const r of coursePages) {
      const p = cleanPath(r.d[0]);
      const e = courseMap.get(p) ?? { title: r.d[1].replace(/\s*\|\s*Acumen Gate Academy\s*$/i, ""), views: 0 };
      e.views += r.m[0];
      courseMap.set(p, e);
    }

    dash.ga = {
      status: "ok",
      visitors: t[0],
      visitorsPrev: prevTotals[0]?.m[0] ?? 0,
      sessions: t[1],
      views: t[2],
      engagedRate: t[3],
      avgEngagement: t[0] > 0 ? t[4] / t[0] : 0,
      perDay: days.map((d) => (d < GA_TRACKING_START ? null : (dailyMap.get(d) ?? 0))),
      channels: named(channels),
      devices: named(devices, (s) => (s === "mobile" ? "Phone" : s === "desktop" ? "Laptop / desktop" : s === "tablet" ? "Tablet" : s)),
      cities: named(cities, (c) => (!c || c === "(not set)" ? "Unknown" : c)).slice(0, 8),
      pages: pages.map((r) => ({
        label: r.d[1].replace(/\s*\|\s*Acumen Gate Academy\s*$/i, "") || r.d[0],
        sub: r.d[0],
        value: r.m[0],
      })),
      formUsers: formUsers[0]?.m[0] ?? 0,
      leadUsers: leadUsers[0]?.m[0] ?? 0,
      events: Object.fromEntries(events.map((r) => [r.d[0], r.m[0]])),
      leadChannels: named(leadChannels),
      labs: [...labMap.entries()]
        .map(([slug, v]) => ({ slug, title: labTitle(slug), ...v }))
        .sort((a, b) => b.views - a.views),
      labHubViews,
      audience: {
        newUsers: pickNvr(nvr, "new"),
        returning: pickNvr(nvr, "returning"),
        returningPrev: pickNvr(prevNvr, "returning"),
        newLeads: pickNvr(nvrLeads, "new"),
        returningLeads: pickNvr(nvrLeads, "returning"),
      },
      live: {
        users: live.users,
        pages: live.pages.map((r) => ({
          label: r.d[0].replace(/\s*\|\s*Acumen Gate Academy\s*$/i, ""),
          value: r.m[0],
        })),
      },
      courses: [...courseMap.entries()]
        .map(([path, v]) => ({ path, title: v.title, views: v.views, enrollClicks: enrollByPath.get(path) ?? 0 }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 10),
    };
  } catch (err) {
    dash.ga = { status: "error", message: err instanceof Error ? err.message : String(err) };
  }
  return dash;
}

/** Users for "new" or "returning" from a newVsReturning report. */
function pickNvr(rows: ReportRow[], key: "new" | "returning"): number {
  return rows.filter((r) => r.d[0] === key).reduce((a, r) => a + r.m[0], 0);
}
