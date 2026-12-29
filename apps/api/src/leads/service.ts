import { createHash, randomBytes } from "node:crypto";
import type {
  ChangeLead,
  CreateLead,
  Lead,
  LeadDetails,
  LeadList,
  LeadQuery,
  LeadSummary,
  Tracking,
} from "@tenon/contracts";
import { HttpError } from "../http/errors.ts";
import { decodeCursor, encodeCursor } from "./cursor.ts";
import type { LeadRepository } from "./repository.ts";

export const MONTHS_KEPT = 12;

export type LeadService = ReturnType<typeof leadService>;

const notFound = () => new HttpError(404, "This enquiry no longer exists");

/** Looks like a tracking code, and belongs to nothing. */
export const inventedCode = () => randomBytes(6).toString("hex").toUpperCase();

const hashContent = ({ name, email, message, piece }: CreateLead, photos: string[]) =>
  createHash("sha256")
    .update(JSON.stringify([name, email, message, piece, photos]))
    .digest("hex");

const withoutUndefined = <T extends object>(value: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as Partial<T>;

export function leadService(leads: LeadRepository) {
  return {
    /**
     * Returns the code to follow the enquiry. The key identifies one submission, so the same one
     * sent again is saved once and gets the same code.
     */
    async receive(lead: CreateLead, photos: string[], key?: string): Promise<string> {
      const contentHash = hashContent(lead, photos);
      const files = photos.map((photo) => Buffer.from(photo, "base64"));
      const code = await leads.insert(lead, files, key, contentHash);
      if (code) return code;

      const saved = key && (await leads.submission(key));
      // The enquiry was deleted a moment ago, but it had been received all the same.
      if (!saved) return inventedCode();
      if (saved.hash !== contentHash) {
        throw new HttpError(422, "This Idempotency-Key was already used for another enquiry");
      }
      return saved.code;
    },

    async track(code: string): Promise<Tracking> {
      const lead = await leads.findByCode(code);
      if (!lead) throw new HttpError(404, "We could not find an enquiry with this code");
      const { piece, status, quote, createdAt } = lead;
      // Before that, the amount may be a draft.
      const sent = ["quoted", "in_workshop", "finished"].includes(status);
      return { piece, status, quote: sent ? quote : null, receivedAt: createdAt };
    },

    async list({ status, search, limit, cursor }: LeadQuery): Promise<LeadList> {
      const after = cursor === undefined ? undefined : decodeCursor(cursor);
      if (cursor !== undefined && !after) throw new HttpError(400, "The cursor is not valid");

      // One more than asked for, to know whether there is a next page.
      const found = await leads.list({ status, search, after, limit: limit + 1 });
      const page = found.slice(0, limit);
      const last = page.at(-1);
      return {
        items: page.map(({ lead }) => lead),
        nextCursor: last && found.length > limit ? encodeCursor(last.at) : null,
      };
    },

    async photo(id: string, position: number): Promise<Buffer> {
      const photo = await leads.photo(id, position);
      if (!photo) throw new HttpError(404, "This photo no longer exists");
      return photo;
    },

    async summary(): Promise<LeadSummary> {
      return leads.summary();
    },

    async details(id: string): Promise<LeadDetails> {
      const lead = await leads.find(id);
      if (!lead) throw notFound();
      return { lead, history: await leads.history(id) };
    },

    /** The version is the one the administrator was looking at. */
    async change(id: string, version: number, change: ChangeLead): Promise<Lead> {
      const before = await leads.find(id);
      if (!before) throw notFound();

      const { status, quote } = { ...before, ...withoutUndefined(change) };
      if (before.version === version && status === "quoted" && quote === null) {
        throw new HttpError(400, "A quoted enquiry needs an amount", {
          errors: { quote: ["Enter the amount of the quote"] },
        });
      }

      const moved = status !== before.status;
      const action = !moved ? "edited" : status === "new" ? "reopened" : status;
      const changed = await leads.change(id, version, change, action);
      if (changed) return changed;

      const current = await leads.find(id);
      if (!current) throw notFound();
      throw new HttpError(412, "Someone else changed this enquiry", { current });
    },

    async remove(id: string): Promise<void> {
      if (!(await leads.remove(id))) throw notFound();
    },

    /** Personal data is not kept for ever. Returns how many enquiries were removed. */
    async removeOld(): Promise<number> {
      return leads.removeOlderThan(MONTHS_KEPT);
    },
  };
}
