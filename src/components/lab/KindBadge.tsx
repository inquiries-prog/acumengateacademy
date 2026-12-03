import { LAB_KINDS, type LabKind } from "@/lib/labs";

/** "Topic lab" / "Hardware mission" / "Engineering workbench" pill, one colour per kind. */
export default function KindBadge({ kind, className = "" }: { kind: LabKind; className?: string }) {
  const tone =
    kind === "workbench"
      ? "bg-amber-300/15 text-amber-200 ring-amber-300/30"
      : kind === "mission"
        ? "bg-sky-300/15 text-sky-200 ring-sky-300/30"
        : "bg-red/15 text-[#FF8A8D] ring-red/30";
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wide ring-1 ${tone} ${className}`}>
      {LAB_KINDS[kind].label}
    </span>
  );
}
