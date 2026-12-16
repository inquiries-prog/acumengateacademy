import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DemoCtaBand from "@/components/courses/DemoCtaBand";
import KindBadge from "@/components/lab/KindBadge";
import LabArt from "@/components/lab/LabArt";
import { LevelBadge } from "@/components/lab/LabHub";
import LabPyqs from "@/components/lab/LabPyqs";
import LabRunner from "@/components/lab/LabRunner";
import LabShare from "@/components/lab/LabShare";
import HydraulicJumpTheory from "@/components/lab/hydraulic-jump/HydraulicJumpTheory";
import LevellingTheory from "@/components/lab/levelling/LevellingTheory";
import StepResponseTheory from "@/components/lab/step-response/StepResponseTheory";
import RootLocusTheory from "@/components/lab/root-locus/RootLocusTheory";
import BodeNyquistTheory from "@/components/lab/bode-nyquist/BodeNyquistTheory";
import ConvolutionTheory from "@/components/lab/convolution/ConvolutionTheory";
import FourierSeriesTheory from "@/components/lab/fourier-series/FourierSeriesTheory";
import SamplingAliasingTheory from "@/components/lab/sampling-aliasing/SamplingAliasingTheory";
import MissionsTheory from "@/components/lab/missions/MissionsTheory";
import { EceWorkbenchTheory, EeWorkbenchTheory } from "@/components/lab/workbench/WorkbenchTheory";
import StructuresTheory from "@/components/lab/structures/StructuresTheory";
import {
  CalculusTheory,
  ComplexAnalysisTheory,
  DifferentialEquationsTheory,
  LinearAlgebraTheory,
  ProbabilityTheory,
  VectorCalculusTheory,
} from "@/components/lab/maths/MathsTheory";
import Reveal from "@/components/ui/Reveal";
import LabCourseBridge from "@/components/lab/LabCourseBridge";
import { BranchPicker, BranchView } from "@/components/lab/LabBranch";
import LabDemoButton from "@/components/lab/LabDemoButton";
import { getBatchesForBranchCode, getBranches, getConceptLab, getConceptLabs, getCourseSubjects, getCourses, getPageSeo, getSiteSettings } from "@/lib/content";
import { HERO_RANKS, HERO_RANKS_LABEL } from "@/lib/defaults";
import { isPlaceholder, resolve } from "@/lib/utils";
import { LAB_KINDS, LAB_SEO, LAB_SYLLABUS, LABS, gatePaperCode, labKind } from "@/lib/labs";
import { joinBranches, pyqSummary } from "@/lib/lab/pyq";
import { PYQS } from "@/lib/lab/pyqs";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/** Content comes from the database; see the note on the homepage. */
export const revalidate = 300;

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return LABS.filter((l) => l.status === "live").map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const [lab, override] = await Promise.all([getConceptLab(slug), getPageSeo(`/lab/${slug}`)]);
  if (!lab) return {};
  // Admin's "Page titles for Google" first, then the search-led copy in labs.ts.
  const seo = LAB_SEO[lab.slug];
  const title = override?.meta_title || seo?.title || `${lab.title}: Free Interactive GATE Simulator`;
  const description = override?.meta_description || seo?.description || `${lab.tagline} ${lab.intro}`.slice(0, 300);
  return {
    // An admin title is written in full (with the brand); ours gets the site's "| Acumen Gate Academy".
    title: override?.meta_title ? { absolute: override.meta_title } : title,
    description,
    keywords: [...lab.keywords, ...lab.terms.slice(0, 8)],
    alternates: { canonical: `/lab/${lab.slug}` },
    openGraph: {
      type: "website",
      url: `/lab/${lab.slug}`,
      title: `${lab.title} - free GATE simulator`,
      description,
      siteName: "Acumen Gate Academy",
    },
    twitter: { card: "summary_large_image", title: `${lab.title} - free GATE simulator`, description },
  };
}

