import { expect, test } from "vitest";
import { readConfig } from "../src/config.ts";

test("the port has a default", () => {
  expect(readConfig({}).port).toBe(4000);
});

test("an invalid variable is named, without showing its value", () => {
  expect(() => readConfig({ PORT: "a-secret" })).toThrow(/PORT/);
  expect(() => readConfig({ PORT: "a-secret" })).not.toThrow(/a-secret/);
});
