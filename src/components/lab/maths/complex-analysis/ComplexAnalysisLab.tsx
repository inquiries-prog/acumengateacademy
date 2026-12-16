"use client";

import ChapterLab, { type ChapterTab } from "../ChapterLab";
import CauchySim from "./CauchySim";
import ConformalSim from "./ConformalSim";
import ResidueSim from "./ResidueSim";
import SeriesSim from "./SeriesSim";

const TABS: ChapterTab[] = [
  { key: "analytic", label: "Analytic functions & CR", blurb: "Drag a little grid through w = f(z): where f is analytic, squares stay square - and the Cauchy-Riemann check tells you why.", Component: ConformalSim },
  { key: "cauchy", label: "Cauchy's integral", blurb: "Drag a pole across a contour and watch ∮ jump from 0 to 2πi·f(a) - Cauchy's theorem and formula, checked numerically.", Component: CauchySim },
  { key: "series", label: "Series & convergence", blurb: "Partial sums and terms of six standard series, with the test (nth-term, p, Leibniz, ratio) that settles each one.", Component: SeriesSim },
  { key: "residues", label: "Laurent & residues", blurb: "Drag the poles: see where Taylor and Laurent expansions hold, and which residues the contour picks up.", Component: ResidueSim },
];

export default function ComplexAnalysisLab() {
  return <ChapterLab tabs={TABS} />;
}
