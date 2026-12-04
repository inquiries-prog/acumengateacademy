"use client";

import { GiftIcon } from "@/components/site/DemoHooks";
import { useSiteUI } from "@/components/site/SiteUI";

/**
 * "Try a free class" from inside a lab: opens the demo drawer with the lab's
 * branch already picked, and tags the lead with where it came from so the
 * team can see which labs bring students in.
 */
export default function LabDemoButton({
  source,
  branch,
  label = "Try a free class",
  variant = "solid",
  className = "",
}: {
  source: string;
  branch?: string;
  label?: string;
  variant?: "solid" | "ghost";
  className?: string;
}) {
  const { openDemo } = useSiteUI();
  return (
    <button
      type="button"
      onClick={() => openDemo(source, branch ? { branch } : undefined)}
      className={`inline-flex items-center justify-center gap-2 rounded-full text-sm font-bold transition-all ${
        variant === "solid"
          ? "bg-red px-5 py-2.5 text-white shadow-red-glow hover:-translate-y-0.5 hover:bg-red-dark"
          : "bg-white/[0.07] px-4 py-2 text-white/85 ring-1 ring-white/15 hover:bg-white/[0.12] hover:text-white"
      } ${className}`}
    >
      <GiftIcon size={15} />
      {label}
    </button>
  );
}
