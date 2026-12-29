import { createSign } from "node:crypto";

/**
 * Google Analytics 4 Data API, read from the admin dashboard.
 *
 * No SDK; two ways to sign in, whichever env is set:
 *
 *  1. A Google account's refresh token (used in production). The account that
 *     owns the GA property signs in once with scripts/ga-connect.mjs, which
 *     prints the token. Needed because GA refused to add a service account as
 *     a user on this Workspace-owned property.
 *       GA_OAUTH_CLIENT_ID, GA_OAUTH_CLIENT_SECRET, GA_REFRESH_TOKEN
 *
 *  2. A service account added as a "Viewer" on the property.
 *       GA_CLIENT_EMAIL, GA_PRIVATE_KEY (the "\n" escapes from the JSON are fine)
 *
 * Both need GA_PROPERTY_ID (numeric, e.g. 568564961).
 *
 * Results are cached in memory for 10 minutes: GA's own numbers lag by a few
 * minutes anyway, and the quota is per property per hour.
 */

function useRefreshToken(): boolean {
  return Boolean(
    process.env.GA_OAUTH_CLIENT_ID && process.env.GA_OAUTH_CLIENT_SECRET && process.env.GA_REFRESH_TOKEN,
  );
}

export function gaConfigured(): boolean {
  return Boolean(
    process.env.GA_PROPERTY_ID &&
      (useRefreshToken() || (process.env.GA_CLIENT_EMAIL && process.env.GA_PRIVATE_KEY)),
  );
}

let token: { value: string; expires: number } | null = null;

async function accessToken(): Promise<string> {
  if (token && token.expires > Date.now() + 60_000) return token.value;
  if (useRefreshToken()) {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: process.env.GA_OAUTH_CLIENT_ID!,
        client_secret: process.env.GA_OAUTH_CLIENT_SECRET!,
        refresh_token: process.env.GA_REFRESH_TOKEN!,
      }),
      cache: "no-store",
    });
    return saveToken(res);
  }
  const email = process.env.GA_CLIENT_EMAIL!;
  const key = process.env.GA_PRIVATE_KEY!.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: email,
    scope: "https://www.googleapis.com/auth/analytics.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
    cache: "no-store",
  });
  return saveToken(res);
}

