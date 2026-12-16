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
    "linear-algebra": "linalg",
    calculus: "calc",
    "differential-equations": "ode",
    "vector-calculus": "vector",
    "complex-analysis": "complex",
    "probability-statistics": "prob",
    "structures-3d": "struct3d",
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
      {kind === "linalg" && (
        <g>
          {[-3, -2, -1, 0, 1, 2, 3].map((k) => (
            <g key={k} stroke="rgba(124,196,255,0.2)">
              <path d={`M${160 + k * 34 - 90} 150 L${160 + k * 34 + 90} 0`} />
              <path d={`M0 ${75 + k * 26 + 40} L320 ${75 + k * 26 - 40}`} />
            </g>
          ))}
          <path className="la-d" pathLength={1} d="M160 75 L236 33" stroke="#7CC4FF" strokeWidth="2.6" />
          <path className="la-d" pathLength={1} d="M160 75 L118 25" stroke="#C4B5FD" strokeWidth="2.6" />
          <path className="la-d" pathLength={1} d="M160 75 L250 118" stroke="#FCD34D" strokeWidth="2.6" strokeDasharray="5 4" />
          <circle cx="160" cy="75" r="4" fill="#FF6B6F" />
        </g>
      )}
      {kind === "calc" && (
        <g>
          <path d="M20 120 H300" stroke="rgba(255,255,255,0.2)" />
          <path className="la-d" pathLength={1} d="M24 118 C70 20 120 20 150 70 S230 140 296 30" stroke="#FFFFFF" strokeWidth="2" opacity="0.8" />
          <path className="la-d" pathLength={1} d="M60 92 L270 58" stroke="#7CC4FF" strokeWidth="1.8" strokeDasharray="5 4" />
          <path className="la-d" pathLength={1} d="M150 88 L262 70" stroke="#6EE7B7" strokeWidth="2" />
          <circle cx="206" cy="79" r="4" fill="#6EE7B7" />
          <circle cx="60" cy="92" r="4" fill="#FCD34D" />
          <circle cx="270" cy="58" r="4" fill="#FCD34D" />
        </g>
      )}
      {kind === "ode" && (
        <g>
          <path d="M20 75 H300" stroke="rgba(255,255,255,0.2)" />
          <path className="la-d" pathLength={1} d="M20 75 L22 27.5 L24 32.7 L26 40.0 L28 49.0 L30 59.1 L32 69.7 L34 80.2 L36 89.8 L38 98.3 L40 105.0 L42 109.7 L44 112.2 L46 112.5 L48 110.6 L50 106.7 L52 101.2 L54 94.5 L56 86.9 L58 79.0 L60 71.1 L62 63.9 L64 57.6 L66 52.6 L68 49.0 L70 47.1 L72 46.9 L74 48.4 L76 51.2 L78 55.4 L80 60.4 L82 66.1 L84 72.0 L86 77.9 L88 83.3 L90 88.0 L92 91.8 L94 94.5 L96 95.9 L98 96.0 L100 95.0 L102 92.8 L104 89.7 L106 85.9 L108 81.7 L110 77.2 L112 72.8 L114 68.8 L116 65.2 L118 62.4 L120 60.4 L122 59.4 L124 59.3 L126 60.0 L128 61.7 L130 64.0 L132 66.8 L134 70.0 L136 73.3 L138 76.6 L140 79.7 L142 82.3 L144 84.4 L146 85.9 L148 86.7 L150 86.8 L152 86.2 L154 85.0 L156 83.3 L158 81.1 L160 78.7 L162 76.2 L164 73.8 L166 71.5 L168 69.5 L170 67.9 L172 66.8 L174 66.2 L176 66.2 L178 66.6 L180 67.5 L182 68.8 L184 70.4 L186 72.2 L188 74.1 L190 75.9 L192 77.6 L194 79.1 L196 80.3 L198 81.1 L200 81.6 L202 81.6 L204 81.3 L206 80.6 L208 79.6 L210 78.4 L212 77.1 L214 75.7 L216 74.3 L218 73.0 L220 71.9 L222 71.0 L224 70.4 L226 70.1 L228 70.0 L230 70.3 L232 70.8 L234 71.5 L236 72.4 L238 73.4 L240 74.5 L242 75.5 L244 76.5 L246 77.3 L248 78.0 L250 78.4 L252 78.7 L254 78.7 L256 78.5 L258 78.1 L260 77.6 L262 76.9 L264 76.2 L266 75.4 L268 74.6 L270 73.9 L272 73.3 L274 72.8 L276 72.4 L278 72.2 L280 72.2 L282 72.4 L284 72.6 L286 73.1 L288 73.6 L290 74.1 L292 74.7 L294 75.3 L296 75.8 L298 76.3 L300 76.7" stroke="#FF6B6F" strokeWidth="2.2" />
          <path d="M20 25 C110 50 200 66 300 72 M20 125 C110 100 200 84 300 78" stroke="rgba(196,181,253,0.5)" strokeDasharray="4 4" />
        </g>
      )}
      {kind === "vector" && (
        <g>
          <path d="M40 25 L46.2 10.2 M40 55 L42.6 39.2 M40 85 L38.7 69.1 M40 115 L34.9 99.8 M40 145 L31.9 131.2 M80 25 L88.5 11.4 M80 55 L83.9 39.5 M80 85 L78.0 69.1 M80 115 L72.8 100.7 M80 145 L69.5 133.0 M120 25 L131.4 15.9 M120 55 L125.3 44.3 M120 85 L117.2 73.8 M120 115 L110.4 105.4 M120 145 L106.1 137.1 M160 25 L172.7 25.0 M160 55 L168.7 55.0 M160 85 L152.7 85.0 M160 115 L148.7 115.0 M160 145 L144.7 145.0 M200 25 L211.4 34.1 M200 55 L205.3 65.7 M200 85 L197.2 96.2 M200 115 L190.4 124.6 M200 145 L186.1 152.9 M240 25 L248.5 38.6 M240 55 L243.9 70.5 M240 85 L238.0 100.9 M240 115 L232.8 129.3 M240 145 L229.5 157.0 M280 25 L286.2 39.8 M280 55 L282.6 70.8 M280 85 L278.7 100.9 M280 115 L274.9 130.2 M280 145 L271.9 158.8" stroke="rgba(124,196,255,0.6)" strokeWidth="1.6" strokeLinecap="round" />
          <circle className="la-d" pathLength={1} cx="160" cy="75" r="46" fill="none" stroke="#FF6B6F" strokeWidth="2.2" />
          <g stroke="#FCD34D" strokeWidth="3">
            <path d="M160 61 V89 M146 75 H174" />
            <animateTransform attributeName="transform" type="rotate" from="0 160 75" to="-360 160 75" dur="6s" repeatCount="indefinite" />
          </g>
        </g>
      )}
      {kind === "complex" && (
        <g>
          <path d="M20 75 H300 M160 10 V140" stroke="rgba(255,255,255,0.2)" />
          <circle className="la-d" pathLength={1} cx="160" cy="75" r="52" fill="none" stroke="#7CC4FF" strokeWidth="2.4" />
          <path d="M140 52 l14 14 m0 -14 l-14 14" stroke="#FF6B6F" strokeWidth="3" />
          <path d="M238 92 l14 14 m0 -14 l-14 14" stroke="rgba(255,255,255,0.6)" strokeWidth="3" />
          <path d="M212 70 l-6 10 l10 -2" stroke="#7CC4FF" strokeWidth="2" />
        </g>
      )}
      {kind === "prob" && (
        <g>
          <path d="M20 128 H300" stroke="rgba(255,255,255,0.25)" />
          <path d="M118 128 L118 70.4 L120 67.6 L122 64.9 L124 62.2 L126 59.5 L128 56.9 L130 54.4 L132 51.9 L134 49.6 L136 47.3 L138 45.2 L140 43.2 L142 41.3 L144 39.6 L146 38.1 L148 36.8 L150 35.7 L152 34.7 L154 34.0 L156 33.4 L158 33.1 L160 33.0 L162 33.1 L164 33.4 L166 34.0 L168 34.7 L170 35.7 L172 36.8 L174 38.1 L176 39.6 L178 41.3 L180 43.2 L182 45.2 L184 47.3 L186 49.6 L188 51.9 L190 54.4 L192 56.9 L194 59.5 L196 62.2 L198 64.9 L200 67.6 L202 70.4 L202 128 Z" fill="rgba(252,211,77,0.35)" />
          <path className="la-d" pathLength={1} d="M20 128 L22 127.6 L24 127.5 L26 127.4 L28 127.3 L30 127.2 L32 127.1 L34 126.9 L36 126.8 L38 126.6 L40 126.4 L42 126.2 L44 125.9 L46 125.6 L48 125.3 L50 124.9 L52 124.5 L54 124.1 L56 123.6 L58 123.0 L60 122.4 L62 121.8 L64 121.0 L66 120.2 L68 119.4 L70 118.4 L72 117.4 L74 116.3 L76 115.1 L78 113.9 L80 112.5 L82 111.1 L84 109.5 L86 107.9 L88 106.1 L90 104.3 L92 102.4 L94 100.4 L96 98.2 L98 96.0 L100 93.8 L102 91.4 L104 88.9 L106 86.4 L108 83.9 L110 81.2 L112 78.6 L114 75.9 L116 73.1 L118 70.4 L120 67.6 L122 64.9 L124 62.2 L126 59.5 L128 56.9 L130 54.4 L132 51.9 L134 49.6 L136 47.3 L138 45.2 L140 43.2 L142 41.3 L144 39.6 L146 38.1 L148 36.8 L150 35.7 L152 34.7 L154 34.0 L156 33.4 L158 33.1 L160 33.0 L162 33.1 L164 33.4 L166 34.0 L168 34.7 L170 35.7 L172 36.8 L174 38.1 L176 39.6 L178 41.3 L180 43.2 L182 45.2 L184 47.3 L186 49.6 L188 51.9 L190 54.4 L192 56.9 L194 59.5 L196 62.2 L198 64.9 L200 67.6 L202 70.4 L204 73.1 L206 75.9 L208 78.6 L210 81.2 L212 83.9 L214 86.4 L216 88.9 L218 91.4 L220 93.8 L222 96.0 L224 98.2 L226 100.4 L228 102.4 L230 104.3 L232 106.1 L234 107.9 L236 109.5 L238 111.1 L240 112.5 L242 113.9 L244 115.1 L246 116.3 L248 117.4 L250 118.4 L252 119.4 L254 120.2 L256 121.0 L258 121.8 L260 122.4 L262 123.0 L264 123.6 L266 124.1 L268 124.5 L270 124.9 L272 125.3 L274 125.6 L276 125.9 L278 126.2 L280 126.4 L282 126.6 L284 126.8 L286 126.9 L288 127.1 L290 127.2 L292 127.3 L294 127.4 L296 127.5 L298 127.6 L300 127.6" stroke="#7CC4FF" strokeWidth="2.2" />
          <path d="M160 30 V128" stroke="#FF6B6F" strokeDasharray="4 4" />
        </g>
      )}
      {kind === "struct3d" && (
        <g>
          <path d="M40 112 L60 96 L280 96 L260 112 Z" fill="rgba(124,196,255,0.18)" stroke="rgba(124,196,255,0.5)" />
          <path d="M40 112 L260 112 L260 124 L40 124 Z" fill="rgba(255,90,95,0.25)" stroke="rgba(255,90,95,0.6)" />
          <path className="la-d" pathLength={1} d="M60 96 L100 50 L140 96 L180 50 L220 96 L260 50 L280 96" fill="none" stroke="#FCD34D" strokeWidth="2.2" />
          <path className="la-d" pathLength={1} d="M100 50 L260 50" fill="none" stroke="#7CC4FF" strokeWidth="2.2" />
          <path d="M150 112 l3 10 M170 112 l2 12 M190 112 l-2 9" stroke="#0b0f17" strokeWidth="2" />
          <path d="M34 124 l12 14 h-24 Z M266 124 l12 14 h-24 Z" fill="#9aa3b2" />
        </g>
      )}
      {kind === "generic" && <circle cx="160" cy="75" r="30" fill="none" stroke="#FF6B6F" strokeWidth="2" />}
    </LineArt>
  );
}
