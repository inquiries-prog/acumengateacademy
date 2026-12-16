"use client";

import dynamic from "next/dynamic";

/**
 * Loads the simulator for a lab page. Each one is its own chunk, so a
 * student opening one lab never downloads the code for the others, and none
 * of it is on the rest of the site.
 */

function Loading() {
  return (
    <div className="grid h-[520px] place-items-center rounded-[1.75rem] bg-charcoal text-sm font-semibold text-white/50 shadow-lifted">
      <span className="inline-flex items-center gap-2">
        <span className="h-2 w-2 animate-ping rounded-full bg-red" />
        Loading the lab…
      </span>
    </div>
  );
}

const SIMULATORS: Record<string, React.ComponentType> = {
  "profile-levelling": dynamic(() => import("./levelling/LevellingLab"), { ssr: false, loading: Loading }),
  "hydraulic-jump": dynamic(() => import("./hydraulic-jump/HydraulicJumpLab"), { ssr: false, loading: Loading }),
  "second-order-step-response": dynamic(() => import("./step-response/StepResponseLab"), { ssr: false, loading: Loading }),
  "root-locus": dynamic(() => import("./root-locus/RootLocusLab"), { ssr: false, loading: Loading }),
  "bode-nyquist": dynamic(() => import("./bode-nyquist/BodeNyquistLab"), { ssr: false, loading: Loading }),
  "convolution": dynamic(() => import("./convolution/ConvolutionLab"), { ssr: false, loading: Loading }),
  "fourier-series": dynamic(() => import("./fourier-series/FourierSeriesLab"), { ssr: false, loading: Loading }),
  "sampling-aliasing": dynamic(() => import("./sampling-aliasing/SamplingAliasingLab"), { ssr: false, loading: Loading }),
  "hardware-missions": dynamic(() => import("./missions/MissionsLab"), { ssr: false, loading: Loading }),
  "ece-workbench": dynamic(() => import("./workbench/EceWorkbench"), { ssr: false, loading: Loading }),
  "ee-workbench": dynamic(() => import("./workbench/EeWorkbench"), { ssr: false, loading: Loading }),
  "linear-algebra": dynamic(() => import("./maths/linear-algebra/LinearAlgebraLab"), { ssr: false, loading: Loading }),
  "calculus": dynamic(() => import("./maths/calculus/CalculusLab"), { ssr: false, loading: Loading }),
  "differential-equations": dynamic(() => import("./maths/differential-equations/DifferentialEquationsLab"), { ssr: false, loading: Loading }),
  "vector-calculus": dynamic(() => import("./maths/vector-calculus/VectorCalculusLab"), { ssr: false, loading: Loading }),
  "complex-analysis": dynamic(() => import("./maths/complex-analysis/ComplexAnalysisLab"), { ssr: false, loading: Loading }),
  "structures-3d": dynamic(() => import("./structures/StructuresLab"), { ssr: false, loading: Loading }),
  "probability-statistics": dynamic(() => import("./maths/probability/ProbabilityLab"), { ssr: false, loading: Loading }),
};

export default function LabRunner({ slug }: { slug: string }) {
  const Sim = SIMULATORS[slug];
  return Sim ? <Sim /> : null;
}
