import type { Action, LeadStatus, Piece } from "@tenon/contracts";

export const stageLabel: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  quoted: "Quoted",
  in_workshop: "In workshop",
  finished: "Finished",
  declined: "Declined",
};

export const pieceLabel: Record<Piece, string> = {
  chair: "Chair",
  sofa: "Sofa",
  table: "Table",
  cabinet: "Cabinet",
  bed: "Bed",
  other: "Something else",
};

export const actionLabel: Record<Action, string> = {
  received: "Enquiry received",
  contacted: "Client contacted",
  quoted: "Quote sent",
  in_workshop: "Work started",
  finished: "Work finished",
  declined: "Enquiry declined",
  reopened: "Moved back to new",
  edited: "Quote or notes changed",
  deleted: "Deleted",
  expired: "Removed for its age",
};

const money = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  trailingZeroDisplay: "stripIfInteger",
});
const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" });
const moment = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export const formatMoney = (pence: number) => money.format(pence / 100);
export const formatDay = (date: string) => day.format(new Date(date));
export const formatMoment = (date: string) => moment.format(new Date(date));

/** Whole days since then, in words. */
export function formatAge(date: string, now = Date.now()): string {
  const days = Math.floor((now - Date.parse(date)) / 86_400_000);
  if (days <= 0) return "today";
  return days === 1 ? "1 day" : `${days} days`;
}
