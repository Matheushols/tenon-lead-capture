import { createApp } from "./app.ts";
import { type Config, readConfig } from "./config.ts";

function configOrExit(): Config {
  try {
    return readConfig(process.env);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

const config = configOrExit();

createApp({ log: console.log }).listen(config.port, () => {
  console.log(`API listening on port ${config.port}`);
});
