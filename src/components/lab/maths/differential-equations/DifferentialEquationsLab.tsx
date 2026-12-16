"use client";

import ChapterLab, { type ChapterTab } from "../ChapterLab";
import FirstOrderSim from "./FirstOrderSim";
import ForcedSim from "./ForcedSim";
import PdeSim from "./PdeSim";

const TABS: ChapterTab[] = [
  { key: "first-order", label: "Slope fields & Euler-Cauchy", blurb: "Tap to draw solution curves of first-order equations, then see how the indicial roots shape an Euler-Cauchy solution.", Component: FirstOrderSim },
  { key: "cf-pi", label: "CF + PI & resonance", blurb: "A forced second-order equation split into its transient (CF) and steady state (PI) - resonance, beats and the Wronskian included.", Component: ForcedSim },
  { key: "pde", label: "Heat & wave equations", blurb: "Separation of variables, live: a starting shape broken into sine modes that decay (heat) or ring (wave).", Component: PdeSim },
];

export default function DifferentialEquationsLab() {
  return <ChapterLab tabs={TABS} />;
}
