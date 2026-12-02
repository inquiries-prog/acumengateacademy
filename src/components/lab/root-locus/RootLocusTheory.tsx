import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/** Theory under the Root Locus lab. */
export default function RootLocusTheory() {
  return (
    <Article>
      <H2>What the root locus shows</H2>
      <P>
        For a unity-feedback loop with open-loop transfer function K·G(s), the closed-loop poles are the roots of the
        characteristic equation <b>1 + K·G(s) = 0</b>. As the gain K rises from 0 to ∞ those roots move through the
        s-plane. The root locus is the path they trace - and since the poles decide stability and the transient response,
        it shows at a glance how the system behaves at every gain.
      </P>

      <H2>The construction rules</H2>
      <Formula>
        <p>Branches: n (number of open-loop poles); they start at poles and end at zeros or at ∞</p>
        <p>Real axis: on the locus if an odd number of real poles + zeros lie to the right</p>
        <p>Asymptotes: n − m of them, at θ = (2k + 1)·180° / (n − m)</p>
        <p>Centroid: σ = (Σ poles − Σ zeros) / (n − m)</p>
        <p>Breakaway: dK/ds = 0 (points on the locus only)</p>
        <p>Departure: φd = 180° − Σ∠(other poles) + Σ∠(zeros)</p>
        <p>Arrival: φa = 180° + Σ∠(poles) − Σ∠(other zeros)</p>
        <p>jω crossing: from Routh - the K that zeroes a row, then the auxiliary equation for ω</p>
        <p>Magnitude: K = 1 / |G(s)| at any point on the locus</p>
      </Formula>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> Sketch the root locus of G(s) = K / (s(s + 1)(s + 2)) and find the gain at which the system becomes
        unstable. (This is the &ldquo;Three poles&rdquo; preset in the lab.)
      </P>
      <Formula>
        <p>n = 3, m = 0 → 3 asymptotes at 60°, 180°, 300°</p>
        <p>σ = (0 − 1 − 2)/3 = −1</p>
        <p>Real axis: on the locus between 0 and −1, and to the left of −2</p>
        <p>Breakaway: K = −s³ − 3s² − 2s → dK/ds = −(3s² + 6s + 2) = 0 → s = −0.423 (−1.577 is not on the locus)</p>
        <p>Routh on s³ + 3s² + 2s + K: the s¹ row is (6 − K)/3 → marginally stable at <b>K = 6</b></p>
        <p>Auxiliary equation 3s² + 6 = 0 → crossing at <b>ω = √2 = 1.414 rad/s</b></p>
      </Formula>
      <P>Stable for 0 &lt; K &lt; 6. Slide K past 6 in the lab and watch the step response grow.</P>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Count both poles and zeros (real ones only) for the real-axis rule - complex pairs don't change the count.",
          "A root of dK/ds = 0 is a breakaway point only if it lies on the locus: check it with the real-axis rule.",
          "Give departure angles in the range the question asks for (e.g. 0° to 360°): 367° is 7°.",
          "Adding a zero pulls the locus to the left (more stable); adding a pole pushes it to the right.",
        ]}
      />
    </Article>
  );
}
