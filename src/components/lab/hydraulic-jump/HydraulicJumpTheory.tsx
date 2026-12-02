import {
  froude,
  jumpHeadLoss,
  jumpLength,
  sequentDepth,
  specificEnergy,
} from "@/lib/lab/open-channel";

/**
 * The written half of the Hydraulic Jump lab: the theory, where the jump
 * forms, the types of jump and a worked GATE-style example. Rendered on the
 * server, so search engines read it. The worked example's numbers come from
 * the same functions the simulator uses.
 */

const EX = { q: 3, y1: 0.3 };
const ex = (() => {
  const fr1 = froude(EX.q, EX.y1);
  const y2 = sequentDepth(EX.q, EX.y1);
  const e1 = specificEnergy(EX.q, EX.y1);
  const e2 = specificEnergy(EX.q, y2);
  const loss = jumpHeadLoss(EX.y1, y2);
  return { fr1, y2, e1, e2, loss, eff: (e2 / e1) * 100, lj: jumpLength(EX.y1, y2), v1: EX.q / EX.y1 };
})();

function Formula({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-4 overflow-x-auto rounded-2xl bg-charcoal px-5 py-4 font-mono text-[14px] leading-relaxed text-white/90">
      {children}
    </div>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-14 font-display text-display-sm text-charcoal first:mt-0">{children}</h2>;
}

const TYPES = [
  ["1.0 – 1.7", "Undular", "Standing waves on the surface; very little energy lost."],
  ["1.7 – 2.5", "Weak", "Small rollers on the surface; the water downstream is smooth."],
  ["2.5 – 4.5", "Oscillating", "An oscillating jet sends irregular waves downstream - avoid in design."],
  ["4.5 – 9.0", "Steady", "Well balanced and insensitive to tailwater; 45–70% of the energy dissipated."],
  ["> 9.0", "Strong", "Rough and choppy; up to 85% of the energy dissipated."],
];

export default function HydraulicJumpTheory() {
  return (
    <article className="max-w-3xl text-[15px] leading-relaxed text-body sm:text-base">
      <H2>What is a hydraulic jump?</H2>
      <p className="mt-4">
        A hydraulic jump is the sudden rise of the water surface when fast, shallow <b>supercritical</b> flow (Fr &gt; 1)
        changes to slow, deep <b>subcritical</b> flow (Fr &lt; 1). The change can&apos;t happen smoothly, because the
        specific energy curve has a minimum at critical depth: the water would have to gain energy to pass through it. So
        it jumps, in a turbulent roller that conserves <b>momentum</b> but destroys <b>energy</b>.
      </p>
      <p className="mt-4">
        You&apos;ll see one below every spillway and sluice gate - engineers create them deliberately in stilling basins to
        kill the water&apos;s energy before it can scour the riverbed.
      </p>

      <H2>The formulas you need</H2>
      <p className="mt-4">For a wide rectangular channel, per metre width (q = discharge per metre):</p>
      <Formula>
        <p>Critical depth&nbsp;&nbsp;&nbsp;&nbsp;y<sub>c</sub> = (q² / g)<sup>1/3</sup></p>
        <p>Froude number&nbsp;&nbsp;&nbsp;&nbsp;Fr = V / √(g y) = q / √(g y³)</p>
        <p>Normal depth&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;y<sub>n</sub> = (q n / √S)<sup>3/5</sup>&nbsp;&nbsp;(Manning, R ≈ y)</p>
        <p>Sequent depth&nbsp;&nbsp;&nbsp;&nbsp;y<sub>2</sub> / y<sub>1</sub> = ½ (√(1 + 8 Fr<sub>1</sub>²) − 1)</p>
        <p>Head loss&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;ΔE = (y<sub>2</sub> − y<sub>1</sub>)³ / (4 y<sub>1</sub> y<sub>2</sub>)</p>
        <p>Jump length&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;L<sub>j</sub> ≈ 6.9 (y<sub>2</sub> − y<sub>1</sub>)</p>
      </Formula>
      <p>
        The sequent depth comes from momentum: the specific force y²/2 + q²/(g y) is the same on both sides of the jump.
        A useful check: y<sub>1</sub>y<sub>2</sub>(y<sub>1</sub> + y<sub>2</sub>) = 2q²/g.
      </p>

      <H2>Mild or steep? Compare y<sub>n</sub> with y<sub>c</sub></H2>
      <p className="mt-4">
        A slope is <b>mild</b> when its normal depth is above critical depth (y<sub>n</sub> &gt; y<sub>c</sub>, S &lt;
        S<sub>c</sub>) and <b>steep</b> when it is below (y<sub>n</sub> &lt; y<sub>c</sub>, S &gt; S<sub>c</sub>). The
        critical slope for a wide channel is S<sub>c</sub> = g n² / y<sub>c</sub><sup>1/3</sup>. Note that it depends on the
        discharge: the same channel can be mild at one flow and steep at another. Try it in the lab by moving q.
      </p>

      <H2>Where does the jump form?</H2>
      <p className="mt-4">
        On a steep reach flowing into a mild one, compare the sequent depth y<sub>2</sub> of the incoming flow (from
        y<sub>n1</sub>) with the downstream normal depth y<sub>n2</sub>:
      </p>
      <ul className="mt-4 space-y-3">
        <li className="rounded-2xl border border-line bg-white p-4">
          <b className="text-charcoal">y<sub>n2</sub> &gt; y<sub>2</sub> - jump on the steep reach.</b> The tailwater is
          deeper than the jump needs, so it drowns the toe and pushes the jump upstream. After the jump the surface rises
          along an <b>S1</b> curve to meet y<sub>n2</sub> at the break.
        </li>
        <li className="rounded-2xl border border-line bg-white p-4">
          <b className="text-charcoal">y<sub>n2</sub> = y<sub>2</sub> - jump at the break.</b> The two depths match
          exactly.
        </li>
        <li className="rounded-2xl border border-line bg-white p-4">
          <b className="text-charcoal">y<sub>n2</sub> &lt; y<sub>2</sub> - jump on the mild reach.</b> The tailwater
          is too shallow to hold the jump at the break. The supercritical flow carries on down the mild reach along an
          <b> M3</b> curve, slowing and deepening, until it reaches the depth y<sub>1</sub> whose sequent depth equals
          y<sub>n2</sub>. The jump forms there.
        </li>
      </ul>
      <p className="mt-4">
        The lab finds the M3 and S1 curves with the direct-step method, integrating dy/dx = (S<sub>0</sub> − S
        <sub>f</sub>) / (1 − Fr²) - the same method you&apos;d use by hand.
      </p>

      <H2>Types of jump</H2>
      <p className="mt-4">Classified by the upstream Froude number Fr<sub>1</sub> (US Bureau of Reclamation):</p>
      <div className="mt-4 overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-left text-sm">
          <thead className="bg-offwhite text-charcoal">
            <tr>
              <th className="px-4 py-2.5 font-bold">Fr₁</th>
              <th className="px-4 py-2.5 font-bold">Type</th>
              <th className="px-4 py-2.5 font-bold">What it looks like</th>
            </tr>
          </thead>
          <tbody>
            {TYPES.map(([fr, name, what]) => (
              <tr key={name} className="border-t border-line">
                <td className="whitespace-nowrap px-4 py-2.5 font-mono text-charcoal">{fr}</td>
                <td className="px-4 py-2.5 font-semibold text-charcoal">{name}</td>
                <td className="px-4 py-2.5">{what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H2>Worked example</H2>
      <p className="mt-4">
        <b className="text-charcoal">Question.</b> A wide rectangular channel carries {EX.q} m³/s per metre width. A
        hydraulic jump forms where the depth is {EX.y1} m. Find the sequent depth, the head loss and the efficiency of the
        jump. (g = 9.81 m/s²)
      </p>
      <Formula>
        <p>V₁ = q / y₁ = {EX.q} / {EX.y1} = {ex.v1.toFixed(2)} m/s</p>
        <p>Fr₁ = V₁ / √(g y₁) = {ex.v1.toFixed(2)} / √(9.81 × {EX.y1}) = {ex.fr1.toFixed(3)}</p>
        <p>y₂ = ({EX.y1}/2)(√(1 + 8 × {ex.fr1.toFixed(3)}²) − 1) = <b className="text-white">{ex.y2.toFixed(3)} m</b></p>
        <p>ΔE = ({ex.y2.toFixed(3)} − {EX.y1})³ / (4 × {EX.y1} × {ex.y2.toFixed(3)}) = <b className="text-[#FF6B6F]">{ex.loss.toFixed(3)} m</b></p>
        <p>E₁ = y₁ + V₁²/2g = {ex.e1.toFixed(3)} m,&nbsp; E₂ = {ex.e2.toFixed(3)} m</p>
        <p>Efficiency E₂/E₁ = <b className="text-white">{ex.eff.toFixed(1)}%</b>,&nbsp; L<sub>j</sub> ≈ {ex.lj.toFixed(1)} m</p>
      </Formula>
      <p>
        With Fr₁ ≈ {ex.fr1.toFixed(1)} this is a <b>steady jump</b>, and more than half the energy is gone. Check: E₁ − E₂ ={" "}
        {(ex.e1 - ex.e2).toFixed(3)} m, the same as ΔE.
      </p>

      <H2>Common GATE traps</H2>
      <ul className="mt-4 list-disc space-y-2 pl-5">
        <li>Energy is <b>not</b> conserved across a jump - momentum is. Never equate E₁ and E₂.</li>
        <li>
          The jump isn&apos;t always at the slope break - compare y<sub>2</sub> with y<sub>n2</sub> to place it.
        </li>
        <li>Mild/steep depends on discharge through y<sub>c</sub>, not on the slope alone.</li>
        <li>For a rectangular channel, the minimum specific energy is E<sub>min</sub> = 1.5 y<sub>c</sub>.</li>
      </ul>
    </article>
  );
}
