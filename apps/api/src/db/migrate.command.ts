import { readDatabaseUrl } from "../config.ts";
import { connect } from "./connection.ts";
import { migrate } from "./migrate.ts";

const database = connect(readDatabaseUrl(process.env));
try {
  const applied = await migrate(database);
  console.log(applied.length > 0 ? `Applied ${applied.join(", ")}` : "Nothing to apply");
} finally {
  await database.end();
}
