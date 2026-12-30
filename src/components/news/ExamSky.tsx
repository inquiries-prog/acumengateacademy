import { hand } from "@/components/home/PhotoMarker";
import { daysBetween } from "@/lib/jobs";
import type { KeyDate } from "@/lib/types";
import { shortDate } from "./JobsBoard";

/** Where each date sits on wide screens, zigzagging down, and the lines between their stars. */
const PLACE = ["lg:left-0 lg:top-0", "lg:left-[16.5rem] lg:top-12", "lg:left-6 lg:top-[9.5rem]", "lg:left-[17.5rem] lg:top-[12.5rem]"];
const LINKS = ["M16 0Q150 -48 266 50", "M264 76Q120 100 38 154", "M34 182Q50 310 282 220"];

/** Scattered once, the same on the server and in the browser. */
const STARS = Array.from({ length: 45 }, (_, n) => n + 1).map((i) => ({
  x: ((i * 61.803) % 100).toFixed(1),
  y: ((i * 7.3 + i * i * 3.17) % 72).toFixed(1),
  size: i % 9 === 0 ? 3 : i % 3 === 0 ? 2 : 1.5,
}));

export function Stars() {
  return (
    <span aria-hidden="true" className="absolute inset-0">
      {STARS.map((s, i) => (
        <span
          key={i}
          className={`absolute rounded-full bg-white ${i % 4 === 0 ? "animate-pulse" : "opacity-50"}`}
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size, animationDelay: `${(i % 7) * 400}ms` }}
        />
      ))}
    </span>
  );
}

const inDays = (days: number) => (days === 0 ? "today" : days === 1 ? "1 day" : `${days} days`);

/** The night sky's calendar: the next dates as a small constellation, in order. */
export default function ExamSky({ dates, today }: { dates: KeyDate[]; today: string }) {
  const upcoming = dates.filter((d) => d.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const exam = upcoming.find((d) => d.kind === "exam" && /\bexam\b/i.test(d.title)) ?? upcoming[0];
  if (!exam) return null;
  // The exam always has a place, however many dates come before it.
  const shown = upcoming.filter((d) => d === exam || upcoming.filter((o) => o !== exam).indexOf(d) < 3);

  return (
    <section aria-label="Important dates" className="relative self-center lg:h-[19rem]">
      <svg aria-hidden="true" viewBox="0 0 480 304" fill="none" className="absolute left-0 top-0 h-[19rem] w-[30rem] overflow-visible max-lg:hidden">
        {LINKS.slice(0, shown.length - 1).map((d) => (
          <path key={d} d={d} stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="3 7" strokeLinecap="round" />
        ))}
      </svg>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:max-lg:grid-cols-4">
        {shown.map((d, i) => (
          <li key={d.id} className={`flex gap-3 lg:absolute lg:w-52 ${PLACE[i]}`}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" className="mt-1 shrink-0 [filter:drop-shadow(0_0_6px_#fff)]">
              <path d="M10 0c.8 6 3.200 9 10 10-6.800 1-9.200 4-10 10-.8-6-3.200-9-10-10C6.800 9 9.200 6 10 0z" fill="#FFFFFF" />
            </svg>
            <span className="block min-w-0">
              <span className={`${hand.className} block text-[2rem] leading-none text-white`}>{inDays(daysBetween(today, d.date))}</span>
              <span className={`mt-1 block text-[15px] font-semibold leading-snug text-white ${d === exam ? "underline decoration-red decoration-[3px] underline-offset-4" : ""}`}>
                {d.link_url ? (
                  <a href={d.link_url} target="_blank" rel="noopener noreferrer" className="underline decoration-white/40 underline-offset-4 hover:decoration-white">
                    {d.title}
                  </a>
                ) : (
                  d.title
                )}
              </span>
              <span className="mt-0.5 block text-[13px] text-white/75">
                {shortDate(d.date)}
                {!d.confirmed && ", expected"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
