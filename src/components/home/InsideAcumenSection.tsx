"use client";

import { useEffect, useRef, useState } from "react";
import { Caveat } from "next/font/google";
import Image from "next/image";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { useSiteUI } from "@/components/site/SiteUI";
import type { GalleryImage } from "@/lib/types";

/** The mentor's handwriting. Used only for the notes on these photos. */
const hand = Caveat({ subsets: ["latin"], weight: "700", display: "swap", preload: false });

/**
 * Inside Acumen: real classroom photos, told as the journey of one topic from
 * the board to the student's own notebook, and marked up like a mentor would.
 *
 * Six slanted strips, one open at a time (a stack of bars below `md`). When a
 * photo opens, a red marker circles the thing to look at, draws an arrow and
 * writes a note. The client chose the photos and preferred this to both a
 * plain grid and an interactive quiz (Dec 2026). The words say only what the
 * photos show: no centre names or batch sizes.
 *
 * The height is fixed, so opening a strip never moves the page. It plays
 * through once when first scrolled to; any hover, press or key focus hands
 * control to the visitor. Never auto-plays under reduced motion.
 *
 * Marker coordinates are on a 300 x 200 grid, so the photo files must be 3:2. Notes stay
 * between x 50 and 250, the part still visible on a narrow tablet.
 */
interface Step {
  src: string;
  title: string;
  text: string;
  alt: string;
  /** Point (in %) kept in view while the strip is closed. */
  focus: [x: number, y: number];
  circle: [cx: number, cy: number, rx: number, ry: number];
  arrow: string;
  arrowHead: string;
  note: { text: string; x: number; y: number };
}

const STEPS: Step[] = [
  {
    src: "/assets/campus/lecture-hall.jpg",
    title: "Learn it",
    text: "It starts in class, with a mentor at the board and your notebook open.",
    alt: "Students taking notes at their desks while a mentor teaches at the whiteboard",
    focus: [45, 55],
    circle: [138, 107, 31, 14],
    arrow: "M168 50C172 66 164 78 153 88",
    arrowHead: "M163 87L152 89L155 78",
    note: { text: "it starts here", x: 160, y: 42 },
  },
  {
    src: "/assets/campus/whiteboard-class.jpg",
    title: "Work it out",
    text: "The concept is built up on the whiteboard, line by line.",
    alt: "A mentor teaching at a whiteboard in front of a classroom of students",
    focus: [58, 60],
    circle: [177, 119, 18, 18],
    arrow: "M112 56C114 78 132 98 154 109",
    arrowHead: "M147 100L155 110L143 111",
    note: { text: "every step, written out", x: 123, y: 46 },
  },
  {
    src: "/assets/campus/digital-board-class.jpg",
    title: "See it",
    text: "Then it goes up on the digital board, where everyone can follow.",
    alt: "A mentor explaining a topic on a digital board to a classroom of students",
    focus: [50, 52],
    circle: [147, 98, 24, 15],
    arrow: "M172 46C178 60 172 72 162 81",
    arrowHead: "M173 80L161 82L164 71",
    note: { text: "same idea, big screen", x: 156, y: 38 },
  },
  {
    src: "/assets/campus/mentor-discussion.jpg",
    title: "Question it",
    text: "Stuck? Pull up a chair and go through it with a mentor.",
    alt: "An Acumen mentor and five students working through a problem around a table",
    focus: [56, 38],
    circle: [167, 71, 18, 21],
    arrow: "M112 32C116 46 128 56 145 62",
    arrowHead: "M137 53L146 62L134 65",
    note: { text: "ask anything!", x: 112, y: 24 },
  },
  {
    src: "/assets/campus/study-group.jpg",
    title: "Practise it",
    text: "Solve problems side by side with people chasing the same goal.",
    alt: "Students solving problems together at shared tables in the study area",
    focus: [55, 45],
    circle: [147, 98, 26, 10],
    arrow: "M110 32C102 52 108 74 124 88",
    arrowHead: "M124 77L125 89L113 86",
    note: { text: "now you try", x: 118, y: 24 },
  },
  {
    src: "/assets/campus/study-room.jpg",
    title: "Own it",
    text: "Stay back in the study area until it finally clicks.",
    alt: "Students studying at tables beside the bookshelves in the study area",
    focus: [52, 52],
    circle: [158, 100, 15, 27],
    arrow: "M198 50C200 64 190 76 177 82",
    arrowHead: "M188 84L176 83L182 73",
    note: { text: "books within reach", x: 186, y: 42 },
  },
];

// The lightbox takes gallery rows; it only reads the URL and the text.
const LIGHTBOX: GalleryImage[] = STEPS.map((s, i) => ({
  id: `campus-${i}`,
  image_url: s.src,
  alt_text: s.alt,
  kind: "result",
  show_in_carousel: false,
  show_in_news_strip: false,
  sort_order: i,
}));

