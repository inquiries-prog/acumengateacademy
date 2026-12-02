import { gibbsOvershoot } from "@/lib/lab/signals";
import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/** Theory under the Fourier Series & Gibbs lab. */
export default function FourierSeriesTheory() {
  return (
    <Article>
      <H2>The idea</H2>
      <P>
        A periodic signal with period T (and fundamental frequency ω₀ = 2π/T) can be written as a DC value plus sinusoids
        at ω₀, 2ω₀, 3ω₀… - its <b>harmonics</b>. The Fourier series finds how much of each harmonic the signal contains.
      </P>
      <Formula>
        <p>Trigonometric: f(t) = a₀ + Σ [aₙ cos nω₀t + bₙ sin nω₀t]</p>
        <p>a₀ = (1/T)∫ f dt,&nbsp; aₙ = (2/T)∫ f cos nω₀t dt,&nbsp; bₙ = (2/T)∫ f sin nω₀t dt</p>
        <p>Exponential: f(t) = Σ cₙ e^(jnω₀t),&nbsp; cₙ = (1/T)∫ f e^(−jnω₀t) dt</p>
        <p>Parseval: (1/T)∫ |f|² dt = Σ |cₙ|² = a₀² + ½Σ(aₙ² + bₙ²)</p>
      </Formula>

      <H2>Symmetry shortcuts</H2>
      <Formula>
        <p>Even f(−t) = f(t): only a₀ and cosine terms</p>
        <p>Odd f(−t) = −f(t): only sine terms</p>
        <p>Half-wave symmetric f(t − T/2) = −f(t): only odd harmonics, a₀ = 0</p>
        <p>A jump in f → coefficients fall as 1/n; a jump only in f′ → as 1/n²</p>
      </Formula>

      <H2>Worked example: the square wave</H2>
      <P>
        <b>Question.</b> Find the Fourier series of the square wave f(x) = −1 for −π &lt; x &lt; 0 and +1 for 0 &lt; x &lt;
        π.
      </P>
      <Formula>
        <p>Odd → a₀ = aₙ = 0. Half-wave symmetric → odd n only.</p>
        <p>bₙ = (2/π)∫₀^π sin nx dx = 2(1 − cos nπ)/(nπ) = 4/(nπ) for odd n</p>
        <p>f(x) = (4/π)[sin x + sin 3x/3 + sin 5x/5 + …]</p>
        <p>At x = π/2: 1 = (4/π)(1 − 1/3 + 1/5 − …) → the Leibniz series π/4 = 1 − 1/3 + 1/5 − …</p>
      </Formula>

      <H2>The Gibbs phenomenon</H2>
      <P>
        At a jump the partial sums overshoot. Adding harmonics makes the ripple narrower but not lower: the overshoot tends
        to about <b>8.95% of the jump</b> (with 99 harmonics it is {(gibbsOvershoot(99) * 100).toFixed(2)}%). At the jump
        itself the series converges to the midpoint of the two values.
      </P>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Check which coefficient multiplies sine and which cosine - some questions swap the usual names.",
          "Shifting a wave up adds only to a₀; shifting it in time changes phases, not amplitudes.",
          "f(αt) has the same coefficients as f(t), at α times the frequency (period T/α).",
          "A square wave of height ±k has bₙ = 4k/(nπ), not 4/(nπ).",
        ]}
      />
    </Article>
  );
}
