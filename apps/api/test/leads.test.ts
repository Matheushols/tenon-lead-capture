import type { LeadDetails, LeadList, Receipt } from "@tenon/contracts";
import { beforeEach, describe, expect, test } from "vitest";
import { migrate } from "../src/db/migrate.ts";
import { leadRepository } from "../src/leads/repository.ts";
import { leadService } from "../src/leads/service.ts";
import { enquiry, problemOf, startApi, startApiAsAdmin } from "./client.ts";
import { createTestDatabase } from "./database.ts";

const database = await createTestDatabase();
await migrate(database);

let send: Awaited<ReturnType<typeof startApiAsAdmin>>;

beforeEach(async () => {
  await database.query("TRUNCATE leads, lead_photos, activity_log");
  send = await startApiAsAdmin(database);
});

const saved = async () => (await database.query<{ status: string }>("SELECT * FROM leads")).rows;

describe("receiving", () => {
  const post = (change: object = {}) =>
    send("POST", "/api/leads", { body: { ...enquiry, ...change } });

  test("L01: a valid enquiry is saved as new", async () => {
    const response = await post();

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      received: true,
      trackingCode: expect.stringMatching(/^[0-9A-F]{12}$/) as string,
    });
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

  test("L15: an enquiry with the trap field filled in is discarded, with the same answer", async () => {
    const response = await post({ website: "https://spam.example" });

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      received: true,
      trackingCode: expect.stringMatching(/^[0-9A-F]{12}$/) as string,
    });
    expect(await saved()).toEqual([]);

    await post({ website: "" });
    expect(await saved()).toHaveLength(1);
  });

  test("L16: the sixth enquiry in 10 minutes has to wait", async () => {
    for (let count = 1; count <= 5; count++) expect((await post()).status).toBe(201);

    const sixth = await post();

    expect(sixth.status).toBe(429);
    expect(Number(sixth.headers.get("retry-after"))).toBeGreaterThan(9 * 60);
    expect(await saved()).toHaveLength(5);
  });

  test("L24: emojis count as one character, and the null character is refused", async () => {
    expect((await post({ message: "🪑".repeat(5) })).status).toBe(400);
    expect((await post({ message: "🪑".repeat(10) })).status).toBe(201);
    expect((await post({ message: "A message with \0 inside" })).status).toBe(400);
  });
});

async function list(query = ""): Promise<LeadList> {
  return (await (await send("GET", `/api/leads${query}`)).json()) as LeadList;
}

async function insert(name: string, createdAt = "2026-03-16T13:05:00Z"): Promise<string> {
  const { rows } = await database.query<{ id: string }>(
    `INSERT INTO leads (name, email, message, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $4) RETURNING id`,
    [name, enquiry.email, enquiry.message, createdAt],
  );
  return rows[0]!.id;
}

describe("photos", () => {
  /** What identifies a JPEG file, followed by anything. */
  const jpeg = (content: string) =>
    Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(content)]).toString("base64");
  const post = (photos: string[]) => send("POST", "/api/leads", { body: { ...enquiry, photos } });

  test("L29: photos are kept in order, only for the studio, until the enquiry is deleted", async () => {
    expect((await post([jpeg("front"), jpeg("back")])).status).toBe(201);
    const lead = (await list()).items[0]!;
    expect(lead.photoCount).toBe(2);
    const path = `/api/leads/${lead.id}/photos`;

    const back = await send("GET", `${path}/1`);
    expect(back.headers.get("content-type")).toBe("image/jpeg");
    expect(back.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await back.arrayBuffer()).toString("base64")).toBe(jpeg("back"));

    expect((await send("GET", `${path}/2`)).status).toBe(404);
    expect((await send("GET", `${path}/x`)).status).toBe(404);
    expect((await (await startApi(database))("GET", `${path}/1`)).status).toBe(401);

    await send("DELETE", `/api/leads/${lead.id}`);
    expect((await database.query("SELECT 1 FROM lead_photos")).rowCount).toBe(0);
  });

  test("L30: other files, large photos and a fourth photo are refused", async () => {
    const html = Buffer.from("<script>alert(1)</script>").toString("base64");

    for (const photos of [
      [html],
      [jpeg("a".repeat(700_000))],
      [jpeg("1"), jpeg("2"), jpeg("3"), jpeg("4")],
    ]) {
      const response = await post(photos);
      expect(response.status).toBe(400);
      expect(Object.keys((await problemOf(response)).errors!)).toEqual(["photos"]);
    }
    expect(await saved()).toEqual([]);
  });
});

