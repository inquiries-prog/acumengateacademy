"use client";

import { useEffect, useState } from "react";
import { hand } from "@/components/home/PhotoMarker";
import type { PostHeading } from "@/lib/post-layout";

/** The article's headings, folded away above the text on phones and tablets. */
export function FoldedContents({ headings }: { headings: PostHeading[] }) {
  return (
    <details className="group mb-7 rounded-2xl bg-offwhite px-5 lg:hidden">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-bold text-charcoal [&::-webkit-details-marker]:hidden">
        In this article
        <span aria-hidden="true" className="text-xl text-red transition-transform group-open:rotate-45">+</span>
      </summary>
      <ol className="pb-4">
        {headings.map((h) => (
          <li key={h.id}>
            <a href={`#${h.id}`} className="block py-2 text-[15px] leading-snug text-charcoal">{h.text}</a>
          </li>
        ))}
      </ol>
    </details>
  );
}

/** The article's headings beside the text on wide screens, marking how far the reader has got. */
export default function ArticleContents({ headings }: { headings: PostHeading[] }) {
  const [at, setAt] = useState(-1);

  // Pictures that load halfway through a jump push the text down, so the reader
  // lands in the wrong place. Fetch them once the page itself has loaded.
  useEffect(() => {
    const load = () => document.querySelectorAll<HTMLImageElement>(".post-article img").forEach((img) => (img.loading = "eager"));
    if (document.readyState === "complete") return load();
    window.addEventListener("load", load, { once: true });
    return () => window.removeEventListener("load", load);
  }, []);

  useEffect(() => {
    const update = () => {
      const passed = headings.filter((h) => (document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity) < 160);
      setAt(passed.length - 1);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [headings]);

  return (
    <nav aria-label="In this article" className="sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto max-lg:hidden">
      <p className={`${hand.className} text-[1.7rem] leading-none text-red`}>in this article</p>
      <ol className="mt-4">
        {headings.map((h, i) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              aria-current={i === at ? "location" : undefined}
              className={`block border-l-[3px] py-2 pl-4 text-sm leading-snug transition-colors hover:text-red ${i <= at ? "border-red" : "border-charcoal/10"} ${
                i === at ? "font-bold text-charcoal" : "text-body"
              }`}
            >
              <span className="line-clamp-2">{h.text}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