/** The written theory under each simulator, by slug. */
const THEORY: Record<string, () => React.ReactNode> = {
  "hardware-missions": () => <MissionsTheory />,
  "ece-workbench": () => <EceWorkbenchTheory />,
  "ee-workbench": () => <EeWorkbenchTheory />,
  "sampling-aliasing": () => <SamplingAliasingTheory />,
  "fourier-series": () => <FourierSeriesTheory />,
  "convolution": () => <ConvolutionTheory />,
  "bode-nyquist": () => <BodeNyquistTheory />,
  "root-locus": () => <RootLocusTheory />,
  "hydraulic-jump": () => <HydraulicJumpTheory />,
  "profile-levelling": () => <LevellingTheory />,
  "second-order-step-response": () => <StepResponseTheory />,
  "linear-algebra": () => <LinearAlgebraTheory />,
  calculus: () => <CalculusTheory />,
  "differential-equations": () => <DifferentialEquationsTheory />,
  "vector-calculus": () => <VectorCalculusTheory />,
  "complex-analysis": () => <ComplexAnalysisTheory />,
  "probability-statistics": () => <ProbabilityTheory />,
  "structures-3d": () => <StructuresTheory />,
};

/**
 * One Concept Lab (/lab/<slug>): the title and introduction, the simulator,
 * the theory behind it, then the course it belongs to and other labs.
 */
