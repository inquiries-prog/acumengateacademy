"use client";

import { EE_CHALLENGES, EE_FAULTS, EE_HEALTHY, EE_PRACTICE, EE_STAGES, computeEe, type EeParams } from "@/lib/lab/workbench/ee";
import { EE_WORKBENCH_PYQS } from "@/lib/lab/pyqs/ee-workbench";
import { EE_DRAW } from "./eeDraw";
import Workbench, { type WorkbenchDef } from "./Workbench";

const DEF: WorkbenchDef<EeParams> = {
  slug: "ee-workbench",
  system: "EE variable-speed drive",
  healthy: EE_HEALTHY,
  compute: computeEe,
  stages: EE_STAGES,
  draw: EE_DRAW,
  faults: EE_FAULTS,
  challenges: EE_CHALLENGES,
  practice: EE_PRACTICE,
  pyqs: EE_WORKBENCH_PYQS,
};

export default function EeWorkbench() {
  return <Workbench def={DEF} />;
}
