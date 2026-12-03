import { LABS } from "@/lib/labs";
import { labOgCard, OG_SIZE } from "@/lib/lab/og-card";

/** The link preview for the Concept Lab hub (/lab). */
export const dynamic = "force-static";
export const alt = "Acumen Concept Lab - free interactive GATE simulators";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const live = LABS.filter((l) => l.status === "live").length;
  return labOgCard({
    eyebrow: "Acumen Concept Lab",
    title: "See the GATE theory work.",
    tagline: "Interactive simulators for control, signals, machines, fluids and more - each with official GATE questions.",
    chips: ["Free · No sign-up", `${live} interactive labs`, "GATE EE · EC · CE"],
  });
}
