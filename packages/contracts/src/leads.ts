import { z } from "zod";

export const leadStatus = z.enum(["new", "contacted"]);

// PostgreSQL cannot store the null character in text.
const text = z
  .string("This field is required")
  .refine((value) => !value.includes("\0"), "Remove the invalid character")
  .trim();

export const createLead = z.object({
  name: text.min(1, "Enter your name").max(100, "Use up to 100 characters"),
  email: text.max(254, "Use up to 254 characters").pipe(z.email("Enter a valid email address")),
  message: text
    .min(10, "Tell us a little more, at least 10 characters")
    .max(2000, "Use up to 2,000 characters"),
});

/** What the form sends. People do not see the last field, so only a bot fills it in. */
export const leadSubmission = createLead.extend({ website: z.string().optional() });

export const changeLead = z.object({ status: leadStatus });

export const leadQuery = z.object({
  status: leadStatus.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  /** The nextCursor of the previous page. */
  cursor: z.string().optional(),
});

export type LeadStatus = z.infer<typeof leadStatus>;
export type CreateLead = z.infer<typeof createLead>;
export type LeadSubmission = z.infer<typeof leadSubmission>;
export type LeadQuery = z.infer<typeof leadQuery>;
export type ChangeLead = z.infer<typeof changeLead>;

/** An enquiry, as the administrator receives it. */
export type Lead = CreateLead & {
  id: string;
  status: LeadStatus;
  /** Grows with every change. A change has to name the version it is based on. */
  version: number;
  createdAt: string;
};

export type LeadList = {
  items: Lead[];
  /** Asks for the next page. Null on the last one. */
  nextCursor: string | null;
};
