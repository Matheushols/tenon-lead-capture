import express from "express";
import { expect, test, vi } from "vitest";
import { createApp } from "../src/app.ts";
import { answerErrors } from "../src/http/errors.ts";
import { serve } from "./serve.ts";

function post(url: string, body: string) {
  return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body });
}

test("L04: malformed JSON and a body over 16 KB are refused", async () => {
  const url = await serve(createApp({ log: () => undefined }));

  const malformed = await post(`${url}/api/leads`, '{"name": ');
  const large = await post(`${url}/api/leads`, JSON.stringify({ message: "a".repeat(16 * 1024) }));

  expect(malformed.status).toBe(400);
  expect(malformed.headers.get("content-type")).toContain("application/problem+json");
  expect(large.status).toBe(413);
});

test("an unknown address answers 404 as a problem", async () => {
  const url = await serve(createApp({ log: () => undefined }));

  const response = await fetch(`${url}/api/nothing`);

  expect(await response.json()).toEqual({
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
