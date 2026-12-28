import { connect } from "../../api/src/db/connection.ts";
import { migrate } from "../../api/src/db/migrate.ts";
import { hashPassword } from "../../api/src/session/password.ts";
import { apiUrl, databaseName, databaseUrl, password, serverUrl, webUrl } from "./settings.ts";

const server = connect(serverUrl);
await server.query(`DROP DATABASE IF EXISTS ${databaseName} WITH (FORCE)`);
await server.query(`CREATE DATABASE ${databaseName}`);
await server.end();

const database = connect(databaseUrl);
await migrate(database);
await database.end();

Object.assign(process.env, {
  PORT: new URL(apiUrl).port,
  DATABASE_URL: databaseUrl,
  ADMIN_PASSWORD_HASH: await hashPassword(password),
  PUBLIC_ORIGIN: webUrl,
  COOKIE_SECURE: "false",
});
await import("../../api/src/server.ts");
