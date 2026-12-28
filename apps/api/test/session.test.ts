import { beforeEach, describe, expect, test } from "vitest";
import { migrate } from "../src/db/migrate.ts";
import { password, problemOf, startApi } from "./client.ts";
import { createTestDatabase } from "./database.ts";

const database = await createTestDatabase();
await migrate(database);

let send: Awaited<ReturnType<typeof startApi>>;

beforeEach(async () => {
  await database.query("TRUNCATE sessions");
  send = await startApi(database);
});

const signIn = (typed: string) => send("POST", "/api/session", { body: { password: typed } });

/** The part of the cookie that the browser sends back. */
const cookieOf = (response: Response) => response.headers.getSetCookie()[0]!.split(";")[0]!;

describe("signing in", () => {
  test("the right password opens a session that scripts cannot read", async () => {
    const response = await signIn(password);

    expect(response.status).toBe(204);
    const cookie = response.headers.getSetCookie()[0];
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Max-Age=28800");
  });

  test("the token itself is not stored", async () => {
    const token = cookieOf(await signIn(password)).split("=")[1];

    const { rows } = await database.query<{ token_hash: string }>("SELECT * FROM sessions");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.token_hash).not.toBe(token);
  });

  test("a wrong password opens nothing", async () => {
    const response = await signIn("dovetail");

    expect(response.status).toBe(401);
    expect(response.headers.getSetCookie()).toEqual([]);
    expect((await problemOf(response)).title).toBe("The password is not correct");
  });
});
