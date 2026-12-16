"use client";

import ChapterLab, { type ChapterTab } from "../ChapterLab";
import BayesSim from "./BayesSim";
import DescriptiveSim from "./DescriptiveSim";
import DistributionsSim from "./DistributionsSim";
import RegressionSim from "./RegressionSim";

const TABS: ChapterTab[] = [
  { key: "descriptive", label: "Mean, median, mode, SD", blurb: "Tap values onto a line and watch the averages, the spread and the box plot respond - outliers and skew included.", Component: DescriptiveSim },
  { key: "bayes", label: "Conditional & Bayes", blurb: "Probability as area: slide the base rate and the two conditional probabilities and read P(A | B) straight off the picture.", Component: BayesSim },
  { key: "distributions", label: "Distributions", blurb: "Binomial, Poisson, geometric, uniform, exponential and normal - shade any interval and get its probability.", Component: DistributionsSim },
  { key: "regression", label: "Correlation & regression", blurb: "Tap points onto a scatter plot: r, both regression lines through (x̄, ȳ), and why b_yx · b_xy = r².", Component: RegressionSim },
];

export default function ProbabilityLab() {
  return <ChapterLab tabs={TABS} />;
}
