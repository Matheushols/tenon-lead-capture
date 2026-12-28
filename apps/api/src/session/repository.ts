import type { Database } from "../db/connection.ts";

export type SessionRepository = ReturnType<typeof sessionRepository>;

export function sessionRepository(database: Database) {
  return {
    async insert(tokenHash: string, hours: number): Promise<void> {
      // Signing in is rare enough to be the moment to clean up.
      await database.query("DELETE FROM sessions WHERE expires_at <= now()");
      await database.query(
        "INSERT INTO sessions (token_hash, expires_at) VALUES ($1, now() + make_interval(hours => $2))",
        [tokenHash, hours],
      );
    },
  };
}
