import type { Metadata } from "next";
import { PedagogyIcon } from "@/components/art/Icons";
import BranchArt from "@/components/courses/BranchArt";
import ConceptLabBand from "@/components/courses/ConceptLabBand";
import CoursesExplorer from "@/components/courses/CoursesExplorer";
import CoursesHeroActions from "@/components/courses/CoursesHeroActions";
import { SyllabusDownloadGrid } from "@/components/courses/SyllabusDownload";
import DemoCtaBand from "@/components/courses/DemoCtaBand";
import GateGuide from "@/components/courses/GateGuide";
import GovtJobsBand from "@/components/courses/GovtJobsBand";
import FaqAccordion from "@/components/about/FaqAccordion";
import ComparisonTable from "@/components/home/ComparisonTable";
import AmbientGlow from "@/components/ui/AmbientGlow";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import {
  getBatchesForBranchCode,
  getConceptLabs,
  getCourses,
  getFaqs,
  getPageSeo,
  getPedagogyPoints,
} from "@/lib/content";
import { HERO_RANKS, HERO_RANKS_LABEL } from "@/lib/defaults";

/** Content comes from the database; see the note on the homepage. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/courses");
  return {
    title: seo?.meta_title ? { absolute: seo.meta_title } : undefined,
    description: seo?.meta_description,
    alternates: { canonical: "/courses" },
  };
}

/**
 * All courses (/courses) - replaces the old "Offline Courses" and "Online
 * Courses" popups with one page. ?mode=offline / ?mode=online pre-select the
 * format, which is where the header menu and homepage cards link.
 *
 * Order: hero -> course grid -> what every batch includes -> classroom vs
 * online -> everything about GATE -> FAQs -> demo CTA. (The results wall was
 * tried here and removed at the client's request - it lives on the homepage
 * and the Results page.)
 */
