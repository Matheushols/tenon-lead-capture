import { expect, test } from "vitest";
import { readConfig } from "../src/config.ts";

const valid = { DATABASE_URL: "postgres://tenon:secret@localhost:5432/tenon" };

test("the port has a default", () => {
  expect(readConfig(valid).port).toBe(4000);
});

test("every invalid variable is named, without showing its value", () => {
  const read = () => readConfig({ PORT: "a-secret", DATABASE_URL: "mysql://a-secret" });

  expect(read).toThrow(/PORT/);
  expect(read).toThrow(/DATABASE_URL/);
  expect(read).not.toThrow(/a-secret/);
});