describe("receiving the same submission again", () => {
  const key = "5a0c9a0e-6a55-4f0f-9f6c-0d1c0b6a7c11";
  const post = (change: object = {}, headers = { "Idempotency-Key": key }) =>
    send("POST", "/api/leads", { body: { ...enquiry, ...change }, headers });

  test("L13: five at once create one enquiry", async () => {
    const responses = await Promise.all([post(), post(), post(), post(), post()]);

    expect(responses.map((response) => response.status)).toEqual([201, 201, 201, 201, 201]);
    expect(await saved()).toHaveLength(1);
    const receipts = await Promise.all(responses.map((response) => response.json()));
    expect(new Set(receipts.map((receipt) => (receipt as Receipt).trackingCode)).size).toBe(1);
  });

  test("L14: the same key with different content is refused", async () => {
    await post();

    expect((await post({ message: "Another message altogether" })).status).toBe(422);
    expect(await saved()).toMatchObject([enquiry]);
  });

  test("two people can send the same content, and the key can be left out", async () => {
    const without = () => send("POST", "/api/leads", { body: enquiry });
    await without();
    await without();

    expect(await saved()).toHaveLength(2);
  });

  test("a key in another format is refused", async () => {
    expect((await post({}, { "Idempotency-Key": "abc" })).status).toBe(400);
  });
});

describe("tracking", () => {
  test("L31: the code shows the stage, and nothing about the person", async () => {
    const receipt = (await (await send("POST", "/api/leads", { body: enquiry })).json()) as Receipt;
    const visitor = await startApi(database);
    const track = async (code: string) => (await visitor("GET", `/api/tracking/${code}`)).json();
    const typed = receipt.trackingCode.toLowerCase().replace(/(.{4})(.{4})/, "$1-$2-");
    const receivedAt = expect.any(String) as string;

    await database.query("UPDATE leads SET quote = 9000");
    expect(await track(typed)).toEqual({ piece: "chair", status: "new", quote: null, receivedAt });

    await database.query("UPDATE leads SET status = 'quoted'");
    expect(await track(typed)).toMatchObject({ status: "quoted", quote: 9000 });
  });

  test("L32: an unknown code answers 404, and codes cannot be guessed", async () => {
    const visitor = await startApi(database);
    const statuses: number[] = [];
    for (let attempt = 0; attempt <= 30; attempt++) {
      statuses.push((await visitor("GET", "/api/tracking/0123456789AB")).status);
    }

    expect(statuses[0]).toBe(404);
    expect(statuses.at(-1)).toBe(429);
  });
});

describe("listing", () => {
  test("the newest enquiries come first", async () => {
    await insert("Oldest", "2027-01-01T10:00:00Z");
    await insert("Newest", "2027-03-01T10:00:00Z");
    await insert("Middle", "2027-02-01T10:00:00Z");

    expect((await list()).items.map((lead) => lead.name)).toEqual(["Newest", "Middle", "Oldest"]);
  });

  test("the list can show a single status", async () => {
    const id = await insert("Answered");
    await insert("Waiting");
    await database.query("UPDATE leads SET status = 'contacted' WHERE id = $1", [id]);

    expect((await list("?status=new")).items).toMatchObject([{ name: "Waiting" }]);
    expect((await list("?status=contacted")).items).toMatchObject([{ name: "Answered" }]);
    expect((await send("GET", "/api/leads?status=archived")).status).toBe(400);
  });

  test("an enquiry has the agreed shape, and is not kept by the browser", async () => {
    const id = await insert(enquiry.name);

    const response = await send("GET", "/api/leads");

    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({
      items: [
        {
          id,
          ...enquiry,
          piece: "other",
          photoCount: 0,
          trackingCode: expect.any(String) as string,
          status: "new",
          quote: null,
          notes: "",
          version: 1,
          createdAt: "2026-03-16T13:05:00.000Z",
        },
      ],
      nextCursor: null,
    });
  });
});

