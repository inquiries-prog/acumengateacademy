"use client";

import ChapterLab, { type ChapterTab } from "../ChapterLab";
import FieldSim from "./FieldSim";
import TheoremsSim from "./TheoremsSim";

const TABS: ChapterTab[] = [
  { key: "fields", label: "Gradient, divergence & curl", blurb: "Drag a paddle-wheel through a flow: it spins with the curl, and its ring shows the divergence - sources, sinks and swirls.", Component: FieldSim },
  { key: "theorems", label: "Green, Gauss & Stokes", blurb: "Move a circle through a field and compare the integral round it with the curl or divergence added up inside.", Component: TheoremsSim },
];

export default function VectorCalculusLab() {
  return <ChapterLab tabs={TABS} />;
}
