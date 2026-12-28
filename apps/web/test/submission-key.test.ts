import { expect, test } from "vitest";
import { submissionKeys } from "../src/lib/submission-key.ts";

test("the key only changes with the content", () => {
  const keyFor = submissionKeys();

  const first = keyFor({ message: "A loose chair leg" });

  expect(keyFor({ message: "A loose chair leg" })).toBe(first);
  expect(keyFor({ message: "A loose table leg" })).not.toBe(first);
});
