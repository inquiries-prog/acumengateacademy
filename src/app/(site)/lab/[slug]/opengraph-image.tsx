import { labDef, LABS } from "@/lib/labs";
import { pyqSummary } from "@/lib/lab/pyq";
import { PYQS } from "@/lib/lab/pyqs";
import { labOgCard, OG_SIZE } from "@/lib/lab/og-card";

/**
 * The link preview for one lab. Built from the code's lab list (not the
 * database) so every card is generated once at build with no network call.
 */
export const alt = "Acumen Concept Lab - free interactive GATE simulator";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return LABS.filter((l) => l.status === "live").map((l) => ({ slug: l.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lab = labDef(slug);
  const pyqs = PYQS[slug] ?? [];
  const chips = [
    "Free · Interactive",
    ...(lab ? [`GATE ${lab.branches.join(" · ")}`] : []),
    // A count reads well from 3 up; below that "2 PYQs" just looks thin.
    ...(pyqs.length >= 3 ? [`${pyqSummary(pyqs).count} official PYQs`] : pyqs.length ? ["Official GATE PYQs"] : []),
  ];
  return labOgCard({
    eyebrow: "Concept Lab",
    title: lab?.title ?? "GATE Concept Lab",
    tagline: lab?.tagline ?? "Interactive GATE simulators with official previous-year questions.",
    chips,
  });
}
