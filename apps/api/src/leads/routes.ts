import { changeLead, leadQuery, leadSubmission, MAX_PHOTOS, type Receipt } from "@tenon/contracts";
import { json, type Request, type RequestHandler, Router } from "express";
import { z } from "zod";
import { HttpError } from "../http/errors.ts";
import { createLimiter } from "../http/limit.ts";
import { valid } from "../http/validate.ts";
import { inventedCode, type LeadService } from "./service.ts";

export function leadRoutes(leads: LeadService, adminOnly: RequestHandler): Router {
  const router = Router();
  const submissions = createLimiter(5, 10);

  // Counted before reading the body, because this is the only large one.
  const countSubmission: RequestHandler = (request, _response, next) => {
    submissions.use(request);
    next();
  };

  router.post("/", countSubmission, json({ limit: "3mb" }), async (request, response) => {
    const { website, photos, ...lead } = valid(leadSubmission, request.body);
    const key = idempotencyKey(request);
    // A bot gets the same answer as everyone, and learns nothing from it.
    const trackingCode = website ? inventedCode() : await leads.receive(lead, photos, key);
    // Without the identifier: the visitor has no use for it.
    const receipt: Receipt = { received: true, trackingCode };
    response.status(201).json(receipt);
  });

  // Everything below shows or changes personal data.
  router.use(adminOnly, json({ limit: "16kb" }));

  router.get("/", async (request, response) => {
    response.json(await leads.list(valid(leadQuery, request.query)));
  });

  router.get("/summary", async (_request, response) => {
    response.json(await leads.summary());
  });

  router.get("/:id", async (request, response) => {
    response.json(await leads.details(leadId(request)));
  });

  router.get("/:id/photos/:position", async (request, response) => {
    const position = z.coerce
      .number()
      .int()
      .min(0)
      .max(MAX_PHOTOS)
      .safeParse(request.params.position);
    const photo = await leads.photo(leadId(request), position.data ?? MAX_PHOTOS);
    // A visitor chose the content, so the browser must not guess another type for it.
    response.set("X-Content-Type-Options", "nosniff").type("image/jpeg").send(photo);
  });

  router.patch("/:id", async (request, response) => {
    const id = leadId(request);
    const change = valid(changeLead, request.body);
    const lead = await leads.change(id, expectedVersion(request), change);
    response.set("ETag", `"${lead.version}"`).json(lead);
  });

  router.delete("/:id", async (request, response) => {
    await leads.remove(leadId(request));
    response.status(204).end();
  });

  return router;
}

function expectedVersion(request: Request): number {
  const header = request.get("If-Match");
  if (header === undefined) {
    throw new HttpError(428, "Say which version you are changing, in the If-Match header");
  }
  // Nine digits always fit in the integer column.
  const version = /^"(\d{1,9})"$/.exec(header)?.[1];
  if (!version) throw new HttpError(400, 'If-Match must be a version between quotes, such as "1"');
  return Number(version);
}

/** Optional: the form always sends it, and other clients may choose not to. */
function idempotencyKey(request: Request): string | undefined {
  const key = z.uuid().optional().safeParse(request.get("Idempotency-Key"));
  if (!key.success) throw new HttpError(400, "The Idempotency-Key must be a UUID");
  return key.data;
}

/** An identifier in another format cannot belong to any enquiry. */
function leadId(request: Request): string {
  const id = z.uuid().safeParse(request.params.id);
  if (!id.success) throw new HttpError(404, "This enquiry no longer exists");
  return id.data;
}
