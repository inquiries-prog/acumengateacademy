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

/**
 * How much a student needs to know before a lab makes sense. The hub opens
 * on one level at a time so a new student isn't faced with Nyquist plots.
 */
export type LabLevel = "beginner" | "intermediate" | "advanced";

export const LAB_LEVELS: { key: LabLevel; label: string; who: string; hint: string }[] = [
  { key: "beginner", label: "Beginner", who: "New to the subject", hint: "Build the picture from scratch." },
  { key: "intermediate", label: "Intermediate", who: "Revising", hint: "Connect the ideas and the formulas." },
  { key: "advanced", label: "Advanced", who: "Exam-ready", hint: "The tricky cases GATE likes to test." },
];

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
  level: LabLevel;
  /** Rough time to work through the lab and its tour, in minutes. */
  minutes: number;
  /** Extra words students might search for (formula names, symbols, synonyms). */
  terms: string[];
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
    level: "intermediate",
    minutes: 15,
    terms: ["froude", "fr", "manning", "specific energy", "stilling basin", "open channel", "gvf", "sequent", "conjugate depth", "belanger", "hydraulics", "fluid mechanics"],
    explore: [
      "Critical vs normal depth, and what makes a slope mild or steep",
      "The sequent depth, and why the jump moves up or down the channel",
      "M1, M2, M3, S1, S2 and S3 water-surface profiles",
      "How much energy the jump destroys, and the five types of jump",
    ],
  },
  {
    slug: "profile-levelling",
    status: "live",
    subject: "Surveying (Geomatics)",
    branches: ["CE"],
    title: "Profile Levelling & Level Book",
    tagline: "Sight the staff, book the readings and reduce the levels - then see the cut and fill.",
    intro:
      "A road alignment with pegs every 20 m, a dumpy level and a staff. Tap a peg to sight it through the telescope, then reduce the level book by the height-of-instrument or rise-and-fall method with the GATE arithmetic checks live - including change points, an inverted staff under a culvert, a smudged field book and two official GATE field books. Finish with the longitudinal section and the earthwork.",
    course: "gate-civil",
    keywords: ["profile levelling", "level book", "height of instrument method", "rise and fall method", "inverted staff", "reduced level calculation"],
    level: "beginner",
    minutes: 15,
    terms: ["levelling", "leveling", "surveying", "geomatics", "dumpy level", "back sight", "fore sight", "intermediate sight", "bs", "fs", "is", "hi", "rl", "reduced level", "benchmark", "change point", "collimation", "reciprocal levelling", "cut and fill", "earthwork", "longitudinal section", "l-section", "staff"],
    explore: [
      "Back, intermediate and fore sights, and what the HI is",
      "Change points: how the level is carried from one setup to the next",
      "HI vs rise & fall, and the arithmetic checks GATE expects",
      "Inverted staff readings, missing readings, and cut & fill from the profile",
    ],
  },
  {
    slug: "second-order-step-response",
    status: "live",
    subject: "Control Systems",
    branches: ["EE", "EC"],
    title: "Second-Order Step Response",
    tagline: "Damping ratio, overshoot and settling time - with the poles moving as you tune.",
    intro:
      "Tune ζ and ωn and watch the step response, the poles in the s-plane and a mass-spring-damper move together. Overshoot, peak time, rise time and settling time are worked out live with the exact GATE formulas.",
    course: "gate-electrical",
    explore: [
      "What ζ does: underdamped, critically damped and overdamped responses",
      "Where the poles sit, and what θ = cos⁻¹ζ means",
      "Mp, tp, tr and ts - and which ones depend only on ζ",
      "Comparing two systems' settling times the way GATE asks",
    ],
    keywords: [],
    level: "beginner",
    minutes: 10,
    terms: ["damping ratio", "zeta", "overshoot", "settling time", "rise time", "peak time", "natural frequency", "transient response", "poles"],
  },
  {
    slug: "root-locus",
    status: "live",
    subject: "Control Systems",
    branches: ["EE", "EC"],
    title: "Root Locus Explorer",
    tagline: "Place poles and zeros and sweep the gain to see the locus form.",
    intro:
      "Drag poles and zeros around the s-plane and the root locus redraws instantly, with every construction rule marked: real-axis segments, asymptotes, centroid, breakaway points, departure angles and the jω crossing. Sweep K to move the closed-loop poles and watch the step response change - or go unstable.",
    course: "gate-electrical",
    explore: ["The real-axis rule, asymptotes and the centroid", "Breakaway points and where dK/ds = 0", "Angles of departure from complex poles", "The gain at which the system becomes unstable"],
    keywords: [],
    level: "intermediate",
    minutes: 15,
    terms: ["root locus", "poles", "zeros", "gain", "asymptotes", "breakaway", "stability", "s-plane"],
  },
  {
    slug: "bode-nyquist",
    status: "live",
    subject: "Control Systems",
    branches: ["EE", "EC"],
    title: "Bode & Nyquist Plots",
    tagline: "Gain and phase margins, read straight off the plots.",
    intro:
      "Build an open-loop transfer function from a gain, integrators, poles, a zero and a time delay. The exact Bode magnitude and phase are drawn with the straight-line asymptotes you'd sketch by hand, the gain and phase margins are marked, and the Nyquist plot shows whether −1 is encircled - checked against the closed-loop poles.",
    course: "gate-electrical",
    explore: ["Drawing Bode plots with asymptotes and corner frequencies", "Gain crossover, phase crossover and the two margins", "Reading stability from the Nyquist plot", "What a time delay does (and doesn't) change"],
    keywords: [],
    level: "advanced",
    minutes: 20,
    terms: ["bode plot", "nyquist", "gain margin", "phase margin", "frequency response", "stability", "polar plot"],
  },
  {
    slug: "convolution",
    status: "live",
    subject: "Signals & Systems",
    branches: ["EE", "EC"],
    title: "Graphical Convolution",
    tagline: "Flip, shift, multiply, integrate - one step at a time.",
    intro:
      "Pick an input and an impulse response, then drag t: the flipped h slides across x, the overlap is shaded and its area becomes one point of y(t) - so you watch the output build up, step by step, exactly as you'd draw it in the exam.",
    course: "gate-electronics",
    explore: ["Flip, shift, multiply, integrate - one step at a time", "Where the output starts, peaks and ends", "The area rule: ∫y = ∫x · ∫h", "Convolving pulses, ramps, steps and exponentials"],
    keywords: [],
    level: "beginner",
    minutes: 10,
    terms: ["convolution integral", "impulse response", "lti", "flip and shift", "linear time invariant"],
  },
  {
    slug: "fourier-series",
    status: "live",
    subject: "Signals & Systems",
    branches: ["EE", "EC"],
    title: "Fourier Series & Gibbs Phenomenon",
    tagline: "Add harmonics one by one and watch the overshoot that never goes away.",
    intro:
      "Build a square, triangle, sawtooth or rectified wave from its harmonics, one at a time. Spinning phasors add up to the partial sum, the line spectrum shows each harmonic's size, and you can watch the Gibbs overshoot refuse to go away.",
    course: "gate-electronics",
    explore: ["How harmonics add up to a periodic wave", "Using symmetry to know which terms vanish", "How fast the coefficients fall, and why", "Parseval's theorem and the Gibbs phenomenon"],
    keywords: [],
    level: "intermediate",
    minutes: 12,
    terms: ["fourier", "harmonics", "gibbs", "square wave", "spectrum", "trigonometric series"],
  },
  {
    slug: "sampling-aliasing",
    status: "live",
    subject: "Signals & Systems",
    branches: ["EE", "EC"],
    title: "Sampling & Aliasing",
    tagline: "Drop below the Nyquist rate and see the wrong frequency appear.",
    intro:
      "Sample a sine wave and rebuild it with an ideal filter. Above the Nyquist rate you get the original back; drop below it and a different, slower sine comes out - the alias - which you can see in the time plot and in the spectrum's replicas.",
    course: "gate-electronics",
    explore: ["The Nyquist rate and the folding frequency", "Why a too-slow sample rate creates a false frequency", "Spectrum replicas at multiples of fs", "Working out the alias frequency in one line"],
    keywords: [],
    level: "beginner",
    minutes: 10,
    terms: ["sampling theorem", "nyquist rate", "aliasing", "adc", "reconstruction", "sampling frequency"],
  },
];

