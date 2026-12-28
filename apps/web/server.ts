import { createServer } from "node:http";
import next from "next";
import { withVisitorAddress } from "./src/lib/visitor-address.ts";

const dev = process.argv.includes("--dev");
const port = Number(process.env.PORT ?? 3000);
Object.assign(process.env, { NODE_ENV: dev ? "development" : "production" });

const app = next({ dev, port, dir: import.meta.dirname });
await app.prepare();

const handle = app.getRequestHandler();
const server = createServer(
  withVisitorAddress((request, response) => void handle(request, response)),
);
server.listen(port, () => console.log(`Site ready on http://localhost:${port}`));

const stop = () => {
  server.close(() => process.exit(0));
  server.closeIdleConnections();
};
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
