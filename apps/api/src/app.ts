import express, { type Express } from "express";
import { answerErrors, notFound } from "./http/errors.ts";

export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.use(notFound);
  app.use(answerErrors);
  return app;
}
