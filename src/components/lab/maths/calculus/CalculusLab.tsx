"use client";

import ChapterLab, { type ChapterTab } from "../ChapterLab";
import ExtremaSim from "./ExtremaSim";
import IntegralsSim from "./IntegralsSim";
import MvtSim from "./MvtSim";
import TaylorSim from "./TaylorSim";

const TABS: ChapterTab[] = [
  { key: "mvt", label: "MVT & improper integrals", blurb: "Drag the end-points to find where the tangent is parallel to the chord - then test which improper integrals converge.", Component: MvtSim },
  { key: "extrema", label: "Maxima & minima", blurb: "Drag a probe over z = f(x, y): the gradient, the tangent plane and the rt − s² test at every stationary point.", Component: ExtremaSim },
  { key: "integrals", label: "Line & double integrals", blurb: "Bend a path through a vector field to test path independence, then slice a region into strips both ways.", Component: IntegralsSim },
  { key: "taylor", label: "Taylor series", blurb: "Add terms to a Taylor polynomial and watch it hug the function - until it reaches the edge of convergence.", Component: TaylorSim },
];

export default function CalculusLab() {
  return <ChapterLab tabs={TABS} />;
}
