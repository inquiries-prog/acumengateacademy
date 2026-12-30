/**
 * Seed / fallback content.
 *
 * Two jobs:
 *  1. The site renders correctly before Supabase is connected, so the client
 *     can review it immediately.
 *  2. `supabase/seed.sql` is generated from these same values, so the database
 *     starts out matching the SRS instead of empty.
 *
 * All copy here is transcribed from the SRS. Where the SRS does NOT supply
 * real content (student testimonials, result entries, per-university offers,
 * fees), the value is a clearly-marked placeholder rather than an invention -
 * see docs/PENDING.md.
 */

import { LABS } from "./labs";
import type { JobFields } from "./jobs";
import type {
  AboutBlock,
  Batch,
  Branch,
  Center,
  ConceptLab,
  Course,
  CourseCard,
  CourseSubject,
  EcosystemCard,
  Faq,
  FaqCategory,
  FormOption,
  CampusPhoto,
  GalleryImage,
  LegalPage,
  Mentor,
  KeyDate,
  NewsCategory,
  NewsPost,
  PageSeo,
  PedagogyPoint,
  ResultEntry,
  ResultYear,
  SiteSettings,
  Testimonial,
  University,
  WhyChooseCard,
} from "./types";

/** Marker used by the admin panel to highlight content that still needs real data. */
export const PLACEHOLDER = "__PLACEHOLDER__";

// --- SRS 6.1 / 6.3: NAP must be byte-identical everywhere (SRS 13). --------
export const PHONE_DISPLAY = "098793 87738";
export const PHONE_TEL = "+919879387738";
export const HEAD_OFFICE_ADDRESS =
  "201, Siddhivinayak Complex, Ellora Park Rd, next to Bank of India, Subhanpura, Vadodara, Gujarat 390023";

// The single placeholder demo video the client supplied (SRS 7.1.6).
export const DEMO_VIDEO_ID = "2nh8TYHqa8s";
export const DEMO_VIDEO_START = 824;

/**
 * WhatsApp contact. A code constant on purpose, like PHONE_DISPLAY: adding it
 * to `siteSettings` would be spread into the `site_settings` insert by the
 * seeder, and an unknown column would break a fresh seed. Making it
 * admin-editable later is one migration plus a field on the settings form.
 */
export const WHATSAPP_NUMBER = "8200035090";
export const WHATSAPP_DISPLAY = "+91 82000 35090";
export const WHATSAPP_DEFAULT_MESSAGE =
  "Hi Acumen Gate Academy, I'd like to know more about your GATE coaching batches.";

export const siteSettings: SiteSettings = {
  // SRS 6.2
  banner_enabled: true,
  banner_text: "🎓 Have you attended our Seminar? Know the exclusive offer waiting for you",
  banner_link_label: "Know more",
  banner_link_action: "seminar",
  banner_link_url: "",
  // SRS 7.1.1 - headline sits above tagline, and the two must not repeat a claim.
  hero_headline: "Every GATE Rank tells a story. Start writing yours.",
  hero_tagline: "Gujarat's most trusted name in GATE coaching since 2014",
  hero_primary_cta: "Enquire now",
  hero_secondary_cta: "Explore courses",
  // SRS 7.1.3 - the ONLY headline number used anywhere on this site.
  stat_line: "10,000+ GATE Success Stories and Counting.",
  phone: PHONE_DISPLAY,
  email: "inquiries@acumenhr.in",
  footer_tagline: "Gujarat's most trusted name in GATE coaching, since 2014.",
  instagram_url: "",
  youtube_url: "",
  facebook_url: "",
  google_rating: "5.0",
  google_reviews_count: "163",
  google_reviews_url: "",
  // Client-supplied logo. Used as-is in the header and on a white chip in the
  // footer - never recoloured or inverted via CSS filters (SRS 3.2).
  logo_url: "/assets/logo/acumen-gate-academy-logo.png",
  // Still pending (SRS 12): these are the Acumen 360 and Etude 360 marks for
  // the footer ecosystem badges, which are different logos from the one above.
  acumen360_logo_url: "",
  etude360_logo_url: "",
  final_cta_heading: "Ready to start your GATE journey?",
  final_cta_button: "Talk to us",
  // SAMPLE (Nov 2026): the official GATE 2027 dates are announced by the
  // organising IIT. GATE is usually held on the first weekends of February.
  // Editable in admin -> Banner, hero & contact details.
  gate_exam_label: "GATE 2027",
  gate_exam_date: "2027-02-06",
  demo_heading: "Sit in on a free GATE demo class",
  demo_subtext:
    "A real live lecture with an Acumen mentor, a doubt-clearing slot, and a study plan for your branch. No fee, no obligation.",
  demo_nudge_enabled: true,
  demo_nudge_seconds: "25",
  home_demo_video_id: "",
  home_demo_video_start: "0",
};

// --- SRS 7.1.4 -------------------------------------------------------------
export const courseCards: CourseCard[] = [
  {
    id: "course-classroom",
    title: "Classroom Courses",
    banner_label: "Offline at Vadodara",
    description:
      "Offline GATE coaching at our Vadodara centre, with a dedicated library, and mentors who know every student personally.",
    image_url: "",
    alt_text: "Students in an Acumen Gate Academy classroom in Vadodara",
    action: "batches_offline",
    button_label: "Explore classroom courses",
    visible: true,
    sort_order: 1,
  },
  {
    id: "course-online",
    title: "Online Courses",
    banner_label: "Live online batches",
    description:
      "Live online GATE batches built to carry the same structure and mentor access as our classroom programme, not recorded videos alone.",
    image_url: "",
    alt_text: "Acumen Gate Academy live online GATE batch",
    action: "batches_online",
    button_label: "Explore online courses",
    visible: true,
    sort_order: 2,
  },
  {
    id: "course-gpsc",
    title: "Government Jobs",
    banner_label: "GPSC · SSC JE · RRB JE",
    description:
      "Coaching for government engineering posts: GPSC for Gujarat state service, SSC JE for central government departments and RRB JE for Indian Railways - with our GATE faculty for the technical paper.",
    image_url: "",
    alt_text: "Acumen Gate Academy coaching for government engineering jobs: GPSC, SSC JE and RRB JE",
    action: "govt_jobs",
    button_label: "Explore government job courses",
    visible: true,
    sort_order: 3,
  },
];

// --- SRS 7.1.6: all six branches ------------------------------------------
export const branches: Branch[] = [
  { id: "br-me", code: "ME", name: "Mechanical Engineering", visible: true, sort_order: 1 },
  { id: "br-ce", code: "CE", name: "Civil Engineering", visible: true, sort_order: 2 },
  { id: "br-cse", code: "CSE", name: "Computer Science Engineering", visible: true, sort_order: 3 },
  { id: "br-ee", code: "EE", name: "Electrical Engineering", visible: true, sort_order: 4 },
  { id: "br-ec", code: "EC", name: "Electronics & Communication", visible: true, sort_order: 5 },
  { id: "br-ch", code: "CH", name: "Chemical Engineering", visible: true, sort_order: 6 },
];

/**
 * Batches. A branch can run several per mode - here, offline weekday and
 * weekend batches and one live online batch for each branch.
 *
 * Fees are the client's real figures (Nov 2026), GST-inclusive: Rs 15,000
 * online, Rs 45,000 offline. Titles, start dates, schedules, durations and
 * languages are SAMPLE DATA for the course pages (Nov 2026) and must be
 * replaced with the client's real details before launch - see PENDING A4.
 * Every field is admin-editable; nothing here is referenced by code.
 */
const SAMPLE_BATCHES: Array<
  Pick<Batch, "mode" | "title" | "start_date" | "schedule" | "duration" | "medium" | "badge"> & {
    key: string;
    fees: number;
    seats: string;
  }
> = [
  {
    key: "offline-weekday",
    mode: "offline",
    title: "Weekday Regular Batch · Vadodara",
    start_date: "4 January 2027",
    schedule: "Mon–Fri · 5:30–8:30 PM",
    duration: "12 months",
    medium: "English + Hindi",
    badge: "New",
    fees: 45000,
    seats: "40",
  },
  {
    key: "offline-weekend",
    mode: "offline",
    title: "Weekend Batch · Vadodara",
    start_date: "9 January 2027",
    schedule: "Sat & Sun · 9:30 AM–4:30 PM",
    duration: "14 months",
    medium: "English + Hindi",
    badge: "",
    fees: 45000,
    seats: "40",
  },
  {
    key: "online",
    mode: "online",
    title: "Live Online Batch",
    start_date: "11 January 2027",
    schedule: "Mon–Sat · 7:00–9:00 PM, live + recordings",
    duration: "12 months",
    medium: "English + Hindi",
    badge: "",
    fees: 15000,
    seats: "",
  },
];

export const batches: Batch[] = branches.flatMap((b, i) =>
  SAMPLE_BATCHES.map((sample, j) => ({
    id: `batch-${b.code.toLowerCase()}-${sample.key}`,
    branch_id: b.id,
    mode: sample.mode,
    gate_year: "",
    title: sample.title,
    start_date: sample.start_date,
    schedule: sample.schedule,
    duration: sample.duration,
    medium: sample.medium,
    badge: sample.badge,
    faculty: PLACEHOLDER,
    fees: sample.fees,
    fees_note: "",
    seats: sample.seats,
    video_id: DEMO_VIDEO_ID,
    video_start: DEMO_VIDEO_START,
    enroll_enabled: true,
    visible: true,
    sort_order: i * 10 + j + 1,
  })),
);

// --- SRS 7.1.6 / 7.2.4: the 9-point pedagogy checklist ---------------------
export const pedagogyPoints: PedagogyPoint[] = [
  "450+ hours of offline teaching",
  "App access for live and recorded lectures",
  "Weekly assignments & tests",
  "National level test series",
  "Books in soft copy on the app",
  "Mentoring sessions",
  "Post-GATE guidance",
  "Admission support",
  "Placement assistance",
].map((text, i) => ({ id: `ped-${i + 1}`, text, sort_order: i + 1 }));

// --- SRS 7.1.5: six cards, equal visual weight -----------------------------
export const whyChooseCards: WhyChooseCard[] = [
  {
    id: "why-1",
    heading: "Proven results across Gujarat",
    body: "Thousands of students have built their careers through PSUs, IITs, and IISc with Acumen's guidance since 2014.",
    sort_order: 1,
  },
  {
    id: "why-2",
    heading: "Mentors who know you personally",
    body: "Real relationships matter here - your mentors know your strengths and weak points, and stay with you through both.",
    sort_order: 2,
  },
  {
    id: "why-3",
    heading: "Always reachable, even online",
    body: "Based right here in Vadodara - even online batch students can call, walk in, or reach out directly. Real people, not a ticket queue.",
    sort_order: 3,
  },
  {
    id: "why-4",
    heading: "We work around your university",
    body: "Class schedules adjust around your college exams - end-sems, internals - so GATE prep never competes with your degree.",
    sort_order: 4,
  },
  {
    id: "why-5",
    heading: "Comfortable classrooms with library",
    body: "A proper study environment - comfortable classrooms and a dedicated library facility, not just a rented room.",
    sort_order: 5,
  },
  {
    id: "why-6",
    heading: "Real placement support",
    body: "80%+ attendance and 80%+ assignment/test completion gets you placement support through Acumen 360 HR Consultancy, running since 2008.",
    sort_order: 6,
  },
];

// --- SRS 7.1.9: six real faculty, bios transcribed from the SRS ------------
export const mentors: Mentor[] = [
  {
    id: "mentor-1",
    name: "Dr. Umashankar Tripathi",
    title: "Lead Mentor",
    bio: "PhD & MTech from IIT Roorkee, 13+ years teaching, multiple GATE qualifications, 3 SCI research papers, 76.02 marks in GATE.",
    image_url: "",
    alt_text: "Dr. Umashankar Tripathi, Lead Mentor at Acumen Gate Academy",
    visible: true,
    sort_order: 1,
  },
  {
    id: "mentor-2",
    name: "Er. Mukesh Rai",
    title: "Lead Mentor",
    bio: "ME in Structural Engineering, 10 years teaching, 3-time Best Faculty Award recipient, author of 28+ books on GATE/GPSC.",
    image_url: "",
    alt_text: "Er. Mukesh Rai, Lead Mentor at Acumen Gate Academy",
    visible: true,
    sort_order: 2,
  },
  {
    id: "mentor-3",
    name: "Er. Mrunal Shah",
    title: "Lead Mentor",
    bio: "Multiple times under-500 GATE rank, 8+ years teaching, cleared ISRO and BARC exams, created 500+ GATE rankers.",
    image_url: "",
    alt_text: "Er. Mrunal Shah, Lead Mentor at Acumen Gate Academy",
    visible: true,
    sort_order: 3,
  },
  {
    id: "mentor-4",
    name: "Er. Surbhi Jain",
    title: "Lead Mentor",
    bio: "Masters in Engineering, 7 years teaching, authored foundation books of Civil Engineering.",
    image_url: "",
    alt_text: "Er. Surbhi Jain, Lead Mentor at Acumen Gate Academy",
    visible: true,
    sort_order: 4,
  },
  {
    id: "mentor-5",
    name: "Er. Ashish Katare",
    title: "Lead Mentor",
    bio: "11 years teaching in national institutes, ex-government officer (MP IT Department), recognized as one of the best GATE faculty for CS.",
    image_url: "",
    alt_text: "Er. Ashish Katare, Lead Mentor at Acumen Gate Academy",
    visible: true,
    sort_order: 5,
  },
  {
    id: "mentor-6",
    name: "Er. Shefali Singhla",
    title: "Lead Mentor",
    bio: "Masters in Computer Science from Canada, 12 years teaching, renowned CS faculty in India.",
    image_url: "",
    alt_text: "Er. Shefali Singhla, Lead Mentor at Acumen Gate Academy",
    visible: true,
    sort_order: 6,
  },
];

export const MENTORS_INTRO = "We bring the best GATE faculties from India to Gujarat";
export const MENTORS_CREDIBILITY =
  "Every mentor at Acumen is a GATE top ranker, a PSU professional, or a government officer - and many are multiple-time GATE qualifiers.";

/**
 * SRS 7.1.7 lists the universities these cards are drawn from, but supplies no
 * actual student names, quotes or photos. Real testimonials are not invented
 * here - these are empty scaffolds the client fills in through the admin panel.
 */
