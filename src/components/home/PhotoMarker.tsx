import { Caveat } from "next/font/google";
import { markerPaths, type MarkerValues } from "@/lib/campus";

/** The mentor's handwriting. Used for marker notes on the classroom photos and the News page. */
export const hand = Caveat({ subsets: ["latin"], weight: "700", display: "swap", preload: false });

/**
 * The red marker on a classroom photo: circle, then arrow, then the note.
 * Fills its parent, which must be 3:2. Each stroke has a white edge so it
 * reads on both pale ceilings and dark walls.
 */
export default function PhotoMarker({
  marker,
  note,
  drawn,
}: {
  marker: MarkerValues;
  note: string;
  drawn: boolean;
}) {
  const { circle, arrow, head, noteX, noteY } = markerPaths(marker, note);
  const strokes = [
    { d: circle, ms: 700, delay: 650 },
    { d: arrow, ms: 350, delay: 1300 },
    { d: head, ms: 200, delay: 1600 },
  ];

  return (
    <svg
      viewBox="0 0 300 200"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {strokes.map(
        (s, i) =>
          s.d &&
          ["#FFFFFF", "#E31E24"].map((color, layer) => (
            <path
              key={`${i}-${color}`}
              d={s.d ?? undefined}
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
      {note && (
        <text
          x={noteX}
          y={noteY}
          textAnchor="middle"
          fontSize="17"
          fill="#E31E24"
          stroke="#FFFFFF"
          strokeWidth="3"
          paintOrder="stroke"
          transform={`rotate(-4 ${noteX} ${noteY})`}
          className={hand.className}
          style={{
            clipPath: drawn ? "inset(-20% -5% -30% -5%)" : "inset(-20% 105% -30% -5%)",
            transition: drawn ? "clip-path 600ms ease-in-out 1750ms" : "clip-path 1ms linear 150ms",
          }}
        >
          {note}
        </text>
      )}
    </svg>
  );
}