/** Phase 2: system-level labs that join several subjects into one signal chain. */
LABS.push({
  slug: "hardware-missions",
  status: "live",
  subject: "Electronics, Signals & Control",
  branches: ["EE", "EC"],
  title: "Hardware Missions: Drone & ECG",
  tagline: "Two broken signal chains. Fix every stage until all four specs pass.",
  intro:
    "A drone that won't hold its pitch and an ECG buried in hum. Each mission is a real signal chain - analog front-end, filter and ADC, then control or DSP - starting in a faulty state. Diagnose and repair each stage with the GATE formulas until every spec turns green, then download your mission report.",
  course: "gate-electrical",
  keywords: ["electronics project simulator", "anti aliasing filter", "PD controller", "notch filter", "clipper circuit"],
  explore: [
    "Diode clippers and biasing a signal into an ADC's range",
    "Second-order RLC filters, resonance, Q and aliasing",
    "PD control - and why a zero adds overshoot",
    "Notch and moving-average filters on a real ECG",
  ],
  level: "advanced",
  minutes: 25,
  terms: ["drone", "ecg", "clipper", "clamper", "rlc", "notch", "aliasing", "pd controller", "moving average", "fir", "adc", "mission", "workbench"],
});

/**
 * Phase 3: Engineering Workbenches. One connected system per branch, eight
 * stages, each a GATE subject - a real quantity flows between stages only
 * where the physics connects them.
 */
