import type { CreateLead, LeadList } from "@tenon/contracts";
import type { LeadRepository } from "./repository.ts";

export type LeadService = ReturnType<typeof leadService>;

const LIST_LIMIT = 200;

export function leadService(leads: LeadRepository) {
  return {
    async receive(lead: CreateLead): Promise<void> {
      await leads.insert(lead);
    },

    async list(): Promise<LeadList> {
      return { items: await leads.newest(LIST_LIMIT) };
    },
  };
}
