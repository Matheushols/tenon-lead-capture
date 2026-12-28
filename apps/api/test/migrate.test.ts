import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, expect, onTestFinished, test } from "vitest";
import { migrate } from "../src/db/migrate.ts";
import { createTestDatabase } from "./database.ts";

const database = await createTestDatabase();

beforeEach(async () => {
  await database.query("DROP TABLE IF EXISTS migrations, numbers");
});

async function folderWith(files: Record<string, string>) {
  const folder = await mkdtemp(join(tmpdir(), "tenon-migrations-"));
  onTestFinished(() => rm(folder, { recursive: true }));
  for (const [name, sql] of Object.entries(files)) await writeFile(join(folder, name), sql);
  return folder;
}

test("files are applied in order, and only once", async () => {
  const folder = await folderWith({
    "002_fill.sql": "INSERT INTO numbers VALUES (1)",
    "001_create.sql": "CREATE TABLE numbers (value int)",
  });

  expect(await migrate(database, folder)).toEqual(["001_create.sql", "002_fill.sql"]);
  expect(await migrate(database, folder)).toEqual([]);
});

test("two runners at the same time do not apply a file twice", async () => {
  const folder = await folderWith({ "001_create.sql": "CREATE TABLE numbers (value int)" });

  const applied = await Promise.all([migrate(database, folder), migrate(database, folder)]);

  expect(applied.flat()).toEqual(["001_create.sql"]);
});

test("a file that fails leaves nothing behind", async () => {
  const folder = await folderWith({
    "001_broken.sql": "CREATE TABLE numbers (value int); SELECT * FROM missing;",
  });

  await expect(migrate(database, folder)).rejects.toThrow("001_broken.sql");

  const { rows } = await database.query("SELECT to_regclass('numbers') AS found");
  expect(rows).toEqual([{ found: null }]);
});
