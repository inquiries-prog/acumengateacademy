import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/** Theory under the Sampling & Aliasing lab. */
export default function SamplingAliasingTheory() {
  return (
    <Article>
      <H2>The sampling theorem</H2>
      <P>
        A signal band-limited to fm hertz is completely described by its samples taken every Ts seconds, as long as the
        sampling rate fs = 1/Ts is <b>more than twice fm</b>. Then an ideal low-pass filter with cutoff fs/2 rebuilds the
        original exactly. The minimum rate 2fm is the <b>Nyquist rate</b>; fs/2 is the <b>folding frequency</b>.
      </P>
      <Formula>
        <p>Nyquist criterion: fs &gt; 2fm&nbsp;&nbsp;·&nbsp;&nbsp;Nyquist interval Ts ≤ 1/(2fm)</p>
        <p>Sampled spectrum: Xs(f) = fs·Σ X(f − k·fs)</p>
        <p>Reconstruction: x(t) = Σ x(nTs)·sinc((t − nTs)/Ts)</p>
        <p>Alias of a tone f: fa = |f − k·fs|, with k the nearest integer to f/fs</p>
      </Formula>

      <H2>Why aliasing happens</H2>
      <P>
        Sampling copies the spectrum at every multiple of fs. If f is above fs/2, the copy at fs − f (or another k·fs − f)
        falls inside the reconstruction band, and the filter passes it. The samples of the original and of the alias are
        identical - there is no way to tell them apart afterwards. That's why an <b>anti-aliasing filter</b> is placed
        before the sampler.
      </P>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> x(t) = cos(200πt) + cos(700πt) is sampled at 500 Hz and ideally reconstructed. Which frequencies
        come out?
      </P>
      <Formula>
        <p>Tones: 100 Hz and 350 Hz. Folding frequency fs/2 = 250 Hz.</p>
        <p>100 Hz &lt; 250 Hz → passes as 100 Hz</p>
        <p>350 Hz &gt; 250 Hz → alias |350 − 500| = <b>150 Hz</b></p>
        <p>Output: 100 Hz and 150 Hz. To avoid aliasing, fs must exceed 2 × 350 = <b>700 Hz</b>.</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Multiply out products first: cos A·cos B contains A + B, which sets the Nyquist rate.",
          "The Nyquist rate is 2fm (a rate); the Nyquist interval is 1/(2fm) (a time).",
          "Sampling exactly at 2f can fail: a sine sampled at its zero crossings gives all zeros.",
          "A delayed impulse train still samples the signal itself - the delay only changes the phases of the copies.",
          "ADC SNR for a full-scale sine is 6.02N + 1.76 dB; data rate is N × fs.",
        ]}
      />
    </Article>
  );
}
