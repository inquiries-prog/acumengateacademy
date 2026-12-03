import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/** Theory under the ECE Workbench: the GATE EC formula behind each stage. */
export function EceWorkbenchTheory() {
  return (
    <Article>
      <H2>One receiver, eight GATE subjects</H2>
      <P>
        GATE tests Electronic Devices, Analog, Networks, Digital, Signals, Communications, EM and Control as separate
        papers-within-a-paper. In a real radio they form one chain, and a mistake in one stage shows up stages later. The
        workbench links stages only where a real quantity flows: g<sub>m</sub> sets the amplifier gain, the amplifier
        output is the ADC input, bits × sample rate is the bit rate, the modulation sets the bandwidth the IF tank must
        pass, and the antenna match sets the signal the PLL locks to.
      </P>

      <H2>Devices and analog (stages 1-2)</H2>
      <Formula>
        <p>V_th = φ_ms + 2φ_F + γ√(2φ_F),  φ_F = (kT/q)ln(N_A/n_i),  γ = √(2qε_si N_A)/C_ox</p>
        <p>Saturation (V_DS ≥ V_ov): I_D = ½µnC_ox(W/L)V_ov²,  g_m = 2I_D/V_ov,  r_o = 1/(λI_D)</p>
        <p>Common source: A_v = −g_m(R_D ‖ r_o); the Q-point V_DS must leave room to swing both ways</p>
      </Formula>

      <H2>Networks and digital (stages 3-4)</H2>
      <Formula>
        <p>Parallel RLC: f₀ = 1/(2π√LC),  Q = R√(C/L),  BW = f₀/Q   (series RLC: Q = (1/R)√(L/C))</p>
        <p>Full-scale sine: SQNR = 6.02N + 1.76 dB; a smaller signal loses 20·log(A/A_FS) dB</p>
        <p>Setup: T_clk ≥ t_cq + t_pd + t_su.   Hold: t_cq + t_cd ≥ t_h - the clock period can&apos;t fix hold</p>
      </Formula>

      <H2>Signals and communications (stages 5-6)</H2>
      <Formula>
        <p>No aliasing if f_s &gt; 2f_m; otherwise f_m appears at |f_m − k·f_s| (folded below f_s/2)</p>
        <p>R_b = f_s × N,  R_s = R_b/log₂M,  raised cosine passband B_T = R_s(1 + α)</p>
        <p>BPSK and Gray QPSK: P_b = Q(√(2E_b/N₀)).  Shannon: C = B·log₂(1 + SNR)</p>
      </Formula>

      <H2>EM and control (stages 7-8)</H2>
      <Formula>
        <p>Γ = (z_L − 1)/(z_L + 1),  VSWR = (1 + |Γ|)/(1 − |Γ|),  delivered power = 1 − |Γ|²</p>
        <p>Moving d towards the generator rotates Γ by −4πd/λ; a short stub adds y = −j·cot(2πl/λ)</p>
        <p>Type-2 PLL: s² + K_vK_p s + K_vK_i = 0 → ω_n = √(K_vK_i), ζ = (K_p/2)√(K_v/K_i); delay costs ωτ of phase</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "6.02N + 1.76 dB is for a full-scale sine. A random or smaller signal has a different SQNR - compute signal power over Δ²/12.",
          "QPSK has the same bit error rate as BPSK for the same Eb/N0, at half the bandwidth.",
          "Parallel and series RLC have opposite Q formulas: a larger R raises the Q of a parallel tank but lowers a series one.",
          "Zmax on a line is Z₀·VSWR at a voltage maximum; Zmin = Z₀/VSWR at a minimum, λ/4 away.",
          "A type-1 loop follows a ramp with error 1/Kv; a type-2 loop (like a PLL) follows it with zero error.",
        ]}
      />
    </Article>
  );
}

/** Theory under the EE Workbench. */
export function EeWorkbenchTheory() {
  return (
    <Article>
      <H2>One drive system, eight GATE subjects</H2>
      <P>
        A variable-speed drive touches almost every GATE EE subject. The workbench connects them only where the physics
        does: the inductor from stage 1 is the boost converter&apos;s inductor; the transformer&apos;s secondary voltage feeds
        the load and the rectifier; the inverter drives the motor; and the wattmeters measure the motor&apos;s own current
        and power factor.
      </P>

      <H2>Magnetics and machines (stages 1, 2, 6)</H2>
      <Formula>
        <p>ℛ = l_c/(µ₀µ_rA) + l_g/(µ₀A),  L = N²/ℛ,  B = NI/(ℛA) - the gap dominates ℛ and prevents saturation</p>
        <p>Regulation ≈ R cos φ ± X sin φ (+ lagging, − leading); zero when tan φ = R/X leading</p>
        <p>Induction motor: N_s = 120f/P,  T_max = 3V²/(2ω_s[R₁ + √(R₁² + X²)]),  s_maxT = R₂′/√(R₁² + X²)</p>
      </Formula>

      <H2>Power systems and circuits (stages 3-4)</H2>
      <Formula>
        <p>Swing: (2H/ω_s)·d²δ/dt² = P_m − P_e.  Fault at the terminals: P_e = 0 until cleared</p>
        <p>cos δ_cr = (π − 2δ₀)sin δ₀ − cos δ₀,  t_cr = √(4H(δ_cr − δ₀)/(ω_s P_m))</p>
        <p>Floating star: V_n′n = Σ(V/Z)/Σ(1/Z) (Millman); a 4-wire neutral holds it at zero</p>
      </Formula>

      <H2>Power electronics, measurement and control (stages 5, 7, 8)</H2>
      <Formula>
        <p>3-phase full converter: V_dc = 1.35·V_LL·cos α.  Boost CCM: V_o = V_in/(1 − D),  L_crit = D(1 − D)²R/(2f_s)</p>
        <p>SPWM: V_LL1(rms) = 0.612·m_a·V_dc;  phase V1(rms) = m_a·V_dc/(2√2)</p>
        <p>Two-wattmeter: W₁,₂ = V_L I_L cos(30° ∓ φ),  tan φ = √3(W₁ − W₂)/(W₁ + W₂)</p>
        <p>PI speed loop on 1/(Js + B): Js² + (B + K_p)s + K_i = 0; a sensor lag reduces phase margin</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Power into a resistive load uses the rms voltage, not the average - a bridge rectifier on R draws the full V²/R.",
          "R₂′ moves the slip of maximum torque but not its value; for maximum starting torque set R₂′ = √(R₁² + X²).",
          "W₂ goes negative when φ > 60° (pf below 0.5); it reads zero at exactly pf 0.5.",
          "At constant V/f and constant torque, the slip speed (N_s − N) stays the same, not the slip.",
          "A CT's secondary must never be opened under load: the core saturates and the voltage soars.",
        ]}
      />
    </Article>
  );
}
