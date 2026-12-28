import type { CreateLead, Lead } from "@tenon/contracts";
import type { Database } from "../db/connection.ts";

export type LeadRepository = ReturnType<typeof leadRepository>;

type LeadRow = Omit<Lead, "createdAt"> & { createdAt: Date };

const columns = `id, name, email, message, status, created_at AS "createdAt"`;

const toLead = (row: LeadRow): Lead => ({ ...row, createdAt: row.createdAt.toISOString() });

export function leadRepository(database: Database) {
  return {
    async insert({ name, email, message }: CreateLead): Promise<void> {
      await database.query("INSERT INTO leads (name, email, message) VALUES ($1, $2, $3)", [
        name,
        email,
        message,
      ]);
    },

    async newest(limit: number): Promise<Lead[]> {
      const { rows } = await database.query<LeadRow>(
        `SELECT ${columns} FROM leads ORDER BY created_at DESC, id DESC LIMIT $1`,
        [limit],
      );
      return rows.map(toLead);
    },
  };
}
