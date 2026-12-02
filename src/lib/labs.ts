/**
 * The Concept Lab: interactive simulators for GATE topics, one page each at
 * /lab/<slug>.
 *
 * Each simulator is code (src/components/lab/...), so the list of labs lives
 * here. Admin can override the text a student reads - title, tagline,
 * introduction - and hide, reorder or mark a lab "New" (the concept_labs
 * table, migration 0011). A lab with status "soon" is shown on the hub as
 * coming soon and has no page yet.
 */

export type LabStatus = "live" | "soon";

export interface LabDef {
  slug: string;
  status: LabStatus;
  subject: string;
  /** Branch codes the topic belongs to, e.g. ["CE"] or ["EE", "EC"]. */
  branches: string[];
  title: string;
  tagline: string;
  intro: string;
  /** Course page to point students to, by slug. */
  course?: string;
  /** Search phrases this page should answer (meta keywords and FAQ wording). */
  keywords: string[];
  /** What a student explores in the lab - the featured card on the hub lists these. */
  explore?: string[];
}

export const LABS: LabDef[] = [
  {
    slug: "hydraulic-jump",
    status: "live",
    subject: "Fluid Mechanics & Open Channel Flow",
    branches: ["CE"],
    title: "Hydraulic Jump & Open-Channel Flow",
    tagline: "Change the slopes and discharge, and watch where the jump forms - and why.",
    intro:
      "A long wide channel with a break in slope. Set the discharge, Manning's n and both bed slopes; the water surface, critical and normal depths, energy line and hydraulic jump are calculated exactly as in your GATE textbook, and drawn to scale.",
    course: "gate-civil",
    keywords: ["hydraulic jump simulator", "sequent depth", "gradually varied flow", "M3 curve", "critical depth"],
    explore: [
      "Critical vs normal depth, and what makes a slope mild or steep",
      "The sequent depth, and why the jump moves up or down the channel",
      "M1, M2, M3, S1, S2 and S3 water-surface profiles",
      "How much energy the jump destroys, and the five types of jump",
    ],
  },
  {
    slug: "second-order-step-response",
    status: "soon",
    subject: "Control Systems",
    branches: ["EE", "EC"],
    title: "Second-Order Step Response",
    tagline: "Damping ratio, overshoot and settling time - with the poles moving as you tune.",
    intro: "",
    keywords: [],
  },
  {
    slug: "root-locus",
    status: "soon",
    subject: "Control Systems",
    branches: ["EE", "EC"],
    title: "Root Locus Explorer",
    tagline: "Place poles and zeros and sweep the gain to see the locus form.",
    intro: "",
    keywords: [],
  },
  {
    slug: "bode-nyquist",
    status: "soon",
    subject: "Control Systems",
    branches: ["EE", "EC"],
    title: "Bode & Nyquist Plots",
    tagline: "Gain and phase margins, read straight off the plots.",
    intro: "",
    keywords: [],
  },
  {
    slug: "convolution",
    status: "soon",
    subject: "Signals & Systems",
    branches: ["EE", "EC"],
    title: "Graphical Convolution",
    tagline: "Flip, shift, multiply, integrate - one step at a time.",
    intro: "",
    keywords: [],
  },
  {
    slug: "fourier-series",
    status: "soon",
    subject: "Signals & Systems",
    branches: ["EE", "EC"],
    title: "Fourier Series & Gibbs Phenomenon",
    tagline: "Add harmonics one by one and watch the overshoot that never goes away.",
    intro: "",
    keywords: [],
  },
  {
    slug: "sampling-aliasing",
    status: "soon",
    subject: "Signals & Systems",
    branches: ["EE", "EC"],
    title: "Sampling & Aliasing",
    tagline: "Drop below the Nyquist rate and see the wrong frequency appear.",
    intro: "",
    keywords: [],
  },
];

export const LAB_BRANCHES: { code: string; label: string }[] = [
  { code: "CE", label: "Civil" },
  { code: "EE", label: "Electrical" },
  { code: "EC", label: "Electronics" },
  { code: "ME", label: "Mechanical" },
];

export const labDef = (slug: string) => LABS.find((l) => l.slug === slug);