export const testimonials: Testimonial[] = [
  "MSU Baroda",
  "Parul University",
  "Charusat University",
  "BVM Vallabh Vidyanagar",
  "DDU Nadiad",
  "Navrachana University",
].map((university, i) => ({
  id: `testimonial-${i + 1}`,
  scope: "home" as const,
  media_type: "photo" as const,
  image_url: "",
  alt_text: "",
  video_id: "",
  student_name: PLACEHOLDER,
  university,
  rank_branch: PLACEHOLDER,
  quote: PLACEHOLDER,
  visible: true,
  sort_order: i + 1,
}));

// --- SRS 7.4: years are data, and can be added forever --------------------
export const resultYears: ResultYear[] = [
  { id: "year-2026", label: "GATE 2026", year: 2026, visible: true, sort_order: 1 },
  { id: "year-2025", label: "GATE 2025", year: 2025, visible: true, sort_order: 2 },
  { id: "year-2024", label: "GATE 2024", year: 2024, visible: true, sort_order: 3 },
];

/**
 * GATE 2026 results, transcribed from the client's own published success
 * posts in public/assets/results/ (read Nov 2026): the name and the All India
 * Rank exactly as printed on each post, and the branch where the post states
 * one. "air" is blank for a post that says "Qualified in GATE 26" without a
 * rank; two ranks mean two papers. Every row is admin-editable
 * (Results page), and each points at its post for the photo.
 */
const RESULTS_2026: Array<[file: number, name: string, air: string, branch: string]> = [
  [1, "Siddharth", "", ""],
  [2, "Nishita", "", ""],
  [3, "Aditya", "", ""],
  [4, "Neel", "", ""],
  [5, "Arya", "", ""],
  [6, "Jhanvi", "", ""],
  [7, "Harsh", "", ""],
  [8, "Ayush", "", ""],
  [9, "Shubham", "", ""],
  [10, "Devshree", "", ""],
  [11, "Rohan", "", ""],
  [12, "Arjun", "306", ""],
  [13, "Krish", "", ""],
  [15, "Dhruv", "", ""],
  [16, "Mukund", "", ""],
  [18, "Kirtan", "", ""],
  [19, "Nakshatra", "", ""],
  [20, "Naishadh", "", ""],
  [21, "Atharv", "", ""],
  [24, "Pranil", "", ""],
  [25, "Dev", "", ""],
  [26, "Darshita", "1642", ""],
  [28, "Naitik", "269", ""],
  [30, "Aditya Singh", "914", ""],
  [32, "Dhyey", "370 & 2215", ""],
  [33, "Samir", "1941", ""],
  [34, "Samarth", "1282", ""],
  [36, "Rohan", "1170", ""],
  [39, "Neer Choksi", "267 & 1814", "Civil & Environmental"],
  [40, "Gurudutt Dave", "75", "Electronics (EC)"],
  [46, "Harsh", "", ""],
  [47, "Nisha", "", ""],
  [49, "Pratham", "", ""],
  [50, "Hemik", "", ""],
  [52, "Shubham", "", ""],
  [53, "Piyush", "", ""],
  [54, "Zaina", "", ""],
  [57, "Hitarth", "", ""],
  [58, "Suraj", "", ""],
  [59, "Harin", "", ""],
  [61, "Shivam", "", ""],
  [62, "Sahil", "", ""],
  [63, "Dhruv", "", ""],
  [64, "Himanshu", "", ""],
  [66, "Jay", "861", ""],
  [67, "Vrushti", "1197", ""],
  [72, "Ansh", "622", ""],
  [73, "Shreyansh", "52 & 425", ""],
  [77, "Deep", "1463", ""],
  [78, "Rahul", "1838", ""],
  [79, "Payal", "983", ""],
  [80, "Munir", "683", ""],
  [81, "Keval", "683", "Environmental Science"],
  [82, "Dhruv", "1343", "Environmental Science"],
  [83, "Pramod", "776", "Environmental Science"],
  [84, "Rohit", "500", "Environmental Science"],
];

export const resultEntries: ResultEntry[] = RESULTS_2026.map(([file, name, air, branch], i) => ({
  id: `result-2026-${file}`,
  year_id: "year-2026",
  student_name: name,
  image_url: `/assets/results/${file}.png`,
  alt_text: air
    ? `${name}, Acumen Gate Academy student, All India Rank ${air.replace("&", "and")} in GATE 2026`
    : `${name}, Acumen Gate Academy student, qualified GATE 2026`,
  university: "",
  branch,
  air,
  visible: true,
  sort_order: i + 1,
  photo_is_post: true,
  review_note: "",
}));

// --- News & Updates categories, in tab order ----------------------------
export const NEWS_CATEGORIES: Array<{ key: NewsCategory; label: string }> = [
  { key: "gate", label: "GATE Exam" },
  { key: "psu", label: "PSU & Jobs" },
  { key: "industry", label: "Industry & Tech" },
  { key: "results", label: "Results" },
  { key: "acumen", label: "Acumen News" },
];

/**
 * SAMPLE posts (Nov 2026) so the magazine layout has something to show. Every
 * fact in them is already verified elsewhere on the site - the official GATE
 * 2027 syllabus PDFs, the client's own GATE 2026 success posts, and the exam
 * pattern. No recruitment dates or vacancy numbers are invented. Edit or
 * delete them in admin (News & Updates). See PENDING A7.
 */
const SAMPLE_NEWS: Array<Omit<NewsPost, keyof JobFields>> = [
  {
    id: "news-gate-2027-syllabus",
    slug: "gate-2027-syllabus-released-download-official-pdfs",
    title: "GATE 2027 syllabus is out: download the official PDF for your paper",
    excerpt:
      "IIT Madras, the organising institute for GATE 2027, has published the syllabus for every paper. Here is where to find yours and how to use it.",
    content: [
      "IIT Madras is the organising institute for GATE 2027, and it has published the official syllabus for each GATE paper as a PDF on the GATE 2027 website.",
      "",
      "The syllabus is the one document that tells you exactly what can be asked. Every GATE paper has a General Aptitude section, and most engineering papers also include an Engineering Mathematics section, followed by the core subjects of the branch, set out section by section.",
      "",
      "How to use it: print the PDF for your paper and tick off each topic as you finish it - first when you learn it, then again when you have solved previous-year questions on it. Topics you cannot tick twice are where your next week of study should go.",
      "",
      "On Acumen's course pages, the syllabus for Mechanical, Civil, Computer Science, Electrical, Electronics and Chemical Engineering follows these official PDFs subject by subject, and each course page has a button to download the official PDF directly from IIT Madras.",
    ].join("\n"),
    published_at: "2026-11-23",
    published: true,
    category: "gate",
    cover_url: "",
    featured: true,
    syllabus_links: true,
  },
  {
    id: "news-gate-2026-results",
    slug: "gate-2026-results-acumen-students",
    title: "GATE 2026: Acumen students secure All India Ranks from 52 to 1941",
    excerpt:
      "From AIR 52 to AIR 1941, our GATE 2026 students across branches - including two who ranked in two papers. Meet them on the Results page.",
    content: [
      "GATE 2026 results brought a proud season for Acumen Gate Academy. Our best rank this year is AIR 52, and 22 of our students shared an All India Rank with us, from AIR 52 to AIR 1941.",
      "",
      "Some students went further and wrote two papers: Shreyansh secured AIR 52 and AIR 425, and Neer Choksi secured AIR 267 and AIR 1814 in Civil and Environmental. Several students also ranked in Environmental Science, including Rohit (AIR 500), Keval (AIR 683) and Pramod (AIR 776).",
      "",
      "Behind every rank is a year of classes, weekly tests and mentoring - and a student who kept going. You can see every one of our GATE 2026 champions, with their rank, on the Results page.",
    ].join("\n"),
    published_at: "2026-03-25",
    published: true,
    category: "results",
    cover_url: "",
    featured: false,
    syllabus_links: false,
  },
  {
    id: "news-psu-gate-scores",
    slug: "how-psus-use-gate-scores-for-recruitment",
    title: "How public sector companies use GATE scores to hire engineers",
    excerpt:
      "Many PSUs shortlist engineers on their GATE score instead of a separate written test. Here is how that usually works - and what to check in every notification.",
    content: [
      "Many public sector undertakings (PSUs) recruit engineers through their GATE score rather than holding a separate written exam. Companies such as IOCL, NTPC, BHEL, ONGC and POWERGRID have used GATE scores in recent recruitment cycles.",
      "",
      "How it usually works: the PSU publishes a notification for specific branches, you apply on the PSU's own website with your GATE registration number, and shortlisting is done on your GATE score, often followed by a group discussion and interview.",
      "",
      "What to check in every notification: which GATE year's score is accepted (usually the current year only), the eligible branches and GATE paper codes, the age limit and any category relaxations, and the last date to apply. These change between companies and between years.",
      "",
      "The practical lesson is simple: a strong GATE score can open M.Tech admissions and PSU recruitment at the same time, so plan for a rank, not just for qualifying.",
    ].join("\n"),
    published_at: "2026-10-15",
    published: true,
    category: "psu",
    cover_url: "",
    featured: false,
    syllabus_links: false,
  },
  {
    id: "news-gate-pattern",
    slug: "gate-exam-pattern-mcq-msq-nat-negative-marking",
    title: "GATE exam pattern explained: MCQ, MSQ, NAT and negative marking",
    excerpt:
      "Three hours, 65 questions, 100 marks - and negative marking on only one type of question. A quick guide to how GATE is marked.",
    content: [
      "GATE is a three-hour computer-based test with 65 questions worth 100 marks. General Aptitude carries 15 marks; the remaining 85 marks cover your subject paper, of which engineering mathematics is usually about 13 marks.",
      "",
      "There are three types of question. Multiple choice questions (MCQ) have one correct option out of four. Multiple select questions (MSQ) have one or more correct options, and you must choose all of them. Numerical answer type questions (NAT) have no options - you type the answer.",
      "",
      "Negative marking applies only to MCQs: a wrong answer costs one third of a mark on a 1-mark question and two thirds on a 2-mark question. MSQs and NATs carry no negative marking, so they should never be left blank if you have a reasonable answer.",
      "",
      "Knowing this changes how you attempt the paper: be careful with MCQs you are unsure of, and attempt every MSQ and NAT you can.",
    ].join("\n"),
    published_at: "2026-09-10",
    published: true,
    category: "gate",
    cover_url: "",
    featured: false,
    syllabus_links: false,
  },
  {
    id: "news-free-demo",
    slug: "free-gate-demo-classes-open",
    title: "Free GATE demo classes are open - online and at our Vadodara centre",
    excerpt:
      "Sit in on a real live lecture from your branch, ask your doubts, and get a study plan - free, with no obligation to enroll.",
    content: [
      "Not sure which batch is right for you, or whether our teaching suits the way you learn? Book a free demo class.",
      "",
      "In a demo you attend a real lecture on a core topic from your branch, taught by an Acumen mentor, followed by a short doubt-clearing slot. Afterwards a counsellor can walk you through a study plan and the batch that fits your college schedule.",
      "",
      "Demo classes run online and at our Vadodara centre. Booking takes under a minute - tap 'Free Demo Class' anywhere on the website and our team will call you to confirm a time.",
    ].join("\n"),
    published_at: "2026-11-01",
    published: true,
    category: "acumen",
    cover_url: "",
    featured: false,
    syllabus_links: false,
  },
];

/**
 * SAMPLE dates for the News & Updates tracker (Nov 2026). The official GATE
 * 2027 schedule is published by IIT Madras; until then these follow GATE's
 * usual pattern and are marked "Expected" (confirmed: false). Dates in the
 * past drop off the tracker automatically. Admin-editable (Important dates).
 */
/** Concept Lab text: the starting copy from the lab registry, editable in admin. */
export const conceptLabs: ConceptLab[] = LABS.map((l, i) => ({
  slug: l.slug,
  title: l.title,
  tagline: l.tagline,
  intro: l.intro,
  is_new: l.status === "live",
  level: l.level,
  minutes: l.minutes,
  gate_note: "",
  visible: true,
  sort_order: i + 1,
}));

export const keyDates: KeyDate[] = [
  {
    title: "GATE 2027 admit cards",
    date: "2027-01-07",
    detail: "Download from the GATE 2027 portal (GOAPS).",
    kind: "exam",
    confirmed: false,
    link_url: "https://gate2027.iitm.ac.in/",
    link_label: "GATE 2027 website",
  },
  {
    title: "GATE 2027 exam begins",
    date: "2027-02-06",
    detail: "Usually held over the first two weekends of February.",
    kind: "exam",
    confirmed: false,
    link_url: "https://gate2027.iitm.ac.in/",
    link_label: "GATE 2027 website",
  },
  {
    title: "GATE 2027 results",
    date: "2027-03-19",
    detail: "Scorecards follow soon after; scores stay valid for three years.",
    kind: "exam",
    confirmed: false,
    link_url: "",
    link_label: "",
  },
  {
    title: "PSU recruitment season",
    date: "2027-04-01",
    detail: "PSUs typically open GATE-based applications after results. Watch this page for notifications.",
    kind: "psu",
    confirmed: false,
    link_url: "",
    link_label: "",
  },
].map((d, i) => ({ id: `date-${i + 1}`, ...d, visible: true, sort_order: i + 1 }) as KeyDate);

// --- SRS 7.3: the CPCB seed post, written from the facts given in the SRS --
export const newsPosts: Array<Omit<NewsPost, keyof JobFields>> = [
  {
    id: "news-cpcb",
    slug: "cpcb-recruitment-gate-score-requirement",
    title: "CPCB Recruitment: Scientist-B and Scientific Assistant roles require a valid GATE score",
    excerpt:
      "The Central Pollution Control Board's recruitment for Scientist-B and Scientific Assistant positions requires a valid GATE score at the 90th percentile - here is what that means for your preparation.",
    content: [
      "The Central Pollution Control Board (CPCB) recruits for Scientist-B and Scientific Assistant positions, and both roles require candidates to hold a valid GATE score at the 90th percentile.",
      "",
      "This is worth understanding clearly, because it changes how you should think about your GATE attempt. A 90th percentile requirement is not about clearing GATE - it is about where you place among everyone who wrote the paper that year. Two candidates can both 'qualify' GATE and only one of them is eligible for these roles.",
      "",
      "It is also a good illustration of a wider pattern. GATE is not only an admissions exam for M.Tech programmes at the IITs and IISc; it is the screening filter used across a large number of public sector and government scientific roles. A single well-prepared attempt can open both routes at once, which is why we encourage students to treat their GATE score as a career asset rather than a one-time admission ticket.",
      "",
      "If you are preparing for GATE with public sector roles in mind, plan for a percentile target, not just a qualifying mark - and check each notification carefully, because the exact percentile and the eligible branches vary between organisations and between recruitment cycles.",
      "",
      "Acumen students receive updates on notifications like this as part of our post-GATE guidance.",
    ].join("\n"),
    published_at: "2025-08-01",
    published: true,
    category: "psu",
    cover_url: "",
    featured: false,
    syllabus_links: false,
  },
  ...SAMPLE_NEWS,
];

