import Link from "next/link";
import LabArt from "@/components/lab/LabArt";
import Reveal from "@/components/ui/Reveal";
import type { LabListing } from "@/lib/content";

/**
 * Homepage teaser for the Concept Lab (client decision, Dec 2026: promote it
 * with a homepage section). A dark "lab zone" band, so it reads as a doorway
 * into the lab rather than another white card row. Shows a few labs as
 * real links - beginner ones first, then a workbench - and sends everyone
 * else to the hub.
 */
export default function ConceptLabSection({ labs }: { labs: LabListing[] }) {
  const live = labs.filter((l) => l.status === "live");
  if (live.length === 0) return null;
  const pick = [
    ...live.filter((l) => l.level === "beginner").slice(0, 3),
    ...live.filter((l) => l.slug.includes("workbench")).slice(0, 1),
  ].slice(0, 4);

  return (
    <section aria-labelledby="home-lab" data-lab-promo className="relative overflow-hidden bg-[#121011] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid-texture opacity-[0.05]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-red/20 blur-3xl" />

      <div className="container-site relative grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal>
          <p className="eyebrow">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red" aria-hidden="true" />
            New · Concept Lab
          </p>
          <h2 id="home-lab" className="mt-5 font-display text-display-md font-extrabold leading-tight text-white">
            See the GATE theory <span className="text-red">work</span> - free.
          </h2>
          <p className="mt-4 max-w-lg text-[15.5px] leading-relaxed text-white/65">
            Interactive simulators for the topics students find hardest to picture. Move a slider, watch the result
            respond, and see every formula worked out with your numbers - then try the official GATE questions on that
            topic.
          </p>
          <ul className="mt-6 grid max-w-md gap-2 text-sm font-semibold text-white/80">
            <li>✓ {live.length} labs across EE, EC and CE</li>
            <li>✓ Official GATE 2022-2026 questions with answers</li>
            <li>✓ No sign-up, works on your phone</li>
          </ul>
          <Link href="/lab" className="btn-primary mt-8">
            Open the Concept Lab <span aria-hidden="true">→</span>
          </Link>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2">
          {pick.map((l, i) => (
            <Reveal key={l.slug} delay={i * 80} variant="scale">
              <Link
                href={`/lab/${l.slug}`}
                className="group block h-full overflow-hidden rounded-2xl bg-white/[0.045] ring-1 ring-white/10 transition-all duration-300 hover:-translate-y-1 hover:ring-red/40"
              >
                <div className="aspect-[32/15] bg-charcoal">
                  <LabArt slug={l.slug} subject={l.subject} />
                </div>
                <div className="p-4">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-red">
                    {l.subject} · GATE {l.branches.join(", ")}
                  </p>
                  <p className="mt-1 font-display text-[15px] font-bold leading-snug group-hover:text-red">{l.title}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
