import type { CreateLead, Lead, LeadStatus } from "@tenon/contracts";
import type { Database } from "../db/connection.ts";

export type LeadRepository = ReturnType<typeof leadRepository>;

type LeadRow = Omit<Lead, "createdAt"> & { createdAt: Date };

const columns = `id, name, email, message, status, created_at AS "createdAt"`;

const toLead = (row: LeadRow): Lead => ({ ...row, createdAt: row.createdAt.toISOString() });

export function leadRepository(database: Database) {
  return {
    /** Returns false when an enquiry with this key already exists. */
    async insert(
      { name, email, message }: CreateLead,
      key: string | undefined,
      contentHash: string,
    ): Promise<boolean> {
      const { rowCount } = await database.query(
        `INSERT INTO leads (name, email, message, idempotency_key, content_hash)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (idempotency_key) DO NOTHING`,
        [name, email, message, key, contentHash],
      );
      return rowCount === 1;
    },

    async contentHashOf(key: string): Promise<string | undefined> {
      const { rows } = await database.query<{ hash: string }>(
        "SELECT content_hash AS hash FROM leads WHERE idempotency_key = $1",
        [key],
      );
      return rows[0]?.hash;
    },

    async newest(limit: number): Promise<Lead[]> {
      const { rows } = await database.query<LeadRow>(
        `SELECT ${columns} FROM leads ORDER BY created_at DESC, id DESC LIMIT $1`,
        [limit],
      );
      return rows.map(toLead);
    },

    /** Returns nothing when the enquiry does not exist. */
    async setStatus(id: string, status: LeadStatus): Promise<Lead | undefined> {
      const { rows } = await database.query<LeadRow>(
        `UPDATE leads SET status = $2, updated_at = now() WHERE id = $1 RETURNING ${columns}`,
        [id, status],
      );
      return rows.map(toLead)[0];
    },

    /** Returns whether the enquiry existed. */
    async remove(id: string): Promise<boolean> {
      const { rowCount } = await database.query("DELETE FROM leads WHERE id = $1", [id]);
      return rowCount === 1;
    },
  };
}