// --- SRS 7.2: About Us copy ------------------------------------------------
export const aboutBlocks: AboutBlock[] = [
  {
    key: "opening",
    heading: "About Acumen Gate Academy",
    body: "Acumen Gate Academy is one of Gujarat's most trusted GATE coaching institutes, headquartered in Vadodara since 2014, with a weekend center in Vidyanagar. Founded by Rohit Chandorkar, Acumen has guided over 10,000 GATE success stories across Gujarat, through offline coaching and live online batches covering Mechanical, Civil, Computer Science, Electrical, Electronics & Communication, and Chemical Engineering, along with GPSC coaching. Our faculty are drawn from IITs, GATE toppers, PSUs, and government officials, bringing verified, real-world expertise into every classroom.",
  },
  {
    key: "story",
    heading: "Our Story",
    body: "Rohit Chandorkar, a former Baroda Ranji Trophy Champion, transitioned from cricket to entrepreneurship at the age of 24, running a successful manufacturing firm for a decade. Following his passion for learning and development, he founded Acumen 360 - a recruitment and HR consultancy - together with his wife and co-founder Himani Chandorkar, who brought 19 years of experience across manufacturing, services, and entrepreneurship. In 2014, Rohit founded Acumen Gate Academy, extending Acumen's industry-facing approach into GATE coaching, built around preparing students not just to clear an exam, but to build real careers. In 2020, Rohit and Himani launched Etude 360, a leadership training venture incubated at IIM B-NSRCEL - among the top 20 ventures incubated there in 2021. A certified coach and NLP practitioner, Himani has personally trained 400+ managers and holds qualifications in OD Analysis, Transactional Analysis, and Learning Game Design. Today, Acumen Gate Academy sits within this larger ecosystem - students preparing for GATE are connected to the same industrial, HR, and leadership network built across Acumen 360 and Etude 360.",
  },
  {
    key: "different",
    heading: "What Makes Us Different",
    body: [
      "With a presence across Gujarat - from our Vadodara center to seminar partnerships with universities including Charusat, Parul, MSU, BVM, DDU, Navrachana, GECS, and many other Gujarat-based universities - Acumen is built around one core belief: mentors and students should actually know each other. At Acumen, faculty know you personally, and you know them - not as a name on a schedule, but as a mentor who tracks your progress through the highs and the lows.",
      "",
      "That relationship extends beyond the classroom. Acumen's alumni network today spans IITs, IISc, top companies, PSUs, and placements abroad - a living network current students can lean on.",
      "",
      "We also understand GATE preparation doesn't happen in isolation. Every batch schedule is designed around your college's end-semester and mid-semester exams, so GATE prep supports your degree instead of competing with it.",
    ].join("\n"),
  },
];

export const PEDAGOGY_INTRO =
  "Every Acumen batch runs on the same nine-point structure, whether you study with us offline in Vadodara or live online. It is what a student actually receives after enrolling - not a list of aspirations.";

// --- SRS 7.2.3: Acumen Gate Academy is the highlighted lead entity ---------
export const ecosystemCards: EcosystemCard[] = [
  {
    id: "eco-aga",
    name: "Acumen Gate Academy",
    year: "2014",
    description: "GATE & GPSC coaching, offline and online, across six engineering branches.",
    logo_url: "",
    highlighted: true,
    sort_order: 1,
  },
  {
    id: "eco-360",
    name: "Acumen 360",
    year: "2008",
    description:
      "Recruitment & HR consultancy, co-founded by Rohit & Himani Chandorkar - the network behind Acumen's placement support.",
    logo_url: "",
    highlighted: false,
    sort_order: 2,
  },
  {
    id: "eco-etude",
    name: "Etude 360",
    year: "2020",
    description:
      "Leadership training venture incubated at IIM B-NSRCEL - a top 20 incubated venture in 2021.",
    logo_url: "",
    highlighted: false,
    sort_order: 3,
  },
];

// --- SRS 6.3 / 7.2.6: Vidyanagar deliberately has no address --------------
export const centers: Center[] = [
  {
    id: "center-vadodara",
    name: "Vadodara",
    label: "Head Office",
    address: HEAD_OFFICE_ADDRESS,
    show_address: true,
    description: "Our head office and main offline centre, with classrooms and a dedicated library.",
    phone: PHONE_DISPLAY,
    sort_order: 1,
  },
  {
    id: "center-vidyanagar",
    name: "Vidyanagar",
    label: "Weekend Center",
    address: "",
    show_address: false,
    description:
      "Weekend classes for students in the Vallabh Vidyanagar region, run by the same faculty who teach at our Vadodara centre.",
    phone: PHONE_DISPLAY,
    sort_order: 2,
  },
];

// --- FAQ page categories, in display order --------------------------------
export const FAQ_CATEGORIES: Array<{ key: FaqCategory; label: string; blurb: string }> = [
  { key: "gate", label: "The GATE exam", blurb: "Eligibility, pattern, marking and what a score is worth." },
  { key: "courses", label: "Courses & batches", blurb: "Which batch fits you and how the course runs." },
  { key: "demo", label: "Free demo class", blurb: "What happens in a demo and how to book one." },
  { key: "fees", label: "Fees & payment", blurb: "What you pay, GST and paying online." },
  { key: "online", label: "Online classes", blurb: "Live classes, recordings and doubt support." },
  { key: "about", label: "About Acumen", blurb: "Our centres, faculty and placement support." },
];

// --- SRS 7.2.8: ten FAQs, answers transcribed verbatim --------------------
// These ten are the About page set (category "about").
const aboutFaqs = [
  {
    question: "Is Acumen Gate Academy the best GATE coaching in Vadodara?",
    answer:
      "Acumen Gate Academy has been coaching GATE aspirants in Vadodara since 2014, with over 10,000 GATE success stories to date. Our faculty include IIT graduates, GATE toppers, PSU professionals, and government officials, and our students consistently feature in newspaper coverage across Gujarat. Our mentor-student relationships and placement support through Acumen 360 offer something no large, online-only platform can replicate.",
  },
  {
    question: "Does Acumen offer GATE coaching across Gujarat, or only in Vadodara?",
    answer:
      "Acumen Gate Academy is headquartered in Vadodara, with a weekend center also held in Vidyanagar. Beyond our physical centers, we conduct seminars and expert sessions at universities across Gujarat, including Charusat, Parul, MSU, BVM, DDU, Navrachana, GECS, and many other Gujarat-based universities. Our online batches are also open to students anywhere in Gujarat, and beyond.",
  },
  {
    question: "Should I join offline or online GATE coaching?",
    answer:
      "At Acumen, we believe offline coaching consistently delivers better results than online-only learning - especially compared to large national online platforms where you're one of thousands of anonymous learners with no real mentor relationship. In an offline classroom, your mentor knows you personally, tracks your progress, and adjusts to how you actually learn. That said, we understand not everyone can attend in person, which is why our online batches are built to bring as much of that same structure and mentor access as possible, rather than leaving you with recorded videos alone.",
  },
  {
    question: "What branches does Acumen Gate Academy cover for GATE coaching?",
    answer:
      "Acumen offers GATE coaching across six branches: Mechanical Engineering (ME), Civil Engineering (CE), Computer Science Engineering (CSE), Electrical Engineering (EE), Electronics & Communication (EC), and Chemical Engineering (CH), in both offline and online formats.",
  },
  {
    question: "Does Acumen provide placement support after GATE?",
    answer:
      "Yes. Students who maintain 80%+ attendance and complete 80%+ of assignments and tests through their batch become eligible for placement support through Acumen 360, our recruitment and HR consultancy running since 2008. This isn't a generic promise - it's a structured outcome tied to genuine effort during your GATE preparation.",
  },
  {
    question: "Where are Acumen Gate Academy's centers located?",
    answer: `Our head office and main offline center is in Vadodara, at ${HEAD_OFFICE_ADDRESS}. We also hold a weekend center in Vidyanagar for students in that region.`,
  },
  {
    question: "Does Acumen also offer GPSC coaching?",
    answer:
      "Yes. Alongside our core GATE coaching programs, Acumen offers dedicated GPSC coaching for engineering roles - covering GPSC Class 1, Class 2, and Class 3 exams, for students and professionals preparing for Gujarat state government engineering services.",
  },
  {
    question: "Should I start preparing for GATE in 3rd semester, or is 5th semester okay?",
    answer:
      "At Acumen, we recommend starting GATE preparation in 3rd semester. Most of the GATE technical syllabus is spread across your 3rd to 6th semester coursework, so starting early means your GATE preparation and college subjects reinforce each other from the very beginning. Students who start in 3rd semester typically build a strong enough foundation to qualify GATE in their very first attempt, often as early as their third year - rather than facing a rushed, high-pressure attempt in their final year. Starting in 5th semester is still workable, but it usually means a faster, more intensive pace to cover the same ground.",
  },
  {
    question: "What is the best time to start GATE preparation?",
    answer:
      "The best time to start is 3rd semester. Since most GATE-relevant technical subjects are taught between 3rd and 6th semester, an early start lets you absorb these subjects once, for both your college exams and GATE, rather than relearning them later. This timing also gives students a genuinely strong chance of qualifying GATE on their first attempt, without waiting until final year when time and pressure are both working against you.",
  },
  {
    question: "How do I manage GATE preparation alongside college studies?",
    answer:
      "This is exactly why Acumen designs its batch schedules around your college's academic calendar - including end-semester and mid-semester exam periods - so GATE classes never directly conflict with your college exams. We also recommend students treat GATE-relevant college subjects as dual-purpose study time, rather than two separate efforts. Our mentors work with students individually to adjust pacing during heavier college exam periods, so preparation continues without falling behind.",
  },
];

/**
 * SAMPLE FAQs for the /faq page (Nov 2026). GATE facts reflect the exam as run
 * in recent cycles; the organising IIT can change details each year, so these
 * should be checked against the GATE 2027 information brochure. Answers about
 * Acumen's own process are written as safe defaults and should be confirmed by
 * the client - see PENDING.
 */
const sampleFaqs: Array<{ category: FaqCategory; question: string; answer: string }> = [
  // The GATE exam
  {
    category: "gate",
    question: "What is GATE?",
    answer:
      "GATE (Graduate Aptitude Test in Engineering) is a national computer-based exam conducted jointly by IISc Bengaluru and seven IITs on rotation. A GATE score is used for M.Tech and PhD admissions at the IITs, IISc and NITs, for recruitment by many public sector undertakings (PSUs), and for several government scientific and engineering posts.",
  },
  {
    category: "gate",
    question: "Who is eligible to write GATE?",
    answer:
      "Students in the third or higher year of an undergraduate degree in engineering, technology, architecture, science, commerce or arts, and anyone who has already completed such a degree, can apply. There is no age limit and no limit on the number of attempts.",
  },
  {
    category: "gate",
    question: "What is the GATE exam pattern?",
    answer:
      "GATE is a 3-hour computer-based test with 65 questions worth 100 marks. General Aptitude carries 15 marks (10 questions). The remaining 85 marks cover the subject paper, of which engineering mathematics is usually about 13 marks. Questions are multiple choice (MCQ), multiple select (MSQ) or numerical answer type (NAT).",
  },
  {
    category: "gate",
    question: "Is there negative marking in GATE?",
    answer:
      "Only for multiple choice questions: a wrong answer loses 1/3 of a mark on a 1-mark question and 2/3 of a mark on a 2-mark question. Multiple select and numerical answer questions carry no negative marking.",
  },
  {
    category: "gate",
    question: "How long is a GATE score valid?",
    answer:
      "A GATE score is valid for three years from the date the results are announced. PSUs usually accept only the score from a specific recent year, so always check each recruitment notification.",
  },
  {
    category: "gate",
    question: "When is GATE held?",
    answer:
      "GATE is normally held over the first two weekends of February, with registration opening around late August and results announced in March. The exact dates for each year are announced by the organising institute.",
  },
  {
    category: "gate",
    question: "Can I write two GATE papers?",
    answer:
      "Yes. Candidates can appear in up to two papers, chosen from the combinations the organising institute allows that year.",
  },
  // Courses & batches
  {
    category: "courses",
    question: "Which batch should I join: weekday, weekend or online?",
    answer:
      "Weekday batches suit students who live in or near Vadodara and can attend in the evening. Weekend batches suit students whose college timetable fills the week. Live online batches suit students outside Vadodara or anyone who needs flexibility. Every batch follows the same nine-point structure, and our counsellors will help you choose. Book a free demo class or call us.",
  },
  {
    category: "courses",
    question: "How long is a GATE course?",
    answer:
      "Our full GATE courses run for about 12 months, covering the complete syllabus for your branch, followed by revision, a national-level test series and post-GATE guidance. The exact duration of each batch is shown on its course page.",
  },
  {
    category: "courses",
    question: "Will classes clash with my college exams?",
    answer:
      "No. Every Acumen batch schedule is planned around university end-semester and mid-semester exams, so your GATE preparation supports your degree rather than competing with it.",
  },
  {
    category: "courses",
    question: "Do you provide study material?",
    answer:
      "Yes. Every enrolled student gets books in soft copy on the Acumen app, weekly assignments and tests, and access to our national-level test series.",
  },
  {
    category: "courses",
    question: "Can I switch from an online batch to an offline batch later?",
    answer:
      "Please speak with our team. Where seats are available we will do our best to help you move, and any difference in fee is worked out with you before the switch.",
  },
  // Free demo class
  {
    category: "demo",
    question: "Is the demo class really free?",
    answer:
      "Yes. The demo class costs nothing and there is no obligation to enroll. It is the best way to see how our mentors teach before you decide.",
  },
  {
    category: "demo",
    question: "What happens in a free demo class?",
    answer:
      "You attend a real lecture on a core topic from your branch, taught by an Acumen mentor, followed by a short doubt-clearing slot. Afterwards a counsellor can talk you through a study plan and the batch options that fit your college schedule.",
  },
  {
    category: "demo",
    question: "Can I attend the demo class online?",
    answer:
      "Yes. When you book, you can choose an online demo or attend in person at our Vadodara centre.",
  },
  {
    category: "demo",
    question: "How do I book a free demo class?",
    answer:
      "Tap 'Free Demo Class' anywhere on the website and fill in your name, phone number and branch. Our team will call you to confirm the date and time.",
  },
  // Fees & payment
  {
    category: "fees",
    question: "Does the course fee include GST?",
    answer:
      "Yes. The fee shown on each course page is the full amount you pay, including 18% GST. Your GST invoice shows the base fee and the GST amount separately.",
  },
  {
    category: "fees",
    question: "How can I pay the fee?",
    answer:
      "You can enroll and pay online from any course page using UPI, debit or credit card, or net banking through our secure payment partner. You can also pay at our Vadodara centre.",
  },
  {
    category: "fees",
    question: "Will I get an invoice?",
    answer: "Yes. A GST tax invoice is emailed to you as soon as your online payment is confirmed.",
  },
  {
    category: "fees",
    question: "What if my payment fails?",
    answer:
      "If money left your account but the payment did not complete, your bank normally reverses it automatically. Either way, call us and our team will help you finish enrolling. Your details are saved, so you won't need to start again.",
  },
  // Online classes
  {
    category: "online",
    question: "Are online classes live or recorded?",
    answer:
      "Online batches are taught live, so you can ask questions in class. Every lecture is also recorded on the Acumen app, so you can revise or catch up on a class you missed.",
  },
  {
    category: "online",
    question: "How do online students clear doubts?",
    answer:
      "In the live class itself, in mentoring sessions, and by reaching our team directly. Online students can call, message, or walk in to our Vadodara centre like any classroom student.",
  },
  {
    category: "online",
    question: "Do online students get the same test series?",
    answer:
      "Yes. Online students get the same weekly tests, assignments and national-level test series as classroom students.",
  },
];

