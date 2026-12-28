import { beforeEach, describe, expect, test } from "vitest";
import { migrate } from "../src/db/migrate.ts";
import { cookieOf, password, problemOf, publicOrigin, startApi } from "./client.ts";
import { createTestDatabase } from "./database.ts";

const database = await createTestDatabase();
await migrate(database);

let send: Awaited<ReturnType<typeof startApi>>;

beforeEach(async () => {
  await database.query("TRUNCATE sessions");
  send = await startApi(database);
});

const signIn = (typed: string) => send("POST", "/api/session", { body: { password: typed } });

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

describe("an open session", () => {
  const check = (cookie: string) => send("GET", "/api/session", { headers: { cookie } });

  test("L09: signing out cancels the session, not only the cookie", async () => {
    const cookie = cookieOf(await signIn(password));
    expect((await check(cookie)).status).toBe(204);

    const response = await send("DELETE", "/api/session", { headers: { cookie } });

    expect(response.status).toBe(204);
    expect((await check(cookie)).status).toBe(401);
  });

  test("a session expires", async () => {
    const cookie = cookieOf(await signIn(password));

    await database.query("UPDATE sessions SET expires_at = now()");

    expect((await check(cookie)).status).toBe(401);
  });

  test("an unknown or missing cookie is refused", async () => {
    expect((await check("tenon_session=invented")).status).toBe(401);
    expect((await check("other=1")).status).toBe(401);
  });
});

describe("guessing the password", () => {
  const guess = (typed: string, address: string) =>
    send("POST", "/api/session", {
      body: { password: typed },
      headers: { "X-Forwarded-For": address },
    });

  test("L10: the sixth attempt has to wait, even with the right password", async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      expect((await guess("dovetail", "10.0.0.1")).status).toBe(401);
    }

    const sixth = await guess(password, "10.0.0.1");

    expect(sixth.status).toBe(429);
    expect(Number(sixth.headers.get("retry-after"))).toBeGreaterThan(14 * 60);
    expect((await guess(password, "10.0.0.2")).status).toBe(204);
  });

  test("a forged address does not give more attempts", async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      await guess("dovetail", `10.9.9.${attempt}, 10.0.0.1`);
    }

    expect((await guess("dovetail", "10.9.9.6, 10.0.0.1")).status).toBe(429);
  });

  test("signing in correctly starts the count again", async () => {
    for (const typed of ["a", "b", "c", "d", password, "e", "f"]) await guess(typed, "10.0.0.1");

    expect((await guess(password, "10.0.0.1")).status).toBe(204);
  });
});

test("L11: a change sent by another site is refused", async () => {
  const from = async (origin: string) =>
    (await send("POST", "/api/session", { body: { password }, headers: { origin } })).status;

  expect(await from("https://elsewhere.example")).toBe(403);
  expect(await from("null")).toBe(403);
  expect(await from(publicOrigin)).toBe(204);
});
