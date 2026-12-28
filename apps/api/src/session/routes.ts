import { signIn } from "@tenon/contracts";
import { type CookieOptions, Router } from "express";
import { createLimiter } from "../http/limit.ts";
import { validBody } from "../http/validate.ts";
import { requireSession, SESSION_COOKIE, sessionToken } from "./require-session.ts";
import { SESSION_HOURS, type SessionService } from "./service.ts";

export function sessionRoutes(sessions: SessionService, secureCookie: boolean): Router {
  const router = Router();
  const attempts = createLimiter(5, 15);
  const cookie: CookieOptions = { httpOnly: true, sameSite: "strict", secure: secureCookie };

  router.post("/", async (request, response) => {
    const { password } = validBody(signIn, request.body);
    // Counted before checking, so that simultaneous attempts are not free.
    attempts.use(request);
    const token = await sessions.signIn(password);
    attempts.forget(request);
    response
      .cookie(SESSION_COOKIE, token, { ...cookie, maxAge: SESSION_HOURS * 60 * 60 * 1000 })
      .status(204)
      .end();
  });

  router.get("/", requireSession(sessions), (_request, response) => {
    response.status(204).end();
  });

  router.delete("/", requireSession(sessions), async (request, response) => {
    await sessions.signOut(sessionToken(request));
    response.clearCookie(SESSION_COOKIE, cookie).status(204).end();
  });

  return router;
}
