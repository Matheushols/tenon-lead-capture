import type { Request, RequestHandler } from "express";
import { HttpError } from "../http/errors.ts";
import type { SessionService } from "./service.ts";

export const SESSION_COOKIE = "tenon_session";

/** The token sent by the browser, or an empty text, which never belongs to a session. */
export function sessionToken(request: Request): string {
  const cookies = (request.headers.cookie ?? "").split(";").map((cookie) => cookie.trim());
  const prefix = `${SESSION_COOKIE}=`;
  return cookies.find((cookie) => cookie.startsWith(prefix))?.slice(prefix.length) ?? "";
}

export function requireSession(sessions: SessionService): RequestHandler {
  return async (request, _response, next) => {
    if (!(await sessions.isOpen(sessionToken(request)))) {
      throw new HttpError(401, "Sign in to continue");
    }
    next();
  };
}
