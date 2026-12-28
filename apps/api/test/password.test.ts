import { expect, test } from "vitest";
import { hashPassword, isPasswordHash, verifyPassword } from "../src/session/password.ts";

test("only the right password matches its hash", async () => {
  const hash = await hashPassword("mortise and tenon");

  expect(await verifyPassword("mortise and tenon", hash)).toBe(true);
  expect(await verifyPassword("mortise and Tenon", hash)).toBe(false);
  expect(await verifyPassword("", hash)).toBe(false);
});

test("a hash can be written in .env, and is different every time", async () => {
  const [first, second] = await Promise.all([hashPassword("same"), hashPassword("same")]);

  expect(first).toMatch(/^[\w.-]+$/);
  expect(isPasswordHash(first)).toBe(true);
  expect(first).not.toBe(second);
});
