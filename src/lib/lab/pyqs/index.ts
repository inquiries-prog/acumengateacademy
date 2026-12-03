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
};
