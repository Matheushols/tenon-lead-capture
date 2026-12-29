import express, { type Express } from "express";
import type { Database } from "./db/connection.ts";
import { answerErrors, notFound } from "./http/errors.ts";
import { refuseOtherOrigins } from "./http/origin.ts";
import { logRequests } from "./http/request-log.ts";
import { leadRepository } from "./leads/repository.ts";
import { leadRoutes } from "./leads/routes.ts";
import { leadService } from "./leads/service.ts";
import { sessionRepository } from "./session/repository.ts";
import { requireSession } from "./session/require-session.ts";
import { sessionRoutes } from "./session/routes.ts";
import { sessionService } from "./session/service.ts";
import { trackingRoutes } from "./tracking/routes.ts";

export type Dependencies = {
  database: Database;
  passwordHash: string;
  publicOrigin: string;
  secureCookie: boolean;
  log: (line: string) => void;
};

export function createApp(dependencies: Dependencies): Express {
  const { database, passwordHash, publicOrigin, secureCookie, log } = dependencies;
  const sessions = sessionService(sessionRepository(database), passwordHash);
  const leads = leadService(leadRepository(database));

  const app = express();
  app.disable("x-powered-by");
  app.disable("etag");
  // The web application is the only hop in front, and adds the address of the visitor.
  app.set("trust proxy", 1);
  app.use(logRequests(log));
  app.use((_request, response, next) => {
    // Answers can hold personal data, so no browser or proxy keeps them.
    response.set("Cache-Control", "no-store");
    next();
  });
  app.use(refuseOtherOrigins(publicOrigin));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });
  app.use("/api/session", express.json({ limit: "16kb" }), sessionRoutes(sessions, secureCookie));
  app.use("/api/leads", leadRoutes(leads, requireSession(sessions)));

  app.use("/api/tracking", trackingRoutes(leads));

  app.use(notFound);
  app.use(answerErrors);
  return app;
}
