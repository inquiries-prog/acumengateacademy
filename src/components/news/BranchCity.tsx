import { hand } from "@/components/home/PhotoMarker";
import { JOB_BRANCHES } from "@/lib/jobs";

/** Outline of a gear centred on (cx, cy). */
function gear(cx: number, cy: number, outer: number, inner: number, teeth: number) {
  const n = teeth * 4;
  const points = Array.from({ length: n }, (_, i) => {
    const r = i % 4 < 2 ? outer : inner;
    const a = ((i + (i % 2 ? -0.22 : 0.22)) / n) * Math.PI * 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}
const BIG_GEAR = gear(80, 98, 54, 44, 12);
const SMALL_GEAR = gear(151, 140, 28, 20.5, 8);

const RED = "#E31E24";
const SPIN = "[transform-box:fill-box] origin-center";
/** Current, water and signals: dashes that keep moving. */
const FLOW = { stroke: RED, strokeWidth: 3, strokeDasharray: "10 10" } as const;

/*
 * One block of the city per branch, each 200 x 200 with the ground at y = 188,
 * so that side by side they make a single skyline.
 */
const BLOCK: Record<string, React.ReactNode> = {
  // Meshing gears on their stand.
  ME: (
    <>
      <path d="M80 98l-34 90M80 98l34 90M58 158h45M151 140v48M137 188l14-34 14 34" />
      <g className={`${SPIN} animate-spin-gear`}>
        <path d={BIG_GEAR} fill="#231F20" />
        <circle cx="80" cy="98" r="30" />
        <path d="M80 68v60M50 98h60M59 77l42 42M101 77l-42 42" strokeOpacity="0.55" />
      </g>
      <circle cx="80" cy="98" r="8" fill={RED} stroke={RED} />
      <g className={`${SPIN} animate-spin-gear-reverse`}>
        <path d={SMALL_GEAR} fill="#231F20" />
        <path d="M151 128v24M139 140h24" strokeOpacity="0.55" />
      </g>
      <circle cx="151" cy="140" r="5" fill={RED} stroke={RED} />
    </>
  ),
  // A suspension bridge over moving water.
  CE: (
    <>
      <path d="M0 142h200M0 150h200" />
      <path d="M44 188V34h12v154M144 188V34h12v154M44 62h12M44 90h12M44 118h12M144 62h12M144 90h12M144 118h12" />
      <path d="M0 116Q32 92 50 36Q100 166 150 36Q168 92 200 116" />
      <path d="M12 142v-34M24 142V95M36 142V73M66 142V73M78 142V91M90 142v-42M100 142v-41M110 142v-42M122 142V91M134 142V73M164 142V73M176 142V95M188 142v-34" strokeOpacity="0.5" strokeWidth="1.6" />
      <path d="M0 168q12-7 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0" {...FLOW} className="animate-dash-flow" />
    </>
  ),
  // A tower whose screen is writing code.
  CSE: (
    <>
      <rect x="22" y="40" width="156" height="104" rx="8" fill="#231F20" />
      <path d="M22 60h156" />
      <path d="M33 50h.1M43 50h.1M53 50h.1" strokeWidth="5" stroke={RED} />
      <path d="M88 144l-6 44M112 144l6 44M62 188h76" />
      <path d="M38 76h38M54 90h62M54 104h34M96 104h42M38 118h22" strokeOpacity="0.75" strokeWidth="4" />
      <path d="M86 76h30M126 90h24" stroke={RED} strokeWidth="4" />
      <path d="M70 112v12" stroke={RED} strokeWidth="5" className="animate-pulse" />
    </>
  ),
  // Pylons with current running along the wires.
  EE: (
    <>
      {[56, 150].map((x) => (
        <g key={x}>
          <path d={`M${x - 24} 188L${x - 6} 62 ${x} 24l6 38 18 126M${x - 34} 78l28-16h12l28 16zM${x - 26} 108l19-12h14l19 12z`} />
          <path d={`M${x - 11} 100l25 32-32 26 38 30M${x + 11} 100l-25 32 32 26-38 30`} strokeOpacity="0.5" strokeWidth="1.6" />
        </g>
      ))}
      <path d="M0 92Q12 90 22 78M90 78Q103 104 116 78M184 78Q190 90 200 92" {...FLOW} className="animate-dash-flow" />
      <path d="M0 122Q18 120 30 108M82 108Q103 134 124 108M176 108Q188 120 200 122" {...FLOW} className="animate-dash-flow" />
    </>
  ),
  // A dish sending signals into the sky.
  EC: (
    <>
      <path d="M62 188l24-74 24 74M70 164h32M76 146h20M70 164l26-18M102 164l-26-18" />
      <path d="M38 62a56 56 0 0 0 80 66Z" fill="#231F20" />
      <path d="M78 95l38-36M116 59l-22 54M116 59L58 78" strokeOpacity="0.7" />
      <circle cx="117" cy="58" r="6" fill={RED} stroke={RED} className="animate-pulse" />
      {["M130 44a20 20 0 0 1 2 27", "M142 32a37 37 0 0 1 4 50", "M154 20a54 54 0 0 1 6 74"].map((d, i) => (
        <path key={d} d={d} stroke={RED} strokeWidth="3" className="animate-pulse" style={{ animationDelay: `${i * 260}ms` }} />
      ))}
      <path d="M158 188v-52M150 188h16M158 136l-9 16M158 136l9 16" />
    </>
  ),
  // A distillation column feeding a bubbling flask.
  CH: (
    <>
      <path d="M26 188V56a16 16 0 0 1 32 0v132M26 80h32M26 104h32M26 128h32M26 152h32M42 40V24h72v28" />
      <path d="M100 52h28M106 52v44L74 172q-6 16 10 16h60q16 0 10-16L122 96V52" fill="#231F20" />
      <path d="M88 142q13-8 26 0t27 0l13 30q6 16-10 16H84q-16 0-10-16z" fill={RED} fillOpacity="0.35" stroke={RED} />
      {[
        [100, 168, 5],
        [118, 158, 4],
        [130, 172, 6],
        [112, 124, 3.5],
      ].map(([x, y, r], i) => (
        <circle key={x} cx={x} cy={y} r={r} stroke={RED} className="animate-bob" style={{ animationDelay: `${i * -0.8}s` }} />
      ))}
      <path d="M166 188v-60h22v60M166 146h22" />
    </>
  ),
};

/** Faint buildings behind each block, so the skyline has some depth. */
const BEHIND = ["M4 188V120h26v68M172 188V96h28v92", "M70 188V100h22v88M108 188V84h24v104", "M0 188V110h16v78M184 188V72h16v116", "M0 188V132h20v56M88 188V60h26v128", "M4 188V92h28v96M176 188V112h24v76", "M0 188V72h18v116M150 188V108h50v80"];

/**
 * The engineer's city: a night skyline with one block per branch. Choosing a
 * block takes the reader to the jobs that branch can apply for.
 */
export default function BranchCity({ counts, value, onPick }: { counts: Record<string, number>; value: string; onPick: (branch: string) => void }) {
  return (
    <div role="group" aria-label="See jobs for your branch" className="relative">
      <p aria-hidden="true" className={`${hand.className} pointer-events-none mb-3 flex items-end gap-2 text-[1.75rem] leading-none text-white`}>
        tap your branch
        <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke={RED} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="translate-y-3">
          <path d="M3 5c13-3 23 5 23 22M18 20l8 8 6-10" />
        </svg>
      </p>
      <div className="grid grid-cols-3 gap-y-5 sm:grid-cols-6">
        {JOB_BRANCHES.map((b, i) => {
          const on = value === b.value;
          return (
            <button key={b.value} type="button" aria-pressed={on} onClick={() => onPick(b.value)} className="group relative block self-start text-center">
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 bottom-14 top-0 bg-[radial-gradient(55%_60%_at_50%_100%,rgba(227,30,36,0.55),transparent)] transition-opacity duration-500 ${on ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
              />
              <svg
                aria-hidden="true"
                viewBox="0 0 200 190"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="relative block w-full overflow-visible transition-transform duration-500 ease-smooth [transform-origin:50%_100%] group-hover:scale-[1.06]"
              >
                <path d={BEHIND[i]} fill="#FFFFFF" fillOpacity="0.05" stroke="none" />
                {BLOCK[b.value]}
              </svg>
              <span className="relative block border-t-[3px] border-white px-1 pt-3">
                <span className={`block text-sm font-bold leading-tight sm:text-base ${on ? "underline decoration-red decoration-[3px] underline-offset-4" : ""} text-white`}>{b.label}</span>
                <span className="mt-0.5 block text-[13px] font-medium text-white/75">
                  {counts[b.value]} open {counts[b.value] === 1 ? "job" : "jobs"}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
