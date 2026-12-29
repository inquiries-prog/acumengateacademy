"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import PhotoMarker, { hand } from "@/components/home/PhotoMarker";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { useSiteUI } from "@/components/site/SiteUI";
import { markerOf } from "@/lib/campus";
import type { CampusPhoto, GalleryImage } from "@/lib/types";

/**
 * Inside Acumen: real classroom photos, told as the journey of one topic from
 * the board to the student's own notebook, and marked up like a mentor would.
 *
 * Slanted strips, one open at a time (a stack of bars below `md`). When a
 * photo opens, a red marker circles the thing to look at, draws an arrow and
 * writes a note. The client chose the photos and preferred this to both a
 * plain grid and an interactive quiz (Dec 2026). The words say only what the
 * photos show: no centre names or batch sizes.
 *
 * The height is fixed, so opening a strip never moves the page. It plays
 * through once when first scrolled to; any hover, press or key focus hands
 * control to the visitor. Never auto-plays under reduced motion.
 *
 * Photos, words and marker positions come from the admin panel (Homepage >
 * Inside Acumen photos); see lib/campus.ts for how the marker is drawn.
 */
export default function InsideAcumenSection({ photos }: { photos: CampusPhoto[] }) {
  const { push } = useSiteUI();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [inView, setInView] = useState(false);
  const [canPlay, setCanPlay] = useState(false);
  // The first drawing waits until the strips have been scrolled to.
  const [seen, setSeen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  // Set once the tour has started or the visitor has taken over.
  const settled = useRef(false);

  useEffect(() => {
    const stage = stageRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!stage || reduced || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    setCanPlay(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (!entry.isIntersecting) return;
        setSeen(true);
        if (!settled.current) {
          settled.current = true;
          setPlaying(true);
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  if (photos.length === 0) return null;

  // The lightbox takes gallery rows; it only reads the URL and the text.
  const lightbox: GalleryImage[] = photos.map((p, i) => ({
    id: p.slug,
    image_url: p.image_url,
    alt_text: p.alt_text,
    kind: "result",
    show_in_carousel: false,
    show_in_news_strip: false,
    sort_order: i,
  }));

  function takeOver(i?: number) {
    settled.current = true;
    setPlaying(false);
    if (i !== undefined) setActive(i);
  }

  function togglePlay() {
    settled.current = true;
    if (!playing && active === photos.length - 1) setActive(0);
    setPlaying(!playing);
  }

  // The progress line is the timer: when it fills, the next step opens.
  function onStepDone() {
    if (active < photos.length - 1) setActive(active + 1);
    else setPlaying(false);
  }

  return (
    <section className="section overflow-x-clip">
      <div className="container-site">
        <SectionHeading
          eyebrow="Inside Acumen"
          title="Follow one topic, from our board to your notebook"
          lede="Real photos from our classrooms and study area, with a few notes from us in the margins."
          action={
            canPlay ? (
              <button type="button" onClick={togglePlay} className="btn-secondary">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                  {playing ? <path d="M2 1h3.5v12H2zM8.5 1H12v12H8.5z" /> : <path d="M3 1l10 6-10 6z" />}
                </svg>
                {playing ? "Pause" : "Play the journey"}
              </button>
            ) : undefined
          }
        />

        <Reveal variant="scale" className="mt-8 sm:mt-12">
          {/* data-lab-promo keeps the corner Concept Lab card off the photos. */}
          <div
            ref={stageRef}
            data-lab-promo
            // Stacked height: one open photo plus a bar (with its gap) for each of the rest.
            // Side by side, a width cap stops a lone photo stretching until its note is cropped.
            style={{ "--bars": photos.length - 1 } as React.CSSProperties}
            className="flex h-[calc(16rem+var(--bars)*4rem)] flex-col gap-2 sm:h-[calc(26rem+var(--bars)*4rem)] md:mx-auto md:h-[22rem] md:max-w-[calc(41rem+var(--bars)*4rem)] md:flex-row md:px-5 lg:h-[32rem] lg:max-w-[calc(56rem+var(--bars)*6rem)] lg:gap-3 lg:px-6"
          >
            {photos.map((photo, i) => {
              const open = i === active;
              const marker = markerOf(photo);
              return (
                <button
                  key={photo.slug}
                  type="button"
                  aria-expanded={open}
                  aria-label={
                    open ? `Enlarge photo: ${photo.alt_text}` : `Step ${i + 1}, ${photo.title}: show photo`
                  }
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") takeOver(i);
                  }}
                  onFocus={() => takeOver()}
                  onClick={() => {
                    takeOver(i);
                    if (open) push({ kind: "lightbox", images: lightbox, index: i });
                  }}
                  className={`group relative min-h-0 min-w-0 shrink-0 basis-14 overflow-clip rounded-2xl bg-charcoal text-left
                              transition-[flex-grow] duration-700 ease-smooth motion-reduce:transition-none
                              md:-skew-x-[5deg] lg:basis-[5.25rem]
                              focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red
                              ${open ? "grow" : "grow-0"}`}
                >
                  {/* Undoes the slant, so only the strip's edges lean. */}
                  <span className="absolute inset-0 block md:-inset-x-8 md:skew-x-[5deg]">
                    {/* The photo keeps one size, open or closed, and pans to what the marker circles. */}
                    <span
                      style={
                        {
                          "--fx": `-${open ? 50 : marker.circle_x}%`,
                          "--fy": `-${open ? 50 : marker.circle_y}%`,
                        } as React.CSSProperties
                      }
                      className="absolute left-1/2 top-1/2 block h-64 w-96 min-w-full -translate-x-1/2 translate-y-[var(--fy)]
                                 transition-transform duration-700 ease-smooth
                                 sm:h-[26rem] sm:w-[39rem] md:h-[22rem] md:w-[33rem] md:translate-x-[var(--fx)] md:-translate-y-1/2
                                 lg:h-[32rem] lg:w-[48rem]"
                    >
                      {/* Always 3:2, so the marker stays on target however the strip is cropped. */}
                      <span className="absolute left-0 top-1/2 block aspect-[3/2] w-full -translate-y-1/2">
                        <Image
                          src={photo.image_url}
                          alt=""
                          fill
                          sizes="(max-width: 767px) 100vw, 800px"
                          className={`object-cover transition-[filter] duration-700 ${
                            open ? "" : "brightness-[0.55] saturate-50 group-hover:brightness-75"
                          }`}
                        />
                        {photo.show_marker && (
                          <PhotoMarker marker={marker} note={photo.note.trim()} drawn={open && seen} />
                        )}
                      </span>
                    </span>

                    {/* Closed: number and title, upright from sm up. */}
                    <span
                      className={`absolute inset-0 flex items-center gap-3 bg-gradient-to-r from-charcoal/75 to-transparent px-4 text-white
                                  transition-opacity duration-300 md:flex-col md:justify-end md:bg-gradient-to-t md:px-0 md:pb-5
                                  ${open ? "opacity-0" : "opacity-100 delay-200"}`}
                    >
                      <span className={`${hand.className} text-2xl leading-none text-white md:order-2 lg:text-3xl`}>
                        {i + 1}
                      </span>
                      <span className="whitespace-nowrap font-display text-base font-bold md:rotate-180 md:[writing-mode:vertical-rl]">
                        {photo.title}
                      </span>
                    </span>

                    {/* Open: the caption. Fixed width, so it never rewraps mid-slide. */}
                    <span
                      className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal via-charcoal/70 to-transparent
                                  transition-opacity duration-300 ${open ? "opacity-100 delay-300" : "opacity-0"}`}
                    >
                      <span className="block w-[calc(100vw-2.5rem)] max-w-md px-5 pb-5 pt-10 md:w-[21rem] md:pb-6 md:pl-16 md:pr-0 lg:w-[32rem] lg:pb-7 lg:pl-20">
                        <span className="block font-display text-2xl font-bold text-white lg:text-4xl">
                          {photo.title}
                        </span>
                        <span className="mt-1 block text-sm leading-snug text-white/85 lg:mt-1.5 lg:text-base">
                          {photo.caption}
                        </span>
                      </span>
                    </span>
                  </span>

                  {open && playing && (
                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                      <span
                        onAnimationEnd={onStepDone}
                        style={{ animationPlayState: inView ? "running" : "paused" }}
                        className="block h-full origin-left animate-step-progress bg-red"
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