export default function InsideAcumenSection() {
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

  function takeOver(i?: number) {
    settled.current = true;
    setPlaying(false);
    if (i !== undefined) setActive(i);
  }

  function togglePlay() {
    settled.current = true;
    if (!playing && active === STEPS.length - 1) setActive(0);
    setPlaying(!playing);
  }

  // The progress line is the timer: when it fills, the next step opens.
  function onStepDone() {
    if (active < STEPS.length - 1) setActive(active + 1);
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
            className="flex h-[36rem] flex-col gap-2 sm:h-[46rem] md:h-[22rem] md:flex-row md:px-5 lg:h-[32rem] lg:gap-3 lg:px-6"
          >
            {STEPS.map((step, i) => {
              const open = i === active;
              return (
                <button
                  key={step.src}
                  type="button"
                  aria-expanded={open}
                  aria-label={
                    open ? `Enlarge photo: ${step.alt}` : `Step ${i + 1}, ${step.title}: show photo`
                  }
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") takeOver(i);
                  }}
                  onFocus={() => takeOver()}
                  onClick={() => {
                    takeOver(i);
                    if (open) push({ kind: "lightbox", images: LIGHTBOX, index: i });
                  }}
                  className={`group relative min-h-0 min-w-0 shrink-0 basis-14 overflow-clip rounded-2xl bg-charcoal text-left
                              transition-[flex-grow] duration-700 ease-smooth motion-reduce:transition-none
                              md:-skew-x-[5deg] lg:basis-[5.25rem]
                              focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red
                              ${open ? "grow" : "grow-0"}`}
                >
                  {/* Undoes the slant, so only the strip's edges lean. */}
                  <span className="absolute inset-0 block md:-inset-x-8 md:skew-x-[5deg]">
                    {/* The photo keeps one size, open or closed, and pans to its focus point. */}
                    <span
                      style={
                        {
                          "--fx": `-${open ? 50 : step.focus[0]}%`,
                          "--fy": `-${open ? 50 : step.focus[1]}%`,
                        } as React.CSSProperties
                      }
                      className="absolute left-1/2 top-1/2 block h-64 w-96 min-w-full -translate-x-1/2 translate-y-[var(--fy)]
                                 transition-transform duration-700 ease-smooth
                                 sm:h-[26rem] sm:w-[39rem] md:h-[22rem] md:w-[33rem] md:translate-x-[var(--fx)] md:-translate-y-1/2
                                 lg:h-[32rem] lg:w-[48rem]"
                    >
                      <Image
                        src={step.src}
                        alt=""
                        fill
                        sizes="(max-width: 767px) 100vw, 800px"
                        className={`object-cover transition-[filter] duration-700 ${
                          open ? "" : "brightness-[0.55] saturate-50 group-hover:brightness-75"
                        }`}
                      />
                      <Marker step={step} drawn={open && seen} />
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
                        {step.title}
                      </span>
                    </span>

                    {/* Open: the caption. Fixed width, so it never rewraps mid-slide. */}
                    <span
                      className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal via-charcoal/70 to-transparent
                                  transition-opacity duration-300 ${open ? "opacity-100 delay-300" : "opacity-0"}`}
                    >
                      <span className="block w-[calc(100vw-2.5rem)] max-w-md px-5 pb-5 pt-10 md:w-[21rem] md:pb-6 md:pl-16 md:pr-0 lg:w-[32rem] lg:pb-7 lg:pl-20">
                        <span className="block font-display text-2xl font-bold text-white lg:text-4xl">
                          {step.title}
                        </span>
                        <span className="mt-1 block text-sm leading-snug text-white/85 lg:mt-1.5 lg:text-base">
                          {step.text}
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

/** A loose, hand-drawn loop that overshoots its own start. */
function loop([cx, cy, rx, ry]: Step["circle"]) {
  const k = 0.56;
  return (
    `M${cx + rx * 0.5} ${cy - ry * 1.08}` +
    `C${cx - rx * k} ${cy - ry * 1.3} ${cx - rx * 1.1} ${cy - ry * k} ${cx - rx * 1.04} ${cy + ry * 0.08}` +
    `C${cx - rx} ${cy + ry * 0.8} ${cx - rx * k} ${cy + ry * 1.1} ${cx + rx * 0.06} ${cy + ry * 1.06}` +
    `C${cx + rx * 0.7} ${cy + ry} ${cx + rx * 1.1} ${cy + ry * k} ${cx + rx * 1.03} ${cy - ry * 0.12}` +
    `C${cx + rx * 0.95} ${cy - ry * 0.85} ${cx + rx * 0.3} ${cy - ry * 1.2} ${cx - rx * 0.35} ${cy - ry * 0.98}`
  );
}

/**
 * The red marker: circle, then arrow, then the note. Each stroke has a white
 * edge so it reads on both pale ceilings and dark walls.
 */
function Marker({ step, drawn }: { step: Step; drawn: boolean }) {
  const strokes = [
    { d: loop(step.circle), ms: 700, delay: 650 },
    { d: step.arrow, ms: 350, delay: 1300 },
    { d: step.arrowHead, ms: 200, delay: 1600 },
  ];
  return (
    <svg
      viewBox="0 0 300 200"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
    >
      {strokes.map((s, i) =>
        ["#FFFFFF", "#E31E24"].map((color, layer) => (
          <path
            key={`${i}-${color}`}
            d={s.d}
            pathLength={1}
            stroke={color}
            strokeWidth={layer === 0 ? 3.6 : 2}
            strokeDasharray="1 2"
            style={{
              strokeDashoffset: drawn ? 0 : 1.1,
              // Hidden outright until drawn: a round cap would leave a dot.
              opacity: drawn ? 1 : 0,
              transition: drawn
                ? `stroke-dashoffset ${s.ms}ms ease-in-out ${s.delay}ms, opacity 1ms linear ${s.delay}ms`
                : "opacity 150ms linear, stroke-dashoffset 1ms linear 150ms",
            }}
          />
        )),
      )}
      <text
        x={step.note.x}
        y={step.note.y}
        textAnchor="middle"
        fontSize="17"
        fill="#E31E24"
        stroke="#FFFFFF"
        strokeWidth="3"
        paintOrder="stroke"
        transform={`rotate(-4 ${step.note.x} ${step.note.y})`}
        className={hand.className}
        style={{
          clipPath: drawn ? "inset(-20% -5% -30% -5%)" : "inset(-20% 105% -30% -5%)",
          transition: drawn ? "clip-path 600ms ease-in-out 1750ms" : "clip-path 1ms linear 150ms",
        }}
      >
        {step.note.text}
      </text>
    </svg>
  );
}
