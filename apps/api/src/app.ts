import express, { type Express } from "express";
import { answerErrors, notFound } from "./http/errors.ts";
import { logRequests } from "./http/request-log.ts";

export type Dependencies = { log: (line: string) => void };

export function createApp({ log }: Dependencies): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(logRequests(log));
  app.use(express.json({ limit: "16kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.use(notFound);
  app.use(answerErrors);
  return app;
}