LABS.push(
  {
    slug: "ece-workbench",
    status: "live",
    subject: "ECE system workbench",
    branches: ["EC"],
    title: "ECE Workbench: Build a Radio Receiver",
    tagline: "Eight GATE EC subjects, one receiver. Break a stage and watch the fault travel.",
    intro:
      "A complete digital radio receiver in eight stages - transistor, amplifier, IF tank, ADC, sampling, modulation, antenna match and carrier PLL. Each stage is a GATE EC subject with its formulas live on screen, and each one feeds the next. Hunt hidden faults, hit design targets, then sit a timed exam of official GATE EC questions with the GATE calculator.",
    course: "gate-electronics",
    keywords: ["gate ec simulator", "gate ece practice", "radio receiver simulation", "gate ec pyq", "virtual calculator gate"],
    explore: [
      "MOSFET threshold, gm and the common-source amplifier's Q-point",
      "Resonant tanks, ADC SQNR and setup/hold timing",
      "Nyquist sampling, raised-cosine bandwidth, BER and Shannon capacity",
      "Stub matching on the Smith chart and a type-2 PLL's phase margin",
    ],
    level: "advanced",
    minutes: 40,
    terms: ["workbench", "receiver", "mosfet", "amplifier", "rlc", "adc", "sqnr", "setup time", "sampling", "raised cosine", "ber", "qpsk", "qam", "shannon", "vswr", "stub", "smith chart", "pll", "exam", "calculator", "fault"],
  },
  {
    slug: "ee-workbench",
    status: "live",
    subject: "EE system workbench",
    branches: ["EE"],
    title: "EE Workbench: Run a Variable-Speed Drive",
    tagline: "From the grid transformer to the motor's speed loop - eight GATE EE subjects in one system.",
    intro:
      "A complete drive system in eight stages: a gapped-core inductor, the distribution transformer, a generator's transient stability, an unbalanced 3-phase load, a rectifier-boost-inverter chain, an induction motor, two-wattmeter metering and a PI speed loop. Each stage is a GATE EE subject and real quantities flow between them. Diagnose faults, meet design targets, then take a timed exam of official GATE EE questions.",
    course: "gate-electrical",
    keywords: ["gate ee simulator", "gate electrical practice", "induction motor simulator", "gate ee pyq", "virtual calculator gate"],
    explore: [
      "Reluctance, air gaps and saturation in a real inductor",
      "Transformer regulation and the equal-area criterion",
      "Neutral shift, controlled rectifiers, boost CCM/DCM and SPWM",
      "Torque-slip curves, the two-wattmeter method and a PI speed loop",
    ],
    level: "advanced",
    minutes: 40,
    terms: ["workbench", "drive", "inductor", "reluctance", "transformer", "regulation", "equal area", "stability", "unbalanced", "neutral shift", "rectifier", "boost", "inverter", "spwm", "induction motor", "slip", "wattmeter", "ct", "pi controller", "exam", "calculator", "fault"],
  },
);

export const LAB_BRANCHES: { code: string; label: string }[] = [
  { code: "CE", label: "Civil" },
  { code: "EE", label: "Electrical" },
  { code: "EC", label: "Electronics" },
  { code: "ME", label: "Mechanical" },
];

export const labDef = (slug: string) => LABS.find((l) => l.slug === slug);

/**
 * How each lab presents itself to Google and on shared links. Written for
 * what students actually type ("root locus plotter online", "bode plot
 * gain margin"), not our own name for the page - the on-page title stays
 * the friendlier lab.title. A row in the admin's "Page titles for Google"
 * (page_seo, path /lab/<slug>) overrides these.
 *
 * title: the "| Acumen Gate Academy" suffix is added by the site template.
 * topic: how the PYQ section names the topic ("GATE EE & EC questions on ...").
 */
