import { createApp } from "./app.ts";
import { readConfig } from "./config.ts";
import { connect } from "./db/connection.ts";

async function main() {
  const { port, databaseUrl, ...settings } = readConfig(process.env);
  const database = connect(databaseUrl);
  await database.query("SELECT 1");

  const server = createApp({ ...settings, database, log: console.log }).listen(port, () => {
    console.log(`API listening on port ${port}`);
  });

  // Finish the requests in progress, then release the connections.
  const stop = () => {
    server.close(() => void database.end());
    server.closeIdleConnections();
  };
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message || error : error);
  process.exit(1);
});
