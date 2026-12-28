import { createHash } from "node:crypto";
import type { CreateLead, Lead, LeadList, LeadStatus } from "@tenon/contracts";
import { HttpError } from "../http/errors.ts";
import type { LeadRepository } from "./repository.ts";

export type LeadService = ReturnType<typeof leadService>;

const LIST_LIMIT = 200;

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

    async list(): Promise<LeadList> {
      return { items: await leads.newest(LIST_LIMIT) };
    },

    async changeStatus(id: string, status: LeadStatus): Promise<Lead> {
      const lead = await leads.setStatus(id, status);
      if (!lead) throw notFound();
      return lead;
    },

    async remove(id: string): Promise<void> {
      if (!(await leads.remove(id))) throw notFound();
    },
  };
}
