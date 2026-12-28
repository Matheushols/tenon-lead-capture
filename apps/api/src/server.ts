import { createApp } from "./app.ts";
import { readConfig } from "./config.ts";
import { connect } from "./db/connection.ts";

async function main() {
  const config = readConfig(process.env);
  const database = connect(config.databaseUrl);
  await database.query("SELECT 1");

  const server = createApp({ database, log: console.log }).listen(config.port, () => {
    console.log(`API listening on port ${config.port}`);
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