async function saveToken(res: Response): Promise<string> {
  const body = (await res.json()) as { access_token?: string; expires_in?: number; error_description?: string };
  if (!res.ok || !body.access_token) throw new Error(body.error_description || `Google sign-in failed (${res.status})`);
  token = { value: body.access_token, expires: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return token.value;
}

export interface ReportRequest {
  dimensions?: string[];
  metrics: string[];
  /** Restrict to these event names (adds an eventName filter). */
  events?: string[];
  /** Only rows whose pagePath starts with this. */
  pathPrefix?: string;
  orderBy?: { metric?: string; dimension?: string; desc?: boolean };
  limit?: number;
}

export interface ReportRow {
  d: string[];
  m: number[];
}

/** Runs up to five reports for one date range in a single API call. */
async function batchReports(days: number, offsetDays: number, reqs: ReportRequest[]): Promise<ReportRow[][]> {
  const range = {
    startDate: `${days + offsetDays - 1}daysAgo`,
    endDate: offsetDays === 0 ? "today" : `${offsetDays}daysAgo`,
  };
  const requests = reqs.map((r) => {
    const filters: object[] = [];
    if (r.events) {
      filters.push({ filter: { fieldName: "eventName", inListFilter: { values: r.events } } });
    }
    if (r.pathPrefix) {
      filters.push({
        filter: { fieldName: "pagePath", stringFilter: { matchType: "BEGINS_WITH", value: r.pathPrefix } },
      });
    }
    return {
      dateRanges: [range],
      dimensions: (r.dimensions ?? []).map((name) => ({ name })),
      metrics: r.metrics.map((name) => ({ name })),
      ...(filters.length === 1
        ? { dimensionFilter: filters[0] }
        : filters.length > 1
          ? { dimensionFilter: { andGroup: { expressions: filters } } }
          : {}),
      ...(r.orderBy
        ? {
            orderBys: [
              r.orderBy.metric
                ? { metric: { metricName: r.orderBy.metric }, desc: r.orderBy.desc ?? true }
                : { dimension: { dimensionName: r.orderBy.dimension }, desc: r.orderBy.desc ?? false },
            ],
          }
        : {}),
      limit: r.limit ?? 100,
    };
  });

  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${process.env.GA_PROPERTY_ID}:batchRunReports`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ requests }),
      cache: "no-store",
    },
  );
  const body = (await res.json()) as {
    reports?: { rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[] }[];
    error?: { message?: string };
  };
  if (!res.ok || !body.reports) throw new Error(body.error?.message || `Google Analytics error (${res.status})`);
  return body.reports.map((rep) =>
    (rep.rows ?? []).map((row) => ({
      d: (row.dimensionValues ?? []).map((v) => v.value),
      m: (row.metricValues ?? []).map((v) => Number(v.value) || 0),
    })),
  );
}

/** Retries once or twice when GA says its quota is momentarily exhausted. */
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (attempt >= 2 || !/quota|concurrent|rate/i.test(msg)) throw e;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
}

const cache = new Map<string, { at: number; value: Promise<ReportRow[][]> }>();

/**
 * Runs any number of reports for the last `days` days (or the period before
 * that, with `offsetDays`), five per API call.
 */
export function runReports(days: number, reqs: ReportRequest[], offsetDays = 0): Promise<ReportRow[][]> {
  const key = JSON.stringify([days, offsetDays, reqs]);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.value;

  const chunks: ReportRequest[][] = [];
  for (let i = 0; i < reqs.length; i += 5) chunks.push(reqs.slice(i, i + 5));
  // One batch at a time: GA allows only ~10 concurrent requests per property,
  // and parallel batches of five used to trip "Exhausted concurrent requests".
  const value = (async () => {
    const out: ReportRow[][] = [];
    for (const c of chunks) out.push(...(await withRetry(() => batchReports(days, offsetDays, c))));
    return out;
  })();
  cache.set(key, { at: Date.now(), value });
  value.catch(() => cache.delete(key));
  return value;
}

const rtCache: { at: number; value: Promise<{ users: number; pages: ReportRow[] }> } = { at: 0, value: Promise.resolve({ users: 0, pages: [] }) };

/**
 * Visitors in the last 30 minutes and the pages they're on. Realtime data
 * isn't subject to GA's processing delay, so this works from the first hour.
 * Cached for one minute.
 */
export function runRealtime(): Promise<{ users: number; pages: ReportRow[] }> {
  if (Date.now() - rtCache.at < 60_000) return rtCache.value;
  const call = async (body: object) => {
    const res = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${process.env.GA_PROPERTY_ID}:runRealtimeReport`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      },
    );
    const json = (await res.json()) as {
      rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[];
      error?: { message?: string };
    };
    if (!res.ok) throw new Error(json.error?.message || `Google Analytics error (${res.status})`);
    return (json.rows ?? []).map((row) => ({
      d: (row.dimensionValues ?? []).map((v) => v.value),
      m: (row.metricValues ?? []).map((v) => Number(v.value) || 0),
    }));
  };
  const value = Promise.all([
    call({ metrics: [{ name: "activeUsers" }] }),
    call({
      dimensions: [{ name: "unifiedScreenName" }],
      metrics: [{ name: "activeUsers" }],
      orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
      limit: 6,
    }),
  ]).then(([total, pages]) => ({ users: total[0]?.m[0] ?? 0, pages }));
  rtCache.at = Date.now();
  rtCache.value = value;
  value.catch(() => (rtCache.at = 0));
  return value;
}
