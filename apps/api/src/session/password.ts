import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Recommended by OWASP. Of the equivalent settings, this one needs the least memory, 16 MB for
// each attempt, because the container has 128 MB.
const COST = { N: 2 ** 14, r: 8, p: 5 };
const KEY_LENGTH = 32;

// Without the usual "$" between the parts, which Docker Compose would try to interpret.
const FORMAT = /^scrypt\.(\d+)\.(\d+)\.(\d+)\.([\w-]{22})\.([\w-]{43})$/;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  const { N, r, p } = COST;
  return `scrypt.${N}.${r}.${p}.${salt.toString("base64url")}.${key.toString("base64url")}`;
}

export function isPasswordHash(text: string): boolean {
  return FORMAT.test(text);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const [, N, r, p, salt, key] = FORMAT.exec(hash) ?? [];
  if (!salt || !key) throw new Error("The password hash has an unknown format");

  const cost = { N: Number(N), r: Number(r), p: Number(p) };
  const candidate = await derive(password, Buffer.from(salt, "base64url"), cost);
  return timingSafeEqual(candidate, Buffer.from(key, "base64url"));
}

function derive(password: string, salt: Buffer, cost: typeof COST): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // The same password can be typed as different characters, depending on the keyboard.
    scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, cost, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}
