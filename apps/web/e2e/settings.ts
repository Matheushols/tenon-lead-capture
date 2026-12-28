import { existsSync } from "node:fs";
import { join } from "node:path";

const apiSettings = join(import.meta.dirname, "../../api/.env");
if (existsSync(apiSettings)) process.loadEnvFile(apiSettings);

export const webUrl = "http://localhost:3100";
export const apiUrl = "http://localhost:4100";
export const password = "mortise and tenon";

export const serverUrl =
  process.env.DATABASE_URL ?? "postgres://tenon:change-me@localhost:5432/tenon";
export const databaseName = "tenon_e2e";
export const databaseUrl = Object.assign(new URL(serverUrl), { pathname: databaseName }).href;
