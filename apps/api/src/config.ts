import { z } from "zod";
import { isPasswordHash } from "./session/password.ts";

const databaseSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/, error: "expected postgres://..." }),
});

const schema = databaseSchema.extend({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  ADMIN_PASSWORD_HASH: z
    .string("generate it with: npm run admin:password")
    .refine(isPasswordHash, "generate it with: npm run admin:password"),
  PUBLIC_ORIGIN: z
    .url({ protocol: /^https?$/, error: "expected the address of the site" })
    .transform((url) => new URL(url).origin),
  // Safe unless someone decides otherwise, as the examples for local use do.
  COOKIE_SECURE: z.stringbool().default(true),
});

export type Config = {
  port: number;
  databaseUrl: string;
  passwordHash: string;
  publicOrigin: string;
  secureCookie: boolean;
};

type Environment = Record<string, string | undefined>;

/** Reads the environment, or throws an error that names every variable to correct. */
export function readConfig(environment: Environment): Config {
  const env = parse(schema, environment);
  return {
    port: env.PORT,
    databaseUrl: env.DATABASE_URL,
    passwordHash: env.ADMIN_PASSWORD_HASH,
    publicOrigin: env.PUBLIC_ORIGIN,
    secureCookie: env.COOKIE_SECURE,
  };
}

/** For the commands that only need the database. */
export function readDatabaseUrl(environment: Environment): string {
  return parse(databaseSchema, environment).DATABASE_URL;
}

function parse<T extends z.ZodType>(schema: T, environment: Environment): z.output<T> {
  const result = schema.safeParse(environment);
  if (result.success) return result.data;

  // Only names and reasons: a value could be a secret.
  const problems = result.error.issues.map(
    (issue) => `  ${issue.path.join(".")}: ${issue.message}`,
  );
  throw new Error(`Check these environment variables:\n${problems.join("\n")}`);
}
