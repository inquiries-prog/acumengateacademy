"use client";

import { ECE_CHALLENGES, ECE_FAULTS, ECE_HEALTHY, ECE_PRACTICE, ECE_STAGES, computeEce, type EceParams } from "@/lib/lab/workbench/ece";
import { ECE_WORKBENCH_PYQS } from "@/lib/lab/pyqs/ece-workbench";
import { ECE_DRAW } from "./eceDraw";
import Workbench, { type WorkbenchDef } from "./Workbench";

const DEF: WorkbenchDef<EceParams> = {
  slug: "ece-workbench",
  system: "ECE radio receiver",
  healthy: ECE_HEALTHY,
  compute: computeEce,
  stages: ECE_STAGES,
  draw: ECE_DRAW,
  faults: ECE_FAULTS,
  challenges: ECE_CHALLENGES,
  practice: ECE_PRACTICE,
  pyqs: ECE_WORKBENCH_PYQS,
};

export default function EceWorkbench() {
  return <Workbench def={DEF} />;
}
