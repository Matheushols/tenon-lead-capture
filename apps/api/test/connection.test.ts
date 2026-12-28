import { expect, test } from "vitest";
import { createTestDatabase } from "./database.ts";

const database = await createTestDatabase();

test("PostgreSQL answers", async () => {
  const { rows } = await database.query("SELECT 1 AS one");

  expect(rows).toEqual([{ one: 1 }]);
});
