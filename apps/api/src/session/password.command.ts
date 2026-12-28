import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashPassword } from "./password.ts";

const MINIMUM = 12;

const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
const input = createInterface({
  input: process.stdin,
  output: silent,
  terminal: process.stdin.isTTY,
});
input.once("SIGINT", () => process.exit(130));

process.stderr.write(`Admin password, at least ${MINIMUM} characters (it stays hidden): `);
const password = await input.question("");
input.close();
process.stderr.write("\n");

if ([...password].length < MINIMUM) {
  console.error(`Use at least ${MINIMUM} characters.`);
  process.exitCode = 1;
} else {
  console.log(`ADMIN_PASSWORD_HASH=${await hashPassword(password)}`);
}
