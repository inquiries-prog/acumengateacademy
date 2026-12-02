import { margins } from "@/lib/lab/control";
import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/** Theory under the Bode & Nyquist lab. The example's numbers come from the lab's own maths. */
const ex = margins({ K: 1, type: 1, poles: [1, 2], zeros: [], delay: 0 });

export default function BodeNyquistTheory() {
  return (
    <Article>
      <H2>Frequency response in one picture</H2>
      <P>
        Put a sinusoid of frequency ω into a stable system and, once the transient dies away, a sinusoid of the same
        frequency comes out - scaled by |G(jω)| and shifted by ∠G(jω). The Bode plot draws those two numbers against log ω;
        the Nyquist plot draws G(jω) itself as a curve in the complex plane. Both answer the same question:{" "}
        <b>how close is the loop to instability?</b>
      </P>

      <H2>Straight-line rules for Bode plots</H2>
      <Formula>
        <p>Gain K: a flat line at 20·log₁₀K dB</p>
        <p>Integrator 1/s: −20 dB/decade through 0 dB at ω = 1, phase −90°</p>
        <p>Pole (1 + s/p): flat to ω = p, then −20 dB/decade; phase 0° → −90° (−45° at p)</p>
        <p>Zero (1 + s/z): flat to ω = z, then +20 dB/decade; phase 0° → +90°</p>
        <p>Delay e^(−sτ): no change in magnitude, phase −ωτ (rad)</p>
        <p>The real curve is 3 dB below the asymptote corner for a single pole</p>
      </Formula>

      <H2>Margins</H2>
      <Formula>
        <p>Gain crossover ωgc: |L(jωgc)| = 1 (0 dB) → PM = 180° + ∠L(jωgc)</p>
        <p>Phase crossover ωpc: ∠L(jωpc) = −180° → GM = −20·log₁₀|L(jωpc)| dB</p>
        <p>Stable (minimum-phase loop) ⇔ PM &gt; 0 and GM &gt; 0</p>
        <p>Nyquist: Z = P + N (N = clockwise encirclements of −1, P = open-loop RHP poles)</p>
      </Formula>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> For L(s) = 2 / (s(s + 1)(s + 2)), find the phase crossover frequency, the gain margin and the phase
        margin. (In Bode form this is 1 / (s(1 + s)(1 + s/2)) - the &ldquo;Type 1, two poles&rdquo; preset.)
      </P>
      <Formula>
        <p>∠L = −90° − tan⁻¹ω − tan⁻¹(ω/2) = −180° → tan⁻¹ω + tan⁻¹(ω/2) = 90° → ω² / 2 = 1</p>
        <p>ωpc = √2 = <b>{ex.wpc!.toFixed(3)} rad/s</b></p>
        <p>|L(j√2)| = 2 / (√2 · √3 · √6) = 1/3 → GM = 20·log₁₀3 = <b>{ex.gmDb!.toFixed(2)} dB</b></p>
        <p>|L(jω)| = 1 → ωgc = {ex.wgc!.toFixed(3)} rad/s → PM = <b>{ex.pm!.toFixed(1)}°</b></p>
      </Formula>
      <P>So the gain can be raised 3× (to K = 6) before the closed loop becomes unstable - the same K = 6 the root locus gives.</P>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "GM and PM are positive for a stable minimum-phase loop; a negative value means unstable.",
          "Read the phase crossover where the phase is −180°, not where the magnitude is 0 dB.",
          "A time delay never changes the magnitude plot - only the phase.",
          "For type-1 loops the Nyquist plot starts at infinity along −90°; the small indentation around s = 0 closes it.",
          "Count encirclements of −1, not of the origin, and check whether the open loop has RHP poles (P ≠ 0).",
        ]}
      />
    </Article>
  );
}