export const faqs: Faq[] = [
  ...aboutFaqs.map((f) => ({ ...f, category: "about" as const })),
  ...sampleFaqs,
].map((f, i) => ({ id: `faq-${i + 1}`, ...f, visible: true, sort_order: i + 1 }));

// --- SRS 8.1 / 8.2: every dropdown list is admin-editable data -------------
export const formOptions: FormOption[] = [
  ...branches.map((b, i) => ({
    id: `opt-branch-${i + 1}`,
    field_key: "branch",
    label: `${b.name} (${b.code})`,
    visible: true,
    sort_order: i + 1,
  })),
  ...["Offline at Vadodara", "Offline at Vidyanagar", "Online"].map((label, i) => ({
    id: `opt-enqfor-${i + 1}`,
    field_key: "enquiry_for",
    label,
    visible: true,
    sort_order: i + 1,
  })),
  ...[
    "College seminar/session",
    "Friend or senior referral",
    "Instagram/Social media",
    "Google search",
    "Newspaper",
    "Walk-in",
    "Other",
  ].map((label, i) => ({
    id: `opt-heard-${i + 1}`,
    field_key: "heard_about",
    label,
    visible: true,
    sort_order: i + 1,
  })),
  ...["Offline batch", "Online batch"].map((label, i) => ({
    id: `opt-interested-${i + 1}`,
    field_key: "interested_for",
    label,
    visible: true,
    sort_order: i + 1,
  })),
  // SAMPLE demo slots (Nov 2026) - the free demo form's "Preferred time".
  ...[
    "Saturday · 11:00 AM (Online)",
    "Saturday · 4:00 PM (Vadodara centre)",
    "Sunday · 11:00 AM (Online)",
    "Any day - please call me",
  ].map((label, i) => ({
    id: `opt-demo-slot-${i + 1}`,
    field_key: "demo_slot",
    label,
    visible: true,
    sort_order: i + 1,
  })),
];

/**
 * SRS 8.2 requires a distinct offer per university, but supplies no offer text.
 * A neutral default is used so the flow works end to end without promising a
 * discount the client hasn't approved. Real per-college offers are set in admin.
 */
export const DEFAULT_SEMINAR_OFFER =
  "Thank you for attending our seminar. Our team will call you within 24 hours with the exclusive seminar-attendee offer for your college.";

export const universities: University[] = [
  "Charusat University",
  "Parul University",
  "MSU Baroda",
  "BVM Vallabh Vidyanagar",
  "DDU Nadiad",
  "Navrachana University",
  "GECS",
  "Other",
].map((name, i) => ({
  id: `uni-${i + 1}`,
  name,
  offer_text: DEFAULT_SEMINAR_OFFER,
  visible: true,
  sort_order: i + 1,
}));

// --- SRS 13: meta titles/descriptions must be admin-editable per page ------
export const pageSeo: PageSeo[] = [
  {
    path: "/",
    meta_title: "GATE Coaching in Vadodara, Gujarat | Acumen Gate Academy",
    meta_description:
      "Acumen Gate Academy has been coaching GATE aspirants in Vadodara since 2014, with 10,000+ GATE success stories. Offline and live online batches across six engineering branches, plus GPSC coaching.",
  },
  {
    path: "/about",
    meta_title: "About Acumen Gate Academy | GATE Coaching in Vadodara since 2014",
    meta_description:
      "Founded in 2014 by Rohit Chandorkar, Acumen Gate Academy is one of Gujarat's most trusted GATE coaching institutes, with faculty from IITs, PSUs and government service, and placement support through Acumen 360.",
  },
  {
    path: "/news",
    meta_title: "GATE & PSU Recruitment News | Acumen Gate Academy",
    meta_description:
      "Recruitment notifications and GATE announcements that matter to engineering students in Gujarat, explained in terms of what they mean for your preparation.",
  },
  {
    path: "/courses",
    meta_title: "GATE Coaching Courses in Vadodara & Online | Acumen Gate Academy",
    meta_description:
      "GATE courses for Mechanical, Civil, Computer Science, Electrical, Electronics and Chemical Engineering, plus GPSC coaching. Offline in Vadodara or live online, with full syllabus, batches and fees.",
  },
  {
    path: "/faq",
    meta_title: "GATE FAQs: Exam, Courses, Fees & Demo Class | Acumen Gate Academy",
    meta_description:
      "Answers on GATE eligibility, exam pattern and marking, choosing a batch, fees and GST, online classes, and booking a free demo class at Acumen Gate Academy.",
  },
  {
    path: "/lab",
    meta_title: "Free GATE Simulators & PYQs: Concept Lab | Acumen Gate Academy",
    meta_description:
      "Free interactive GATE simulators: root locus, Bode & Nyquist, step response, convolution, Fourier series, sampling, hydraulic jump, levelling and full EE/EC workbenches - each with official GATE previous-year questions.",
  },
  {
    path: "/results",
    meta_title: "GATE Results & Student Success Stories | Acumen Gate Academy",
    meta_description:
      "GATE results from Acumen Gate Academy students across MSU, Parul, Charusat, BVM, DDU and Navrachana - with All India Ranks by year, and testimonials in students' own words.",
  },
];

/** SRS 12: copy is pending from the client, and is required before launch. */
export const legalPages: LegalPage[] = [
  { slug: "privacy", title: "Privacy Policy", content: "" },
  { slug: "terms", title: "Terms & Conditions", content: "" },
];

/**
 * Publications that have covered Acumen students, newest first.
 *
 * Kept as plain names rather than masthead logo files: reproducing a
 * newspaper's logo is a trademark question, whereas stating truthfully that a
 * paper covered you is not. The dates match the clippings in
 * `public/assets/press/`, so this list and those images stay in step.
 */
export const PRESS_MENTIONS = [
  { name: "The Times of India", detail: "Ahmedabad · March 2026" },
  { name: "Divya Bhaskar", detail: "Vadodara · March 2026" },
  { name: "Gujarat Samachar", detail: "March 2026" },
  { name: "Sandesh", detail: "Vadodara · March 2026" },
];

/**
 * All India Ranks shown as floating chips in the hero, as "AIR 52" etc.
 *
 * Every number here appears in the newspaper clippings in `public/assets/press/`
 * (Sandesh, Divya Bhaskar, Gujarat Samachar and The Times of India, March
 * 2026), so nothing is claimed that has not already been printed. Ranks only -
 * no names, no totals. The one headline total on the site is the stat line
 * (SRS 7.1.3 / 15.7), and this strip must never turn into a second one.
 *
 * Update for the next GATE cycle by replacing the list.
 */
export const HERO_RANKS = [52, 73, 75, 267, 306, 333];
export const HERO_RANKS_LABEL = "Top ranks, GATE 2026";

/**
 * The client's GATE 26 success-post archive: 56 square images in
 * `public/assets/results/`, listed by file number. The numbering has gaps
 * because the client curated the set - files are listed explicitly rather
 * than counted so a missing number never produces a broken image.
 *
 * Only the first block is flagged for the homepage carousel. SRS 7.1.2 asks for
 * "a curated mix" there, and SRS 7.4 is explicit that the homepage surfaces a
 * curated handful while the Results page is "where the rest actually gets
 * used" - so every post lives in the library, and the Results page shows the
 * lot. Putting every image in the marquee would also work against SRS 3.5,
 * since a 90-second loop would eventually pull all of them down.
 *
 * Every flag here is admin-editable, so the client can move any image between
 * the two placements without a code change. `scripts/sync-results.mjs` pushes
 * this folder into Supabase Storage whenever the set changes.
 */
const CAROUSEL_COUNT = 24;
export const RESULT_POST_FILES = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 18, 19, 20, 21, 24, 25,
  26, 28, 30, 32, 33, 34, 36, 39, 40, 46, 47, 49, 50, 52, 53, 54, 57, 58, 59,
  61, 62, 63, 64, 66, 67, 72, 73, 77, 78, 79, 80, 81, 82, 83, 84,
];
const RESULT_POST_COUNT = RESULT_POST_FILES.length;

const resultPosts: GalleryImage[] = RESULT_POST_FILES.map((file, index) => {
  const n = index + 1;
  return {
    id: `gallery-result-${file}`,
    image_url: `/assets/results/${file}.png`,
    // Generic but unique. These posts each name a student, so the client can
    // improve these in the admin panel - see docs/PENDING.md.
    alt_text: `Acumen Gate Academy student qualified in GATE 2026 — success post ${n}`,
    kind: "result" as const,
    show_in_carousel: n <= CAROUSEL_COUNT,
    show_in_news_strip: false,
    sort_order: n,
  };
});

/**
 * The client's newspaper coverage of the GATE 2026 results, from the four
 * publications SRS 7.1.2 names.
 *
 * These appear in BOTH placements on purpose: 7.1.2 describes the homepage
 * carousel as "a curated mix of real student success posts and real newspaper
 * clippings", and 7.2.7 puts the clippings in the About page's "In the News"
 * strip. One upload, two placements.
 *
 * Alt text names the publication and date, because that is the part that
 * carries the credibility and it is what a search engine can read - the
 * headline itself is locked inside the image.
 */
const pressClippings: GalleryImage[] = [
  {
    file: "sandesh-vadodara-2026-03-20.png",
    alt: "Sandesh, Vadodara, 20 March 2026: four students from the city place in the national top 500 in GATE 2026, with All India Ranks 52, 75, 267 and 306.",
  },
  {
    file: "divya-bhaskar-vadodara-2026-03-20.png",
    alt: "Divya Bhaskar, Vadodara, 20 March 2026: Shreyansh Singh secures All India Rank 52 and Gurudutt Dave All India Rank 73 in GATE 2026.",
  },
  {
    file: "gujarat-samachar-2026-03-20.png",
    alt: "Gujarat Samachar, 20 March 2026: a Vadodara student prepares for GATE through cancer treatment and secures All India Rank 75.",
  },
  {
    file: "times-of-india-2026-03-21.png",
    alt: "The Times of India, Ahmedabad, 21 March 2026: 'Battling cancer, MSU student secures top ranks in GATE' — All India Rank 75 in electronics and 333 in electrical engineering.",
  },
  {
    file: "combined-coverage-2026-03.png",
    alt: "Acumen Gate Academy's GATE 2026 results covered across Sandesh, Divya Bhaskar, Gujarat Samachar and The Times of India in March 2026.",
  },
].map((item, index) => ({
  id: `gallery-press-${index + 1}`,
  image_url: `/assets/press/${item.file}`,
  alt_text: item.alt,
  kind: "press" as const,
  show_in_carousel: true,
  show_in_news_strip: true,
  // Numbered past every result post so the two sets never collide once seeded
  // into the database. In the carousel this puts the clippings after the
  // curated results, so the strip opens on students' faces.
  sort_order: RESULT_POST_COUNT + index + 1,
}));

export const galleryImages: GalleryImage[] = [...resultPosts, ...pressClippings];

