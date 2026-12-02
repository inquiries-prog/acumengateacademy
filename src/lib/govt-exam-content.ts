/**
 * Reference content for the SSC JE and RRB JE course pages: what the exam is,
 * who can apply, the posts, the exam pattern, how our classes run and FAQs.
 * (GPSC has its own, richer file: gpsc.ts.)
 *
 * Sources (checked 1 December 2026):
 *  - SSC JE: the SSC Junior Engineer (Civil, Mechanical, Electrical) notices
 *    on ssc.gov.in, and the reported 2026 change that makes Paper 1
 *    qualifying only, with final merit from Paper 2.
 *  - RRB JE: RRB CEN 05/2025 (Junior Engineer, JE (IT), Depot Material
 *    Superintendent, Chemical & Metallurgical Assistant), about 2,570 posts.
 *
 * Fixed reference text, kept in code. When a new notice changes a pattern,
 * age limit or post list, update this file. The course's own text (tagline,
 * overview, highlights, syllabus) is edited in admin as usual.
 */
import type { GpscTrack } from "./gpsc";
import type { GovtExamKey } from "./govt-exams";

export interface GovtExamContent {
  /** Short name used in headings: "SSC JE". */
  name: string;
  about: { heading: string; body: string[]; facts: Array<{ k: string; v: string }> };
  eligibilityLabel: string;
  eligibility: Array<{ k: string; v: string }>;
  /** Chips under the About section. */
  employersLabel: string;
  employers: string[];
  /** Posts / roles, shown as cards. */
  postsTitle: string;
  postsLede: string;
  posts: Array<{ name: string; tag: string; summary: string; points: string[]; foot: string }>;
  patternTitle: string;
  patternLede: string;
  tracks: GpscTrack[];
  negativeNote: string;
  program: Array<{ step: string; title: string; body: string }>;
  faqs: Array<{ q: string; a: string }>;
  links: Array<{ label: string; url: string }>;
  hero: { chips: string[]; stats: Array<{ k: string; v: string }> };
  syllabusLede: string;
}

