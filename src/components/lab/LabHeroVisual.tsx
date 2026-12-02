import LabArt from "./LabArt";

/**
 * The hub hero's right side: a small "lab console" - the hydraulic jump
 * scene animating, a slider that moves on its own and readouts - with
 * formula chips from across the labs floating around it. Pure markup and
 * CSS; no simulator code loads on the hub.
 */
const CHIPS = [
  { t: "yc = (q²/g)^⅓", c: "left-[-7%] top-[-5%]", d: "0s" },
  { t: "ζ = 0.707", c: "right-[-7%] top-[14%]", d: "-2.3s" },
  { t: "y(t) = x(t) ∗ h(t)", c: "left-[-13%] top-[36%]", d: "-4.1s" },
  { t: "fₛ ≥ 2fₘ", c: "right-[-9%] top-[44%]", d: "-1.2s" },
  { t: "Fr = V / √(gy)", c: "left-[26%] bottom-[-6%]", d: "-3.3s" },
];

export default function LabHeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[520px] lg:mr-0">
      <div aria-hidden="true" className="pointer-events-none absolute inset-[8%] rounded-full bg-red/20 blur-3xl" />
      <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal shadow-[0_40px_100px_-30px_rgba(227,30,36,0.45)] ring-1 ring-white/15">
        {/* window bar */}
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
          <span className="ml-2 font-mono text-[11px] text-white/45">concept-lab / hydraulic-jump</span>
          <span className="ml-auto inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-red">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red" /> Live
          </span>
        </div>
        <div className="aspect-[32/15]">
          <LabArt slug="hydraulic-jump" subject="" />
        </div>
        <div className="grid grid-cols-3 gap-px border-t border-white/10 bg-white/10 font-mono">
          {[
            ["Fr₁", "3.04"],
            ["y₁ → y₂", "0.46 → 1.77"],
            ["ΔE", "0.69 m"],
          ].map(([k, v]) => (
            <div key={k} className="bg-charcoal px-3 py-2.5">
              <p className="text-[9.5px] font-bold uppercase tracking-wider text-white/45">{k}</p>
              <p className="mt-0.5 text-[13px] font-bold text-white">{v}</p>
            </div>
          ))}
        </div>
        <div className="space-y-3 border-t border-white/10 px-4 py-4">
          {[
            ["Discharge q", "lab-demo-slide-a"],
            ["Downstream slope S₂", "lab-demo-slide-b"],
          ].map(([label, anim]) => (
            <div key={label}>
              <p className="text-[11px] font-semibold text-white/70">{label}</p>
              <div className="relative mt-2 h-1 rounded-full bg-white/15">
                <div className={`lab-demo-fill absolute inset-y-0 left-0 rounded-full bg-red ${anim}`} />
              </div>
            </div>
          ))}
        </div>
      </div>
      {CHIPS.map((c) => (
        <span
          key={c.t}
          aria-hidden="true"
          className={`absolute hidden animate-float whitespace-nowrap rounded-full border border-white/15 bg-[#1c1819]/85 px-3 py-1.5 font-mono text-[12px] font-bold text-white/90 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.8)] backdrop-blur sm:block ${c.c}`}
          style={{ animationDelay: c.d }}
        >
          {c.t}
        </span>
      ))}
    </div>
  );
}
