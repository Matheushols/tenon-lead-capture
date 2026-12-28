import { expect, test } from "vitest";
import { migrate } from "../src/db/migrate.ts";
import { createTestDatabase } from "./database.ts";

const database = await createTestDatabase();
await migrate(database);

const insert = "INSERT INTO leads (name, email, message) VALUES ($1, 'helena@example.com', $2)";

test("the database itself refuses an enquiry without a name or with a short message", async () => {
  await expect(database.query(insert, ["  ", "A message long enough"])).rejects.toThrow(/check/);
  await expect(database.query(insert, ["Helena", "Too short"])).rejects.toThrow(/check/);
});