const SSC_JE: GovtExamContent = {
  name: "SSC JE",
  about: {
    heading: "What is SSC JE?",
    body: [
      "The Staff Selection Commission (SSC) holds the Junior Engineer (Civil, Mechanical and Electrical) exam every year to recruit Junior Engineers for central government departments and organisations across India. Applications are made on ssc.gov.in.",
      "A Junior Engineer is a Group B (non-gazetted) post at Pay Level 6 (₹35,400 - ₹1,12,400) under the 7th Pay Commission, with allowances on top. JEs supervise construction, maintenance and electrical works, prepare estimates and check quality on site.",
      "From the 2026 cycle, Paper 1 only decides who goes on to Paper 2, and the final merit list is made from Paper 2 marks alone - so the technical paper of your branch decides your rank.",
    ],
    facts: [
      { k: "Conducted by", v: "Staff Selection Commission" },
      { k: "Stages", v: "Paper 1 → Paper 2 → Documents" },
      { k: "Pay", v: "Level 6 · ₹35,400 basic" },
      { k: "Negative marking", v: "0.25 (Paper 1) · 1 (Paper 2)" },
    ],
  },
  eligibilityLabel: "Eligibility · SSC JE",
  eligibility: [
    { k: "Qualification", v: "Diploma or degree in Civil, Mechanical or Electrical engineering, as each department asks (a few posts need a diploma plus experience)" },
    { k: "Age", v: "Usually up to 30 years, or 32 for some departments such as CPWD, with relaxations for reserved categories" },
    { k: "Final year?", v: "The qualification must be held by the date the notice sets - check it before applying" },
  ],
  employersLabel: "Departments that recruit Junior Engineers through SSC JE",
  employers: [
    "Central Public Works Department (CPWD)",
    "Military Engineer Services (MES)",
    "Border Roads Organisation (BRO)",
    "Central Water Commission",
    "Farakka Barrage Project",
    "Central Water & Power Research Station",
    "National Technical Research Organisation",
  ],
  postsTitle: "One exam, three branches",
  postsLede: "You sit the paper of your own branch. Everything else - reasoning and general awareness - is common to all three.",
  posts: [
    {
      name: "JE (Civil)",
      tag: "Most posts",
      summary: "Buildings, roads, bridges, water and drainage works for CPWD, MES, BRO, CWC and others.",
      points: ["Civil & Structural Engineering paper", "Site supervision, estimates, quality checks"],
      foot: "Diploma or degree in Civil Engineering",
    },
    {
      name: "JE (Mechanical)",
      tag: "Plant & equipment",
      summary: "Machinery, HVAC, workshops and equipment maintenance in central departments.",
      points: ["Mechanical Engineering paper", "Thermal, fluid, production and theory of machines"],
      foot: "Diploma or degree in Mechanical Engineering",
    },
    {
      name: "JE (Electrical)",
      tag: "Power & services",
      summary: "Electrical installations, power distribution and building services.",
      points: ["Electrical Engineering paper", "Machines, measurement, power systems and estimation"],
      foot: "Diploma or degree in Electrical Engineering",
    },
  ],
  patternTitle: "How SSC JE is marked",
  patternLede: "Two computer-based papers. Paper 1 is the gate; Paper 2, in your own branch, decides the rank.",
  tracks: [
    {
      key: "ssc-je",
      label: "SSC Junior Engineer (Civil, Mechanical, Electrical)",
      short: "SSC JE",
      sub: "Civil · Mech · Elec",
      merit: "Final merit = Paper 2 (300 marks). Paper 1 only shortlists for Paper 2.",
      source: "As reported for the SSC JE 2026 notice.",
      stages: [
        {
          stage: "Paper 1",
          kind: "Computer-based, objective · 2 hours · qualifying",
          papers: [
            { name: "General Intelligence & Reasoning", marks: "50", detail: "50 questions, 1 mark each." },
            { name: "General Awareness", marks: "50", detail: "50 questions on current affairs, history, geography, polity, economy and science." },
            { name: "General Engineering (your branch)", marks: "100", detail: "100 questions from Civil & Structural, Mechanical or Electrical." },
          ],
        },
        {
          stage: "Paper 2",
          kind: "Computer-based, objective · 2 hours · 300 marks",
          papers: [
            { name: "General Engineering (your branch)", marks: "300", detail: "100 questions of 3 marks each, from your branch only. This paper makes the merit list." },
          ],
        },
        {
          stage: "Documents",
          kind: "Document verification",
          papers: [{ name: "Document verification", marks: "-", detail: "Original certificates are checked before final allotment to a department." }],
        },
      ],
    },
  ],
  negativeNote: "Wrong answers: 0.25 mark deducted in Paper 1, and 1 mark in Paper 2",
  program: [
    { step: "01", title: "Your branch, in depth", body: "The General Engineering paper taught by our GATE faculty - the same core subjects, at JE level, with standard formulas, codes and practical construction knowledge." },
    { step: "02", title: "Reasoning & awareness", body: "Enough reasoning and general awareness to clear Paper 1 with room to spare, so all your energy can go into Paper 2." },
    { step: "03", title: "CBT speed practice", body: "Timed computer-based mocks with SSC's negative marking, until 100 questions in two hours feels routine." },
    { step: "04", title: "Previous papers", body: "Topic-wise practice from previous SSC JE papers, so you know exactly how each subject is asked." },
  ],
  faqs: [
    { q: "Who can apply for SSC JE?", a: "Candidates with a diploma or degree in Civil, Mechanical or Electrical engineering, as each department requires. The upper age limit is usually 30, or 32 for some departments such as CPWD, with relaxations for reserved categories. Check the notice for your exact post." },
    { q: "Do Paper 1 marks count in the final merit?", a: "From the 2026 cycle, no. Paper 1 is qualifying: it decides who sits Paper 2, and the final merit list is made from Paper 2 marks alone. Always check the notice for your year." },
    { q: "Is there negative marking in SSC JE?", a: "Yes. 0.25 mark is deducted for each wrong answer in Paper 1, and 1 mark in Paper 2, where each question carries 3 marks." },
    { q: "Can diploma holders apply?", a: "Yes. A diploma in the relevant branch is enough for most Junior Engineer posts; a few departments ask for a diploma plus working experience, or a degree." },
    { q: "Can I prepare for GATE and SSC JE together?", a: "Yes. The technical subjects overlap heavily, so GATE preparation covers most of Paper 2. What SSC JE adds is speed on objective questions, reasoning and general awareness for Paper 1." },
  ],
  links: [{ label: "ssc.gov.in", url: "https://ssc.gov.in" }],
  hero: {
    chips: ["Central government posts", "Civil · Mechanical · Electrical", "Paper 1 + Paper 2"],
    stats: [
      { k: "Papers", v: "2" },
      { k: "Branches", v: "CE · ME · EE" },
      { k: "Pay level", v: "6" },
      { k: "Merit from", v: "Paper 2" },
    ],
  },
  syllabusLede: "Reasoning and general awareness for Paper 1, and the General Engineering paper of your branch for both papers.",
};

