import { changeLead, createLead } from "@tenon/contracts";
import { type Request, type RequestHandler, Router } from "express";
import { z } from "zod";
import { HttpError } from "../http/errors.ts";
import { validBody } from "../http/validate.ts";
import type { LeadService } from "./service.ts";

export function leadRoutes(leads: LeadService, adminOnly: RequestHandler): Router {
  const router = Router();

  router.post("/", async (request, response) => {
    await leads.receive(validBody(createLead, request.body));
    // Without the identifier: the visitor has no use for it.
    response.status(201).json({ received: true });
  });

  // Everything below shows or changes personal data.
  router.use(adminOnly);

  router.get("/", async (_request, response) => {
    response.json(await leads.list());
  });

  router.patch("/:id", async (request, response) => {
    const id = leadId(request);
    const { status } = validBody(changeLead, request.body);
    response.json(await leads.changeStatus(id, status));
  });

  router.delete("/:id", async (request, response) => {
    await leads.remove(leadId(request));
    response.status(204).end();
  });

  return router;
}

/** An identifier in another format cannot belong to any enquiry. */
function leadId(request: Request): string {
  const id = z.uuid().safeParse(request.params.id);
  if (!id.success) throw new HttpError(404, "This enquiry no longer exists");
  return id.data;
}
