import type { Metadata } from "next";
import NewsBoard from "@/components/news/NewsBoard";
import FinalCta from "@/components/site/FinalCta";
import { getKeyDates, getNewsPosts, getPageSeo } from "@/lib/content";
import { todayInIndia } from "@/lib/jobs";
import { readingMinutes } from "@/lib/utils";

/**
 * Content comes from the database, so this page must not stay frozen at the
 * value it had when the site was built (SRS 9.3 - no content change may need a
 * redeploy). Saving in the admin panel calls revalidatePath for an instant
 * update; this is the safety net for anything that changes the database by
 * another route.
 */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/news");
  return {
    title: seo?.meta_title ? { absolute: seo.meta_title } : undefined,
    description: seo?.meta_description,
    alternates: { canonical: "/news" },
  };
}

/**
 * News & Updates (SRS 7.3).
 *
 * The strategy is to rank fast on PSU/government recruitment notifications and
 * bring in GATE-relevant traffic. The publishing flow in the admin panel is
 * deliberately minimal (title, excerpt, content, publish) because a stale news
 * page is worse than no news page, so posting has to stay low-friction.
 */
export default async function NewsPage() {
  const [posts, dates] = await Promise.all([getNewsPosts(), getKeyDates()]);
  // The list never shows a post's body, so it isn't sent to the browser.
  const items = posts.map(({ content, ...post }) => ({ ...post, minutes: readingMinutes(content) }));

  return (
    <>
      <NewsBoard posts={items} dates={dates} today={todayInIndia()} />
      <FinalCta source="News page CTA" />
    </>
  );
}
