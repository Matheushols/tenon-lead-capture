import express from "express";
import { expect, test, vi } from "vitest";
import { answerErrors } from "../src/http/errors.ts";
import { problemOf, startApi } from "./client.ts";
import { createTestDatabase } from "./database.ts";
import { serve } from "./serve.ts";

const database = await createTestDatabase();

test("the health check answers without signing in", async () => {
  const send = await startApi(database);

  expect((await send("GET", "/api/health")).status).toBe(200);
});

test("L04: malformed JSON and a body over the limit are refused", async () => {
  const send = await startApi(database);

  const malformed = await send("POST", "/api/leads", { body: '{"name": ' });
  const large = await send("POST", "/api/leads", {
    body: { message: "a".repeat(3 * 1024 * 1024) },
  });
  const password = await send("POST", "/api/session", { body: { password: "a".repeat(16_384) } });

  expect(malformed.status).toBe(400);
  expect(malformed.headers.get("content-type")).toContain("application/problem+json");
  expect(large.status).toBe(413);
  expect(password.status).toBe(413);
});

test("an unknown address answers 404 as a problem", async () => {
  const send = await startApi(database);

  expect(await problemOf(await send("GET", "/api/nothing"))).toEqual({
    type: "about:blank",
    title: "There is nothing at this address",
    status: 404,
  });
});

test("an unexpected error reveals nothing to the visitor, nor personal data to the log", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const app = express();
  app.get("/", () => {
    throw Object.assign(new Error("database failure"), { detail: "helena@example.com" });
  });
  app.use(answerErrors);

  const response = await fetch(await serve(app));

  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain("database failure");
  expect(JSON.stringify(log.mock.calls)).toContain("database failure");
  expect(JSON.stringify(log.mock.calls)).not.toContain("helena");
  log.mockRestore();
});