describe("paging", () => {
  /** Reads every page, and lets something happen after each one. */
  async function readAll(limit: number, afterPage: () => Promise<unknown> = async () => {}) {
    const names: string[] = [];
    let cursor: string | null = "";
    while (cursor !== null) {
      const page: LeadList = await list(`?limit=${limit}${cursor && `&cursor=${cursor}`}`);
      names.push(...page.items.map((lead) => lead.name));
      cursor = page.nextCursor;
      await afterPage();
    }
    return names;
  }

  test("L18: enquiries that arrive while paging repeat and skip nothing", async () => {
    for (const day of [1, 2, 3, 4, 5]) await insert(`Day ${day}`, `2026-03-0${day}T10:00:00Z`);

    const names = await readAll(2, () => insert("Just arrived", "2026-04-01T10:00:00Z"));

    expect(names).toEqual(["Day 5", "Day 4", "Day 3", "Day 2", "Day 1"]);
  });

  test("L19: enquiries of the same instant, or microseconds apart, appear once", async () => {
    for (const name of ["A", "B", "C"]) await insert(name, "2026-03-01T10:00:00.000500Z");
    for (const name of ["D", "E"]) await insert(name, "2026-03-01T10:00:00.000400Z");

    expect((await readAll(1)).sort()).toEqual(["A", "B", "C", "D", "E"]);
  });

  test("a full last page is not followed by an empty one", async () => {
    await insert("A");
    await insert("B");

    expect((await list("?limit=2")).nextCursor).toBeNull();
  });

  test("an invalid limit or cursor is refused", async () => {
    const forged = [`0000-01-01T00:00:00Z|${missingId}`, "2026-13-45T00:00:00Z|x", "nothing"];
    const cursors = forged.map((text) => `cursor=${Buffer.from(text).toString("base64url")}`);

    for (const query of ["limit=0", "limit=101", "limit=x", "cursor=", ...cursors]) {
      expect((await send("GET", `/api/leads?${query}`)).status, query).toBe(400);
    }
  });
});

const missingId = "0c5b0c0e-3a53-4a7e-8a55-8a3a1f0e6b1d";

describe("changing the status", () => {
  const change = (id: string, status: string, version: number | string = 1) =>
    send("PATCH", `/api/leads/${id}`, {
      body: { status },
      headers: { "If-Match": `"${version}"` },
    });

  test("L06: an enquiry moves to contacted and back", async () => {
    const id = await insert(enquiry.name);

    const contacted = await change(id, "contacted");

    expect(contacted.status).toBe(200);
    expect(contacted.headers.get("etag")).toBe('"2"');
    expect(await contacted.json()).toMatchObject({ id, status: "contacted", version: 2 });
    const { rows } = await database.query("SELECT updated_at > created_at AS moved FROM leads");
    expect(rows).toEqual([{ moved: true }]);

    expect(await (await change(id, "new", 2)).json()).toMatchObject({ id, status: "new" });
  });

  test("L07: a status that does not exist is refused", async () => {
    const id = await insert(enquiry.name);

    expect((await change(id, "archived")).status).toBe(400);
  });

  test("L17: of two changes from the same version, the second is refused", async () => {
    const id = await insert(enquiry.name);

    const responses = await Promise.all([change(id, "contacted"), change(id, "contacted")]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 412]);
    const refused = responses.find((response) => response.status === 412)!;
    expect((await problemOf(refused)).current).toMatchObject({ status: "contacted", version: 2 });
  });

  test("a change has to name a version", async () => {
    const id = await insert(enquiry.name);
    const without = await send("PATCH", `/api/leads/${id}`, { body: { status: "contacted" } });

    expect(without.status).toBe(428);
    expect((await change(id, "contacted", "any")).status).toBe(400);
    expect((await change(id, "contacted", "99999999999")).status).toBe(400);
    expect(await saved()).toMatchObject([{ status: "new" }]);
  });

  test("an enquiry that does not exist answers 404", async () => {
    expect((await change(missingId, "new")).status).toBe(404);
    expect((await change("not-an-identifier", "new")).status).toBe(404);
  });
});

describe("following the work", () => {
  const change = (id: string, version: number, body: object) =>
    send("PATCH", `/api/leads/${id}`, { body, headers: { "If-Match": `"${version}"` } });

  test("L25: an enquiry goes from quote to finished, and its history tells how", async () => {
    const id = await insert(enquiry.name);

    await change(id, 1, { status: "quoted", quote: 24_000 });
    await change(id, 2, { notes: "Waiting for the fabric" });
    await change(id, 3, { status: "in_workshop" });
    await change(id, 4, { status: "finished" });

    const details = (await (await send("GET", `/api/leads/${id}`)).json()) as LeadDetails;
    expect(details.lead).toMatchObject({
      status: "finished",
      quote: 24_000,
      notes: "Waiting for the fabric",
      version: 5,
    });
    expect(details.history.map((entry) => entry.action)).toEqual([
      "quoted",
      "edited",
      "in_workshop",
      "finished",
    ]);
  });

  test("L26: a quoted enquiry needs an amount", async () => {
    const id = await insert(enquiry.name);

    const refused = await change(id, 1, { status: "quoted" });

    expect(refused.status).toBe(400);
    expect((await problemOf(refused)).errors).toEqual({ quote: ["Enter the amount of the quote"] });
    await change(id, 1, { status: "quoted", quote: 100 });
    expect((await change(id, 2, { quote: null })).status).toBe(400);
    expect((await change(id, 2, { quote: -1 })).status).toBe(400);
  });

  test("the details of an enquiry that does not exist answer 404", async () => {
    expect((await send("GET", `/api/leads/${missingId}`)).status).toBe(404);
  });
});

