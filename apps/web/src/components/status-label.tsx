import type { LeadStatus } from "@tenon/contracts";

/** What still waits for an answer stands out. What was answered steps back. */
export function StatusLabel({ status }: { status: LeadStatus }) {
  return status === "new" ? (
    <span className="rounded-sm bg-straw px-2.5 py-1 font-medium">New</span>
  ) : (
    <span className="rounded-sm border border-line px-2.5 py-1 text-muted">
      {status === "contacted" ? "Contacted" : status.replace("_", " ")}
    </span>
  );
}
