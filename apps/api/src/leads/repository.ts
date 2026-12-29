import {
  type Action,
  type ChangeLead,
  type CreateLead,
  type Lead,
  leadStatus,
  type LeadStatus,
  type LeadSummary,
} from "@tenon/contracts";
import type { Database } from "../db/connection.ts";
import type { Position } from "./cursor.ts";

export type LeadRepository = ReturnType<typeof leadRepository>;

type LeadRow = Omit<Lead, "createdAt"> & { createdAt: Date };

type ListOptions = { status?: LeadStatus; search?: string; after?: Position; limit: number };

/** So that % and _ are found as they were typed. */
const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

const columns = `id, name, email, message, piece, status, quote, notes, version,
  (SELECT count(*)::int FROM lead_photos WHERE lead_id = id) AS "photoCount",
  tracking_code AS "trackingCode", created_at AS "createdAt"`;

const toLead = (row: LeadRow): Lead => ({ ...row, createdAt: row.createdAt.toISOString() });

const received: Action = "received";
const deleted: Action = "deleted";
const expired: Action = "expired";

/**
 * Each change and its entry in the activity log are one statement, so that one is never saved
 * without the other.
 */
export function leadRepository(database: Database) {
  return {
    /** Returns the tracking code, or nothing when an enquiry with this key already exists. */
    async insert(
      { name, email, message, piece }: CreateLead,
      photos: Buffer[],
      key: string | undefined,
      contentHash: string,
    ): Promise<string | undefined> {
      const { rows } = await database.query<{ code: string }>(
        `WITH saved AS (
           INSERT INTO leads (name, email, message, idempotency_key, content_hash, piece)
           VALUES ($1, $2, $3, $4, $5, $7)
           ON CONFLICT (idempotency_key) DO NOTHING
           RETURNING id, tracking_code
         ), pictures AS (
           INSERT INTO lead_photos (lead_id, position, content)
           SELECT id, place - 1, content
           FROM saved, unnest($8::bytea[]) WITH ORDINALITY AS photo (content, place)
         ), logged AS (
           INSERT INTO activity_log (lead_id, action) SELECT id, $6 FROM saved
         )
         SELECT tracking_code AS code FROM saved`,
        [name, email, message, key, contentHash, received, piece, photos],
      );
      return rows[0]?.code;
    },

    async photo(id: string, position: number): Promise<Buffer | undefined> {
      const { rows } = await database.query<{ content: Buffer }>(
        "SELECT content FROM lead_photos WHERE lead_id = $1 AND position = $2",
        [id, position],
      );
      return rows[0]?.content;
    },

    async submission(key: string): Promise<{ hash: string; code: string } | undefined> {
      const { rows } = await database.query<{ hash: string; code: string }>(
        `SELECT content_hash AS hash, tracking_code AS code
         FROM leads WHERE idempotency_key = $1`,
        [key],
      );
      return rows[0];
    },

    async findByCode(code: string): Promise<Lead | undefined> {
      const { rows } = await database.query<LeadRow>(
        `SELECT ${columns} FROM leads WHERE tracking_code = $1`,
        [code],
      );
      return rows.map(toLead)[0];
    },

    /**
     * The enquiries that come after a position, newest first. A position, unlike a page number,
     * does not move when new enquiries arrive.
     */
    async list({
      status,
      search,
      after,
      limit,
    }: ListOptions): Promise<{ lead: Lead; at: Position }[]> {
      const { rows } = await database.query<LeadRow & { exactTime: string }>(
        `SELECT ${columns},
                to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "exactTime"
         FROM leads
         WHERE ($1::lead_status IS NULL OR status = $1)
           AND ($2::timestamptz IS NULL OR (created_at, id) < ($2, $3::uuid))
         AND ($5::text IS NULL OR concat_ws(' ', name, email, message) ILIKE $5)
         ORDER BY created_at DESC, id DESC
         LIMIT $4`,
        [status, after?.createdAt, after?.id, limit, search && `%${escapeLike(search)}%`],
      );
      return rows.map(({ exactTime, ...row }) => ({
        lead: toLead(row),
        at: { createdAt: exactTime, id: row.id },
      }));
    },

    async summary(): Promise<LeadSummary> {
      const { rows } = await database.query<{
        status: LeadStatus;
        count: number;
        oldest: Date;
        quoted: number;
      }>(
        `SELECT status, count(*)::int AS count, min(created_at) AS oldest,
                coalesce(sum(quote), 0)::float8 AS quoted
         FROM leads GROUP BY status`,
      );
      const of = (status: LeadStatus) => rows.find((row) => row.status === status);
      const counts = Object.fromEntries(
        leadStatus.options.map((status) => [status, of(status)?.count ?? 0]),
      ) as LeadSummary["counts"];
      return {
        counts,
        waitingSince: of("new")?.oldest.toISOString() ?? null,
        quotedTotal: of("quoted")?.quoted ?? 0,
      };
    },

    async history(id: string): Promise<{ action: Action; occurredAt: string }[]> {
      const { rows } = await database.query<{ action: Action; at: Date }>(
        "SELECT action, occurred_at AS at FROM activity_log WHERE lead_id = $1 ORDER BY id",
        [id],
      );
      return rows.map(({ action, at }) => ({ action, occurredAt: at.toISOString() }));
    },

    async find(id: string): Promise<Lead | undefined> {
      const { rows } = await database.query<LeadRow>(`SELECT ${columns} FROM leads WHERE id = $1`, [
        id,
      ]);
      return rows.map(toLead)[0];
    },

    /** Returns nothing when there is no such enquiry in this version. */
    async change(
      id: string,
      version: number,
      { status, quote, notes }: ChangeLead,
      action: Action,
    ): Promise<Lead | undefined> {
      const { rows } = await database.query<LeadRow>(
        `WITH changed AS (
           UPDATE leads
           SET status = coalesce($4, status),
               quote = CASE WHEN $5 THEN $6 ELSE quote END,
               notes = coalesce($7, notes),
               version = version + 1,
               updated_at = now()
           WHERE id = $1 AND version = $2
           RETURNING *
         ), logged AS (
           INSERT INTO activity_log (lead_id, action) SELECT id, $3 FROM changed
         )
         SELECT ${columns} FROM changed`,
        [id, version, action, status, quote !== undefined, quote, notes],
      );
      return rows.map(toLead)[0];
    },

    /** Returns whether the enquiry existed. */
    async remove(id: string): Promise<boolean> {
      const { rowCount } = await database.query(
        `WITH gone AS (DELETE FROM leads WHERE id = $1 RETURNING id)
         INSERT INTO activity_log (lead_id, action) SELECT id, $2 FROM gone`,
        [id, deleted],
      );
      return rowCount === 1;
    },

    /** Returns how many enquiries were removed. */
    async removeOlderThan(months: number): Promise<number> {
      const { rowCount } = await database.query(
        `WITH gone AS (
           DELETE FROM leads WHERE created_at < now() - make_interval(months => $1) RETURNING id
         )
         INSERT INTO activity_log (lead_id, action) SELECT id, $2 FROM gone`,
        [months, expired],
      );
      return rowCount ?? 0;
    },
  };
}
