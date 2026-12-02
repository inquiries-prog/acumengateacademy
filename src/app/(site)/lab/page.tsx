import type { Metadata } from "next";
import LabHub from "@/components/lab/LabHub";
import Reveal from "@/components/ui/Reveal";
import { getConceptLabs, getPageSeo } from "@/lib/content";

/** Content comes from the database; see the note on the homepage. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/lab");
  return {
    title: seo?.meta_title ? { absolute: seo.meta_title } : "Concept Lab",
    description: seo?.meta_description,
    alternates: { canonical: "/lab" },
  };
}

/**
 * The Concept Lab hub (/lab): every interactive simulator, filterable by
 * branch, with the ones still being built shown as "coming next".
 */
export default async function LabHubPage() {
  const labs = await getConceptLabs();
  const liveCount = labs.filter((l) => l.status === "live").length;

  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-offwhite">
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-red/10 blur-3xl" />
        <div className="container-site relative py-14 md:py-20">
          <Reveal className="max-w-3xl">
            <p className="eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" />
              Concept Lab
            </p>
            <h1 className="mt-5 text-display-lg text-charcoal">See the theory work.</h1>
            <p className="lede mt-5">
              Interactive simulators for the GATE topics students find hardest to picture. Move a slider and watch the
              physics respond - with every formula shown using your numbers, exactly as you would solve it in the exam.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {[`${liveCount} lab${liveCount === 1 ? "" : "s"} live, more every month`, "Free, no sign-up", "Works on your phone"].map((t) => (
                <li key={t} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm font-semibold text-charcoal shadow-chip">
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container-site">
          <LabHub labs={labs} />
        </div>
      </section>
    </>
  );
}
