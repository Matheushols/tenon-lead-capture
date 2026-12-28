import { existsSync } from "node:fs";
import { defineConfig } from "vitest/config";

if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // PostgreSQL accepts 20 connections, and each file opens its own.
    maxWorkers: 3,
  },
});