/** Starting photos for the homepage "Inside Acumen" section, chosen by the client (Dec 2026). */
export const campusPhotos: CampusPhoto[] = [
  {
    slug: "learn",
    image_url: "/assets/campus/lecture-hall.jpg",
    title: "Learn it",
    caption: "It starts in class, with a mentor at the board and your notebook open.",
    alt_text: "Students taking notes at their desks while a mentor teaches at the whiteboard",
    note: "it starts here",
    show_marker: true,
    circle_x: 46,
    circle_y: 53.5,
    circle_w: 20.7,
    circle_h: 14,
    note_x: 53.3,
    note_y: 21,
    visible: true,
    sort_order: 1,
  },
  {
    slug: "work-out",
    image_url: "/assets/campus/whiteboard-class.jpg",
    title: "Work it out",
    caption: "The concept is built up on the whiteboard, line by line.",
    alt_text: "A mentor teaching at a whiteboard in front of a classroom of students",
    note: "every step, written out",
    show_marker: true,
    circle_x: 59,
    circle_y: 59.5,
    circle_w: 12,
    circle_h: 18,
    note_x: 41,
    note_y: 23,
    visible: true,
    sort_order: 2,
  },
  {
    slug: "see",
    image_url: "/assets/campus/digital-board-class.jpg",
    title: "See it",
    caption: "Then it goes up on the digital board, where everyone can follow.",
    alt_text: "A mentor explaining a topic on a digital board to a classroom of students",
    note: "same idea, big screen",
    show_marker: true,
    circle_x: 49,
    circle_y: 49,
    circle_w: 16,
    circle_h: 15,
    note_x: 52,
    note_y: 19,
    visible: true,
    sort_order: 3,
  },
  {
    slug: "question",
    image_url: "/assets/campus/mentor-discussion.jpg",
    title: "Question it",
    caption: "Stuck? Pull up a chair and go through it with a mentor.",
    alt_text: "An Acumen mentor and five students working through a problem around a table",
    note: "ask anything!",
    show_marker: true,
    circle_x: 55.7,
    circle_y: 35.5,
    circle_w: 12,
    circle_h: 21,
    note_x: 37.3,
    note_y: 12,
    visible: true,
    sort_order: 4,
  },
  {
    slug: "practise",
    image_url: "/assets/campus/study-group.jpg",
    title: "Practise it",
    caption: "Solve problems side by side with people chasing the same goal.",
    alt_text: "Students solving problems together at shared tables in the study area",
    note: "now you try",
    show_marker: true,
    circle_x: 49,
    circle_y: 49,
    circle_w: 17.3,
    circle_h: 10,
    note_x: 39.3,
    note_y: 12,
    visible: true,
    sort_order: 5,
  },
  {
    slug: "own",
    image_url: "/assets/campus/study-room.jpg",
    title: "Own it",
    caption: "Stay back in the study area until it finally clicks.",
    alt_text: "Students studying at tables beside the bookshelves in the study area",
    note: "books within reach",
    show_marker: true,
    circle_x: 52.7,
    circle_y: 50,
    circle_w: 10,
    circle_h: 27,
    note_x: 62,
    note_y: 21,
    visible: true,
    sort_order: 6,
  },
];

// ===========================================================================
// Course pages (/courses and /courses/<slug>)
//
// SAMPLE CONTENT (Nov 2026). Overviews and highlights are written from what
// the SRS already says about Acumen. The syllabus is transcribed from the
// official GATE 2027 PDFs (see OFFICIAL_SYLLABUS below); the "≈ marks" are
// Acumen's estimates, not official. Everything here is admin-editable.
// ===========================================================================

const GATE_WHO_SHOULD_JOIN = [
  "Engineering students from 2nd year onwards who want to start early",
  "Final-year students preparing for GATE alongside their degree",
  "Graduates taking a focused attempt for M.Tech, PSU jobs or research",
  "Working engineers who want a structured, mentor-led plan",
].join("\n");

const GATE_COMMON_HIGHLIGHTS = [
  "Complete branch syllabus taught from basics to GATE level",
  "Weekly assignments, chapter tests and a national-level test series",
  "Live and recorded lectures with books in soft copy on the Acumen app",
  "Personal mentoring, with schedules planned around your university exams",
  "Post-GATE guidance for M.Tech admissions and PSU recruitment",
];

interface CourseSeed {
  code: string;
  slug: string;
  title: string;
  short: string;
  tagline: string;
  overview: string;
  extraHighlight: string;
}

const GATE_COURSES: CourseSeed[] = [
  {
    code: "ME",
    slug: "gate-mechanical",
    title: "GATE Mechanical Engineering (ME)",
    short: "Mechanical",
    tagline: "From engineering mechanics to manufacturing - the full ME paper, taught by mentors who have topped it.",
    overview:
      "Our GATE Mechanical Engineering course covers the complete ME syllabus, from engineering mechanics and strength of materials through thermal sciences, design and manufacturing. Concepts are built from first principles and then drilled with GATE-level problems every week, so students can handle both the conceptual 1-mark questions and the long numerical 2-mark questions under exam time.",
    extraHighlight: "Dedicated problem-solving sessions for thermal sciences and manufacturing, the two heaviest ME sections",
  },
  {
    code: "CE",
    slug: "gate-civil",
    title: "GATE Civil Engineering (CE)",
    short: "Civil",
    tagline: "Structures, geotech, water and transport - every CE section, with design codes made simple.",
    overview:
      "Our GATE Civil Engineering course takes students through all seven sections of the CE paper - structural, geotechnical, water resources, environmental, transportation and geomatics engineering, plus mathematics and aptitude. Mentors who have written the books Civil students study from teach the design-code questions step by step, so the long numerical problems stop being the ones students skip.",
    extraHighlight: "Code-based design practice for RCC and steel, taught by the authors of our Civil foundation books",
  },
  {
    code: "CSE",
    slug: "gate-computer-science",
    title: "GATE Computer Science & IT (CS)",
    short: "Computer Science",
    tagline: "Algorithms to operating systems - the CS paper taught for the way GATE actually asks it.",
    overview:
      "Our GATE Computer Science course covers every core CS subject, from discrete mathematics and data structures through theory of computation, operating systems, databases and networks. GATE CS rewards precise reasoning more than memory, so classes focus on tracing algorithms, writing proofs and solving previous-year questions until the patterns are second nature.",
    extraHighlight: "Taught by CS mentors recognised among India's best GATE faculty, with topic-wise previous-year practice",
  },
  {
    code: "EE",
    slug: "gate-electrical",
    title: "GATE Electrical Engineering (EE)",
    short: "Electrical",
    tagline: "Machines, power systems and control - built up from circuits to the toughest EE numericals.",
    overview:
      "Our GATE Electrical Engineering course covers the full EE paper, from electric circuits and electromagnetic fields to electrical machines, power systems, control, measurements and power electronics. Because EE subjects build on each other, the course is sequenced so that circuits and signals are solid before machines and power systems begin.",
    extraHighlight: "A sequenced plan where circuits and signals are secure before machines and power systems begin",
  },
  {
    code: "EC",
    slug: "gate-electronics",
    title: "GATE Electronics & Communication (EC)",
    short: "Electronics",
    tagline: "Devices, circuits and communications - the EC paper made clear, one building block at a time.",
    overview:
      "Our GATE Electronics & Communication course covers every section of the EC paper: networks and signals, electronic devices, analog and digital circuits, control systems, communications and electromagnetics. Mentors teach the physics behind each device and circuit before the shortcuts, so students can solve unfamiliar questions rather than only the ones they have seen before.",
    extraHighlight: "Concept-first teaching of devices and circuits, then speed drills for the numerical questions",
  },
  {
    code: "CH",
    slug: "gate-chemical",
    title: "GATE Chemical Engineering (CH)",
    short: "Chemical",
    tagline: "Transport phenomena to reaction engineering - the CH paper, problem by problem.",
    overview:
      "Our GATE Chemical Engineering course covers the full CH paper, from process calculations and thermodynamics through fluid mechanics, heat and mass transfer, reaction engineering, process control and plant design. Chemical Engineering questions are long and numerical, so every topic is paired with timed problem practice from the first week.",
    extraHighlight: "Timed numerical practice in every topic - CH questions reward speed as much as understanding",
  },
];

/**
 * The GATE 2027 syllabus for each paper, transcribed from the official IIT
 * Madras (organising institute) PDFs, checked Nov 2026:
 *   https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/<CODE>_GATE2027_Syllabus.pdf
 * Subjects follow the official Sections and sub-headings, in order; topics use
 * the official wording, split into short chips.
 *
 * The "≈ marks" are NOT official - the PDFs give no weightage. They are
 * Acumen's estimates from recent papers (client decision, Nov 2026) and are
 * editable per subject in admin (Course syllabus). General Aptitude (15 marks)
 * and the ~13 marks of Engineering Mathematics come from the exam pattern.
 */
type SyllabusRow = [subject: string, weightage: string, topics: string[]];

const GA_ROW: SyllabusRow = [
  "General Aptitude",
  "15 marks",
  ["Verbal aptitude", "Quantitative aptitude", "Analytical aptitude", "Spatial aptitude"],
];

