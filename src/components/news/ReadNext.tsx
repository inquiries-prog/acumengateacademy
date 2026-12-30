"use client";

import { isJob, jobStatus } from "@/lib/jobs";
import type { NewsItem } from "./NewsBoard";
import { Paper, Picture, TILT, Underlined, useToday } from "./pieces";
import { labelOf } from "./shared";

/** Three more to read: other open jobs after a job, similar stories after a story. */
export default function ReadNext({ posts, photos, jobs, today: builtOn }: { posts: NewsItem[]; photos: Record<string, string | undefined>; jobs: boolean; today: string }) {
  const today = useToday(builtOn);
  const shown = posts.filter((p) => !isJob(p) || jobStatus(p, today).open).slice(0, 3);
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="read-next" className="overflow-x-clip bg-white py-16">
      <div className="container-site">
        <h2 id="read-next" className="text-[1.75rem] text-charcoal sm:text-4xl">
          <Underlined>{jobs ? "More open jobs" : "Read next"}</Underlined>
        </h2>
        <ul className="mt-11 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p, i) => (
            <li key={p.id} className="flex">
              {p.category === "gate" || p.category === "psu" ? (
                <Paper post={p} today={today} n={i} label={isJob(p) ? jobStatus(p, today).label : labelOf(p)} />
              ) : (
                <Picture post={p} today={today} tilt={TILT[i % 3]} photo={photos[p.slug]} label={labelOf(p)} taped />
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
