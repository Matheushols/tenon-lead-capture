import { afterAll } from "vitest";
import { connect, type Database } from "../src/db/connection.ts";

/** Creates an empty database for the test file, on the server that DATABASE_URL points to. */
export async function createTestDatabase(): Promise<Database> {
  const url = new URL(
    process.env.DATABASE_URL ?? "postgres://tenon:change-me@localhost:5432/tenon",
  );
  // Files that run at the same time have different numbers.
  const name = `tenon_test_${process.env.VITEST_POOL_ID ?? "0"}`;

  const server = connect(url.href);
  await server.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await server.query(`CREATE DATABASE ${name}`);
  await server.end();

  url.pathname = name;
  const database = connect(url.href);
  afterAll(() => database.end());
  return database;
}
