import express, { type Express } from "express";
import type { Database } from "./db/connection.ts";
import { answerErrors, notFound } from "./http/errors.ts";
import { logRequests } from "./http/request-log.ts";
import { leadRepository } from "./leads/repository.ts";
import { leadRoutes } from "./leads/routes.ts";
import { leadService } from "./leads/service.ts";

export type Dependencies = { database: Database; log: (line: string) => void };

export function createApp({ database, log }: Dependencies): Express {
  const app = express();
  app.disable("x-powered-by");
  app.disable("etag");
  app.use(logRequests(log));
  app.use((_request, response, next) => {
    // Answers can hold personal data, so no browser or proxy keeps them.
    response.set("Cache-Control", "no-store");
    next();
  });
  app.use(express.json({ limit: "16kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });
  app.use("/api/leads", leadRoutes(leadService(leadRepository(database))));

  app.use(notFound);
  app.use(answerErrors);
  return app;
}
