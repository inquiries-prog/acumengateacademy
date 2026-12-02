/**
 * Government-job courses: GPSC, SSC JE and RRB JE.
 *
 * In the database these are courses with category "gpsc" (the value predates
 * SSC JE and RRB JE; on screen the group is called "Government jobs"). Which
 * exam a course is - and so its badge, artwork and one-line description - is
 * worked out from its web address / short name, so the client can rename a
 * course in admin without breaking anything.
 *
 * Small and client-safe on purpose: the header menu imports it. The long
 * reference text for each exam page is in govt-exam-content.ts.
 */

export type GovtExamKey = "gpsc" | "ssc-je" | "rrb-je" | "other";

export interface GovtExamMeta {
  key: GovtExamKey;
  /** Badge text, e.g. "SSC JE". */
  code: string;
  /** Artwork code for BranchArt. */
  art: string;
  /** Who recruits, e.g. "Gujarat state". */
  scope: string;
  /** The posts, short, e.g. "AE · DyEE · GES". */
  posts: string;
}

export const GOVT_EXAMS: Record<Exclude<GovtExamKey, "other">, GovtExamMeta> = {
  gpsc: { key: "gpsc", code: "GPSC", art: "GPSC", scope: "Gujarat state", posts: "AE · DyEE · GES Class 1 & 2" },
  "ssc-je": { key: "ssc-je", code: "SSC JE", art: "SSC", scope: "Central government", posts: "CPWD · MES · BRO · CWC" },
  "rrb-je": { key: "rrb-je", code: "RRB JE", art: "RRB", scope: "Indian Railways", posts: "JE · DMS · CMA" },
};

export function isGovtCourse(c: { category: string }): boolean {
  return c.category !== "gate";
}

export function govtExamFor(c: { slug: string; short_title?: string; title?: string }): GovtExamMeta {
  const hay = `${c.slug} ${c.short_title ?? ""} ${c.title ?? ""}`.toLowerCase();
  if (/\brrb\b|rrb-|railway/.test(hay)) return GOVT_EXAMS["rrb-je"];
  if (/\bssc\b|ssc-/.test(hay)) return GOVT_EXAMS["ssc-je"];
  if (/gpsc/.test(hay)) return GOVT_EXAMS.gpsc;
  const code = (c.short_title || c.title || "Govt").slice(0, 10);
  return { key: "other", code, art: "GPSC", scope: "Government jobs", posts: "Engineering posts" };
}

/** Badge text for any course: the branch code for GATE, the exam for the rest. */
export function courseCode(c: { category: string; branch_code: string; slug: string; short_title?: string; title?: string }): string {
  return c.category === "gate" ? c.branch_code : govtExamFor(c).code;
}

/** Artwork code for any course. */
export function courseArt(c: { category: string; branch_code: string; slug: string; short_title?: string; title?: string }): string {
  return c.category === "gate" ? c.branch_code : govtExamFor(c).art;
}
