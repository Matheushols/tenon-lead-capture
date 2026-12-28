import { expect, test } from "vitest";
import { createLimiter } from "../src/http/limit.ts";

test("an address has its attempts back after the period, one by one", () => {
  let minute = 0;
  const limiter = createLimiter(2, 10, () => minute * 60_000);
  const anna = { ip: "10.0.0.1" };

  limiter.use(anna);
  minute = 4;
  limiter.use(anna);
  expect(() => limiter.use(anna)).toThrow(/Too many/);

  minute = 10;
  limiter.use(anna);
  expect(() => limiter.use(anna)).toThrow(/Too many/);
});

test("one address does not use the attempts of another", () => {
  const limiter = createLimiter(1, 10);

  limiter.use({ ip: "10.0.0.1" });

  expect(() => limiter.use({ ip: "10.0.0.2" })).not.toThrow();
});
