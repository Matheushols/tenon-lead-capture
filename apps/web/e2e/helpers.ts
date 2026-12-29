import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import pg from "pg";
import { databaseUrl, password } from "./settings.ts";

/** Tests share a database, so each one looks for a person of its own. */
export const someone = (name: string) => `${name} ${randomUUID().slice(0, 8)}`;

/** Saves an enquiry directly, for the tests that are not about sending one. */
export async function saveEnquiry(
  name: string,
  message = "A chair with a loose leg",
): Promise<string> {
  const client = new pg.Client(databaseUrl);
  await client.connect();
  const { rows } = await client.query<{ id: string }>(
    "INSERT INTO leads (name, email, message) VALUES ($1, 'helena@example.com', $2) RETURNING id",
    [name, message],
  );
  await client.end();
  return rows[0]!.id;
}

export async function signIn(page: Page) {
  await page.goto("/admin/sign-in");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Enquiries" })).toBeVisible();
}

/** Signs in and opens one enquiry. */
export async function openEnquiry(page: Page, id: string) {
  await signIn(page);
  await page.goto(`/admin/enquiries/${id}`);
  await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
}
