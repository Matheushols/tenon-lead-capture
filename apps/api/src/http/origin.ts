import type { RequestHandler } from "express";
import { HttpError } from "./errors.ts";

/**
 * Refuses changes sent by a page of another site. Browsers always add the Origin header to
 * them. A client that is not a browser has no cookies to abuse, and may leave it out.
 */
export function refuseOtherOrigins(publicOrigin: string): RequestHandler {
  return ({ method, headers }, _response, next) => {
    const changes = method !== "GET" && method !== "HEAD";
    if (changes && headers.origin !== undefined && headers.origin !== publicOrigin) {
      throw new HttpError(403, "This request came from another site");
    }
    next();
  };
}
