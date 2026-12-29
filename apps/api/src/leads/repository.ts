import type { CreateLead, Lead, LeadStatus } from "@tenon/contracts";
import type { Database } from "../db/connection.ts";
import type { Position } from "./cursor.ts";

export type LeadRepository = ReturnType<typeof leadRepository>;

type LeadRow = Omit<Lead, "createdAt"> & { createdAt: Date };

type ListOptions = { status?: LeadStatus; after?: Position; limit: number };

const columns = `id, name, email, message, status, version, created_at AS "createdAt"`;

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

    /**
     * The enquiries that come after a position, newest first. A position, unlike a page number,
     * does not move when new enquiries arrive.
     */
    async list({ status, after, limit }: ListOptions): Promise<{ lead: Lead; at: Position }[]> {
      const { rows } = await database.query<LeadRow & { exactTime: string }>(
        `SELECT ${columns},
                to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "exactTime"
         FROM leads
         WHERE ($1::lead_status IS NULL OR status = $1)
           AND ($2::timestamptz IS NULL OR (created_at, id) < ($2, $3::uuid))
         ORDER BY created_at DESC, id DESC
         LIMIT $4`,
        [status, after?.createdAt, after?.id, limit],
      );
      return rows.map(({ exactTime, ...row }) => ({
        lead: toLead(row),
        at: { createdAt: exactTime, id: row.id },
      }));
    },

    async find(id: string): Promise<Lead | undefined> {
      const { rows } = await database.query<LeadRow>(`SELECT ${columns} FROM leads WHERE id = $1`, [
        id,
      ]);
      return rows.map(toLead)[0];
    },

    /** Returns nothing when there is no such enquiry in this version. */
    async setStatus(id: string, version: number, status: LeadStatus): Promise<Lead | undefined> {
      const { rows } = await database.query<LeadRow>(
        `UPDATE leads SET status = $3, version = version + 1, updated_at = now()
         WHERE id = $1 AND version = $2
         RETURNING ${columns}`,
        [id, version, status],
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
