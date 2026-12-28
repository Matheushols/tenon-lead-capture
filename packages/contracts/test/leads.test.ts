import { expect, test } from "vitest";
import { createLead } from "../src/index.ts";

const valid = { name: "Helena Costa", email: "helena@example.com", message: "A loose chair leg" };
const accepts = (change: object) => createLead.safeParse({ ...valid, ...change }).success;

test("spaces at the ends are removed", () => {
  const lead = createLead.parse({ ...valid, name: "  Helena  ", email: " helena@example.com " });

  expect(lead).toMatchObject({ name: "Helena", email: "helena@example.com" });
});

test("spaces do not count towards the minimum", () => {
  expect(accepts({ name: "   " })).toBe(false);
  expect(accepts({ message: "short     " })).toBe(false);
});

test("the limits include their last value", () => {
  expect(accepts({ name: "a".repeat(100) })).toBe(true);
  expect(accepts({ name: "a".repeat(101) })).toBe(false);
  expect(accepts({ message: "a".repeat(2000) })).toBe(true);
  expect(accepts({ message: "a".repeat(2001) })).toBe(false);
});

test("an emoji counts as one character, as in PostgreSQL", () => {
  expect(accepts({ message: "🪑".repeat(9) })).toBe(false);
  expect(accepts({ message: "🪑".repeat(2000) })).toBe(true);
});
