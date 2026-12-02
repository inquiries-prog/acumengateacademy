import type { Pyq } from "../pyq";
import { HYDRAULIC_JUMP_PYQS } from "./hydraulic-jump";
import { STEP_RESPONSE_PYQS } from "./step-response";

/** Previous-year questions for each lab, by lab slug. */
export const PYQS: Record<string, Pyq[]> = {
  "hydraulic-jump": HYDRAULIC_JUMP_PYQS,
  "second-order-step-response": STEP_RESPONSE_PYQS,
};
