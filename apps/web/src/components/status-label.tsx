import type { LeadStatus } from "@tenon/contracts";
import { stageLabel } from "@/lib/labels";

/** What waits for the studio stands out. What is over steps back. */
const looks: Record<LeadStatus, string> = {
  new: "bg-marigold text-ink",
  contacted: "bg-marigold-soft text-ink",
  quoted: "bg-[#e9dcf2] text-plum",
  in_workshop: "bg-plum text-white",
  finished: "bg-leaf-soft text-leaf",
  declined: "bg-line text-ink",
};

export function StatusLabel({ status }: { status: LeadStatus }) {
  return (
    <span className={`rounded-full px-3 py-1 font-semibold whitespace-nowrap ${looks[status]}`}>
      {stageLabel[status]}
    </span>
  );
}
