import { Article, Formula, H2, P, Traps } from "../TheoryKit";

/** Theory under the Graphical Convolution lab. */
export default function ConvolutionTheory() {
  return (
    <Article>
      <H2>Why convolution matters</H2>
      <P>
        For a linear time-invariant (LTI) system, the impulse response h(t) says everything. Any input is a sum of shifted,
        scaled impulses, so the output is the same sum of shifted, scaled impulse responses. Written out, that sum is the{" "}
        <b>convolution integral</b>.
      </P>
      <Formula>
        <p>y(t) = x(t) ∗ h(t) = ∫ x(τ) h(t − τ) dτ&nbsp;&nbsp;(τ from −∞ to ∞)</p>
        <p>Y(s) = X(s)·H(s)&nbsp;&nbsp;&nbsp;Y(jω) = X(jω)·H(jω)</p>
      </Formula>

      <H2>The four steps, by hand</H2>
      <Formula>
        <p>1. Write both signals in terms of τ</p>
        <p>2. Flip h: h(τ) → h(−τ)</p>
        <p>3. Shift by t: h(−τ) → h(t − τ), which slides right as t grows</p>
        <p>4. For each range of t, integrate x(τ)·h(t − τ) over the overlap</p>
      </Formula>
      <P>
        Work out the ranges of t where the overlap changes shape - no overlap, partial, full, partial, none - and solve
        one integral for each. The lab shows exactly these stages as you drag t.
      </P>

      <H2>Worked example</H2>
      <P>
        <b>Question.</b> Find y(t) = x(t) ∗ h(t) for x(t) = u(t) − u(t − 1) and h(t) = e^(−t)u(t). (The &ldquo;Rect ∗
        exponential&rdquo; preset.)
      </P>
      <Formula>
        <p>t &lt; 0: no overlap → y = 0</p>
        <p>0 ≤ t &lt; 1: overlap τ ∈ [0, t] → y = ∫ e^(−(t−τ)) dτ = 1 − e^(−t)</p>
        <p>t ≥ 1: overlap τ ∈ [0, 1] → y = e^(−t)(e − 1)</p>
        <p>Check at t = 0.5: 1 − e^(−0.5) = <b>0.3935</b>; at t = 2: e^(−2)(e − 1) = <b>0.2325</b></p>
        <p>Area check: ∫y = ∫x · ∫h = 1 × 1 = 1</p>
      </Formula>

      <H2>Properties worth remembering</H2>
      <Formula>
        <p>Commutative: x ∗ h = h ∗ x&nbsp;&nbsp;·&nbsp;&nbsp;Associative and distributive</p>
        <p>Identity: x ∗ δ(t) = x(t)&nbsp;&nbsp;·&nbsp;&nbsp;Shift: x ∗ δ(t − t₀) = x(t − t₀)</p>
        <p>Width: the output lasts (width of x) + (width of h)</p>
        <p>Area: ∫y = (∫x)(∫h)&nbsp;&nbsp;·&nbsp;&nbsp;Scaling: x(at) ∗ h(at) = (1/|a|) y(at)</p>
      </Formula>

      <H2>Common GATE traps</H2>
      <Traps
        items={[
          "Flip h, not x - or flip x, but then integrate h(τ)x(t − τ). Don't flip both.",
          "u(t) − u(t − 2) is a pulse of width 2, not 1.",
          "The output starts at (start of x + start of h), which isn't 0 if either signal is delayed.",
          "x(t) ∗ x(−t) is always even - it's the autocorrelation.",
        ]}
      />
    </Article>
  );
}
