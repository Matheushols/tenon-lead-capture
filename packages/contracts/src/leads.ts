import { z } from "zod";

export const leadStatus = z.enum([
  "new",
  "contacted",
  "quoted",
  "in_workshop",
  "finished",
  "declined",
]);

export const piece = z.enum(["chair", "sofa", "table", "cabinet", "bed", "other"]);

/** The site reduces each photo before sending it, so these limits are only reached on purpose. */
export const MAX_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 700_000;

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
  piece: piece.default("other"),
});

/** What the form sends. People do not see the last field, so only a bot fills it in. */
export const leadSubmission = createLead.extend({
  website: z.string().optional(),
  /** JPEG files, in base64. */
  photos: z
    .array(
      z
        .base64()
        .startsWith("/9j/", "Use JPEG photos")
        .max(Math.ceil(MAX_PHOTO_BYTES / 3) * 4, "This photo is too large"),
    )
    .max(MAX_PHOTOS, `Send up to ${MAX_PHOTOS} photos`)
    .default([]),
});

/** What the studio can change. What is left out stays as it is. */
export const changeLead = z.object({
  status: leadStatus.optional(),
  /** In pence, so that no fraction is lost. Null removes the quote. */
  quote: z.number("Enter an amount").int().min(0).max(10_000_000, "Use up to £100,000").nullish(),
  notes: text.max(4000, "Use up to 4,000 characters").optional(),
});

export const leadQuery = z.object({
  status: leadStatus.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  /** Text to find in the name, email or message. */
  search: text.max(100).optional(),
  /** The nextCursor of the previous page. */
  cursor: z.string().optional(),
});

export type Piece = z.infer<typeof piece>;
export type LeadStatus = z.infer<typeof leadStatus>;
export type CreateLead = z.infer<typeof createLead>;
/** What a client sends. What has a default can be left out. */
export type LeadSubmission = z.input<typeof leadSubmission>;
export type LeadQuery = z.infer<typeof leadQuery>;
export type ChangeLead = z.infer<typeof changeLead>;

/** An enquiry, as the administrator receives it. */
export type Lead = CreateLead & {
  id: string;
  status: LeadStatus;
  /** In pence. */
  quote: number | null;
  /** Only for the studio. */
  notes: string;
  /** Grows with every change. A change has to name the version it is based on. */
  version: number;
  photoCount: number;
  trackingCode: string;
  createdAt: string;
};

/** The studio at a glance. */
export type LeadSummary = {
  counts: Record<LeadStatus, number>;
  /** When the enquiry that has waited longest arrived. */
  waitingSince: string | null;
  /** The quotes that wait for an answer from the client, in pence. */
  quotedTotal: number;
};

export type Action =
  | "received"
  | "contacted"
  | "quoted"
  | "in_workshop"
  | "finished"
  | "declined"
  | "reopened"
  | "edited"
  | "deleted"
  | "expired";

export type LeadDetails = { lead: Lead; history: { action: Action; occurredAt: string }[] };

export type LeadList = {
  items: Lead[];
  /** Asks for the next page. Null on the last one. */
  nextCursor: string | null;
};
