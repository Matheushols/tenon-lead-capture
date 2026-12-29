import { createHash } from "node:crypto";
import type { CreateLead, Lead, LeadList, LeadQuery, LeadStatus } from "@tenon/contracts";
import { HttpError } from "../http/errors.ts";
import { decodeCursor, encodeCursor } from "./cursor.ts";
import type { LeadRepository } from "./repository.ts";

export const MONTHS_KEPT = 12;

export type LeadService = ReturnType<typeof leadService>;

const notFound = () => new HttpError(404, "This enquiry no longer exists");

const hashContent = ({ name, email, message }: CreateLead) =>
  createHash("sha256")
    .update(JSON.stringify([name, email, message]))
    .digest("hex");

export function leadService(leads: LeadRepository) {
  return {
    /** The key identifies one submission, so the same one sent again is saved once. */
    async receive(lead: CreateLead, key?: string): Promise<void> {
      const contentHash = hashContent(lead);
      if (await leads.insert(lead, key, contentHash)) return;

      // Without a hash, the enquiry was deleted a moment ago: it had been received all the same.
      const savedHash = key && (await leads.contentHashOf(key));
      if (savedHash && savedHash !== contentHash) {
        throw new HttpError(422, "This Idempotency-Key was already used for another enquiry");
      }
    },

    async list({ status, limit, cursor }: LeadQuery): Promise<LeadList> {
      const after = cursor === undefined ? undefined : decodeCursor(cursor);
      if (cursor !== undefined && !after) throw new HttpError(400, "The cursor is not valid");

      // One more than asked for, to know whether there is a next page.
      const found = await leads.list({ status, after, limit: limit + 1 });
      const page = found.slice(0, limit);
      const last = page.at(-1);
      return {
        items: page.map(({ lead }) => lead),
        nextCursor: last && found.length > limit ? encodeCursor(last.at) : null,
      };
    },

    /** The version is the one the administrator was looking at. */
    async changeStatus(id: string, version: number, status: LeadStatus): Promise<Lead> {
      const changed = await leads.setStatus(id, version, status);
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