export const LAB_SEO: Record<string, { title: string; description: string; topic: string }> = {
  "profile-levelling": {
    title: "Profile Levelling Simulator: Level Book, HI & Rise and Fall (GATE CE)",
    description:
      "Free interactive levelling simulator: sight a dumpy level, book BS, IS and FS readings, reduce RLs by the HI or rise & fall method with the arithmetic checks, handle change points and inverted staff - with official GATE CE questions.",
    topic: "levelling",
  },
  "hydraulic-jump": {
    title: "Hydraulic Jump Simulator & Sequent Depth Calculator (GATE CE)",
    description:
      "Free interactive hydraulic jump simulator: set discharge, Manning's n and bed slopes, and see critical and normal depth, GVF profiles (M1-S3), sequent depth and energy loss - with official GATE CE questions.",
    topic: "open-channel flow and the hydraulic jump",
  },
  "second-order-step-response": {
    title: "Second-Order Step Response Simulator: Damping, Overshoot (GATE)",
    description:
      "Change ζ and ωn and watch the step response, poles, peak overshoot, rise, peak and settling time update live. Free GATE EE/EC control systems tool with official previous-year questions.",
    topic: "second-order systems",
  },
  "root-locus": {
    title: "Root Locus Plotter Online: Interactive Tool with GATE PYQs",
    description:
      "Free online root locus plotter: place poles and zeros, drag the gain and see asymptotes, breakaway points and jω-axis crossings worked out step by step. With official GATE EE/EC questions.",
    topic: "root locus",
  },
  "bode-nyquist": {
    title: "Bode & Nyquist Plot Simulator: Gain and Phase Margin (GATE)",
    description:
      "Interactive Bode and Nyquist plots: build a transfer function, read gain and phase margin, crossover frequencies and stability as you change it. Free GATE EE/EC tool with official PYQs.",
    topic: "Bode plots, Nyquist and stability margins",
  },
  convolution: {
    title: "Graphical Convolution Visualizer: Flip, Shift, Multiply (GATE)",
    description:
      "See convolution happen: flip the impulse response, slide it across the input and watch the shaded overlap area build y(t) point by point. Free GATE EC/EE signals tool with official PYQs.",
    topic: "convolution",
  },
  "fourier-series": {
    title: "Fourier Series & Gibbs Phenomenon Visualizer (GATE EC/EE)",
    description:
      "Add harmonics one by one and watch square, triangle, sawtooth and rectified waves form, with the line spectrum and the Gibbs overshoot that never goes away. Free interactive GATE signals tool with official PYQs.",
    topic: "Fourier series",
  },
  "sampling-aliasing": {
    title: "Sampling & Aliasing Simulator: Nyquist Rate Explained (GATE)",
    description:
      "Change the signal and sampling frequency and watch aliasing appear in time and in the spectrum. Nyquist rate, folding and reconstruction made visible - free GATE EC/EE tool with official PYQs.",
    topic: "sampling and aliasing",
  },
  "hardware-missions": {
    title: "Drone & ECG Circuit Simulator: Filters, ADC, PD Control (GATE)",
    description:
      "Repair two real signal chains - a drone's pitch loop and an ECG front-end - with GATE formulas: diode clippers, RLC filters, aliasing, PD control and notch filters. Free and interactive.",
    topic: "analog front-ends, filters and control",
  },
  "ece-workbench": {
    title: "GATE EC Practice Simulator: Radio Receiver + PYQ Mock Exam",
    description:
      "One radio receiver, eight GATE EC subjects: MOSFETs, amplifiers, ADCs, sampling, BER, Smith chart and PLLs, all connected. Find faults, hit design targets and take a timed exam of official GATE EC questions.",
    topic: "GATE EC subjects",
  },
  "ee-workbench": {
    title: "GATE EE Practice Simulator: Motor Drive + PYQ Mock Exam",
    description:
      "One drive system, eight GATE EE subjects: magnetics, transformers, stability, power electronics, induction motors, measurement and control, all connected. Fault-finding, design targets and a timed exam of official GATE EE questions.",
    topic: "GATE EE subjects",
  },
};

/**
 * Which labs belong under which syllabus subject on a course page, so the
 * syllabus links straight to "try it in the Concept Lab". Matched on the
 * course's branch code and the subject's name (admin-editable, so a pattern,
 * not an exact string). Only real fits: the hydraulic jump is GATE CE
 * hydraulics, not ME fluid mechanics.
 */
