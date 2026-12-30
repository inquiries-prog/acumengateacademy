import type { NewsPost } from "./types";

/**
 * Job notices on the News page: which posts are jobs, whether they are still
 * open, and whether a given student can apply.
 *
 * A job is a "PSU & Jobs" post with an organisation filled in. Everything else
 * in that category (e.g. "How PSUs use GATE scores") is an ordinary article.
 */

export const JOB_BRANCHES = [
  { value: "ME", label: "Mechanical" },
  { value: "CE", label: "Civil" },
  { value: "CSE", label: "Computer Science" },
  { value: "EE", label: "Electrical" },
  { value: "EC", label: "Electronics" },
  { value: "CH", label: "Chemical" },
];

export type JobFields = Pick<
  NewsPost,
  "job_org" | "job_posts" | "job_last_date" | "job_branches" | "job_level" | "job_gate" | "job_experience"
>;

const NONE: JobFields = {
  job_org: "",
  job_posts: "",
  job_last_date: null,
  job_branches: "",
  job_level: "",
  job_gate: "",
  job_experience: "",
};

const fact = (
  job_org: string,
  job_posts: string,
  job_last_date: string | null,
  job_branches: string,
  job_level: JobFields["job_level"],
  job_gate: JobFields["job_gate"],
  job_experience = "",
): JobFields => ({ job_org, job_posts, job_last_date, job_branches, job_level, job_gate, job_experience });

/**
 * Facts for the notices posted before these fields existed, taken from each
 * post's own text. Used only until migration 0015 adds the columns (it fills
 * in the same values); after that the admin panel is the source.
 */
const STARTING_FACTS: Record<string, JobFields> = {
  "bel-recruitment-2026-25-trainee-engineer-i-vacancies-under-hlsscb-sbu": fact("BEL", "25", "2027-01-06", "CSE,EE,EC", "degree", "no"),
  "nlc-india-recruitment-2026-junior-engineer-trainee-electrical-notification-eligi": fact("NLC India", "74", null, "EE", "diploma", "no"),
  "madras-fertilizers-limited-mfl-recruitment-2026-32-supervisory-cadre-vacancies-a": fact("Madras Fertilizers", "32", "2027-01-12", "", "degree", "", "2+ years"),
  "ucil-recruitment-2026-146-internship-openings-under-the-pm-internship-scheme": fact("UCIL internship", "146", "2027-01-07", "ME,CE,EE,CH", "diploma", ""),
  "rcf-ltd-recruitment-2026-50-operator-chemical-trainee-vacancies-including-backlo": fact("RCF", "50", "2027-01-06", "CH", "diploma", "no"),
  "barc-oces-dgfs-2027-recruitment-scientific-officer": fact("BARC", "", "2027-01-12", "ME,CE,CSE,EE,EC,CH", "degree", "helps"),
  "cspgcl-apprenticeship-202627-66-graduate-diploma-vacancies-announced-apply-befor": fact("CSPGCL apprenticeship", "66", "2026-12-01", "", "both", "no"),
  "cpcl-executive-recruitment-2026-apply-online-for-41-engineer-officer-posts-no-ga": fact("CPCL", "41", "2026-12-03", "ME,CE,CSE,EE,EC,CH", "degree", "no", "2+ years"),
  "nhpc-recruitment-2026-through-gate-2026-apply-online-for-trainee-engineer-office": fact("NHPC", "45", "2026-12-26", "CSE,EC", "degree", "yes"),
};

/** A post's job fields, whatever state the database is in. */
export function jobFieldsOf(post: Partial<NewsPost> & { slug: string }): JobFields {
  if (post.job_org === undefined) return STARTING_FACTS[post.slug] ?? NONE;
  return Object.fromEntries(
    Object.entries(NONE).map(([key, blank]) => [key, post[key as keyof JobFields] ?? blank]),
  ) as unknown as JobFields;
}

export const JOB_LEVELS = { "": "", degree: "Degree", diploma: "Diploma", both: "Degree or diploma" };
export const JOB_GATE = { "": "", yes: "GATE score needed", helps: "GATE score helps", no: "no GATE needed" };

export const isJob = (post: Pick<NewsPost, "category" | "job_org">) => post.category === "psu" && Boolean(post.job_org);

/** Today's date in India, as YYYY-MM-DD. */
export const todayInIndia = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** A notice with no last date drops off the open list after this many days. */
const UNDATED_DAYS = 45;

export interface JobStatus {
  open: boolean;
  /** Last week to apply. */
  soon: boolean;
  label: string;
}

export function jobStatus(post: Pick<NewsPost, "job_last_date" | "published_at">, today: string): JobStatus {
  if (!post.job_last_date) {
    return { open: daysBetween(post.published_at, today) <= UNDATED_DAYS, soon: false, label: "Check notice" };
  }
  const days = daysBetween(today, post.job_last_date);
  if (days < 0) return { open: false, soon: false, label: "Closed" };
  if (days === 0) return { open: true, soon: true, label: "Last day" };
  if (days <= 7) return { open: true, soon: true, label: days === 1 ? "1 day left" : `${days} days left` };
  return { open: true, soon: false, label: "Open" };
}

export interface Student {
  branch: string;
  level: "" | "degree" | "diploma";
}

/** Whether a job fits. Anything the notice doesn't say never rules a student out. */
export function fits(post: JobFields, s: Student): boolean {
  if (s.branch && post.job_branches && !post.job_branches.split(",").includes(s.branch)) return false;
  if (s.level && post.job_level && post.job_level !== "both" && post.job_level !== s.level) return false;
  return true;
}
