"use client";

import ChapterLab, { type ChapterTab } from "../maths/ChapterLab";
import ColumnSim from "./ColumnSim";
import GirderSim from "./GirderSim";
import TriaxialSim from "./TriaxialSim";
import TrussSim from "./TrussSim";

const TABS: ChapterTab[] = [
  { key: "girder", label: "RC girder: cracks & shear", blurb: "Drive a truck across an RC bridge girder: bending stress, flexural and shear cracks, and the IS 456 limit-state checks.", Component: GirderSim },
  { key: "triaxial", label: "Triaxial test", blurb: "Squeeze a soil sample in the triaxial cell until its Mohr circle touches the envelope - and see the slip plane at 45° + φ/2.", Component: TriaxialSim },
  { key: "column", label: "Column buckling", blurb: "Load an ISMB 250 column with different end conditions and bracing: Euler buckling, effective length, or plain yielding.", Component: ColumnSim },
  { key: "truss", label: "Truss forces", blurb: "A Warren or Pratt footbridge: member forces, zero-force members, a moving load - and what happens if you remove a member.", Component: TrussSim },
];

export default function StructuresLab() {
  return <ChapterLab tabs={TABS} />;
}
