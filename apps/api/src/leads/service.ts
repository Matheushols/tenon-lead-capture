import type { CreateLead } from "@tenon/contracts";
import type { LeadRepository } from "./repository.ts";

export type LeadService = ReturnType<typeof leadService>;

export function leadService(leads: LeadRepository) {
  return {
    async receive(lead: CreateLead): Promise<void> {
      await leads.insert(lead);
    },
  };
}
