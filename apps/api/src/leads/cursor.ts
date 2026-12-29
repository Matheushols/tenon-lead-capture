import { z } from "zod";

/** The place of an enquiry in the list. The time is text, to keep the microseconds of PostgreSQL. */
export type Position = { createdAt: string; id: string };

const position = z.tuple([
  z.iso.datetime().refine((time) => !time.startsWith("0000"), "PostgreSQL has no year zero"),
  z.uuid(),
]);

export function encodeCursor({ createdAt, id }: Position): string {
  return Buffer.from(`${createdAt}|${id}`).toString("base64url");
}

/** Returns nothing when the text did not come from encodeCursor. */
export function decodeCursor(cursor: string): Position | undefined {
  const parts = Buffer.from(cursor, "base64url").toString().split("|");
  const result = position.safeParse(parts);
  return result.success ? { createdAt: result.data[0], id: result.data[1] } : undefined;
}