export const OFFICIAL_SYLLABUS: Record<string, SyllabusRow[]> = {
  ME: [
    GA_ROW,
    ["Engineering Mathematics", "≈ 13 marks", [
      "Linear algebra: matrix algebra, systems of linear equations, eigenvalues and eigenvectors",
      "Calculus: limits, continuity, differentiability, mean value theorems",
      "Definite, improper, double and triple integrals",
      "Partial and total derivatives, Taylor series, maxima and minima, Fourier series",
      "Gradient, divergence, curl; line, surface and volume integrals; Gauss, Stokes and Green's theorems",
      "Differential equations: first order, higher order with constant coefficients, Euler-Cauchy",
      "Initial and boundary value problems, Laplace transforms",
      "Heat, wave and Laplace's equations",
      "Complex variables: analytic functions, Cauchy-Riemann, Cauchy's integral theorem, Taylor and Laurent series",
      "Probability and statistics: conditional probability, mean, median, mode, standard deviation",
      "Random variables; binomial, Poisson and normal distributions",
      "Numerical methods: algebraic equations, trapezoidal and Simpson's rules, single and multi-step ODE methods",
    ]],
    ["Engineering Mechanics", "≈ 4–6 marks", [
      "Free-body diagrams and equilibrium",
      "Friction: rolling resistance, belt-pulley, brakes, clutches, screw jack, wedge, vehicles",
      "Plane trusses and frames",
      "Virtual work",
      "Kinematics and dynamics of rigid bodies in plane motion",
      "Impulse and momentum (linear and angular) and energy formulations",
    ]],
    ["Mechanics of Materials", "≈ 7–9 marks", [
      "Stress and strain, elastic constants",
      "2D stress and strain transformation, Mohr's circle",
      "Thin-walled pressure vessels",
      "Shear force and bending moment diagrams",
      "Bending and shear stresses, shear centre",
      "Deflection of beams",
      "Torsion of circular shafts",
      "Euler's theory of columns",
      "Energy methods, thermal stresses",
      "Strain gauges and rosettes",
      "Mechanical properties: toughness, hardness, impact strength",
    ]],
    ["Theory of Machines", "≈ 5–7 marks", [
      "Displacement, velocity and acceleration analysis of plane mechanisms",
      "Dynamic analysis of linkages",
      "Cams",
      "Gears and gear trains",
      "Flywheels and governors",
      "Balancing of reciprocating and rotating masses",
      "Gyroscope",
    ]],
    ["Vibrations", "≈ 2–4 marks", [
      "Free and forced vibration: single and two degrees of freedom",
      "Damping estimation and effects",
      "Vibration isolation, transmissibility ratio, resonance",
      "Critical speeds of shafts",
      "Control systems: PID controller, transfer function",
    ]],
    ["Machine Design", "≈ 4–6 marks", [
      "Design for static and dynamic loading",
      "Failure theories",
      "Fatigue strength and the S-N diagram",
      "Bolted, riveted and welded joints",
      "Shafts, gears, belt drives",
      "Rolling and sliding contact bearings",
      "Brakes, clutches and springs",
    ]],
    ["Fluid Mechanics", "≈ 7–9 marks", [
      "Fluid properties, fluid statics, forces on submerged bodies",
      "Stability of floating bodies",
      "Control-volume analysis of mass, momentum and energy",
      "Fluid acceleration; differential equations of continuity and momentum",
      "Velocity potential, Bernoulli's equation",
      "Dimensional analysis",
      "Viscous flow, boundary layer, elementary turbulent flow",
      "Flow through pipes; head losses in pipes, bends and fittings",
      "One-dimensional compressible flow; converging and converging-diverging nozzles",
    ]],
    ["Heat Transfer", "≈ 5–7 marks", [
      "Modes of heat transfer; 1D conduction, thermal resistance, electrical analogy",
      "Fins",
      "Unsteady conduction, lumped parameter system",
      "Thermal boundary layer; free and forced convection, correlations",
      "Boiling and condensation",
      "Heat exchangers: LMTD and NTU methods",
      "Radiation: Stefan-Boltzmann, Wien's law, black and grey surfaces, view factors, radiation networks",
    ]],
    ["Thermodynamics", "≈ 4–6 marks", [
      "Systems and processes",
      "Properties of pure substances; ideal and real gases",
      "Zeroth, first and second laws",
      "Work, heat, energy and entropy changes",
      "Closed and open system analysis",
      "Property charts and tables",
      "Availability and irreversibility; thermodynamic relations",
    ]],
    ["Applications (Power, IC Engines, RAC, Turbomachinery)", "≈ 5–7 marks", [
      "Vapour and gas power cycles; regeneration and reheat",
      "IC engines: Otto, Diesel and dual cycles",
      "Combustion basics: air-fuel ratio, equivalence ratio",
      "Refrigeration and heat pump cycles",
      "Moist air properties, psychrometric chart and processes",
      "Turbomachinery: impulse and reaction, velocity diagrams",
      "Pelton, Francis and Kaplan turbines; steam and gas turbines",
      "Compressors, pumps and pump characteristics",
    ]],
    ["Engineering Materials", "≈ 2–3 marks", [
      "Crystal structure of common metals",
      "Phase diagrams, heat treatment",
      "Metals, alloys, polymers, composites and ceramics",
      "Engineering and true stress-strain diagrams",
    ]],
    ["Casting, Forming and Joining", "≈ 4–6 marks", [
      "Casting processes; patterns, moulds and cores",
      "Solidification, riser and gating design, casting defects",
      "Plastic deformation and yield criteria; hot and cold working",
      "Bulk and sheet forming, load estimation",
      "Powder metallurgy",
      "Welding, brazing, soldering; solid-state welding, adhesive bonding",
      "Non-destructive testing",
    ]],
    ["Machining and Machine Tool Operations", "≈ 3–5 marks", [
      "Machining operations and machine tools",
      "Single and multi-point cutting tools; ASA and ORS tool geometry",
      "Mechanics of machining",
      "Tool materials, tool life and wear; economics of machining",
      "Abrasive and non-traditional machining",
      "Work holding, jigs and fixtures",
    ]],
    ["Additive Manufacturing", "≈ 1–2 marks", [
      "Types of additive manufacturing processes",
      "Advantages, limitations and applications",
    ]],
    ["Metrology and Inspection", "≈ 2–3 marks", [
      "Limits, fits and tolerances",
      "Linear and angular measurements, comparators",
      "Interferometry; form and finish measurement",
      "Alignment and testing; tolerance analysis",
      "Coordinate measuring machine (CMM)",
    ]],
    ["Computer Aided Manufacturing and Automation", "≈ 1–2 marks", [
      "CAD/CAM and their integration",
      "NC/CNC machines and CNC programming",
      "Pneumatic, electro-pneumatic and hydraulic actuators",
      "Programmable logic controllers",
    ]],
    ["Production Planning and Control", "≈ 2–3 marks", [
      "Work study, productivity, forecasting",
      "Aggregate production planning, scheduling, MRP",
      "Six sigma, lean manufacturing",
      "Inventory control: deterministic models, safety stock",
      "Quality and reliability for product lifecycle",
    ]],
    ["Operations Research", "≈ 2–3 marks", [
      "Linear programming, simplex method",
      "Transportation and assignment",
      "Network flow models",
      "Simple queuing models",
      "PERT and CPM",
    ]],
  ],

  CE: [
    GA_ROW,
    ["Engineering Mathematics", "≈ 13 marks", [
      "Linear algebra: matrix algebra, linear equations, eigenvalues and eigenvectors",
      "Calculus: limits, continuity, mean value theorems, maxima and minima, Taylor series",
      "Definite and indefinite integrals; area and volume",
      "Partial and total derivatives; gradient, divergence, curl; line, surface and volume integrals",
      "Ordinary differential equations: first order, higher order with constant coefficients, Euler-Cauchy, IVP and BVP",
      "Partial differential equations: Fourier series, separation of variables, 1D diffusion, wave and 2D Laplace equations",
      "Probability and statistics: axioms, conditional probability, descriptive statistics",
      "Random variables: PMF, PDF, CDF; Poisson and normal distributions; linear regression",
      "Numerical methods: error analysis, algebraic equations, Newton's and Lagrange polynomials",
      "Numerical differentiation; trapezoidal and Simpson's rules; single and multi-step ODE methods",
    ]],
    ["Engineering Mechanics", "≈ 2–3 marks", [
      "System of forces, free-body diagrams, equilibrium",
      "Internal forces in structures",
      "Friction and its applications",
      "Centre of mass",
    ]],
    ["Solid Mechanics", "≈ 6–8 marks", [
      "Bending moment and shear force in determinate beams",
      "Transformation of stress, Mohr's circle",
      "Simple stress-strain relationships",
      "Simple bending theory; flexural and shear stresses, shear centre",
      "Uniform torsion",
      "Combined stresses",
      "Column buckling",
    ]],
    ["Structural Analysis", "≈ 4–6 marks", [
      "Principle of superposition",
      "Virtual work, Castigliano's second theorem",
      "Deflections of determinate beams, frames and trusses",
      "Indeterminate structures: consistent deformations, slope-deflection, moment distribution",
      "Influence lines and moving loads",
      "Stiffness matrix method",
      "Determinate arches and cables",
    ]],
    ["Concrete Structures", "≈ 4–6 marks", [
      "Working stress and limit state design",
      "Design and detailing of beams, slabs, columns and isolated footings",
      "Bond and development length",
    ]],
    ["Steel Structures", "≈ 3–5 marks", [
      "Working stress and limit state design",
      "Tension and compression members, beams, beam-columns, column bases",
      "Simple and eccentric connections, beam-column connections",
      "Plastic analysis of beams and portal frames",
    ]],
    ["Geotechnical Engineering", "≈ 14–17 marks", [
      "Three-phase system, phase relationships, index properties",
      "Unified and Indian standard soil classification",
      "Permeability; seepage, flow nets, uplift, piping, capillarity, seepage force",
      "Effective stress and quicksand condition",
      "Compaction; one-dimensional consolidation, time rate of consolidation",
      "Shear strength, Mohr's circle, stress-strain of clays and sands, stress paths",
      "Sub-surface investigation: boreholes, sampling, plate load, SPT and CPT",
      "Earth pressure: Rankine and Coulomb",
      "Slope stability: finite and infinite slopes, Bishop's method",
      "Sheet piles",
      "Stress distribution: Boussinesq's theory, pressure bulbs",
      "Shallow foundations: Terzaghi and Meyerhof bearing capacity, water table effect",
      "Combined footing and raft foundation; contact pressure; settlement",
      "Deep foundations: pile capacity, pile load test, lateral loads, group efficiency, negative skin friction",
      "Ground improvement techniques",
    ]],
    ["Fluid Mechanics", "≈ 4–5 marks", [
      "Fluid properties, fluid statics",
      "Continuity, momentum and energy equations",
      "Potential flow; laminar and turbulent flow",
      "Flow in pipes, pipe networks",
      "Boundary layer; lift and drag",
    ]],
    ["Hydraulics", "≈ 4–5 marks", [
      "Forces on immersed bodies",
      "Flow measurement in channels and pipes",
      "Dimensional analysis and hydraulic similitude",
      "Channel hydraulics: specific energy, critical flow, hydraulic jump",
      "Uniform and gradually varied flow, water surface profiles",
      "Prismatic and mobile channels, rapidly varied flow",
      "Sharp crested weirs",
    ]],
    ["Hydrology", "≈ 2–3 marks", [
      "Hydrologic cycle, precipitation, evaporation, evapotranspiration, infiltration",
      "Streamflow measurement, unit hydrographs",
      "Reservoir capacity, flood estimation and routing",
      "Surface runoff models",
      "Groundwater: well hydraulics, aquifers, Darcy's law",
    ]],
    ["Irrigation", "≈ 2–3 marks", [
      "Irrigation systems and methods",
      "Crop water requirements: duty, delta, evapotranspiration",
      "Gravity dams and spillways",
      "Lined and unlined canals; weirs on permeable foundation",
      "Cross drainage and river training structures",
      "Earthen dams, seepage through dams, well irrigation",
    ]],
    ["Environmental Engineering: Water and Waste Water", "≈ 6–8 marks", [
      "Water quality standards and index",
      "Unit processes and operations",
      "Water requirement and distribution",
      "Drinking water treatment",
      "Sewerage system design, domestic wastewater quantity",
      "Primary, secondary and tertiary treatment",
      "Effluent standards; sludge treatment and disposal; reuse of treated sewage",
    ]],
    ["Air Pollution", "≈ 2–3 marks", [
      "Pollutants, sources and impacts",
      "Air pollution control",
      "Air quality standards, air quality index",
    ]],
    ["Municipal Solid Wastes", "≈ 2–3 marks", [
      "Characteristics, generation, collection and transport",
      "Reuse, recycling, energy recovery, treatment and disposal",
      "Landfill design and operation",
    ]],
    ["Transportation Infrastructure", "≈ 2–4 marks", [
      "Geometric design of roads (IRC): cross-section, sight distances, alignment",
      "Railway track: speed and cant",
      "Airport runway length and corrections; taxiway design",
    ]],
    ["Highway Pavements", "≈ 2–3 marks", [
      "Highway materials and tests",
      "Bituminous paving mixes",
      "Flexible and rigid pavement design (IRC)",
    ]],
    ["Traffic Engineering", "≈ 2–3 marks", [
      "Traffic studies: flow, speed, peak hour factor, accidents",
      "Traffic flow parameters and fundamental relationships",
      "Traffic signs; signal design by Webster's method",
      "Intersections and interchanges",
      "Highway capacity and level of service",
    ]],
    ["Transportation Planning", "≈ 1–2 marks", [
      "Four-step travel demand modelling",
      "Trip generation, trip distribution, mode choice, traffic assignment",
    ]],
    ["Geomatics Engineering", "≈ 3–5 marks", [
      "Plane and geodetic surveying, GNSS surveying",
      "Errors and their adjustment",
      "Maps: scale, coordinate system",
      "Levelling and trigonometric levelling",
      "Traversing, triangulation, total station",
      "Topographic, cadastral and engineering surveys",
      "Cartography and map projections",
      "Photogrammetry: scale, flying height, parallax, camera calibration",
    ]],
    ["Construction Materials", "≈ 2–3 marks", [
      "Steel: composition and properties",
      "Cement: hydration, microstructure, admixtures",
      "Concrete: constituents, mix design, short and long-term properties",
    ]],
    ["Construction Management", "≈ 2–3 marks", [
      "Types of construction projects",
      "Estimation and costing: long wall-short wall, centre line, analysis of rates",
      "AOA and AON networks, PERT and CPM",
      "Project updating and monitoring",
      "Construction equipment",
      "Types of contracts",
    ]],
  ],

  CSE: [
    GA_ROW,
    ["Discrete Mathematics", "≈ 6–8 marks", [
      "Propositional and first order logic",
      "Sets, relations, functions, partial orders and lattices",
      "Monoids, groups",
      "Graphs: connectivity, matching, colouring",
      "Combinatorics: counting, recurrence relations, generating functions",
    ]],
    ["Engineering Mathematics", "≈ 5–7 marks", [
      "Linear algebra: matrices, determinants, linear equations, eigenvalues, LU decomposition",
      "Calculus: limits, continuity, differentiability, maxima and minima, mean value theorem, integration",
      "Probability and statistics: random variables; uniform, normal, exponential, Poisson and binomial distributions",
      "Mean, median, mode, standard deviation; conditional probability, Bayes theorem",
    ]],
    ["Digital Logic", "≈ 4–6 marks", [
      "Boolean algebra and minimization: algebraic, K-map, tabular",
      "Combinational and sequential circuits",
      "Number representation and arithmetic (fixed and floating point)",
    ]],
    ["Computer Organization and Architecture", "≈ 6–9 marks", [
      "Instruction set and addressing modes",
      "ALU design",
      "Control unit: hardwired and microprogrammed",
      "Memory hierarchy, cache memory mapping",
      "I/O interface: interrupt and DMA",
      "Instruction pipelining, pipeline hazards",
    ]],
    ["Programming and Data Structures", "≈ 8–11 marks", [
      "Programming in C",
      "Recursion",
      "Arrays, stacks, queues, linked lists",
      "Trees, binary search trees, binary heaps",
      "Graphs",
    ]],
    ["Algorithms", "≈ 7–10 marks", [
      "Searching, sorting, hashing",
      "Asymptotic worst case time and space complexity",
      "Greedy, dynamic programming, divide-and-conquer",
      "Graph traversals, minimum spanning trees, shortest paths",
    ]],
    ["Theory of Computation", "≈ 6–8 marks", [
      "Regular expressions and finite automata",
      "Context-free grammars and push-down automata",
      "Regular and context-free languages, pumping lemma",
      "Turing machines and undecidability",
    ]],
    ["Compiler Design", "≈ 3–5 marks", [
      "Lexical analysis, parsing",
      "Syntax-directed translation",
      "Runtime environments",
      "Intermediate code generation",
      "Local optimisation",
      "Data flow analysis: constant propagation, liveness, common subexpression elimination",
    ]],
    ["Operating System", "≈ 7–10 marks", [
      "System calls, processes, threads",
      "Inter-process communication, concurrency and synchronization",
      "Deadlock",
      "CPU and I/O scheduling",
      "Memory management and virtual memory",
      "File systems",
    ]],
    ["Databases", "≈ 6–8 marks", [
      "ER model",
      "Relational algebra, tuple calculus, SQL",
      "Integrity constraints, normal forms",
      "File organization, indexing (B and B+ trees)",
      "Transactions and concurrency control",
    ]],
    ["Computer Networks", "≈ 6–9 marks", [
      "Layering; circuit, packet and virtual circuit switching; performance metrics",
      "Data link layer: error detection, MAC, Ethernet",
      "Distance vector and link state routing",
      "IPv4: fragmentation, CIDR, NAT",
      "TCP flow and congestion control, socket API",
      "DNS and HTTP",
    ]],
  ],

  EE: [
    GA_ROW,
    ["Engineering Mathematics", "≈ 13 marks", [
      "Linear algebra: matrix algebra, linear equations, eigenvalues and eigenvectors",
      "Calculus: mean value theorems, integral calculus, definite and improper integrals",
      "Partial derivatives, maxima and minima, multiple integrals, Fourier series",
      "Vector identities, directional derivatives; line, surface and volume integrals",
      "Stokes, Gauss, divergence and Green's theorems",
      "Differential equations: first and higher order, variation of parameters, Cauchy and Euler equations",
      "Initial and boundary value problems; PDEs, separation of variables",
      "Complex variables: analytic functions, Cauchy's integral theorem and formula, Taylor and Laurent series, residue theorem",
      "Probability and statistics: sampling theorems, conditional probability, mean, median, mode, standard deviation",
      "Random variables; discrete and continuous, Poisson, normal and binomial distributions",
      "Correlation and regression analysis",
    ]],
    ["Electric Circuits", "≈ 8–11 marks", [
      "Network elements: ideal and dependent sources; R, L, C, M",
      "KCL, KVL, node and mesh analysis",
      "Thevenin, Norton, superposition, maximum power transfer",
      "Transient response of DC and AC networks",
      "Sinusoidal steady state, resonance",
      "Two-port networks",
      "Balanced three-phase circuits, star-delta transformation",
      "Complex power and power factor",
    ]],
    ["Electromagnetic Fields", "≈ 3–5 marks", [
      "Coulomb's law, electric field intensity and flux density, Gauss's law, divergence",
      "Fields and potential of point, line, plane and spherical charges",
      "Dielectric medium; capacitance of simple configurations",
      "Biot-Savart's law, Ampere's law, curl, Faraday's law, Lorentz force",
      "Inductance, MMF, reluctance, magnetic circuits",
      "Self and mutual inductance",
    ]],
    ["Signals and Systems", "≈ 6–8 marks", [
      "Continuous and discrete time signals; shifting and scaling",
      "Linear time invariant and causal systems",
      "Fourier series of periodic signals",
      "Sampling theorem",
      "Fourier transform, Laplace transform and z-transform",
      "RMS and average values of periodic waveforms",
    ]],
    ["Electrical Machines", "≈ 10–13 marks", [
      "Single-phase transformer: equivalent circuit, phasors, OC/SC tests, regulation, efficiency",
      "Three-phase transformers: connections, vector groups, parallel operation; auto-transformer",
      "Electromechanical energy conversion",
      "DC machines: separately excited, series and shunt; characteristics, speed control",
      "Three-phase induction machines: torque-speed, tests, equivalent circuit, starting, speed control",
      "Single-phase induction motors",
      "Synchronous machines: cylindrical and salient pole, regulation, parallel operation, starting",
      "Losses and efficiency",
    ]],
    ["Power Systems", "≈ 10–13 marks", [
      "Power generation; AC and DC transmission",
      "Transmission lines and cables",
      "Economic load dispatch",
      "Series and shunt compensation",
      "Electric field distribution and insulators; distribution systems",
      "Per-unit quantities, bus admittance matrix",
      "Gauss-Seidel and Newton-Raphson load flow",
      "Voltage and frequency control, power factor correction",
      "Symmetrical components; symmetrical and unsymmetrical faults",
      "Over-current, differential, directional and distance protection; circuit breakers",
      "System stability, equal area criterion",
    ]],
    ["Control Systems", "≈ 7–9 marks", [
      "Mathematical modelling, feedback, transfer function",
      "Block diagrams and signal flow graphs",
      "Transient and steady-state analysis of LTI systems",
      "Routh-Hurwitz and Nyquist stability",
      "Bode plots, root loci",
      "Lag, lead and lead-lag compensators; P, PI and PID controllers",
      "State space model and solution of state equations",
    ]],
    ["Electrical and Electronic Measurements", "≈ 4–6 marks", [
      "Bridges and potentiometers",
      "Measurement of voltage, current, power, energy and power factor",
      "Instrument transformers",
      "Digital voltmeters and multi-meters",
      "Phase, time and frequency measurement",
      "Oscilloscopes, error analysis",
    ]],
    ["Analog and Digital Electronics", "≈ 7–9 marks", [
      "Diode circuits: clipping, clamping, rectifiers",
      "Amplifiers: biasing, equivalent circuit, frequency response",
      "Oscillators and feedback amplifiers",
      "Op-amps: characteristics and applications",
      "Active filters: Sallen Key, Butterworth; VCOs and timers",
      "Combinational and sequential logic, multiplexers, demultiplexers",
      "Schmitt triggers, sample and hold, A/D and D/A converters",
    ]],
    ["Power Electronics", "≈ 7–9 marks", [
      "V-I characteristics and gating of thyristor, MOSFET, IGBT",
      "DC-DC converters: buck, boost, buck-boost",
      "Uncontrolled rectifiers: single and three-phase",
      "Voltage and current commutated thyristor converters",
      "Bidirectional AC-DC voltage source converters",
      "Line current harmonics; power factor and distortion factor",
      "Voltage and current source inverters, sinusoidal PWM",
    ]],
  ],

  EC: [
    GA_ROW,
    ["Engineering Mathematics", "≈ 13 marks", [
      "Linear algebra: vector space, basis, linear dependence, matrix algebra, eigenvalues, rank, linear equations",
      "Calculus: mean value theorems, integral calculus, definite and improper integrals",
      "Partial derivatives, maxima and minima, multiple integrals; line, surface and volume integrals; Taylor series",
      "Differential equations: Euler-Cauchy, nonhomogeneous, variation of parameters",
      "PDEs, variable separable method, initial and boundary value problems",
      "Vector analysis: gradient, divergence, curl; Gauss, Green's and Stokes' theorems",
      "Complex analysis: analytic functions, Cauchy's theorem and formula, series, Taylor and Laurent, residue theorem",
      "Probability and statistics: combinatorial probability; binomial, Poisson, exponential and normal distributions",
      "Joint and conditional probability; correlation and regression",
    ]],
    ["Networks, Signals and Systems", "≈ 12–15 marks", [
      "Node and mesh analysis; superposition, Thevenin, Norton, reciprocity",
      "Sinusoidal steady state: phasors, complex power, maximum power transfer",
      "RL, RC and RLC circuits; Laplace transform solutions",
      "Two-port parameters, wye-delta transformation",
      "LTI systems: causality, stability, impulse response, convolution",
      "Poles and zeros, frequency response, group and phase delay",
      "Fourier series and transform; Nyquist sampling and reconstruction",
      "DTFT, DFT, z-transform; FIR and IIR filter design",
    ]],
    ["Electronic Devices", "≈ 6–9 marks", [
      "Energy bands; intrinsic and extrinsic semiconductors",
      "Equilibrium carrier concentration; direct and indirect band-gap",
      "Carrier transport: diffusion and drift current, mobility, resistivity",
      "Generation and recombination; Poisson and continuity equations",
      "P-N junction, Zener diode, BJT",
      "MOS capacitor, MOSFET, scaling in MOSFETs",
      "LED, photo diode and solar cell",
    ]],
    ["Analog Circuits", "≈ 9–12 marks", [
      "Diode circuits: clipping, clamping, rectifiers",
      "BJT and MOSFET amplifiers: biasing, AC coupling, small signal, frequency response",
      "Current mirrors and differential amplifiers",
      "Op-amp circuits: amplifiers, summers, differentiators, integrators",
      "Active filters, Schmitt trigger, oscillators",
      "Dominant-pole (Miller) compensation, phase margin",
    ]],
    ["Digital Circuits", "≈ 8–10 marks", [
      "Number representations: binary, integer and floating-point",
      "Combinatorial circuits: Boolean algebra, K-map minimization, logic gates, static CMOS",
      "Arithmetic circuits, code converters, multiplexers, decoders",
      "Sequential circuits: latches, flip-flops, counters, shift registers, finite state machines",
      "Propagation delay, setup and hold time, critical path",
      "Sample and hold, ADCs and DACs",
      "Semiconductor memories: ROM, SRAM, DRAM",
      "Computer organization: instructions, addressing modes, ALU, data-path, control unit, pipelining",
    ]],
    ["Control Systems", "≈ 7–9 marks", [
      "Control system components, feedback, transfer function",
      "Block diagrams and signal flow graphs",
      "Transient and steady-state analysis of LTI systems; frequency response",
      "Routh-Hurwitz and Nyquist criteria",
      "Bode and root-locus plots",
      "Compensators, PID controller",
      "State variable model and solution",
    ]],
    ["Communications", "≈ 10–12 marks", [
      "Random processes: autocorrelation, PSD, white noise, filtering",
      "AM and FM: modulation, demodulation, spectra; superheterodyne receivers",
      "Information theory: entropy, source coding, mutual information, channel capacity",
      "PCM, DPCM; ASK, PSK, FSK, QAM; bandwidth",
      "Inter-symbol interference; MAP and ML detection, matched filter",
      "SNR and BER",
      "Error correction: Hamming codes, CRC",
    ]],
    ["Electromagnetics", "≈ 7–9 marks", [
      "Maxwell's equations, boundary conditions, wave equation, Poynting vector",
      "Plane waves: reflection, refraction, polarization",
      "Phase and group velocity, propagation through media, skin depth",
      "Transmission lines: characteristic impedance, matching, S-parameters, Smith chart",
      "Rectangular and circular waveguides",
      "Light propagation in optical fibres",
      "Dipole and monopole antennas, linear antenna arrays",
    ]],
  ],

  CH: [
    GA_ROW,
    ["Engineering Mathematics", "≈ 13 marks", [
      "Linear algebra: matrix algebra, linear equations, eigenvalues and eigenvectors",
      "Calculus: limits, continuity, Taylor series, mean value theorem, definite and improper integrals",
      "Partial and total derivatives, maxima and minima",
      "Gradient, divergence, curl; line, surface and volume integrals; Stokes, Gauss and Green's theorems",
      "Differential equations: first and higher order, Cauchy and Euler equations, IVP and BVP",
      "Laplace transforms; 1D heat, wave and Laplace equations",
      "Complex numbers, polar form",
      "Probability and statistics: conditional probability, mean, median, mode, standard deviation",
      "Random variables; Poisson, normal and binomial distributions",
      "Fundamentals of AI/ML: linear regression, principal component analysis (PCA)",
      "Numerical methods: algebraic equations, trapezoidal and Simpson's rules, ODE methods, finite differences",
    ]],
    ["Process Calculations", "≈ 4–6 marks", [
      "Steady and unsteady mass and energy balances",
      "Multiphase, multi-component, reacting and non-reacting systems",
      "Tie components",
      "Recycle, bypass and purge",
      "Gibbs phase rule, degree of freedom analysis",
    ]],
    ["Thermodynamics", "≈ 6–8 marks", [
      "Laws of thermodynamics; open and closed systems",
      "Entropy and chemical potential",
      "Pure substances: equations of state, residual properties",
      "Mixtures: partial molar properties, fugacity, excess properties, activity coefficients",
      "Phase equilibria: predicting VLE",
      "Chemical reaction equilibrium",
    ]],
    ["Fluid Mechanics and Mechanical Operations", "≈ 10–13 marks", [
      "Newtonian and non-Newtonian fluids; fluid statics, surface tension",
      "Fluid kinematics; continuity, motion and mechanical energy equations",
      "Friction factors; dimensional analysis and similitude",
      "Inviscid flow: Euler equation",
      "Pipe flow: velocity profile, pressure drop, Bernoulli, flow meters; pumps",
      "Turbulent flow; boundary layer theory",
      "Flow past immersed bodies, packed and fluidized beds",
      "Particle size and distribution; size reduction and classification",
      "Free and hindered settling; centrifuges and cyclones",
      "Thickening, clarification, filtration, agitation and mixing",
    ]],
    ["Heat Transfer", "≈ 7–9 marks", [
      "Equation of energy",
      "Steady and unsteady conduction, convection and radiation",
      "Thermal boundary layer and heat transfer coefficients",
      "Boiling, condensation and evaporation",
      "Heat exchangers and evaporators: types and calculations",
      "Design of double pipe and shell-and-tube exchangers; single and multiple effect evaporators",
    ]],
    ["Mass Transfer", "≈ 10–12 marks", [
      "Fick's laws, molecular diffusion",
      "Mass transfer coefficients; film, penetration and surface renewal theories",
      "Momentum, heat and mass transfer analogies",
      "Stage-wise and continuous contacting; stage efficiencies; HTU and NTU",
      "Distillation, absorption, leaching, liquid-liquid extraction",
      "Drying, humidification, dehumidification",
      "Adsorption, membrane separations",
    ]],
    ["Chemical Reaction Engineering", "≈ 10–12 marks", [
      "Theories of reaction rates; homogeneous kinetics",
      "Interpretation of kinetic data",
      "Single and multiple reactions in ideal reactors",
      "Enzyme kinetics: Michaelis-Menten and Monod models",
      "Non-ideal reactors: RTD, single parameter model",
      "Non-isothermal reactors",
      "Heterogeneous catalytic kinetics, diffusion effects, catalyst deactivation",
    ]],
    ["Instrumentation and Process Control", "≈ 6–8 marks", [
      "Measurement of process variables; sensors and transducers",
      "P&ID equipment symbols",
      "Process modelling and linearization; state-space models",
      "Transfer functions and dynamic responses; inverse response",
      "Process reaction curve; P, PI and PID controllers; control valves",
      "Closed loop stability, frequency response, controller tuning",
      "Cascade and feed forward control",
    ]],
    ["Plant Design and Economics", "≈ 4–6 marks", [
      "Process economics, cost estimation, depreciation",
      "Total annualized cost, cost indices",
      "Rate of return, payback period, discounted cash flow",
      "Optimization in process design; sizing heat exchangers and multistage contactors",
      "Batch plant scheduling",
    ]],
    ["Chemical Technology", "≈ 3–5 marks", [
      "Inorganic chemicals: synthesis gas, sulfuric acid, phosphoric acid, chlor-alkali",
      "Fertilizers: ammonia, urea",
      "Natural products: pulp and paper, sugar and ethanol",
      "Petroleum refining and petrochemicals: ethyl benzene, styrene, ethylene oxide",
      "Polymerization: polyethylene and polyester",
    ]],
  ],
};

