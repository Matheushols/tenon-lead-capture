import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, onTestFinished, test } from "vitest";
import { withVisitorAddress } from "../src/lib/visitor-address.ts";

test("the real address replaces a forged one", async () => {
  const server = createServer(
    withVisitorAddress((request, response) => response.end(request.headers["x-forwarded-for"])),
  );
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  onTestFinished(() => void server.close());

  const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, {
    headers: { "X-Forwarded-For": "10.9.9.9" },
  });

  expect(await response.text()).toBe("127.0.0.1");
});