export default async function LabPage({ params }: Params) {
  const { slug } = await params;
  const lab = await getConceptLab(slug);
  if (!lab) notFound();

  const [all, courses, settings, branches] = await Promise.all([getConceptLabs(), getCourses(), getSiteSettings(), getBranches()]);
  // The course(s) a student is pointed to. A lab for one branch has one course; a lab that
  // several branches share gets one per branch and shows the visitor's own (remembered on the
  // device - see LabBranch).
  const homeCourse = courses.find((c) => c.slug === lab.course);
  const targetCourses = lab.branches.length > 1
    ? lab.branches
        .map((b) => courses.find((c) => c.slug.startsWith("gate-") && gatePaperCode(c.branch_code) === b))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        // The lab's own course first: it's the default before the visitor's branch is known.
        .sort((a, b) => (b.slug === lab.course ? 1 : 0) - (a.slug === lab.course ? 1 : 0))
    : homeCourse
      ? [homeCourse]
      : [];
  const map = LAB_SYLLABUS[lab.slug];
  const views = await Promise.all(
    targetCourses.map(async (c) => {
      // "Where this sits in GATE": the course's own syllabus row for this subject, with the lab's topics ticked.
      const [subjects, batches] = await Promise.all([getCourseSubjects(c.id), getBatchesForBranchCode(c.branch_code)]);
      const row = map ? subjects.find((s) => map.subject.test(s.subject)) : undefined;
      const topics = row
        ? row.topics
            .split(/\r?\n/)
            .map((t) => t.trim())
            .filter(Boolean)
            .map((text) => ({ text, covered: map!.topics.test(text) }))
        : [];
      const br = branches.find((b) => b.code === c.branch_code);
      return {
        code: gatePaperCode(c.branch_code),
        course: c,
        row,
        topics,
        branchLabel: br?.name ?? c.title,
        branchOption: br ? `${br.name} (${br.code})` : undefined,
        nextBatch: batches.find((b) => !isPlaceholder(b.start_date)),
      };
    }),
  );
  // The default (first) view also feeds the parts that don't switch: the PYQ and demo-class prefills.
  const course = views[0]?.course;
  const branchOption = views[0]?.branchOption;
  const codes = views.map((v) => v.code);
  // Demo-form branch per GATE paper, so "try a free class" follows the visitor's branch too.
  const branchByPaper =
    views.length > 1 ? Object.fromEntries(views.filter((v) => v.branchOption).map((v) => [v.code, v.branchOption as string])) : undefined;
  // Related labs first (same subject, then same branch) - stronger internal links than "the first three".
  const related = (l: (typeof all)[number]) =>
    (l.subject === lab.subject ? 2 : 0) + (l.branches.some((b) => lab.branches.includes(b)) ? 1 : 0) + (l.status === "live" ? 1 : 0);
  const others = all
    .filter((l) => l.slug !== lab.slug)
    .map((l, i) => ({ l, i }))
    .sort((x, y) => related(y.l) - related(x.l) || x.i - y.i)
    .map(({ l }) => l)
    .slice(0, 3);

  const url = `${siteUrl}/lab/${lab.slug}`;
  const pyqs = PYQS[lab.slug] ?? [];
  const pyq = pyqs.length ? pyqSummary(pyqs) : null;
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      "@id": `${url}#lab`,
      url,
      name: lab.title,
      headline: LAB_SEO[lab.slug]?.title ?? lab.title,
      description: `${lab.tagline} ${lab.intro}`,
      learningResourceType: ["Simulation", "Interactive resource", ...(pyq ? ["Practice problems"] : [])],
      interactivityType: "active",
      educationalLevel: lab.level[0].toUpperCase() + lab.level.slice(1),
      audience: { "@type": "EducationalAudience", educationalRole: "student", audienceType: "GATE aspirants" },
      timeRequired: `PT${lab.minutes}M`,
      teaches: lab.explore?.length ? lab.explore : [lab.subject],
      about: lab.subject,
      keywords: [...lab.keywords, ...lab.terms].join(", "),
      educationalAlignment: lab.branches.map((b) => ({
        "@type": "AlignmentObject",
        alignmentType: "educationalSubject",
        educationalFramework: "GATE",
        targetName: `GATE ${b}`,
      })),
      isAccessibleForFree: true,
      inLanguage: "en",
      provider: { "@type": "EducationalOrganization", name: "Acumen Gate Academy", url: siteUrl },
      ...(pyq ? { comment: `Includes ${pyq.count} official GATE ${joinBranches(pyq.branches)} questions (${pyq.from}-${pyq.to}) with answers.` } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: "Concept Lab", item: `${siteUrl}/lab` },
        { "@type": "ListItem", position: 3, name: lab.title, item: url },
      ],
    },
  ];

  return (
    <>
      <section className="relative">
        <div className="container-site relative pb-8 pt-10 md:pb-10 md:pt-14">
          <nav aria-label="Breadcrumb" className="text-sm text-white/45">
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="mx-2">/</span>
            <Link href="/lab" className="hover:text-white">Concept Lab</Link>
            <span className="mx-2">/</span>
            <span className="text-white/80">{lab.title}</span>
          </nav>
          <Reveal className="mt-6 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow">
                <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" />
                {lab.subject}
              </span>
              {lab.branches.map((b) => (
                <span key={b} className="rounded-md bg-white/10 px-2 py-0.5 font-display text-[11px] font-extrabold text-white ring-1 ring-white/15">
                  GATE {b}
                </span>
              ))}
            </div>
            <h1 className="mt-5 text-display-lg">{lab.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              <KindBadge kind={labKind(lab.slug)} className="text-[11px]" />
              <LevelBadge level={lab.level} className="text-[11px]" />
              <span className="font-semibold text-white/55">⏱ About {lab.minutes} minutes</span>
              {lab.gate_note && <span className="font-semibold text-amber-200/85">★ {lab.gate_note}</span>}
            </div>
            <p className="mt-4 text-lg font-semibold leading-snug text-white/85">{lab.tagline}</p>
            {lab.intro && <p className="lede mt-3">{lab.intro}</p>}
            <p className="mt-3 text-[13px] text-white/45">
              <b className="text-white/65">{LAB_KINDS[labKind(lab.slug)].label}:</b> {LAB_KINDS[labKind(lab.slug)].short}{" "}
              <Link href="/lab#lab-kinds" className="font-semibold text-white/60 underline underline-offset-2 hover:text-white">
                What&apos;s the difference?
              </Link>
            </p>
            <div className="mt-5">
              <LabShare title={lab.title} path={`/lab/${lab.slug}`} />
            </div>
          </Reveal>
        </div>
      </section>

      <section id="simulator" className="scroll-mt-28 pb-14 md:pb-20">
        <div className="container-site">
          <LabRunner slug={lab.slug} />
          <p className="mt-3 text-center text-xs text-white/40">
            Best with a mouse or trackpad on a laptop - but every control works by touch too.
          </p>
        </div>
      </section>

      {views.length > 1 && (
        <div className="container-site pb-2">
          <BranchPicker options={views.map((v) => ({ code: v.code, label: v.branchLabel }))} />
        </div>
      )}
      <BranchView codes={codes}>
        {views.map(({ code, course: c, row, topics, nextBatch, branchOption: bo }) =>
          row && topics.some((t) => t.covered) ? (
            <LabCourseBridge
              key={code}
              labTitle={lab.title}
              subject={row.subject}
              weightage={row.weightage}
              topics={topics}
              course={{ slug: c.slug, title: c.title, code: c.branch_code }}
              batch={
                nextBatch
                  ? { label: nextBatch.title || `${nextBatch.mode === "online" ? "Live online" : "Classroom"} batch`, starts: resolve(nextBatch.start_date) }
                  : null
              }
              examDate={settings.gate_exam_date}
              examLabel={settings.gate_exam_label}
              branchOption={bo}
            />
          ) : null,
        )}
      </BranchView>

      <LabPyqs lab={lab.slug} items={pyqs} topic={LAB_SEO[lab.slug]?.topic} demoBranch={branchOption} demoBranchByPaper={branchByPaper} />

      {THEORY[lab.slug] && (
        <section className="section border-t border-white/[0.07]">
          <div className="container-site grid gap-12 lg:grid-cols-[1fr_300px]">
            {THEORY[lab.slug]()}
            <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
              <BranchView codes={codes}>
                {views.map(({ code, course: c, branchOption: bo }) => (
                <div key={code} className="overflow-hidden rounded-3xl bg-[var(--lab-surface)] ring-1 ring-white/10">
                  {/* Proof first: real ranks (the same press-verified list as the homepage), then the course. */}
                  {HERO_RANKS.length > 0 && (
                    <div className="border-b border-white/10 bg-black/20 p-5">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">{HERO_RANKS_LABEL}</p>
                      <ul className="mt-3 flex flex-wrap gap-1.5">
                        {HERO_RANKS.map((r) => (
                          <li key={r} className="rounded-full bg-white/[0.06] px-2.5 py-1 ring-1 ring-white/10">
                            <span className="text-[9.5px] font-bold uppercase text-white/45">AIR </span>
                            <span className="font-display text-sm font-extrabold text-[#FF6B6F]">{r}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3 text-[12.5px] leading-relaxed text-white/55">
                        All India Ranks earned by Acumen students in GATE 2026, as reported in the press.
                      </p>
                    </div>
                  )}
                  <div className="p-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-red">Learn it properly</p>
                    <Link href={`/courses/${c.slug}`} className="mt-2 block font-display text-lg font-bold text-white hover:text-red">
                      {c.title}
                    </Link>
                    <p className="mt-1 text-sm text-white/60">Full syllabus, batches and fees.</p>
                    <div className="mt-4 flex flex-col gap-2">
                      <LabDemoButton source={`Concept Lab sidebar: ${lab.title}`} branch={bo} />
                      <Link href={`/courses/${c.slug}`} className="text-center text-sm font-bold text-white/70 hover:text-white">
                        See the course →
                      </Link>
                    </div>
                  </div>
                </div>
                ))}
              </BranchView>
            </aside>
          </div>
        </section>
      )}

      <DemoCtaBand source={`Concept Lab: ${lab.title}`} heading="Want this explained by a mentor? Try a free class." branch={branchOption} branchByPaper={branchByPaper} />

      {others.length > 0 && (
        <section className="section">
          <div className="container-site">
            <h2 className="font-display text-display-sm">Keep exploring</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((o) => (
                <div key={o.slug} className="overflow-hidden rounded-3xl bg-[var(--lab-surface)] ring-1 ring-white/10">
                  <div className="aspect-[32/15] bg-charcoal">
                    <LabArt slug={o.slug} subject={o.subject} />
                  </div>
                  <div className="p-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-red">{o.subject}</p>
                    <p className="mt-1.5 font-display text-lg font-bold text-white">{o.title}</p>
                    {o.status === "live" ? (
                      <Link href={`/lab/${o.slug}`} className="mt-3 inline-block text-sm font-bold text-red">
                        Open the lab →
                      </Link>
                    ) : (
                      <p className="mt-3 text-sm font-semibold text-white/40">Coming soon</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    </>
  );
}
