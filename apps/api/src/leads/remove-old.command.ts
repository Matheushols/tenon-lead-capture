import { readDatabaseUrl } from "../config.ts";
import { connect } from "../db/connection.ts";
import { leadRepository } from "./repository.ts";
import { leadService, MONTHS_KEPT } from "./service.ts";

const database = connect(readDatabaseUrl(process.env));
try {
  const removed = await leadService(leadRepository(database)).removeOld();
  console.log(`Enquiries older than ${MONTHS_KEPT} months removed: ${removed}`);
} finally {
  await database.end();
}