export default async function CoursesPage() {
  const [courses, pedagogy, faqs, labs] = await Promise.all([getCourses(), getPedagogyPoints(), getFaqs(), getConceptLabs()]);
  // One lab per branch first (so every branch with labs is represented), beginner ones first.
  const liveLabs = labs.filter((l) => l.status === "live");
  const rank = { beginner: 0, intermediate: 1, advanced: 2 } as const;
  const sortedLabs = [...liveLabs].sort((a, b) => rank[a.level] - rank[b.level]);
  const seenBranches = new Set<string>();
  const firstPerBranch = sortedLabs.filter((l) => {
    const key = l.branches.join(",");
    if (seenBranches.has(key)) return false;
    seenBranches.add(key);
    return true;
  });
  const featuredLabs = [...firstPerBranch, ...sortedLabs.filter((l) => !firstPerBranch.includes(l))];

  const gateCourses = courses.filter((c) => c.category === "gate");
  const govtCourses = courses.filter((c) => c.category !== "gate");
  const items = await Promise.all(
    gateCourses.map(async (course) => ({ course, batches: await getBatchesForBranchCode(course.branch_code) })),
  );

  const gateCodes = courses.filter((c) => c.category === "gate").map((c) => c.branch_code);

  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: courses.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Course",
        name: c.title,
        description: c.tagline,
        url: `/courses/${c.slug}`,
        provider: { "@type": "EducationalOrganization", name: "Acumen Gate Academy" },
      },
    })),
  };

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-line bg-white">
        <AmbientGlow fadeBottom />
        <div className="container-site relative grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div>
            <Reveal>
              <p className="eyebrow">
                <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" />
                Courses · GATE &amp; government jobs
              </p>
              <h1 className="mt-6 text-display-xl">
                Your branch. Your pace. <span className="text-gradient-red">Your GATE rank.</span>
              </h1>
              <p className="lede mt-5 max-w-xl text-base sm:text-lg">
                Six GATE branches, plus GPSC, SSC JE and RRB JE for government engineering jobs - in our
                Vadodara classrooms or live online, with mentors who know you by name.
              </p>
            </Reveal>
            {/* Phones: the branch artwork as a row of badges (the orbit on the
                right is desktop-only). */}
            <ul className="mt-7 grid grid-cols-6 gap-1.5 sm:hidden" aria-hidden="true">
              {gateCodes.slice(0, 6).map((code, i) => (
                <li
                  key={code}
                  className="relative aspect-square rounded-xl border border-line bg-white p-0.5 shadow-chip animate-pop"
                  style={{ animationDelay: `${300 + i * 70}ms` }}
                >
                  <BranchArt code={code} className="h-full w-full" />
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded bg-charcoal px-1 font-display text-[8px] font-extrabold leading-[13px] text-white">
                    {code}
                  </span>
                </li>
              ))}
            </ul>
            <CoursesHeroActions />
            <Reveal delay={200} className="mt-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{HERO_RANKS_LABEL}</p>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {HERO_RANKS.map((rank, i) => (
                  <li
                    key={rank}
                    className="rounded-full border border-line bg-white px-3 py-1.5 font-display text-sm font-extrabold text-charcoal shadow-chip animate-pop"
                    style={{ animationDelay: `${400 + i * 70}ms` }}
                  >
                    AIR <span className="text-red">{rank}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          {/* Branch artwork constellation */}
          <Reveal variant="scale" delay={120} className="relative mx-auto hidden aspect-square w-full max-w-[520px] sm:block">
            <div className="absolute inset-[18%] rounded-full bg-gradient-to-br from-red/10 to-transparent" />
            <div className="absolute inset-[22%] grid place-items-center rounded-full border border-line bg-white shadow-lifted">
              <BranchArt code="GPSC" className="h-[78%] w-[78%]" />
            </div>
            {gateCodes.slice(0, 6).map((code, i) => {
              const angle = (i / Math.min(gateCodes.length, 6)) * Math.PI * 2 - Math.PI / 2;
              const x = 50 + Math.cos(angle) * 40;
              const y = 50 + Math.sin(angle) * 40;
              return (
                <div
                  key={code}
                  className="absolute h-[23%] w-[23%] -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${x}%`, top: `${y}%` }}
                >
                  <div
                    className="relative h-full w-full rounded-2xl border border-line bg-white p-1 shadow-card animate-float"
                    style={{ animationDelay: `${i * -1.1}s` }}
                  >
                    <BranchArt code={code} className="h-full w-full" />
                    <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-md bg-charcoal px-1.5 py-0.5 font-display text-[10px] font-extrabold text-white">
                      {code}
                    </span>
                  </div>
                </div>
              );
            })}
          </Reveal>
        </div>
      </section>

      {/* Course grid */}
      <section id="all-courses" className="section scroll-mt-28">
        <div className="container-site">
          <SectionHeading
            align="center"
            eyebrow="GATE coaching"
            title="Every GATE branch, classroom or online"
            lede="Switch formats to compare start dates and fees. Every fee shown includes GST."
            className="mb-10"
          />
          <CoursesExplorer items={items} />

          {govtCourses.length > 0 && (
            <div id="government-jobs" className="mt-16 scroll-mt-32">
              <GovtJobsBand courses={govtCourses} />
            </div>
          )}

          {/* Concept Lab: a supporting "try a topic first", below the courses themselves. */}
          <div className="mt-16">
            <ConceptLabBand
              labs={featuredLabs}
              heading="Try a topic before you join a batch"
              lede="Free interactive simulators for GATE EE, EC and CE topics, each with official previous-year questions. It's how we teach: make the idea visible first, then practise the questions until they're fast."
            />
          </div>

          {/* The official syllabus for every paper, straight from the source. */}
          <div id="syllabus-downloads" className="mt-16 scroll-mt-32 rounded-3xl border border-line bg-offwhite p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">Official GATE 2027 syllabus</p>
                <h3 className="mt-2 text-xl sm:text-2xl">Download the syllabus for your paper</h3>
                <p className="mt-1.5 text-sm text-body">The official PDFs published by IIT Madras, the organising institute.</p>
              </div>
            </div>
            <div className="mt-6">
              <SyllabusDownloadGrid
                items={courses
                  .filter((c) => c.category === "gate")
                  .map((c) => ({ code: c.branch_code, title: c.short_title || c.title, url: c.syllabus_pdf_url }))}
              />
            </div>
          </div>
        </div>
      </section>

      {/* What every batch includes */}
      <section className="section-tight section-alt">
        <div className="container-site">
          <SectionHeading
            eyebrow="In every batch"
            title="The same nine-point structure, whichever course you pick"
          />
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pedagogy.map((point, i) => (
              <Reveal as="li" key={point.id} delay={(i % 3) * 80}>
                <div className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-white p-4 shadow-chip transition-all duration-300 ease-smooth hover:-translate-y-0.5 hover:border-red/25 hover:shadow-card">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red/[0.08] text-charcoal transition-colors duration-300 group-hover:bg-red/[0.14]">
                    <PedagogyIcon index={i} />
                  </span>
                  <span className="text-[15px] font-semibold text-charcoal">{point.text}</span>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Classroom vs online vs alone */}
      <section className="relative isolate overflow-hidden bg-charcoal bg-dark-sheen pb-14 pt-2 md:pb-20">
        <div aria-hidden="true" className="grid-texture pointer-events-none absolute inset-0 opacity-[0.04]" />
        <div className="container-site relative">
          <ComparisonTable />
        </div>
      </section>


      <GateGuide />

      <FaqAccordion
        faqs={faqs.filter((f) => f.category === "courses" || f.category === "fees").slice(0, 7)}
        heading="Questions about courses"
        lede="Choosing a batch, fees and GST, and how the course fits around your degree."
      />

      <DemoCtaBand source="Courses page band" />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    </>
  );
}
