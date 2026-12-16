"use client";

import ChapterLab, { type ChapterTab } from "../ChapterLab";
import BasisSim from "./BasisSim";
import EigenSim from "./EigenSim";
import RankSim from "./RankSim";
import SystemsSim from "./SystemsSim";

const TABS: ChapterTab[] = [
  { key: "basis", label: "Span & basis", blurb: "Drag two vectors and a target: see when they span the plane, and the coordinates of the target in that basis.", Component: BasisSim },
  { key: "rank", label: "Matrix & rank", blurb: "Watch a 2×2 matrix move the whole plane: area scale (det), rank, column space and null space.", Component: RankSim },
  { key: "eigen", label: "Eigenvalues", blurb: "Swing a probe vector round the circle until Av lines up with v - that's an eigenvector, and the stretch is λ.", Component: EigenSim },
  { key: "systems", label: "Ax = b", blurb: "One solution, infinitely many or none: compare rank A with rank [A | b], then solve the GATE λ-μ problem on a map.", Component: SystemsSim },
];

export default function LinearAlgebraLab() {
  return <ChapterLab tabs={TABS} />;
}
