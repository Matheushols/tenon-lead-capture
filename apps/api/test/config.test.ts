import { expect, test } from "vitest";
import { readConfig } from "../src/config.ts";
import { hashPassword } from "../src/session/password.ts";

const valid = {
  DATABASE_URL: "postgres://tenon:secret@localhost:5432/tenon",
  PUBLIC_ORIGIN: "http://localhost:3000/",
  ADMIN_PASSWORD_HASH: await hashPassword("mortise and tenon"),
};

test("what is left out has a safe default", () => {
  expect(readConfig(valid)).toMatchObject({
    port: 4000,
    secureCookie: true,
    publicOrigin: "http://localhost:3000",
  });
});

test("every invalid variable is named, without showing its value", () => {
  const read = () => readConfig({ PORT: "a-secret", DATABASE_URL: "mysql://a-secret" });

  expect(read).toThrow(/PORT/);
  expect(read).toThrow(/DATABASE_URL/);
  expect(read).not.toThrow(/a-secret/);
});

test("the server does not start without an admin password", () => {
  expect(() => readConfig({ ...valid, ADMIN_PASSWORD_HASH: "" })).toThrow(/ADMIN_PASSWORD_HASH/);
});
