import { secondOrderMetrics } from "@/lib/lab/control";
import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/** Theory under the Step Response lab. The example's numbers come from the lab's own maths. */
const ex = secondOrderMetrics(0.6, 5);

export default function StepResponseTheory() {
  return (
    <Article>
      <H2>The standard second-order system</H2>
      <P>
        Most GATE time-response questions reduce to G(s) = ωn² / (s² + 2ζωn s + ωn²): a mass on a spring with a damper, an
        RLC circuit, a motor with position feedback. Two numbers describe it completely - the <b>damping ratio ζ</b> and
        the <b>undamped natural frequency ωn</b>.
      </P>
      <Formula>
        <p>Poles&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;s = −ζωn ± jωn√(1 − ζ²) = −σ ± jωd</p>
        <p>Peak overshoot Mp = e^(−πζ / √(1 − ζ²))</p>
        <p>Peak time&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;tp = π / ωd</p>
        <p>Rise time&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;tr = (π − θ) / ωd,&nbsp; θ = cos⁻¹ζ</p>
        <p>Settling time&nbsp;&nbsp;ts ≈ 4 / (ζωn) (2%),&nbsp; 3 / (ζωn) (5%)</p>
      </Formula>

      <H2>Reading the s-plane</H2>
      <P>
        For 0 &lt; ζ &lt; 1 the poles sit on a circle of radius ωn. Their angle from the negative real axis is θ = cos⁻¹ζ,
        their distance from the jω axis is σ = ζωn (which sets the decay and the settling time) and their height is ωd
        (which sets how fast it rings). Poles on the same line through the origin share the same ζ, and so the same
        overshoot.
      </P>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> A unity-feedback system has ζ = 0.6 and ωn = 5 rad/s. Find Mp, tp, tr and the 2% settling time.
      </P>
      <Formula>
        <p>ωd = 5√(1 − 0.36) = {ex.wd!.toFixed(3)} rad/s,&nbsp; θ = cos⁻¹0.6 = {ex.theta!.toFixed(2)}°</p>
        <p>Mp = e^(−π×0.6/0.8) = <b>{ex.mp!.toFixed(2)}%</b></p>
        <p>tp = π/{ex.wd!.toFixed(3)} = <b>{ex.tp!.toFixed(3)} s</b></p>
        <p>tr = (π − 0.9273)/{ex.wd!.toFixed(3)} = <b>{ex.tr100!.toFixed(3)} s</b></p>
        <p>ts ≈ 4/(0.6 × 5) = <b>{ex.ts2Approx!.toFixed(3)} s</b>&nbsp; (exact 2% time: {ex.ts2!.toFixed(3)} s)</p>
      </Formula>
      <P>Set ζ = 0.6 and ωn = 5 in the lab above to see each of these on the curve.</P>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Overshoot depends only on ζ. Doubling ωn halves tp and ts but leaves Mp unchanged.",
          "θ is measured from the negative real axis: ζ = cos θ, not sin θ.",
          "4/ζωn is an approximation for the 2% band; if a question defines settling differently, use its definition.",
          "The final value is G(0) for a unit step - check the numerator; 10/(s² + s + 1) settles at 10, not 1.",
          "ζ = 0.707 gives about 4.3% overshoot - a common design target, not zero overshoot.",
        ]}
      />
    </Article>
  );
}
