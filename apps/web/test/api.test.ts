import { afterEach, expect, test, vi } from "vitest";
import { type ApiError, sendEnquiry } from "../src/lib/api.ts";

const enquiry = { name: "Helena", email: "helena@example.com", message: "A loose chair leg" };

afterEach(() => vi.unstubAllGlobals());

async function failureWhen(answer: () => Promise<Response>): Promise<ApiError> {
  vi.stubGlobal("fetch", vi.fn(answer));
  return sendEnquiry(enquiry, "a-key").then(
    () => expect.unreachable("the request should fail"),
    (error: ApiError) => error,
  );
}

test("a problem keeps its title and the message of each field", async () => {
  const problem = { title: "Some fields need attention", errors: { email: ["Enter an email"] } };

  const error = await failureWhen(() =>
    Promise.resolve(
      new Response(JSON.stringify(problem), {
        status: 400,
        headers: { "Content-Type": "application/problem+json" },
      }),
    ),
  );

  expect(error).toMatchObject({
    status: 400,
    message: "Some fields need attention.",
    errors: problem.errors,
  });
});

test("an answer that is not a problem still has a message for people", async () => {
  const error = await failureWhen(() =>
    Promise.resolve(new Response("Internal Server Error", { status: 500 })),
  );

  expect(error).toMatchObject({
    status: 500,
    message: "Something went wrong on our side. Please try again.",
  });
});

test("a lost connection is explained", async () => {
  const error = await failureWhen(() => Promise.reject(new TypeError("fetch failed")));

  expect(error.status).toBe(0);
  expect(error.message).toContain("Check your connection");
});
