import type { Pyq } from "../pyq";
import { HYDRAULIC_JUMP_PYQS } from "./hydraulic-jump";

/** Previous-year questions for each lab, by lab slug. */
export const PYQS: Record<string, Pyq[]> = {
  "hydraulic-jump": HYDRAULIC_JUMP_PYQS,
};
