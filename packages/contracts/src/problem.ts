import type { Lead } from "./leads.ts";

/** Body of every error answer, as described in RFC 9457. */
export type Problem = {
  type: string;
  title: string;
  status: number;
  /** Messages for each invalid field. */
  errors?: Record<string, string[]>;
  /** With 412, the enquiry as it is now. */
  current?: Lead;
};
