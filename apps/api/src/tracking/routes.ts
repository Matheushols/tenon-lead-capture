import { normaliseTrackingCode } from "@tenon/contracts";
import { Router } from "express";
import { createLimiter } from "../http/limit.ts";
import type { LeadService } from "../leads/service.ts";

export function trackingRoutes(leads: LeadService): Router {
  const router = Router();
  // Enough for a person, and far too few to guess one of 281 trillion codes.
  const attempts = createLimiter(30, 10);

  router.get("/:code", async (request, response) => {
    attempts.use(request);
    response.json(await leads.track(normaliseTrackingCode(request.params.code)));
  });

  return router;
}