const RRB_JE: GovtExamContent = {
  name: "RRB JE",
  about: {
    heading: "What is RRB JE?",
    body: [
      "Railway Recruitment Boards (RRBs) recruit Junior Engineers for Indian Railways through one common notice. The 2025 notice, CEN 05/2025, had about 2,570 posts across Junior Engineer, Junior Engineer (IT), Depot Material Superintendent and Chemical & Metallurgical Assistant.",
      "These are Pay Level 6 posts (₹35,400 initial pay) with railway allowances and benefits. Junior Engineers work on track, bridges, signalling, rolling stock, electrical traction and workshops across the zones.",
      "Selection is two computer-based tests: CBT 1 screens, and CBT 2 - where two-thirds of the paper is your technical subject - decides the merit list. Document verification and a medical test follow.",
    ],
    facts: [
      { k: "Conducted by", v: "Railway Recruitment Boards" },
      { k: "Stages", v: "CBT 1 → CBT 2 → DV & medical" },
      { k: "Pay", v: "Level 6 · ₹35,400 initial" },
      { k: "Negative marking", v: "⅓ mark per wrong answer" },
    ],
  },
  eligibilityLabel: "Eligibility · RRB JE (CEN 05/2025)",
  eligibility: [
    { k: "Qualification", v: "Diploma or degree in the engineering discipline the post asks for; a BSc with Physics and Chemistry for CMA posts" },
    { k: "Age", v: "18 to 33 years in CEN 05/2025, with relaxations for reserved categories" },
    { k: "Medical", v: "Each post has its own medical standard (some need good eyesight without glasses) - check yours before choosing posts" },
  ],
  employersLabel: "Disciplines that RRB JE recruits from",
  employers: ["Civil", "Mechanical", "Electrical", "Electronics", "Computer Science / IT", "Signal & Telecom", "Chemical & Metallurgical"],
  postsTitle: "The posts in one RRB JE notice",
  postsLede: "You apply once and choose your posts and zones in order of preference. The technical section of CBT 2 is from your own discipline.",
  posts: [
    {
      name: "Junior Engineer",
      tag: "Most posts",
      summary: "Track, bridges, works, carriage & wagon, electrical, signal & telecom and workshops across the railway zones.",
      points: ["Civil, Mechanical, Electrical, Electronics and allied branches", "Diploma or degree in the discipline"],
      foot: "Pay Level 6",
    },
    {
      name: "Junior Engineer (IT)",
      tag: "Computer & IT",
      summary: "Railway IT systems, passenger reservation and computerisation projects.",
      points: ["Computer Science / IT and allied qualifications", "Same CBT 1 and CBT 2 pattern"],
      foot: "Pay Level 6",
    },
    {
      name: "DMS & CMA",
      tag: "Stores & labs",
      summary: "Depot Material Superintendent runs stores and materials; Chemical & Metallurgical Assistant works in railway labs.",
      points: ["DMS: diploma or degree in engineering", "CMA: BSc with Physics and Chemistry"],
      foot: "Pay Level 6",
    },
  ],
  patternTitle: "How RRB JE is marked",
  patternLede: "Two computer-based tests. CBT 1 is general and screens; CBT 2 is mostly technical and makes the merit list.",
  tracks: [
    {
      key: "rrb-je",
      label: "RRB Junior Engineer, JE (IT), DMS and CMA",
      short: "RRB JE",
      sub: "CEN 05/2025",
      merit: "Final merit = CBT 2 (150 marks). CBT 1 only shortlists for CBT 2.",
      source: "As in RRB CEN 05/2025.",
      stages: [
        {
          stage: "CBT 1",
          kind: "Objective · 100 questions · 90 minutes · screening",
          papers: [
            { name: "Mathematics", marks: "30", detail: "Arithmetic, algebra, geometry, mensuration, trigonometry and statistics." },
            { name: "General Science", marks: "30", detail: "Physics, chemistry and life sciences up to Class 10 level." },
            { name: "General Intelligence & Reasoning", marks: "25", detail: "Analogies, series, coding-decoding, puzzles and data sufficiency." },
            { name: "General Awareness", marks: "15", detail: "Current affairs, history, geography, polity and economy." },
          ],
        },
        {
          stage: "CBT 2",
          kind: "Objective · 150 questions · 120 minutes",
          papers: [
            { name: "Technical Abilities (your discipline)", marks: "100", detail: "100 questions from the core subjects of the discipline you applied for." },
            { name: "General Awareness", marks: "15", detail: "Current affairs and general knowledge." },
            { name: "Physics & Chemistry", marks: "15", detail: "Up to Class 12 level." },
            { name: "Basics of Computers & Applications", marks: "10", detail: "Computer architecture, operating systems, MS Office, internet and networking basics." },
            { name: "Basics of Environment & Pollution Control", marks: "10", detail: "Ecology, pollution, waste management and climate change basics." },
          ],
        },
        {
          stage: "DV & medical",
          kind: "Document verification and medical test",
          papers: [{ name: "Documents and medical", marks: "-", detail: "For candidates shortlisted on CBT 2, against the medical standard of each post." }],
        },
      ],
    },
  ],
  negativeNote: "Both CBTs: ⅓ mark is deducted for every wrong answer",
  program: [
    { step: "01", title: "Technical abilities", body: "The 100-mark technical section of CBT 2, taught by our GATE faculty for your discipline - the part that decides your rank." },
    { step: "02", title: "Maths, reasoning & science", body: "Fast, exam-style methods for CBT 1's mathematics, reasoning and general science, and CBT 2's physics and chemistry." },
    { step: "03", title: "The smaller sections", body: "Computers, environment and general awareness covered in short, focused sessions - easy marks most candidates leave on the table." },
    { step: "04", title: "CBT mocks", body: "Full-length timed mocks with ⅓ negative marking for both stages, reviewed question by question." },
  ],
  faqs: [
    { q: "Who can apply for RRB JE?", a: "Candidates with a diploma or degree in the engineering discipline the post asks for (a BSc with Physics and Chemistry for Chemical & Metallurgical Assistant). In CEN 05/2025 the age limit was 18 to 33 years, with relaxations for reserved categories." },
    { q: "Do CBT 1 marks count in the final merit?", a: "No. CBT 1 is a screening test; the merit list is made from CBT 2, followed by document verification and a medical test." },
    { q: "Is there negative marking in RRB JE?", a: "Yes. In both CBT 1 and CBT 2, one-third of a mark is deducted for each wrong answer." },
    { q: "What is in CBT 2?", a: "150 questions in 120 minutes: 100 on technical abilities from your discipline, 15 general awareness, 15 physics and chemistry, 10 computers and 10 environment and pollution control." },
    { q: "Can I prepare for GATE and RRB JE together?", a: "Yes. GATE preparation covers most of the technical section of CBT 2. RRB JE adds speed on objective questions, plus the maths, reasoning and general science of CBT 1." },
  ],
  links: [{ label: "Apply on rrbapply.gov.in", url: "https://www.rrbapply.gov.in" }],
  hero: {
    chips: ["Indian Railways", "JE · JE (IT) · DMS · CMA", "CBT 1 + CBT 2"],
    stats: [
      { k: "Stages", v: "2 CBTs" },
      { k: "CBT 2", v: "150 Qs" },
      { k: "Pay level", v: "6" },
      { k: "Merit from", v: "CBT 2" },
    ],
  },
  syllabusLede: "The general sections of CBT 1 and CBT 2, and the technical abilities paper of your discipline.",
};

export function govtExamContent(key: GovtExamKey): GovtExamContent | null {
  if (key === "ssc-je") return SSC_JE;
  if (key === "rrb-je") return RRB_JE;
  return null;
}
