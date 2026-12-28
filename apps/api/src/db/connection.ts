import pg from "pg";

export type Database = pg.Pool;

export function connect(url: string): Database {
  const pool = new pg.Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
  // Without a listener, losing an idle connection would stop the process.
  pool.on("error", (error) => console.error(`Database connection lost: ${error.message}`));
  return pool;
}