/** Official GATE 2027 syllabus PDFs (IIT Madras), by branch code. */
export const SYLLABUS_PDF: Record<string, string> = {
  ME: "https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/ME_GATE2027_Syllabus.pdf",
  CE: "https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CE_GATE2027_Syllabus.pdf",
  CSE: "https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf",
  EE: "https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/EE_GATE2027_Syllabus.pdf",
  EC: "https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/EC_GATE2027_Syllabus.pdf",
  CH: "https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CH_GATE2027_Syllabus.pdf",
};

export const courses: Course[] = [
  ...GATE_COURSES.map((c, i) => ({
    id: `course-${c.slug}`,
    slug: c.slug,
    title: c.title,
    short_title: c.short,
    category: "gate" as const,
    branch_code: c.code,
    tagline: c.tagline,
    overview: c.overview,
    highlights: [...GATE_COMMON_HIGHLIGHTS.slice(0, 2), c.extraHighlight, ...GATE_COMMON_HIGHLIGHTS.slice(2)].join("\n"),
    who_should_join: GATE_WHO_SHOULD_JOIN,
    image_url: "",
    alt_text: `${c.title} coaching at Acumen Gate Academy`,
    meta_title: `${c.title} Coaching in Vadodara & Online | Acumen Gate Academy`,
    meta_description: `${c.title} coaching at Acumen Gate Academy: full syllabus, offline batches in Vadodara and live online batches, fees, start dates and a free demo class.`,
    syllabus_pdf_url: SYLLABUS_PDF[c.code] ?? "",
    visible: true,
    sort_order: i + 1,
  })),
  {
    id: "course-gpsc-engineering",
    slug: "gpsc-engineering",
    title: "GPSC Coaching for Engineering Roles",
    short_title: "GPSC",
    category: "gpsc",
    branch_code: "",
    tagline:
      "Assistant Engineer, Deputy Executive Engineer and Gujarat Engineering Service - general studies, Gujarati and your branch, prepared together.",
    overview:
      "Dedicated GPSC coaching for engineering roles in Gujarat state service, covering Class 1 and Class 2 posts recruited by GPSC and the Class 3 engineering exams. We follow the official GPSC syllabus: general studies with a strong Gujarat focus, engineering aptitude, the technical paper of your branch, and the Gujarati and English papers of the mains. Our GATE faculty teach the technical side, so if you are preparing for GATE too, both move forward together.",
    highlights: [
      "Built on the official GPSC syllabus for engineering posts",
      "Assistant Engineer, Deputy Executive Engineer and GES Class 1 & 2",
      "General studies with Gujarat history, culture, polity and economy",
      "Technical paper for Civil, Mechanical and Electrical by GATE faculty",
      "OMR mocks with 0.3 negative marking, plus mains answer writing",
      "Interview guidance once you clear the written exams",
    ].join("\n"),
    who_should_join: [
      "Engineering graduates aiming for Gujarat state government posts",
      "Final-year students who want to be ready for the next GPSC notice",
      "GATE aspirants who want a parallel government-job route",
      "Working engineers preparing for Class 1 or Class 2 posts",
    ].join("\n"),
    image_url: "",
    alt_text: "GPSC coaching for engineering roles at Acumen Gate Academy",
    meta_title: "GPSC Coaching for Engineers (AE, DyEE, GES) | Acumen Gate Academy",
    meta_description:
      "GPSC coaching for Assistant Engineer, Deputy Executive Engineer and Gujarat Engineering Service Class 1 & 2: official syllabus, exam pattern, general studies and technical classes in Vadodara.",
    syllabus_pdf_url: "https://gpsc.gujarat.gov.in/StageDocument?name=syllabus",
    visible: true,
    sort_order: GATE_COURSES.length + 1,
  },
  {
    id: "course-ssc-je",
    slug: "ssc-je",
    title: "SSC JE Coaching (Civil, Mechanical, Electrical)",
    short_title: "SSC JE",
    category: "gpsc",
    branch_code: "",
    tagline:
      "Junior Engineer posts in CPWD, MES, BRO and other central departments - the technical paper that decides your rank, plus reasoning and general awareness.",
    overview:
      "Coaching for the Staff Selection Commission's Junior Engineer exam in Civil, Mechanical and Electrical engineering. From the 2026 cycle, Paper 1 (reasoning, general awareness and general engineering) only qualifies you for Paper 2, and your rank comes from Paper 2 - 300 marks of your own branch. So we build the course around the technical paper, taught by our GATE faculty at JE level, and keep reasoning and general awareness on schedule beside it so Paper 1 is never a worry.",
    highlights: [
      "Civil, Mechanical and Electrical General Engineering by GATE faculty",
      "Built for the 2026 pattern: Paper 1 qualifying, Paper 2 decides merit",
      "Reasoning and general awareness for Paper 1",
      "Timed computer-based mocks with SSC's negative marking",
      "Topic-wise practice from previous SSC JE papers",
      "Prepare for GATE and SSC JE together - the technical syllabus overlaps",
    ].join("\n"),
    who_should_join: [
      "Diploma and degree holders in Civil, Mechanical or Electrical engineering",
      "Final-year students who want to be ready for the next SSC JE notice",
      "GATE aspirants who want a central government job route in parallel",
      "Working engineers aiming for a permanent central government post",
    ].join("\n"),
    image_url: "",
    alt_text: "SSC JE coaching for Civil, Mechanical and Electrical engineers at Acumen Gate Academy",
    meta_title: "SSC JE Coaching in Vadodara (Civil, Mechanical, Electrical) | Acumen Gate Academy",
    meta_description:
      "SSC JE coaching for Civil, Mechanical and Electrical engineers: the 2026 exam pattern, Paper 1 and Paper 2 syllabus, CBT mocks and classes in Vadodara or live online.",
    syllabus_pdf_url: "https://ssc.gov.in",
    visible: true,
    sort_order: GATE_COURSES.length + 2,
  },
  {
    id: "course-rrb-je",
    slug: "rrb-je",
    title: "RRB JE Coaching (Indian Railways)",
    short_title: "RRB JE",
    category: "gpsc",
    branch_code: "",
    tagline:
      "Junior Engineer, JE (IT), DMS and CMA posts in Indian Railways - CBT 1 to clear, and the technical abilities paper of CBT 2 to rank.",
    overview:
      "Coaching for the Railway Recruitment Boards' Junior Engineer exam. CBT 1 (mathematics, reasoning, general awareness and general science) is a screening test; the merit list comes from CBT 2, where 100 of the 150 questions are technical abilities from your own discipline. We teach that technical section with our GATE faculty, cover the general sections with fast exam-style methods, and run full-length mocks with the 1/3 negative marking of both stages.",
    highlights: [
      "Technical abilities for Civil, Mechanical, Electrical, Electronics and CS/IT",
      "Mathematics, reasoning and general science for CBT 1",
      "Physics & chemistry, computers and environment for CBT 2",
      "Full-length CBT mocks with 1/3 negative marking",
      "Guidance on choosing posts, zones and medical standards",
      "Prepare for GATE and RRB JE together - the technical syllabus overlaps",
    ].join("\n"),
    who_should_join: [
      "Diploma and degree holders in any engineering discipline",
      "BSc (Physics & Chemistry) graduates aiming for CMA posts",
      "GATE aspirants who want a railway job route in parallel",
      "Students who want a central government post with railway benefits",
    ].join("\n"),
    image_url: "",
    alt_text: "RRB JE coaching for Indian Railways Junior Engineer posts at Acumen Gate Academy",
    meta_title: "RRB JE Coaching in Vadodara (Railway Junior Engineer) | Acumen Gate Academy",
    meta_description:
      "RRB JE coaching for Indian Railways Junior Engineer, JE (IT), DMS and CMA posts: CBT 1 and CBT 2 pattern, syllabus, mocks and classes in Vadodara or live online.",
    syllabus_pdf_url: "https://www.rrbapply.gov.in",
    visible: true,
    sort_order: GATE_COURSES.length + 3,
  },
];