const SYLLABUS_LABS: { branch: string; match: RegExp; labs: string[] }[] = [
  { branch: "CE", match: /hydraulic|open.?channel/i, labs: ["hydraulic-jump"] },
  { branch: "CE", match: /survey|geomatic/i, labs: ["profile-levelling"] },
  { branch: "EE", match: /control/i, labs: ["second-order-step-response", "root-locus", "bode-nyquist"] },
  { branch: "EE", match: /signal/i, labs: ["convolution", "fourier-series", "sampling-aliasing"] },
  { branch: "EE", match: /analog|electronic(?!.*measure)/i, labs: ["hardware-missions"] },
  {
    branch: "EE",
    match: /machine|power system|power electronic|measure|electromagnetic|circuit/i,
    labs: ["ee-workbench"],
  },
  { branch: "EC", match: /control/i, labs: ["second-order-step-response", "root-locus", "bode-nyquist"] },
  { branch: "EC", match: /signal/i, labs: ["convolution", "fourier-series", "sampling-aliasing"] },
  { branch: "EC", match: /analog/i, labs: ["hardware-missions", "ece-workbench"] },
  { branch: "EC", match: /device|digital|communication|electromagnetic/i, labs: ["ece-workbench"] },
];

/**
 * Where each lab sits in its course's GATE syllabus, for the "where this sits
 * in GATE" panel on the lab page: which subject row (matched on the subject's
 * name, admin-editable so a pattern) and which of its topic lines the lab
 * actually covers. Only honest matches - a topic is ticked only if the lab
 * really teaches it.
 */
export const LAB_SYLLABUS: Record<string, { subject: RegExp; topics: RegExp }> = {
  "hydraulic-jump": { subject: /hydraulic|open.?channel/i, topics: /hydraulic jump|gradually varied|water surface/i },
  "profile-levelling": { subject: /geomatic|survey/i, topics: /levelling/i },
  "second-order-step-response": { subject: /control/i, topics: /transient/i },
  "root-locus": { subject: /control/i, topics: /root.?loc/i },
  "bode-nyquist": { subject: /control/i, topics: /bode|nyquist/i },
  convolution: { subject: /signal/i, topics: /linear time invariant|convolution/i },
  "fourier-series": { subject: /signal/i, topics: /fourier series/i },
  "sampling-aliasing": { subject: /signal/i, topics: /sampling/i },
  "hardware-missions": { subject: /analog/i, topics: /op-amp|amplifiers?:|active filters/i },
  "ee-workbench": { subject: /machine/i, topics: /induction machines|dc machines/i },
  "ece-workbench": { subject: /communication/i, topics: /am and fm|superheterodyne/i },
};

export function labsForSyllabusSubject(branch: string, subject: string): string[] {
  return [...new Set(SYLLABUS_LABS.filter((r) => r.branch === branch && r.match.test(subject)).flatMap((r) => r.labs))];
}

/**
 * The three kinds of thing in the Concept Lab, explained in plain words on the
 * hub and on each lab page - students kept asking what a "workbench" is.
 */
export type LabKind = "lab" | "mission" | "workbench";

export const LAB_KINDS: Record<
  LabKind,
  { label: string; plural: string; short: string; what: string; time: string; best: string; gets: string[] }
> = {
  lab: {
    label: "Topic lab",
    plural: "Topic labs",
    short: "One GATE topic, made visible.",
    what: "A single topic you can play with: move a slider and the graph, the poles or the water surface respond instantly, with the formula worked out using your numbers.",
    time: "10-20 min",
    best: "Right after the class on that topic, or when a concept won't click.",
    gets: ["Live simulator with a guided tour", "Theory and common GATE traps", "Official GATE PYQs on that topic"],
  },
  mission: {
    label: "Hardware mission",
    plural: "Hardware missions",
    short: "A real device that starts broken.",
    what: "A real piece of hardware - a drone, an ECG monitor - with faults in its circuit. Use GATE formulas to repair each stage until every spec passes.",
    time: "about 25 min",
    best: "When you know the basics and want to see why they matter.",
    gets: ["Several subjects in one device", "Stage-by-stage repair with formulas", "A mission report you can download"],
  },
  workbench: {
    label: "Engineering workbench",
    plural: "Engineering workbenches",
    short: "A complete system covering eight GATE subjects.",
    what: "A whole system - a radio receiver for EC, a motor drive for EE - built from eight stages, each one a GATE subject. Change one stage and watch the effect travel down the chain.",
    time: "40 min or more",
    best: "Revision: seeing how the subjects connect, then testing yourself.",
    gets: ["Fault-finding call-outs", "Design challenges", "Timed GATE exam with the virtual calculator"],
  },
};

export function labKind(slug: string): LabKind {
  if (slug.includes("workbench")) return "workbench";
  if (slug === "hardware-missions") return "mission";
  return "lab";
}
