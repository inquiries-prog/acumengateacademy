import LineArt from "@/components/art/LineArt";

/**
 * Small line-art previews for the lab cards: a glimpse of what each
 * simulator draws, in the site's animated line-art style (draws itself in,
 * then a gentle loop).
 */
/** y = 75 − 45·sin(2πx′/P) from x = 20 to 300, as a path. */
function wave(period: number) {
  const pts: string[] = [];
  for (let x = 0; x <= 280; x += 2) pts.push(`${20 + x},${(75 - 45 * Math.sin((2 * Math.PI * x) / period)).toFixed(1)}`);
  return `M${pts.join(" L")}`;
}

export default function LabArt({ slug, subject }: { slug: string; subject: string }) {
  const bySlug: Record<string, string> = {
    "hydraulic-jump": "jump",
    "profile-levelling": "level",
    "root-locus": "locus",
    "bode-nyquist": "bode",
    "fourier-series": "fourier",
    "sampling-aliasing": "sampling",
    "hardware-missions": "missions",
    "ece-workbench": "missions",
    "ee-workbench": "missions",
  };
  const kind = bySlug[slug] ?? (/control/i.test(subject) ? "control" : /signal/i.test(subject) ? "signal" : "generic");
  return (
    <LineArt viewBox="0 0 320 150" className="h-full w-full">
      <defs>
        <pattern id={`g-${slug}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,0.05)" />
        </pattern>
        <linearGradient id={`w-${slug}`} x1="0" x2="1">
          <stop offset="0" stopColor="#3898EC" stopOpacity="0.55" />
          <stop offset="1" stopColor="#205CBE" stopOpacity="0.65" />
        </linearGradient>
      </defs>
      <rect width="320" height="150" fill={`url(#g-${slug})`} />
      {kind === "jump" && (
        <g>
          <path d="M0 74 L130 108 L320 114 L320 150 L0 150 Z" fill="#2F2A2B" />
          <path
            d="M0 60 L130 96 C150 96 162 92 170 80 C178 70 188 66 210 66 L320 70 L320 114 L130 108 L0 74 Z"
            fill={`url(#w-${slug})`}
          />
          <path className="la-d" pathLength={1} d="M0 60 L130 96 C150 96 162 92 170 80 C178 70 188 66 210 66 L320 70" fill="none" stroke="#BFE3FF" strokeWidth="2" />
          <path d="M0 52 L130 86 L320 92" fill="none" stroke="#FCD34D" strokeWidth="1.4" strokeDasharray="6 5" opacity="0.9" />
          <path className="la-d" pathLength={1} d="M0 24 L130 58 C160 60 170 66 190 60 L320 62" fill="none" stroke="#FF6B6F" strokeWidth="1.6" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={160 + i * 8} cy={80 + (i % 3) * 5} r={1.5 + (i % 2)} fill="#fff" opacity="0.85">
              <animate attributeName="cy" values={`${80 + (i % 3) * 5};${74 + (i % 3) * 5};${80 + (i % 3) * 5}`} dur={`${1.2 + i * 0.15}s`} repeatCount="indefinite" />
            </circle>
          ))}
          <path d="M0 74 L130 108 L320 114" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2.5" />
        </g>
      )}
      {kind === "control" && (
        <g>
          <path d="M20 118 H300" stroke="rgba(255,255,255,0.25)" />
          <path d="M20 58 H300" stroke="#FCD34D" strokeDasharray="5 5" opacity="0.7" />
          <path
            className="la-d"
            pathLength={1}
            d="M20 118 C40 118 46 30 62 30 C78 30 84 80 100 76 C116 72 122 52 138 56 C154 60 160 62 176 59 C200 56 230 58 300 58"
            fill="none"
            stroke="#FF6B6F"
            strokeWidth="2.4"
          />
          <circle cx="62" cy="30" r="4" fill="#E31E24" />
        </g>
      )}
      {kind === "signal" && (
        <g>
          <path d="M20 112 H300" stroke="rgba(255,255,255,0.25)" />
          <path className="la-d" pathLength={1} d="M40 112 V52 H130 V112" fill="none" stroke="#BFE3FF" strokeWidth="2" />
          <path d="M110 112 V52 H200 V112" fill="rgba(227,30,36,0.18)" stroke="#FF6B6F" strokeWidth="2">
            <animateTransform attributeName="transform" type="translate" values="-40 0;40 0;-40 0" dur="6s" repeatCount="indefinite" />
          </path>
          <path className="la-d" pathLength={1} d="M40 140 L130 92 L220 140" fill="none" stroke="#FCD34D" strokeWidth="1.6" opacity="0.8" />
        </g>
      )}
      {kind === "locus" && (
        <g>
          <path d="M20 75 H300 M200 12 V138" stroke="rgba(255,255,255,0.22)" />
          <path className="la-d" pathLength={1} d="M120 75 C150 75 170 40 176 14" stroke="#FF6B6F" strokeWidth="2.2" />
          <path className="la-d" pathLength={1} d="M120 75 C150 75 170 110 176 136" stroke="#FF6B6F" strokeWidth="2.2" />
          <path className="la-d" pathLength={1} d="M120 75 H40" stroke="#FF6B6F" strokeWidth="2.2" />
          {[
            [120, 75],
            [200, 75],
          ].map(([x, y]) => (
            <path key={x} d={`M${x - 6} ${y - 6}l12 12m0-12l-12 12`} stroke="#FCD34D" strokeWidth="2.2" />
          ))}
          <circle cx="160" cy="75" r="6" stroke="#BFE3FF" strokeWidth="2" />
          <circle cx="168" cy="38" r="4" fill="#E31E24">
            <animate attributeName="cy" values="60;30;60" dur="4s" repeatCount="indefinite" />
          </circle>
        </g>
      )}
      {kind === "bode" && (
        <g>
          <path d="M20 40 H300 M20 112 H300" stroke="rgba(255,255,255,0.18)" />
          <path className="la-d" pathLength={1} d="M20 34 H110 C140 34 150 46 180 62 L300 104" stroke="#FF6B6F" strokeWidth="2.2" />
          <path className="la-d" pathLength={1} d="M20 100 C90 100 140 104 180 124 S260 138 300 138" stroke="#BFE3FF" strokeWidth="1.8" />
          <path d="M236 82 V130" stroke="#FCD34D" strokeDasharray="4 4" />
        </g>
      )}
      {kind === "fourier" && (
        <g>
          <path d="M20 75 H300" stroke="rgba(255,255,255,0.2)" />
          <path d="M30 40 H100 V110 H170 V40 H240 V110 H300" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
          <path
            className="la-d"
            pathLength={1}
            d="M30 75 C34 40 40 34 48 40 C56 46 62 36 70 40 C78 44 84 36 92 42 C96 46 98 60 100 75 C104 110 110 116 118 110 C126 104 132 114 140 110 C148 106 154 114 162 108 C166 104 168 90 170 75 C174 40 180 34 188 40 C196 46 202 36 210 40 C218 44 224 36 232 42 C236 46 238 60 240 75 C244 110 250 116 258 110 C266 104 272 114 280 110 C288 106 294 112 300 106"
            stroke="#FF6B6F"
            strokeWidth="2.2"
          />
        </g>
      )}
      {kind === "sampling" && (
        // A 60 px-period sine sampled every 70 px (below the Nyquist rate):
        // the samples land exactly on the slow 420 px alias, drawn dashed.
        <g>
          <path d="M20 75 H300" stroke="rgba(255,255,255,0.2)" />
          <path className="la-d" pathLength={1} d={wave(60)} stroke="#BFE3FF" strokeWidth="1.6" />
          <path className="la-d" pathLength={1} d={wave(420)} stroke="#FF6B6F" strokeWidth="2" strokeDasharray="5 4" />
          {[0, 1, 2, 3, 4].map((k) => (
            <circle key={k} cx={20 + k * 70} cy={75 - 45 * Math.sin((2 * Math.PI * k * 70) / 60)} r="4" fill="#FCD34D" />
          ))}
        </g>
      )}
      {kind === "missions" && (
        <g>
          <path d="M20 40 H300" stroke="rgba(255,90,95,0.5)" strokeDasharray="5 4" />
          <path
            className="la-d"
            pathLength={1}
            d="M20 92 C30 70 36 108 46 86 C54 70 60 112 70 90 L76 40 L82 40 L88 92 C98 70 104 110 114 88 C124 66 130 108 140 92"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.6"
          />
          <path className="la-d" pathLength={1} d="M160 92 C180 92 186 70 200 70 C214 70 220 112 236 112 C252 112 258 74 272 74 C286 74 292 90 300 90" stroke="#6EE7B7" strokeWidth="2.4" />
          <path d="M146 92 l6 -6 m0 0 l-6 -6 m6 6 h-14" stroke="#FCD34D" strokeWidth="2" />
          <circle cx="292" cy="40" r="11" fill="rgba(110,231,183,0.2)" stroke="#6EE7B7" strokeWidth="2" />
          <path d="M287 40 l4 4 l7 -8" stroke="#6EE7B7" strokeWidth="2.4" />
        </g>
      )}
      {kind === "level" && (
        <g>
          <path d="M0 112 L60 120 L110 104 L160 96 L210 104 L260 88 L320 84 L320 150 L0 150 Z" fill="#3a3027" />
          <path className="la-d" pathLength={1} d="M0 112 L60 120 L110 104 L160 96 L210 104 L260 88 L320 84" fill="none" stroke="#C9B38A" strokeWidth="2" />
          <path d="M0 116 L320 92" stroke="#FCD34D" strokeWidth="1.3" strokeDasharray="6 5" opacity="0.8" />
          <path d="M136 96 L130 60 M136 96 L142 60 M136 96 L136 60" stroke="#F59E0B" strokeWidth="2" />
          <rect x="124" y="52" width="24" height="8" rx="3" fill="#FCD34D" />
          <path className="la-d" pathLength={1} d="M148 56 H258" stroke="#FF6B6F" strokeWidth="1.6" strokeDasharray="5 4" />
          {[[60, 120], [260, 88]].map(([x, y]) => (
            <g key={x}>
              <rect x={x - 3} y={y - 62} width="6" height="62" fill="#f6f3ea" />
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <rect key={k} x={x - 3} y={y - 60 + k * 10} width="6" height="4" fill={k % 2 ? "#111" : "#d32626"} />
              ))}
            </g>
          ))}
          <circle cx="258" cy="56" r="3.5" fill="#FF6B6F">
            <animate attributeName="r" values="3;5;3" dur="1.6s" repeatCount="indefinite" />
          </circle>
        </g>
      )}
      {kind === "generic" && <circle cx="160" cy="75" r="30" fill="none" stroke="#FF6B6F" strokeWidth="2" />}
    </LineArt>
  );
}