/**
 * GPSC syllabus, condensed from the official GPSC syllabi (Advt 01/2026-27,
 * Gujarat Engineering Service, and Advt 24/2026-27, Assistant Engineer). The
 * weightage column holds the stage, not marks.
 */
const GPSC_SUBJECTS: Array<[string, string, string[]]> = [
  ["History & Culture", "Prelims · GS", [
    "Indus valley civilisation, Vedic age, Jainism and Buddhism",
    "Major dynasties of ancient, medieval and modern India and Gujarat",
    "The Bhakti movement and Sufism",
    "British rule, 1857 in India and Gujarat, reform movements, the freedom movement",
    "Post-independence India and Gujarat",
    "Cultural heritage of India and Gujarat: art, literature, architecture, music, dance",
    "Fairs, festivals, Adivasi life, Gujarati literature, theatre and museums",
    "Pilgrimage and tourist places of Gujarat",
  ]],
  ["Constitution, Polity & International Relations", "Prelims · GS", [
    "Indian Constitution: evolution, features, important provisions and amendments",
    "Constitutional, statutory, regulatory and quasi-judicial bodies",
    "Local self-government",
    "Judiciary, judicial review, PIL and landmark judgments",
    "India's foreign policy and international organisations",
    "Important policies and programmes of the Central and State Government",
  ]],
  ["Economy of India & Gujarat", "Prelims · GS", [
    "Planning, economic reforms and NITI Aayog",
    "Agriculture, industry, infrastructure and foreign trade",
    "Population, poverty, unemployment and development indicators",
    "Public finance, taxation and GST",
    "Economy of Gujarat: social sector, agriculture, water, industry and services",
  ]],
  ["Geography", "Prelims · GS", [
    "General geography: earth, atmosphere, climate and oceans",
    "Physical geography of the world, India and Gujarat",
    "Social and economic geography",
    "Geography in the context of current trends",
  ]],
  ["Science & Technology", "Prelims · GS", [
    "Science, technology and innovation policy and institutions",
    "ICT, e-governance and cyber security",
    "Space and defence technology: ISRO, DRDO",
    "Energy and India's nuclear policy",
    "Environment, climate change and disaster management",
    "Biotechnology, nanotechnology and emerging technologies",
  ]],
  ["Reasoning & Mental Ability", "Prelims · GS", [
    "Reasoning and analytical ability",
    "Decision making and problem solving",
    "General mental ability and basic numerical ability",
    "Data interpretation: charts, graphs, tables, data sufficiency",
  ]],
  ["Current Affairs", "Prelims · GS", [
    "Events of regional, national and international importance",
    "Gujarat state schemes and policies",
  ]],
  ["Engineering Aptitude", "Prelims · GES", [
    "Logical reasoning and analytical ability",
    "Engineering mathematics and numerical analysis",
    "Principles of design, drawing and safety",
    "Standards and quality practices",
    "Energy and environment, environmental impact assessment",
    "Project management and material science basics",
    "ICT tools in engineering, ethics and values in the profession",
  ]],
  ["Civil Engineering (technical)", "Prelims & Mains", [
    "Building materials and concrete technology",
    "Solid mechanics and structural analysis",
    "Design of steel, concrete and masonry structures",
    "Construction practice, planning and management",
    "Estimating, costing and building construction",
    "Fluid mechanics, hydraulic machines and hydro power",
    "Hydrology, water resources and irrigation",
    "Environmental engineering",
    "Geotechnical and foundation engineering",
    "Surveying and geology",
    "Transportation engineering and bridges",
    "Civil engineering in Gujarat: important buildings, monuments and reservoirs",
    "Road safety, plastic waste and recycled aggregates in roads",
  ]],
  ["Mechanical & Electrical (technical)", "Prelims", [
    "The core subjects of your branch, as listed in the official notice for your post",
    "Taught by our GATE faculty, then practised in the GPSC objective style",
    "Previous GPSC technical papers, topic by topic",
  ]],
  ["Gujarati & English", "Mains · GES", [
    "Essay, letter, report and speech writing",
    "Precis, comprehension and idea expansion",
    "Translation between Gujarati and English",
    "Grammar sections (objective, OMR)",
  ]],
  ["Interview", "Final stage", [
    "Mock interviews with our faculty",
    "Your branch's current projects in Gujarat",
    "Current affairs discussion",
  ]],
];

/** SSC JE syllabus outline (the weightage column holds the paper). */
export const SSC_JE_SUBJECTS: Array<[string, string, string[]]> = [
  ["General Intelligence & Reasoning", "Paper 1 · 50 marks", [
    "Analogies, similarities and differences, classification",
    "Spatial visualisation and orientation",
    "Problem solving, analysis and judgement",
    "Arithmetical reasoning, number series and figural classification",
    "Coding-decoding, relationships and non-verbal series",
  ]],
  ["General Awareness", "Paper 1 · 50 marks", [
    "Current events and everyday science",
    "History, culture and geography of India and its neighbours",
    "Indian polity, economy and constitution",
    "General policy and scientific research",
  ]],
  ["Civil & Structural Engineering", "Paper 1 & 2", [
    "Building materials, estimating, costing and valuation",
    "Surveying",
    "Soil mechanics",
    "Hydraulics and irrigation engineering",
    "Transportation and environmental engineering",
    "Theory of structures and concrete technology",
    "RCC design and steel design",
  ]],
  ["Mechanical Engineering", "Paper 1 & 2", [
    "Theory of machines and machine design",
    "Engineering mechanics and strength of materials",
    "Thermodynamics: properties of pure substances, first and second laws",
    "IC engines, Rankine and air standard cycles, boilers",
    "Fluid mechanics and hydraulic machines",
    "Production engineering",
  ]],
  ["Electrical Engineering", "Paper 1 & 2", [
    "Basic concepts, circuit laws, magnetic circuits, AC fundamentals",
    "Measurement and measuring instruments",
    "Electrical machines: DC, transformers, induction and synchronous machines",
    "Generation, transmission and distribution",
    "Estimation and costing, utilisation of electrical energy",
    "Basic electronics",
  ]],
];

/** RRB JE syllabus outline (the weightage column holds the stage). */
export const RRB_JE_SUBJECTS: Array<[string, string, string[]]> = [
  ["Mathematics", "CBT 1 · 30 Qs", [
    "Number system, BODMAS, decimals, fractions, LCM and HCF",
    "Ratio and proportion, percentage, mensuration",
    "Time and work, time and distance, simple and compound interest",
    "Profit and loss, algebra, geometry and trigonometry",
    "Elementary statistics, square root, age calculations, calendar and clock",
  ]],
  ["General Intelligence & Reasoning", "CBT 1 · 25 Qs", [
    "Analogies, alphabetical and number series, coding and decoding",
    "Relationships, syllogism, jumbling, Venn diagrams",
    "Data interpretation and sufficiency",
    "Conclusions and decision making, similarities and differences",
    "Analytical reasoning, classification, directions, statements and arguments",
  ]],
  ["General Awareness", "CBT 1 & 2", [
    "Current affairs: science, technology, sports, culture, personalities, economics and politics",
    "History, geography and polity of India",
  ]],
  ["General Science / Physics & Chemistry", "CBT 1 & 2", [
    "Physics, chemistry and life sciences up to Class 10 for CBT 1 (30 Qs)",
    "Physics and chemistry up to Class 12 for CBT 2 (15 Qs)",
  ]],
  ["Basics of Computers & Applications", "CBT 2 · 10 Qs", [
    "Architecture of computers, input and output devices, storage",
    "Networking, operating systems such as Windows and Unix",
    "MS Office, data representation, internet and email",
    "Websites and web browsers, computer viruses",
  ]],
  ["Basics of Environment & Pollution Control", "CBT 2 · 10 Qs", [
    "Basics of environment, adverse effects of environmental pollution",
    "Air, water and noise pollution: effects and control",
    "Waste management, global warming, acid rain, ozone depletion",
  ]],
  ["Technical Abilities (your discipline)", "CBT 2 · 100 Qs", [
    "The core subjects of the engineering discipline you apply for, as listed in the notice",
    "Civil, Mechanical, Electrical, Electronics, Computer Science / IT and allied groups",
    "Taught by our GATE faculty, then practised in the RRB objective style",
  ]],
];

export const courseSubjects: CourseSubject[] = [
  ...GATE_COURSES.flatMap((c) =>
    (OFFICIAL_SYLLABUS[c.code] ?? []).map(([subject, weightage, topics], j) => ({
      id: `subject-${c.slug}-${j + 1}`,
      course_id: `course-${c.slug}`,
      subject,
      weightage,
      topics: topics.join("\n"),
      visible: true,
      sort_order: j + 1,
    })),
  ),
  ...GPSC_SUBJECTS.map(([subject, weightage, topics], j) => ({
    id: `subject-gpsc-engineering-${j + 1}`,
    course_id: "course-gpsc-engineering",
    subject,
    weightage,
    topics: topics.join("\n"),
    visible: true,
    sort_order: j + 1,
  })),
  ...([
    ["ssc-je", SSC_JE_SUBJECTS],
    ["rrb-je", RRB_JE_SUBJECTS],
  ] as const).flatMap(([slug, list]) =>
    list.map(([subject, weightage, topics], j) => ({
      id: `subject-${slug}-${j + 1}`,
      course_id: `course-${slug}`,
      subject,
      weightage,
      topics: topics.join("\n"),
      visible: true,
      sort_order: j + 1,
    })),
  ),
];
