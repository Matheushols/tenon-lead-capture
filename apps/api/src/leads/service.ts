import type { CreateLead, Lead, LeadList, LeadStatus } from "@tenon/contracts";
import { HttpError } from "../http/errors.ts";
import type { LeadRepository } from "./repository.ts";

export type LeadService = ReturnType<typeof leadService>;

const LIST_LIMIT = 200;

const notFound = () => new HttpError(404, "This enquiry no longer exists");

export function leadService(leads: LeadRepository) {
  return {
    async receive(lead: CreateLead): Promise<void> {
      await leads.insert(lead);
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
