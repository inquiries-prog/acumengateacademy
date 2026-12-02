import type { Pyq } from "../pyq";
import { SAMPLING_PYQS } from "./sampling-aliasing";
import { STEP_RESPONSE_PYQS } from "./step-response";

/**
 * The Hardware Missions draw on several subjects, so their PYQs are the
 * already-verified questions from those labs that match each stage: PD
 * control (Stage 3, drone), aliasing (Stage 2, drone) and ADCs (Stage 3, ECG).
 */
const pick = (list: Pyq[], ids: string[]) => list.filter((p) => ids.includes(p.id)).map(({ load: _l, loadLabel: _ll, ...p }) => p);

export const MISSIONS_PYQS: Pyq[] = [
  ...pick(STEP_RESPONSE_PYQS, ["ec-2025-q36", "ee-2024-q21"]),
  ...pick(SAMPLING_PYQS, ["ee-2023-q63", "ec-2025-q44", "ec-2025-q38"]),
];
