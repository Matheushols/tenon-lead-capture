import { createLead } from "@tenon/contracts";
import { Router } from "express";
import { validBody } from "../http/validate.ts";
import type { LeadService } from "./service.ts";

export function leadRoutes(leads: LeadService): Router {
  const router = Router();

  router.post("/", async (request, response) => {
    await leads.receive(validBody(createLead, request.body));
    // Without the identifier: the visitor has no use for it.
    response.status(201).json({ received: true });
  });

  router.get("/", async (_request, response) => {
    response.json(await leads.list());
  });

  return router;
}
