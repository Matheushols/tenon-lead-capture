import express from "express";
import { expect, test, vi } from "vitest";
import { logRequests } from "../src/http/request-log.ts";
import { serve } from "./serve.ts";

test("a request is logged without its body or query", async () => {
  const lines: string[] = [];
  const url = await serve(express().use(logRequests((line) => lines.push(line))));

  await fetch(`${url}/api/leads?email=helena@example.com`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Helena Costa" }),
  });

  await vi.waitFor(() => expect(lines).toHaveLength(1));
  expect(lines[0]).toMatch(/^POST \/api\/leads 404 \d+ms$/);
});
