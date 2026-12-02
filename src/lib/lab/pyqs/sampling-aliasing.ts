import type { Pyq } from "../pyq";

/** Sampling and aliasing PYQs, GATE EC/EE 2023-2026 (official papers and keys). */
export const SAMPLING_PYQS: Pyq[] = [
  {
    id: "ee-2023-q63",
    source: "GATE 2023 · EE · Q.63",
    year: 2023,
    type: "NAT",
    marks: 2,
    question:
      "A signal x(t) = 2cos(180πt)cos(60πt) is sampled at 200 Hz and then passed through an ideal low pass filter having cut-off frequency of 100 Hz. The maximum frequency present in the filtered signal in Hz is _____________ (Round off to the nearest integer).",
    answer: { min: 80, max: 80, unit: "Hz" },
    solution: [
      "Product to sum: 2cos A cos B = cos(A + B) + cos(A − B) → x(t) = cos(240πt) + cos(120πt): tones at 120 Hz and 60 Hz.",
      "Sampling at 200 Hz: the folding frequency is 100 Hz.",
      "60 Hz < 100 Hz passes unchanged. 120 Hz > 100 Hz aliases to |120 − 200| = 80 Hz.",
      "After the 100 Hz low-pass filter: 60 Hz and 80 Hz remain. Maximum = 80 Hz  (official key: 80).",
    ],
    load: { preset: 5 },
    loadLabel: "Load the 120 Hz tone at 200 Hz",
  },
  {
    id: "ec-2026-q15",
    source: "GATE 2026 · EC · Q.15",
    year: 2026,
    type: "MCQ",
    marks: 1,
    question:
      "Two analog signals x₁(t) and x₂(t) (t in second), are sampled at a rate Fs = 40 Hz, where x₁(t) = cos(20πt), t ≥ 0, and x₂(t) = cos(100πt), t ≥ 0. The first ten samples (starting from t = 0) are considered for the analysis. Which of the following statements is TRUE?",
    options: [
      { key: "A", text: "All of the first three samples of x₁(t) are greater than the corresponding samples of x₂(t)." },
      { key: "B", text: "All of the last three samples of x₁(t) are greater than the corresponding samples of x₂(t)." },
      { key: "C", text: "All of the samples of x₂(t) are greater than the corresponding samples of x₁(t)." },
      { key: "D", text: "All of the fourth to seventh samples of x₁(t) are equal to the corresponding samples of x₂(t)." },
    ],
    answer: { letters: ["D"] },
    solution: [
      "x₁ is 10 Hz and x₂ is 50 Hz. Sampled at 40 Hz, n-th samples: x₁[n] = cos(πn/2), x₂[n] = cos(5πn/2).",
      "cos(5πn/2) = cos(πn/2 + 2πn) = cos(πn/2): every sample of x₂ equals the sample of x₁.",
      "50 Hz aliases to |50 − 40| = 10 Hz. So no sample is greater - (A), (B), (C) are false.",
      "Since all ten are equal, samples 4 to 7 are equal. Answer: (D).",
    ],
    load: { preset: 4 },
    loadLabel: "Load 50 Hz at 40 Hz",
  },
  {
    id: "ee-2026-q12",
    source: "GATE 2026 · EE · Q.12",
    year: 2026,
    type: "MCQ",
    marks: 1,
    question:
      "Let x_c(t) be any continuous-time periodic signal with period T. It is sampled uniformly with a sampling period Ts where Ts ≠ T, resulting in the discrete sequence x[n] = x_c(nTs), where n is an integer. Which one of the following statements is correct about x[n]?",
    options: [
      { key: "A", text: "x[n] will always be periodic with period T/Ts for all values of T/Ts" },
      { key: "B", text: "x[n] will always be periodic with period 1 for all values of T/Ts" },
      { key: "C", text: "x[n] will never be periodic" },
      { key: "D", text: "x[n] will be periodic if and only if T/Ts is a rational number" },
    ],
    answer: { letters: ["D"] },
    solution: [
      "x[n + N] = x[n] needs NTs to be a whole number of periods: NTs = kT for integers N, k.",
      "That requires T/Ts = N/k - a rational number.",
      "If T/Ts is irrational the samples never repeat exactly; if it's N/k (lowest terms) the period is N samples.",
      "Answer: (D).",
    ],
  },
  {
    id: "ec-2025-q38",
    source: "GATE 2025 · EC · Q.38",
    year: 2025,
    type: "MCQ",
    marks: 2,
    question:
      "Consider a continuous-time finite-energy signal f(t) whose Fourier transform vanishes outside the frequency interval [−ωc, ωc], where ωc is in rad/sec. The signal f(t) is uniformly sampled to obtain y(t) = f(t)p(t). Here, p(t) = Σ δ(t − τ − nTs) (sum over all n), with δ(t) being the Dirac impulse, Ts > 0, and τ > 0. The sampled signal y(t) is passed through an ideal lowpass filter h(t) = ωcTs·sin(ωct)/(πωct) with cutoff frequency ωc and passband gain Ts. The output of the filter is given by ________________.",
    options: [
      { key: "A", text: "f(t) if Ts < π/ωc" },
      { key: "B", text: "f(t − τ) if Ts < π/ωc" },
      { key: "C", text: "f(t − τ) if Ts < 2π/ωc" },
      { key: "D", text: "Ts·f(t) if Ts < 2π/ωc" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "The impulse train is offset by τ, but it still samples f itself: y(t) = Σ f(τ + nTs) δ(t − τ − nTs).",
      "P(ω) = (2π/Ts) Σ e^(−jkωsτ) δ(ω − kωs). The k = 0 term has no phase factor, so the baseband copy of Y(ω) is F(ω)/Ts - unshifted.",
      "The filter (gain Ts, cutoff ωc) returns exactly f(t), provided the copies don't overlap: ωs = 2π/Ts > 2ωc → Ts < π/ωc.",
      "The offset τ only changes the phases of the higher copies, which the filter removes. Answer: (A).",
    ],
  },
  {
    id: "ec-2025-q44",
    source: "GATE 2025 · EC · Q.44",
    year: 2025,
    type: "MCQ",
    marks: 2,
    question:
      "A 10-bit analog-to-digital converter (ADC) has a sampling frequency of 1 MHz and a full scale voltage of 3.3 V. For an input sinusoidal signal with frequency 500 kHz, the maximum SNR (in dB, rounded off to two decimal places) and the data rate (in Mbps) at the output of the ADC are ________, respectively.",
    options: [
      { key: "A", text: "61.96 and 10" },
      { key: "B", text: "61.96 and 5" },
      { key: "C", text: "33.36 and 10" },
      { key: "D", text: "33.36 and 5" },
    ],
    answer: { letters: ["A"] },
    solution: [
      "Maximum SNR of an N-bit quantiser for a full-scale sinusoid: SNR = 6.02N + 1.76 dB.",
      "N = 10: SNR = 60.2 + 1.76 = 61.96 dB (independent of the 3.3 V full scale).",
      "Data rate = bits per sample × samples per second = 10 × 1 MHz = 10 Mbps.",
      "Answer: (A).",
    ],
  },
];
