import type { LeadStatus, Piece } from "./leads.ts";

/** The answer to a new enquiry. */
export type Receipt = { received: true; trackingCode: string };

/** What anyone with the code can see. It has nothing that says whose piece it is. */
export type Tracking = {
  piece: Piece;
  status: LeadStatus;
  /** In pence. Only once the studio has sent it. */
  quote: number | null;
  receivedAt: string;
};

/** People type the code in many ways. */
export function normaliseTrackingCode(text: string): string {
  return text.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

export function formatTrackingCode(code: string): string {
  return code.match(/.{1,4}/g)?.join("-") ?? "";
}
