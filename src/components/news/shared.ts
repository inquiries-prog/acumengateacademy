import { NEWS_CATEGORIES } from "@/lib/defaults";
import type { NewsPost } from "@/lib/types";

/** Real classroom photos, for Acumen stories posted without a picture. */
const CLASSROOM = ["whiteboard-class", "study-group", "digital-board-class", "study-room"].map((f) => `/assets/campus/${f}.jpg`);

/** The photo a story without a picture gets: the same one on the News page and its own page. */
export function classroomPhoto(slug: string, posts: Pick<NewsPost, "slug" | "category">[]) {
  const n = posts.filter((p) => p.category === "acumen" || p.category === "results").findIndex((p) => p.slug === slug);
  return n < 0 ? undefined : CLASSROOM[n % CLASSROOM.length];
}

/** Squared notebook paper. */
export const SQUARED = "[background-image:linear-gradient(rgba(35,31,32,0.055)_1px,transparent_1px),linear-gradient(to_right,rgba(35,31,32,0.055)_1px,transparent_1px)] [background-size:26px_26px]";

export const labelOf = (p: Pick<NewsPost, "category">) => NEWS_CATEGORIES.find((c) => c.key === p.category)?.label ?? "Update";
