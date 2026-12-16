import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/** Theory under the 3-D Structures lab. */
export default function StructuresTheory() {
  return (
    <Article>
      <H2>RC beams: flexure (IS 456, limit state)</H2>
      <P>
        Concrete cracks at a tiny tensile stress, fcr = 0.7√fck, so in a working beam the steel carries all the tension. At collapse
        the concrete stress block has resultant 0.36fck·b·xu at 0.42xu from the top.
      </P>
      <Formula>
        <p>Cracking moment: Mcr = fcr·I/yt (gross section)</p>
        <p>Neutral axis: 0.36fck·b·xu = 0.87fy·Ast → xu = 0.87fy·Ast/(0.36fck·b)</p>
        <p>xu,max/d = 0.53 (Fe250), 0.48 (Fe415), 0.46 (Fe500)</p>
        <p>xu &lt; xu,max: under-reinforced (steel yields, ductile) · xu &gt; xu,max: over-reinforced (concrete crushes, brittle)</p>
        <p>Mu = 0.87fy·Ast(d − 0.42xu) · Mu,lim = 0.138fck·bd² (Fe415)</p>
      </Formula>

      <H2>RC beams: shear</H2>
      <Formula>
        <p>Nominal shear stress τv = Vu/(bd) - must not exceed τc,max (2.8 MPa for M20, 3.1 for M25)</p>
        <p>Concrete: Vc = τc·b·d, τc from IS 456 Table 19 (it rises with pt = 100Ast/bd)</p>
        <p>Vertical stirrups: Vus = 0.87fy·Asv·d/sv for the excess Vu − Vc</p>
        <p>Minimum stirrups: Asv/(b·sv) ≥ 0.4/(0.87fy); spacing ≤ 0.75d or 300 mm</p>
      </Formula>

      <H2>Shear strength of soil</H2>
      <Formula>
        <p>Mohr-Coulomb: τf = c + σ tan φ (effective stresses for drained behaviour)</p>
        <p>Triaxial at failure: σ₁ = σ₃ tan²(45° + φ/2) + 2c tan(45° + φ/2)</p>
        <p>Failure plane at 45° + φ/2 to the major principal plane</p>
        <p>Unconfined (σ₃ = 0): qu = 2c tan(45° + φ/2); saturated clay, φu = 0: cu = qu/2</p>
        <p>UU: total stresses, φu = 0 · CU: pore pressure measured · CD: drained, c′ and φ′</p>
      </Formula>

      <H2>Columns: buckling</H2>
      <Formula>
        <p>Euler: Pcr = π²EI_min/Le² · critical stress σcr = π²E/(Le/r)²</p>
        <p>Le: pinned-pinned L · fixed-fixed 0.5L · fixed-pinned 0.7L · fixed-free 2L</p>
        <p>Valid only for slender columns: short ones yield first at A·fy</p>
      </Formula>

      <H2>Trusses</H2>
      <Formula>
        <p>Plane truss determinacy: m + r = 2j (determinate) · &lt; 2j mechanism · &gt; 2j redundant</p>
        <p>Method of joints: ΣFx = ΣFy = 0 at each joint · method of sections: ΣM = 0 about a cut</p>
        <p>Zero-force: two non-collinear members at an unloaded joint → both zero; three members, two collinear, unloaded joint → the third is zero</p>
      </Formula>

      <H2>Worked example: triaxial test</H2>
      <P>
        <b>Question.</b> A c-φ soil (c = 20 kPa, φ = 28°) is tested at σ₃ = 100 kPa. Find σ₁ at failure and the failure plane.
      </P>
      <Formula>
        <p>tan(45° + 14°) = tan 59° = 1.664 → σ₁ = 100 × 1.664² + 2 × 20 × 1.664 = 276.9 + 66.6 = 343.5 kPa</p>
        <p>Failure plane at 59° to the horizontal (the major principal plane)</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Use d (effective depth), not D, in τv = V/bd and in Mu.",
          "In an extension test the axial stress is the minor principal stress - the failure plane angle is then measured from the vertical.",
          "Buckling uses I_min unless the weak axis is braced.",
          "A truss member can be zero-force under one loading and carry load under another - it isn't redundant.",
        ]}
      />
    </Article>
  );
}
