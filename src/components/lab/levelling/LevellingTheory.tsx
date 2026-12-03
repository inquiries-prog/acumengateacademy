import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/** Theory under the Profile Levelling lab. */
export default function LevellingTheory() {
  return (
    <Article>
      <H2>The words in a level book</H2>
      <P>
        A level gives a horizontal <b>line of sight</b>. Its height above the datum is the <b>height of instrument (HI)</b>,
        also called the height of the plane of collimation. The first reading after setting up is a <b>back sight (BS)</b> on a
        point of known reduced level (RL) - a benchmark or a point just levelled. The last reading before moving the level is a{" "}
        <b>fore sight (FS)</b>. Every reading in between is an <b>intermediate sight (IS)</b>. A <b>change point (CP)</b> is a
        firm point that gets a fore sight from one setup and a back sight from the next.
      </P>

      <H2>Height of instrument method</H2>
      <Formula>
        <p>HI = RL of the back-sight point + BS</p>
        <p>RL = HI − IS&nbsp;&nbsp;or&nbsp;&nbsp;RL = HI − FS</p>
        <p>At a change point: new HI = RL(CP) + BS</p>
      </Formula>
      <P>
        Quick to reduce - each RL needs one subtraction - which makes it the method for profile and contour work with many
        intermediate sights. Its weakness is the check: it only checks the BS and FS, not the intermediate RLs, unless you
        add the extra check below.
      </P>

      <H2>Rise and fall method</H2>
      <Formula>
        <p>Compare each reading with the previous one from the same setup:</p>
        <p>previous − current &gt; 0 → rise;&nbsp;&nbsp;&lt; 0 → fall</p>
        <p>RL = previous RL + rise − fall</p>
      </Formula>
      <P>
        Slower, but every RL is checked, because every reading enters a rise or a fall. At a change point compare its{" "}
        <b>fore sight</b> with the reading before it; the next reading is then compared with its <b>back sight</b>.
      </P>

      <H2>The arithmetic checks</H2>
      <Formula>
        <p>ΣBS − ΣFS = ΣRise − ΣFall = Last RL − First RL</p>
        <p>HI method, full check: Σ(HI × number of RLs worked from it) − ΣIS − ΣFS = ΣRL (all but the first)</p>
      </Formula>
      <P>
        Intermediate sights don't appear in ΣBS − ΣFS: each one adds a rise and an equal fall that cancel. That's also why a
        smudged reading can be recovered - a missing BS, FS or IS is pinned down by an RL that survived or by the checks.
      </P>

      <H2>Inverted staff</H2>
      <P>
        To find the level of an overhead point - a bridge soffit, a culvert roof, a ceiling - the staff is held upside down
        with its foot against the point. The reading is booked with a <b>minus sign</b> and the usual formulas still hold:
      </P>
      <Formula>
        <p>RL = HI − (−r) = HI + r</p>
        <p>As a back sight: HI = RL + (−r) = RL − r</p>
      </Formula>

      <H2>Reciprocal levelling</H2>
      <P>
        Across a river or a valley the sights are too long to balance, so the level is set up near A and then near B, and
        both staffs are read each time. Averaging the two apparent differences cancels the collimation error and the
        combined curvature and refraction error:
      </P>
      <Formula>
        <p>H = ½ [ (a₁ − b₁) + (a₂ − b₂) ]</p>
        <p>a, b: readings on the staffs at A and B, with the level near A (₁) and near B (₂)</p>
      </Formula>

      <H2>Curvature and refraction</H2>
      <Formula>
        <p>Curvature correction Cc = −0.0785 d² m (d in km) - grows with d²</p>
        <p>Refraction correction Cr = +0.0112 d² m (≈ 1/7 of curvature)</p>
        <p>Combined C = −0.0673 d² m</p>
      </Formula>

      <H2>Profile levelling and earthwork</H2>
      <P>
        Profile (longitudinal) levelling takes RLs at regular chainages along a centre line - a road, canal or pipe. Plotted,
        they give the <b>longitudinal section</b>. A <b>formation grade</b> is drawn on it; the difference at each peg is the
        depth of cut (ground above formation) or fill (below). Where the two lines cross is a <b>grade point</b>.
      </P>
      <Formula>
        <p>FL(x) = FL₀ + g·x&nbsp;&nbsp;·&nbsp;&nbsp;d = GL − FL</p>
        <p>Level section: A = (B + s·h)·h</p>
        <p>Trapezoidal (end-area) rule: V = L·(A₁ + A₂)/2</p>
        <p>Prismoidal rule: V = (L/3)·(A₁ + 4A₂ + 2A₃ + 4A₄ + … + Aₙ), odd number of sections</p>
      </Formula>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> A level is set up and reads 1.420 on a benchmark of RL 120.000, then 2.360 and 0.880 on two pegs. The
        last peg is a change point; after shifting the level the back sight on it is 1.950 and the fore sight on the end peg is
        2.615. Find the RL of the end peg and check it.
      </P>
      <Formula>
        <p>HI₁ = 120.000 + 1.420 = 121.420</p>
        <p>Peg 1: 121.420 − 2.360 = 119.060&nbsp;&nbsp;·&nbsp;&nbsp;CP: 121.420 − 0.880 = 120.540</p>
        <p>HI₂ = 120.540 + 1.950 = 122.490&nbsp;&nbsp;·&nbsp;&nbsp;End: 122.490 − 2.615 = <b>119.875</b></p>
        <p>Check: ΣBS − ΣFS = (1.420 + 1.950) − (0.880 + 2.615) = −0.125 = 119.875 − 120.000 ✓</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Count locations, not readings: at a change point two readings share one peg. Ten readings with one shift are nine points.",
          "Intermediate sights never enter ΣBS − ΣFS.",
          "An inverted staff reading is negative - put the sign in before you add or subtract.",
          "Rise and fall compares readings from the same setup only: after a change point, start from its back sight.",
          "A bigger staff reading means lower ground.",
          "Reciprocal levelling cancels collimation, curvature and refraction errors - but only if conditions are the same for both setups.",
        ]}
      />
    </Article>
  );
}
