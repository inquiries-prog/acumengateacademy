"use client";

import Link from "next/link";
import { useState } from "react";
import { hand } from "@/components/home/PhotoMarker";
import { daysBetween, fits, JOB_BRANCHES, JOB_GATE, JOB_LEVELS, jobStatus, type Student } from "@/lib/jobs";
import type { NewsItem } from "./NewsBoard";

/**
 * Open jobs, soonest last date first. Each row is itself the countdown: its
 * red fill shortens as the last date gets closer. Two quick questions narrow
 * the list to what a student can apply for; jobs past their last date move to
 * the closed list by themselves.
 */
export default function JobsBoard({
  jobs,
  today,
  branch,
  onBranch,
}: {
  jobs: NewsItem[];
  today: string;
  /** Held by the page, because the sketches at the top set it too. */
  branch: string;
  onBranch: (branch: string) => void;
}) {
  const [level, setLevel] = useState<Student["level"]>("");
  const student: Student = { branch, level };
  const asked = Boolean(branch || level);

  const open = jobs
    .filter((j) => jobStatus(j, today).open)
    // Soonest last date first; notices without one go last.
    .sort((a, b) => (a.job_last_date ?? "9999").localeCompare(b.job_last_date ?? "9999"));
  const matching = open.filter((j) => fits(j, student));
  const closed = jobs
    .filter((j) => !jobStatus(j, today).open)
    .sort((a, b) => (b.job_last_date ?? "").localeCompare(a.job_last_date ?? ""));

  return (
    <div className="mt-6">
      <div className="mb-6 flex flex-wrap items-center gap-x-7 gap-y-3">
        <Choice
          label="My branch"
          options={JOB_BRANCHES.map((b): [string, string, string] => [b.value, b.value, b.label])}
          value={branch}
          // Tapping the chosen answer again clears it.
          onPick={(v) => onBranch(v === branch ? "" : v)}
        />
        <Choice label="I have a" options={[["degree", "Degree"], ["diploma", "Diploma"]]} value={level} onPick={(v) => setLevel(v === level ? "" : v)} />
      </div>
      <div className="mb-3 flex min-h-6 items-center gap-4 text-[15px]">
        <p role="status" className="text-white/80">
          <strong className="text-white">{matching.length}</strong>{" "}
          {asked ? `of ${open.length} open jobs fit you` : `open ${matching.length === 1 ? "job" : "jobs"}, soonest last date first`}
        </p>
        {asked && (
          <button type="button" onClick={() => {
              setLevel("");
              onBranch("");
            }} className="font-semibold text-white underline underline-offset-4">
            Clear
          </button>
        )}
      </div>

      {matching.length > 0 ? (
        <ul className="grid gap-2.5">
          {matching.map((job) => (
            <Bar key={job.id} job={job} today={today} />
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-white/[0.08] px-6 py-6 text-[15px] text-white/85">
          {open.length > 0
            ? "Nothing open fits those answers today. Clear one to see more."
            : "No open jobs right now. New notices appear here as soon as we post them."}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-6">
        <p className="py-2 text-[13px] text-white/70">Age, marks and reservation rules also apply, so read the official notice.</p>
        {closed.length > 0 && (
          <details className="text-sm">
            <summary className="flex min-h-9 cursor-pointer items-center font-semibold text-white underline underline-offset-4 [&::-webkit-details-marker]:hidden">
              {closed.length} closed {closed.length === 1 ? "job" : "jobs"}
            </summary>
            <ul className="pb-2">
              {closed.map((job) => (
                <li key={job.id}>
                  <Link href={`/news/${job.slug}`} className="flex min-h-9 items-center justify-between gap-6 text-white/75 hover:text-white">
                    <span className="font-semibold">{job.job_org}</span>
                    <span>{job.job_last_date ? `closed ${shortDate(job.job_last_date)}` : "older notice"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}

/** A bar is full at this many days or more. */
const FULL_BAR = 21;

export function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

const branchNames = (job: NewsItem) => {
  const codes = job.job_branches.split(",");
  return codes.length === JOB_BRANCHES.length ? "All branches" : codes.join(", ");
};

/** e.g. "Diploma · no GATE score needed · 2+ years experience" */
function whoCanApply(job: NewsItem) {
  return [
    JOB_LEVELS[job.job_level],
    JOB_GATE[job.job_gate],
    job.job_experience && `${job.job_experience} experience`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function Bar({ job, today }: { job: NewsItem; today: string }) {
  const { soon } = jobStatus(job, today);
  const days = job.job_last_date ? daysBetween(today, job.job_last_date) : null;
  return (
    <li>
      <Link
        href={`/news/${job.slug}`}
        className="group relative isolate grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 overflow-hidden rounded-2xl bg-white/[0.09] px-5 py-3.5 text-white transition-colors hover:bg-white/[0.16] md:min-h-[4.25rem] md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_9.5rem] md:px-6 md:py-2.5"
      >
        {days !== null && (
          <span
            aria-hidden="true"
            className={`absolute inset-y-0 left-0 -z-10 origin-left animate-step-progress rounded-2xl [animation-duration:900ms] [animation-timing-function:cubic-bezier(0.16,1,0.3,1)] ${soon ? "bg-red" : "bg-red-dark"}`}
            style={{ width: `${Math.max(3, Math.min(100, (days / FULL_BAR) * 100))}%` }}
          />
        )}
        <span className="leading-tight">
          <span className="font-display text-lg font-bold sm:text-xl">{job.job_org}</span>
          {job.job_posts && <span className="whitespace-nowrap text-sm text-white/90"> {job.job_posts} posts</span>}
          {soon && <span className={`${hand.className} ml-3 inline-block -rotate-3 text-2xl leading-none max-sm:hidden`}>hurry!</span>}
        </span>
        <span className="text-[15px] font-semibold max-md:hidden">{job.job_branches ? branchNames(job) : "Branches not stated"}</span>
        <span className="text-sm leading-snug text-white/90 max-md:order-last max-md:col-span-2 md:text-[15px]">
          <span className="md:hidden">{job.job_branches ? branchNames(job) : "Branches not stated"} · </span>
          {whoCanApply(job)}
        </span>
        <span className="text-right leading-tight">
          <span className="block font-display text-lg font-extrabold tabular-nums sm:text-xl">
            {days === null ? "Check notice" : days === 0 ? "Last day" : `${days} ${days === 1 ? "day" : "days"} left`}
          </span>
          {job.job_last_date && <span className="text-[13px] text-white/90">by {shortDate(job.job_last_date)}</span>}
        </span>
      </Link>
    </li>
  );
}

function Choice<T extends string>({ label, options, value, onPick }: { label: string; options: [key: T, text: string, name?: string][]; value: string; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1 sm:gap-1.5">
      <span className={`${hand.className} mr-1.5 text-2xl leading-none text-white max-sm:w-full`}>{label}</span>
      {options.map(([key, text, name]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          aria-label={name}
          title={name}
          onClick={() => onPick(key)}
          className={`min-h-11 min-w-11 rounded-full px-3 text-sm font-bold transition-colors sm:px-4 ${
            value === key ? "bg-red text-white" : "bg-white text-charcoal hover:bg-white/85"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
