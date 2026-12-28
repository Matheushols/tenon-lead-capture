import type { Problem } from "@tenon/contracts";
import { createApp } from "../src/app.ts";
import type { Database } from "../src/db/connection.ts";
import { hashPassword } from "../src/session/password.ts";
import { serve } from "./serve.ts";

export const enquiry = {
  name: "Helena Costa",
  email: "helena@example.com",
  message: "I have a 1950s armchair with a loose leg. Could you repair it?",
};

export const password = "mortise and tenon";
const passwordHash = await hashPassword(password);

type Options = { body?: unknown; headers?: Record<string, string> };

/** Starts the API, with its own counters, and returns a function that sends requests to it. */
export async function startApi(database: Database) {
  const url = await serve(
    createApp({ database, passwordHash, secureCookie: false, log: () => undefined }),
  );

  return function send(method: string, path: string, { body, headers }: Options = {}) {
    return fetch(url + path, {
      method,
      headers: { ...(body !== undefined && { "Content-Type": "application/json" }), ...headers },
      ...(body !== undefined && { body: typeof body === "string" ? body : JSON.stringify(body) }),
    });
  };
}

export async function problemOf(response: Response): Promise<Problem> {
  return (await response.json()) as Problem;
}
