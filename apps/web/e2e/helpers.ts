import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import pg from "pg";
import { databaseUrl, password } from "./settings.ts";

/** Tests share a database, so each one looks for a person of its own. */
export const someone = (name: string) => `${name} ${randomUUID().slice(0, 8)}`;

/** Saves an enquiry directly, for the tests that are not about sending one. */
export async function saveEnquiry(name: string, message = "A chair with a loose leg") {
  const client = new pg.Client(databaseUrl);
  await client.connect();
  await client.query(
    "INSERT INTO leads (name, email, message) VALUES ($1, 'helena@example.com', $2)",
    [name, message],
  );
  await client.end();
}

export async function signIn(page: Page) {
  await page.goto("/admin/sign-in");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Enquiries" })).toBeVisible();
}
