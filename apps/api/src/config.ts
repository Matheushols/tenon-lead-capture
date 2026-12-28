import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
});

export type Config = { port: number };

type Environment = Record<string, string | undefined>;

/** Reads the environment, or throws an error that names every variable to correct. */
export function readConfig(environment: Environment): Config {
  const env = parse(schema, environment);
  return { port: env.PORT };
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
