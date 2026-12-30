"use client";

import { daysBetween, JOB_BRANCHES, JOB_GATE, JOB_LEVELS, jobStatus } from "@/lib/jobs";
import { shortDate } from "./JobsBoard";
import type { NewsItem } from "./NewsBoard";
import { Pin, useToday } from "./pieces";
import { SQUARED } from "./shared";

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** A job's key facts on a sheet pinned to the top of its article. */
export default function JobNotice({ job, today: builtOn }: { job: NewsItem; today: string }) {
  const today = useToday(builtOn);
  const { open, soon } = jobStatus(job, today);
  const days = job.job_last_date ? daysBetween(today, job.job_last_date) : null;
  const codes = job.job_branches.split(",");
  const branches =
    codes.length === JOB_BRANCHES.length ? "All branches" : JOB_BRANCHES.filter((b) => codes.includes(b.value)).map((b) => b.label).join(", ");
  const facts = [
    ["Posts", job.job_posts],
    ["Branches", branches || "Check the official notice"],
    ["Qualification", JOB_LEVELS[job.job_level]],
    ["GATE", capital(JOB_GATE[job.job_gate])],
    ["Experience", job.job_experience],
  ].filter(([, value]) => value);

  return (
    <aside aria-label="Job at a glance" className={`relative rotate-[1.2deg] bg-white px-6 pb-6 pt-8 text-charcoal shadow-lifted sm:px-8 ${SQUARED}`}>
      <Pin />
      <p className="font-display text-3xl font-extrabold leading-tight tracking-tight">{job.job_org}</p>
      <dl className="mt-4">
        {facts.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[7.5rem_1fr] gap-3 border-t border-charcoal/10 py-2.5 text-[15px] leading-snug">
            <dt className="text-body">{label}</dt>
            <dd className="font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className={`mt-3 flex flex-wrap items-baseline justify-between gap-x-4 rounded-xl px-4 py-3 text-white ${!open ? "bg-charcoal" : soon ? "bg-red" : "bg-red-dark"}`}>
        <span className="font-display text-xl font-extrabold">
          {!open ? "Closed" : days === null ? "Check the last date" : days === 0 ? "Last day to apply" : `${days} ${days === 1 ? "day" : "days"} left`}
        </span>
        {job.job_last_date && <span className="text-[15px]">{open ? `apply by ${shortDate(job.job_last_date)}` : `on ${shortDate(job.job_last_date)}`}</span>}
      </p>
    </aside>
  );
}