describe("finding", () => {
  test("L27: the search looks in the name, email and message, as typed", async () => {
    await insert("Anna 100% oak");
    await insert("Bruno");

    const names = async (search: string) =>
      (await list(`?search=${encodeURIComponent(search)}`)).items.map((lead) => lead.name);

    expect(await names("anna")).toEqual(["Anna 100% oak"]);
    expect(await names("0% o")).toEqual(["Anna 100% oak"]);
    expect(await names("%")).toEqual(["Anna 100% oak"]);
    expect(await names("ARMCHAIR")).toHaveLength(2);
    expect(await names("sofa")).toEqual([]);
    expect((await send("GET", "/api/leads?search=%00")).status).toBe(400);
  });

  test("L28: the summary counts each stage", async () => {
    await insert("Waiting longest", "2026-01-01T10:00:00Z");
    await insert("Waiting", "2026-02-01T10:00:00Z");
    const quoted = await insert("Quoted");
    await database.query("UPDATE leads SET status = 'quoted', quote = 5000 WHERE id = $1", [
      quoted,
    ]);

    expect(await (await send("GET", "/api/leads/summary")).json()).toEqual({
      counts: { new: 2, contacted: 0, quoted: 1, in_workshop: 0, finished: 0, declined: 0 },
      waitingSince: "2026-01-01T10:00:00.000Z",
      quotedTotal: 5000,
    });
  });
});

describe("deleting", () => {
  test("L08: an enquiry is deleted once, and the others stay", async () => {
    const id = await insert(enquiry.name);
    await insert("Another person");

    expect((await send("DELETE", `/api/leads/${id}`)).status).toBe(204);
    expect((await send("DELETE", `/api/leads/${id}`)).status).toBe(404);
    expect(await saved()).toMatchObject([{ name: "Another person" }]);
  });
});

test("L05: reading, changing and deleting need a session", async () => {
  const id = await insert(enquiry.name);
  const visitor = await startApi(database);

  expect((await visitor("GET", "/api/leads")).status).toBe(401);
  expect(
    (await visitor("PATCH", `/api/leads/${id}`, { body: { status: "contacted" } })).status,
  ).toBe(401);
  expect((await visitor("DELETE", `/api/leads/${id}`)).status).toBe(401);
  expect(await saved()).toMatchObject([{ status: "new" }]);
});

describe("the activity log", () => {
  const log = async () =>
    (await database.query<object>("SELECT * FROM activity_log ORDER BY id")).rows;

  test("L20: it follows an enquiry until after its deletion, without personal data", async () => {
    await send("POST", "/api/leads", { body: enquiry });
    const { id } = (await list()).items[0]!;
    const change = (status: string, version: number) =>
      send("PATCH", `/api/leads/${id}`, {
        body: { status },
        headers: { "If-Match": `"${version}"` },
      });
    await change("contacted", 1);
    await change("new", 2);
    await send("DELETE", `/api/leads/${id}`);

    const entries = await log();

    expect(entries).toMatchObject(
      ["received", "contacted", "reopened", "deleted"].map((action) => ({ lead_id: id, action })),
    );
    expect(Object.keys(entries[0]!)).toEqual(["id", "lead_id", "action", "occurred_at"]);
  });

  test("what did not happen is not recorded", async () => {
    const headers = { "Idempotency-Key": missingId };
    await send("POST", "/api/leads", { body: enquiry, headers });
    await send("POST", "/api/leads", { body: enquiry, headers });
    await send("DELETE", `/api/leads/${missingId}`);

    expect(await log()).toMatchObject([{ action: "received" }]);
  });
});

test("L21: only enquiries older than 12 months are removed", async () => {
  const ago = async (name: string, age: string) => {
    const id = await insert(name);
    await database.query("UPDATE leads SET created_at = now() - $2::interval WHERE id = $1", [
      id,
      age,
    ]);
    return id;
  };
  const old = await ago("Old", "12 months 1 day");
  await ago("Almost", "11 months 27 days");
  await ago("Recent", "1 day");

  expect(await leadService(leadRepository(database)).removeOld()).toBe(1);

  expect((await list()).items.map((lead) => lead.name)).toEqual(["Recent", "Almost"]);
  const { rows } = await database.query("SELECT lead_id, action FROM activity_log");
  expect(rows).toEqual([{ lead_id: old, action: "expired" }]);
});
