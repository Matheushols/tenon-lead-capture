import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Database } from "./connection.ts";

export const migrationsFolder = join(import.meta.dirname, "../../migrations");

// Any number, as long as every runner uses the same one.
const LOCK = 7_316_001;

/** Applies, in order, the files that this database does not have yet. Returns their names. */
export async function migrate(database: Database, folder = migrationsFolder): Promise<string[]> {
  const files = (await readdir(folder)).filter((file) => file.endsWith(".sql")).sort();
  const applied: string[] = [];
  const client = await database.connect();

  try {
    // A second runner waits here, and then finds nothing left to do.
    await client.query("SELECT pg_advisory_lock($1)", [LOCK]);
    await client.query(
      `CREATE TABLE IF NOT EXISTS migrations (
         name varchar(100) PRIMARY KEY,
         applied_at timestamptz NOT NULL DEFAULT now()
       )`,
    );
    const { rows } = await client.query<{ name: string }>("SELECT name FROM migrations");
    const known = new Set(rows.map((row) => row.name));

    for (const file of files.filter((name) => !known.has(name))) {
      const sql = await readFile(join(folder, file), "utf8");
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO migrations (name) VALUES ($1)", [file]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw new Error(`Migration ${file} failed`, { cause: error });
      }
      applied.push(file);
    }
    return applied;
  } finally {
    // Closing the connection also releases the lock.
    client.release(true);
  }
}
