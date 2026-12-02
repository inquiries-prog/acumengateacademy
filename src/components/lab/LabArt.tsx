import LineArt from "@/components/art/LineArt";

/**
 * Small line-art previews for the lab cards: a glimpse of what each
 * simulator draws, in the site's animated line-art style (draws itself in,
 * then a gentle loop).
 */
export default function LabArt({ slug, subject }: { slug: string; subject: string }) {
  const kind = slug === "hydraulic-jump" ? "jump" : /control/i.test(subject) ? "control" : /signal/i.test(subject) ? "signal" : "generic";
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
      {kind === "generic" && <circle cx="160" cy="75" r="30" fill="none" stroke="#FF6B6F" strokeWidth="2" />}
    </LineArt>
  );
}
