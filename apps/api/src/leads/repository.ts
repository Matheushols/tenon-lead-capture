import type { CreateLead } from "@tenon/contracts";
import type { Database } from "../db/connection.ts";

export type LeadRepository = ReturnType<typeof leadRepository>;

export function leadRepository(database: Database) {
  return {
    async insert({ name, email, message }: CreateLead): Promise<void> {
      await database.query("INSERT INTO leads (name, email, message) VALUES ($1, $2, $3)", [
        name,
        email,
        message,
      ]);
    },
  };
}
