"use client";

/** The paper, tape and marker pieces that the News page and the article pages are made of. */

import Link from "next/link";
import { useEffect, useState } from "react";
import { hand } from "@/components/home/PhotoMarker";
import { daysBetween, isJob, todayInIndia } from "@/lib/jobs";
import { formatDate } from "@/lib/utils";
import type { NewsItem } from "./NewsBoard";
import NewsCover from "./NewsCover";
import { SQUARED } from "./shared";

/** Today in India. Pages are cached, so the date they were built on is refreshed in the browser. */
export function useToday(builtOn: string) {
  const [today, setToday] = useState(builtOn);
  useEffect(() => setToday(todayInIndia()), []);
  return today;
}

export const GROUND: Record<string, string> = {
  gate: "bg-offwhite",
  industry:
    "bg-charcoal [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:26px_26px]",
};

export const TILT = ["-rotate-[0.9deg]", "rotate-[0.7deg]", "-rotate-[0.4deg]"];

/** Red marker that draws itself round something. */
export function Ring({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 40" preserveAspectRatio="none" fill="none" className={`absolute ${className}`}>
      <path
        d="M72 4C38-1 4 6 4 21s32 17 56 15 38-9 36-19S66 1 34 6"
        stroke="#E31E24"
        strokeWidth="2.5"
        strokeLinecap="round"
        pathLength={220}
        strokeDasharray="220"
        className="animate-draw-stroke [animation-delay:500ms] [animation-duration:900ms]"
      />
    </svg>
  );
}

/** Words with a rough red marker line under them. */
export function Underlined({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block">
      {children}
      <svg aria-hidden="true" viewBox="0 0 200 12" preserveAspectRatio="none" fill="none" className="absolute -bottom-2.5 left-0 h-3 w-full">
        <path d="M3 7C50 2 120 2 197 5M28 10.500C80 7 130 7 172 8.500" stroke="#E31E24" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/** Where a sheet of paper was torn: a ragged strip in the text colour. */
const TEAR = Array.from({ length: 81 }, (_, i) => `${i * 15} ${(9 + 5 * Math.sin(i * 1.7) + 4 * Math.sin(i * 4.3)).toFixed(1)}`).join("L");
export function TornEdge({ className, flip = false }: { className: string; flip?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 20" preserveAspectRatio="none" className={`pointer-events-none absolute left-0 h-[17px] w-full min-w-[1200px] ${className}`}>
      <path d={`M${TEAR}V20H0Z`} fill="currentColor" transform={flip ? "matrix(-1 0 0 1 1200 0)" : undefined} />
    </svg>
  );
}

export function Tape() {
  return <span aria-hidden="true" className="absolute -top-3 left-1/2 z-10 h-7 w-28 -translate-x-1/2 -rotate-2 bg-red/25 backdrop-blur-[1px]" />;
}

/** The string that the Acumen photos hang from. */
export function Line() {
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 40" preserveAspectRatio="none" fill="none" className="absolute inset-x-[-10vw] top-[4.9rem] h-7 w-[calc(100%+20vw)] max-sm:hidden">
      <path d="M0 8C200 30 380 32 600 20S1000 30 1200 6" stroke="#231F20" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Peg() {
  return (
    <span aria-hidden="true" className="absolute -top-6 left-1/2 z-10 h-10 w-3.5 -translate-x-1/2 rounded-[3px] bg-red shadow-[inset_-3px_0_0_rgba(35,31,32,0.18),1px_3px_4px_rgba(35,31,32,0.25)] after:absolute after:inset-x-0 after:top-[45%] after:h-[3px] after:bg-charcoal/50" />
  );
}

export function Pin() {
  return (
    <span
      aria-hidden="true"
      className="absolute -top-2.5 left-1/2 z-10 h-5 w-5 -translate-x-1/2 rounded-full bg-red shadow-[inset_2px_2px_4px_rgba(255,255,255,0.55),2px_5px_5px_rgba(35,31,32,0.3)]"
    />
  );
}

function Meta({ post, today, label }: { post: NewsItem; today: string; label?: string }) {
  const fresh = !isJob(post) && daysBetween(post.published_at.slice(0, 10), today) <= 7;
  return (
    <span className="mt-3 flex flex-wrap items-center gap-x-2 text-[13px] font-medium text-body">
      {label && <span className="font-bold text-red">{label}</span>}
      {formatDate(post.published_at)} · {post.minutes} min read
      {fresh && <span className={`${hand.className} text-2xl leading-none text-red`}>new!</span>}
    </span>
  );
}

/** Ruled, squared and plain paper, in turn. */
const PAPER = [
  "pl-14 [background-image:linear-gradient(to_right,transparent_2.4rem,rgba(227,30,36,0.35)_2.4rem,rgba(227,30,36,0.35)_calc(2.4rem+1.5px),transparent_calc(2.4rem+1.5px)),repeating-linear-gradient(to_bottom,transparent_0,transparent_27px,rgba(35,31,32,0.09)_27px,rgba(35,31,32,0.09)_28px)]",
  SQUARED,
  "",
];

/** A story on a sheet of notebook paper with a folded corner. */
export function Paper({ post, today, n, label }: { post: NewsItem; today: string; n: number; label?: string }) {
  return (
    <Link
      href={`/news/${post.slug}`}
      className={`group relative block w-full transition-transform duration-500 ease-smooth [filter:drop-shadow(0_14px_18px_rgba(35,31,32,0.14))] hover:-translate-y-1 hover:rotate-0 ${TILT[n % 3]}`}
    >
      <Pin />
      <span className={`block h-full bg-white p-6 pb-9 pt-9 [clip-path:polygon(0_0,100%_0,100%_calc(100%-34px),calc(100%-34px)_100%,0_100%)] ${PAPER[n % 3]}`}>
        <h3 className="text-xl leading-7 text-charcoal transition-colors group-hover:text-red">{post.title}</h3>
        {post.excerpt && <span className="mt-2 line-clamp-3 text-[15px] leading-7 text-body">{post.excerpt}</span>}
        <Meta post={post} today={today} label={label} />
      </span>
      <span aria-hidden="true" className="absolute bottom-0 right-0 h-[34px] w-[34px] bg-[#E2DDDA] [clip-path:polygon(0_0,100%_0,0_100%)]" />
    </Link>
  );
}

/** A story as a photo print, taped up if asked. */
export function Picture({
  post,
  today,
  label,
  taped = false,
  tilt = "",
  photo,
  hung = false,
}: {
  post: NewsItem;
  today: string;
  label?: string;
  taped?: boolean;
  tilt?: string;
  /** Shown when the post has no picture of its own. */
  photo?: string;
  /** Pegged to a line, so it swings when pointed at. */
  hung?: boolean;
}) {
  return (
    <Link
      href={`/news/${post.slug}`}
      className={`group relative block w-full bg-white p-3.5 pb-6 shadow-lifted transition-transform duration-500 ease-smooth ${hung ? "origin-top hover:rotate-[1.5deg]" : "hover:-translate-y-1 hover:rotate-0"} ${tilt}`}
    >
      {taped && <Tape />}
      {hung && <Peg />}
      <NewsCover category={post.category} coverUrl={post.cover_url || photo} alt="" sizes="(max-width: 640px) 100vw, 560px" className="aspect-[16/9]" />
      <span className="block px-1.5">
        <h3 className="mt-5 text-lg leading-snug text-charcoal transition-colors group-hover:text-red sm:text-xl">{post.title}</h3>
        <Meta post={post} today={today} label={label} />
      </span>
    </Link>
  );
}
