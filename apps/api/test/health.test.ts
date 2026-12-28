import { expect, test } from "vitest";
import { createApp } from "../src/app.ts";
import { serve } from "./serve.ts";

test("the health check answers without signing in", async () => {
  const url = await serve(createApp({ log: () => undefined }));

  const response = await fetch(`${url}/api/health`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});
