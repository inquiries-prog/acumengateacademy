import type { Pyq } from "../pyq";
import { MISSIONS_PYQS } from "./missions";
import { ECE_WORKBENCH_PYQS } from "./ece-workbench";
import { EE_WORKBENCH_PYQS } from "./ee-workbench";
import { SAMPLING_PYQS } from "./sampling-aliasing";
import { FOURIER_SERIES_PYQS } from "./fourier-series";
import { CONVOLUTION_PYQS } from "./convolution";
import { BODE_NYQUIST_PYQS } from "./bode-nyquist";
import { ROOT_LOCUS_PYQS } from "./root-locus";
import { HYDRAULIC_JUMP_PYQS } from "./hydraulic-jump";
import { STEP_RESPONSE_PYQS } from "./step-response";
import { LEVELLING_PYQS } from "./profile-levelling";
import { LINEAR_ALGEBRA_PYQS } from "./linear-algebra";
import { CALCULUS_PYQS } from "./calculus";
import { DIFFERENTIAL_EQUATIONS_PYQS } from "./differential-equations";
import { VECTOR_CALCULUS_PYQS } from "./vector-calculus";
import { COMPLEX_ANALYSIS_PYQS } from "./complex-analysis";
import { PROBABILITY_PYQS } from "./probability-statistics";
import { STRUCTURES_PYQS } from "./structures-3d";

/** Previous-year questions for each lab, by lab slug. */
export const PYQS: Record<string, Pyq[]> = {
  "hydraulic-jump": HYDRAULIC_JUMP_PYQS,
  "profile-levelling": LEVELLING_PYQS,
  "second-order-step-response": STEP_RESPONSE_PYQS,
  "root-locus": ROOT_LOCUS_PYQS,
  "bode-nyquist": BODE_NYQUIST_PYQS,
  "convolution": CONVOLUTION_PYQS,
  "fourier-series": FOURIER_SERIES_PYQS,
  "sampling-aliasing": SAMPLING_PYQS,
  "hardware-missions": MISSIONS_PYQS,
  "ece-workbench": ECE_WORKBENCH_PYQS,
  "ee-workbench": EE_WORKBENCH_PYQS,
  "linear-algebra": LINEAR_ALGEBRA_PYQS,
  calculus: CALCULUS_PYQS,
  "differential-equations": DIFFERENTIAL_EQUATIONS_PYQS,
  "vector-calculus": VECTOR_CALCULUS_PYQS,
  "complex-analysis": COMPLEX_ANALYSIS_PYQS,
  "probability-statistics": PROBABILITY_PYQS,
  "structures-3d": STRUCTURES_PYQS,
};
