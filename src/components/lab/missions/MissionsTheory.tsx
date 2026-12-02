import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/** Theory under the Hardware Missions lab: the GATE ideas behind each stage. */
export default function MissionsTheory() {
  return (
    <Article>
      <H2>Why these missions</H2>
      <P>
        GATE tests circuits, signals and control as separate subjects, but in a real product they form one chain: a
        sensor, an analog front-end, a filter, an ADC, then a controller or a DSP algorithm. A fault anywhere shows up at
        the end. Each mission makes you fix the chain stage by stage, using the formulas you&apos;d use in the exam.
      </P>

      <H2>Stage 1: clippers and clampers</H2>
      <Formula>
        <p>Positive clipper with reference V_R: output limited to V_R + V_γ (V_γ ≈ 0.7 V for silicon)</p>
        <p>Double clipper: output confined to [V_ref − V_d, V_ref + V_d]</p>
        <p>Bias the signal so its whole swing fits inside the limits - otherwise it distorts</p>
      </Formula>

      <H2>Stage 2: second-order RLC filters</H2>
      <Formula>
        <p>Series RLC low-pass (output across C): ω₀ = 1/√(LC), ζ = (R/2)√(C/L)</p>
        <p>|H(jω)| = 1 / √[(1 − u²)² + (2ζu)²], u = ω/ω₀ → −40 dB/decade above ω₀</p>
        <p>Parallel RLC: resonance at the same ω₀, Q = R√(C/L); the tank's impedance peaks at R</p>
        <p>Sampling: fs &gt; 2·f_max, or anything above fs/2 folds to |f − k·fs|</p>
      </Formula>

      <H2>Stage 3: PD control and FIR filters</H2>
      <Formula>
        <p>Plant 1/(Js² + Bs) with PD control K_p + K_d s, unity feedback:</p>
        <p>Js² + (B + K_d)s + K_p = 0 → ωn = √(K_p/J), ζ = (B + K_d)/(2√(J K_p))</p>
        <p>T(s) = (K_d s + K_p)/(Js² + (B + K_d)s + K_p) has a zero at −K_p/K_d - it adds overshoot</p>
        <p>M-tap moving average: y[n] = (1/M)Σx[n − k], delay (M − 1)/2 samples, nulls at k·fs/M</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Mp = e^(−πζ/√(1−ζ²)) assumes no zeros. A PD controller adds one, so the real overshoot is higher.",
          "Derivative action adds damping; proportional gain raises ωn and speed (and lowers ζ).",
          "Sampling faster removes aliasing, but the noise is still there - it must be filtered digitally.",
          "A moving-average filter is a low-pass FIR with a linear phase - and it smears sharp features like the QRS complex.",
        ]}
      />
    </Article>
  );
}
