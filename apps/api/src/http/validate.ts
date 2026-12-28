import { z } from "zod";
import { HttpError } from "./errors.ts";

/** Returns the body in the shape of the schema, or answers 400 with a message for each field. */
export function validBody<T extends z.ZodType>(schema: T, body: unknown): z.output<T> {
  // Express leaves the body undefined when the request has none.
  const result = schema.safeParse(body ?? {});
  if (result.success) return result.data;

  const { fieldErrors } = z.flattenError<unknown>(result.error) as {
    fieldErrors: Record<string, string[]>;
  };
  throw new HttpError(400, "Some fields need attention", { errors: fieldErrors });
}
