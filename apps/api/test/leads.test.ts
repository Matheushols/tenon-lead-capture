import { beforeEach, describe, expect, test } from "vitest";
import { migrate } from "../src/db/migrate.ts";
import { enquiry, problemOf, startApi } from "./client.ts";
import { createTestDatabase } from "./database.ts";

const database = await createTestDatabase();
await migrate(database);

let send: Awaited<ReturnType<typeof startApi>>;

beforeEach(async () => {
  await database.query("TRUNCATE leads");
  send = await startApi(database);
});

const saved = async () => (await database.query<{ status: string }>("SELECT * FROM leads")).rows;

describe("receiving", () => {
  const post = (change: object = {}) =>
    send("POST", "/api/leads", { body: { ...enquiry, ...change } });

  test("L01: a valid enquiry is saved as new", async () => {
    const response = await post();

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ received: true });
    expect(await saved()).toMatchObject([{ ...enquiry, status: "new" }]);
  });

  test("L02: a message needs 10 characters", async () => {
    expect((await post({ message: "123456789" })).status).toBe(400);
    expect((await post({ message: "1234567890" })).status).toBe(201);
  });

  test("L03: each invalid field has its message", async () => {
    const response = await post({ name: " ", email: "helena", message: "" });

    expect(response.status).toBe(400);
    expect(await problemOf(response)).toMatchObject({
      title: "Some fields need attention",
      errors: {
        name: ["Enter your name"],
        email: ["Enter a valid email address"],
        message: ["Tell us a little more, at least 10 characters"],
      },
    });
  });

  test("a request without a body is invalid, not a failure", async () => {
    expect((await send("POST", "/api/leads")).status).toBe(400);
    expect((await send("POST", "/api/leads", { body: [] })).status).toBe(400);
  });

  test("a visitor cannot choose the status", async () => {
    await post({ status: "contacted" });

    expect(await saved()).toMatchObject([{ status: "new" }]);
  });

  test("L24: emojis count as one character, and the null character is refused", async () => {
    expect((await post({ message: "🪑".repeat(5) })).status).toBe(400);
    expect((await post({ message: "🪑".repeat(10) })).status).toBe(201);
    expect((await post({ message: "A message with \0 inside" })).status).toBe(400);
  });
});
