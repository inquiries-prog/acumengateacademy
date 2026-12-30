import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hand } from "@/components/home/PhotoMarker";
import ArticleContents, { FoldedContents } from "@/components/news/ArticleContents";
import { Stars } from "@/components/news/ExamSky";
import JobNotice from "@/components/news/JobNotice";
import NewsCover from "@/components/news/NewsCover";
import { Tape } from "@/components/news/pieces";
import ReadNext from "@/components/news/ReadNext";
import { classroomPhoto, labelOf, SQUARED } from "@/components/news/shared";
import BranchArt from "@/components/courses/BranchArt";
import FinalCta from "@/components/site/FinalCta";
import { getCourses, getNewsPost, getNewsPosts } from "@/lib/content";
import NewsBody from "@/components/news/NewsBody";
import { formatDate, readingMinutes } from "@/lib/utils";
import { postImages } from "@/lib/post-html";
import { layoutPost } from "@/lib/post-layout";
import { renderPostHtml } from "@/lib/post-render";
import { isJob, jobStatus, todayInIndia } from "@/lib/jobs";
import type { NewsPost } from "@/lib/types";

/**
 * Content comes from the database, so this page must not stay frozen at the
 * value it had when the site was built (SRS 9.3 - no content change may need a
 * redeploy). Saving in the admin panel calls revalidatePath for an instant
 * update; this is the safety net for anything that changes the database by
 * another route.
 */
export const revalidate = 300;

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const posts = await getNewsPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = await getNewsPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/news/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.excerpt },
  };
}

/**
 * A URL per post (SRS 7.3) - the list page expands posts inline, but search
 * engines get a clean, individually-indexable page for each one.
 */
export default async function NewsPostPage({ params }: Params) {
  const { slug } = await params;
  const post = await getNewsPost(slug);
  if (!post) notFound();
  const gateCourses = post.syllabus_links ? (await getCourses()).filter((c) => c.category === "gate") : [];

  const today = todayInIndia();
  const job = isJob(post);
  const { html, headings } = layoutPost(renderPostHtml(post.content));
  // A short post has nothing to jump to.
  const contents = headings.length >= 3;

  const posts = await getNewsPosts();
  const light = ({ content, ...p }: NewsPost) => ({ ...p, minutes: readingMinutes(content) });
  const item = light(post);
  const others = posts.filter((p) => p.slug !== post.slug && (job ? isJob(p) && jobStatus(p, today).open : !isJob(p)));
  const next = (
    job
      ? others.sort((a, b) => (a.job_last_date ?? "9999").localeCompare(b.job_last_date ?? "9999")).slice(0, 8)
      : [...others.filter((p) => p.category === post.category), ...others.filter((p) => p.category !== post.category)].slice(0, 3)
  ).map(light);
  const photos = Object.fromEntries(next.map((p) => [p.slug, classroomPhoto(p.slug, posts)]));

  const cover = (
    <NewsCover
      category={post.category}
      coverUrl={post.cover_url || classroomPhoto(post.slug, posts)}
      alt={post.title}
      priority
      sizes="(max-width: 1024px) 100vw, 640px"
      className="aspect-[16/9]"
    />
  );

  const images = [
    post.cover_url,
    ...postImages(post.content),
  ].filter(Boolean);

  const schema = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.excerpt,
    ...(images.length > 0 && { image: images }),
    datePublished: post.published_at,
    author: { "@type": "Organization", name: "Acumen Gate Academy" },
    publisher: { "@type": "Organization", name: "Acumen Gate Academy" },
  };

  return (
    <>
      <article>
        <header className="relative isolate overflow-hidden bg-charcoal text-white">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_80%_100%,rgba(227,30,36,0.36),transparent),radial-gradient(45%_60%_at_10%_0%,rgba(163,45,45,0.3),transparent)]">
            {/* Kept clear of the words, where a star looks like a stray full stop. */}
            <div className="absolute inset-0 max-lg:hidden [mask-image:linear-gradient(to_right,transparent_54%,black_62%)]">
              <Stars />
            </div>
          </div>
          <div className="container-site grid items-center gap-x-14 gap-y-10 pb-32 pt-8 md:pt-10 lg:grid-cols-[1.35fr_1fr]">
            <div>
              <Link href="/news" className="inline-flex min-h-11 items-center text-[15px] font-semibold text-white/80 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white">
                ← All news
              </Link>
              <p className={`${hand.className} mt-4 text-[1.9rem] leading-none`}>{job ? "job notice" : labelOf(post)}</p>
              <h1 className="mt-3 text-balance text-[1.9rem] leading-[1.12] text-white sm:text-4xl sm:leading-[1.14] lg:text-[2.6rem]">{post.title}</h1>
              {post.excerpt && <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-[17px]">{post.excerpt}</p>}
              <p className="mt-5 text-sm font-medium text-white/75">
                {formatDate(post.published_at)} · {item.minutes} min read
              </p>
            </div>
            {job ? (
              <JobNotice job={item} today={today} />
            ) : (
              <div className="relative rotate-[1.5deg] bg-white p-3 pb-9 shadow-lifted sm:p-4 sm:pb-11">
                <Tape />
                {cover}
              </div>
            )}
          </div>
        </header>

        <div className={`bg-offwhite pb-16 ${SQUARED}`}>
          <div className={`container-site ${contents ? "lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12" : ""}`}>
            {contents && (
              <div className="pt-14 max-lg:hidden">
                <ArticleContents headings={headings} />
              </div>
            )}
            <div className={`relative -mt-20 bg-white px-5 py-8 shadow-lifted sm:px-12 sm:py-12 ${contents ? "" : "mx-auto max-w-4xl"}`}>
              <div className="mx-auto max-w-[44rem]">
                {contents && <FoldedContents headings={headings} />}
                {job && post.cover_url && <div className="mb-9">{cover}</div>}
                <NewsBody html={html} title={post.title} />

                {gateCourses.length > 0 && (
                  <section aria-labelledby="syllabus-links" className="mt-10 rounded-3xl border border-line bg-offwhite p-5 sm:p-7">
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red">Official syllabus PDFs</p>
                    <h2 id="syllabus-links" className="mt-2 text-xl sm:text-2xl">
                      Download the syllabus for your paper
                    </h2>
                    <p className="mt-1.5 text-sm text-body">
                      Pick your branch: the course page shows the full syllabus and the official PDF download.
                    </p>
                    <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {gateCourses.map((c) => (
                        <li key={c.slug}>
                          <Link
                            href={`/courses/${c.slug}#syllabus`}
                            className="group flex h-full items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-chip transition-all duration-300 ease-smooth hover:-translate-y-0.5 hover:border-red/30 hover:shadow-card"
                          >
                            <span className="h-11 w-11 shrink-0 rounded-xl bg-offwhite">
                              <BranchArt code={c.branch_code} className="h-full w-full" animated={false} />
                            </span>
                            <span className="min-w-0">
                              <span className="block font-display text-sm font-extrabold text-charcoal group-hover:text-red">
                                {c.short_title || c.title}
                              </span>
                              <span className="block text-[11px] font-semibold text-muted">
                                {c.branch_code === "CSE" ? "CS" : c.branch_code} syllabus + PDF →
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link href="/courses#syllabus-downloads" className="btn-primary mt-5 w-full sm:w-auto">
                      See all courses and syllabus PDFs
                    </Link>
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
      </article>

      <ReadNext posts={next} photos={photos} jobs={job} today={today} />

      <FinalCta
        heading="Preparing for GATE with PSU roles in mind?"
        buttonLabel="Talk to us"
        source={`News post: ${post.title}`}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
    </>
  );
}
