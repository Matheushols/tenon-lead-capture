import { signIn } from "@tenon/contracts";
import { type CookieOptions, Router } from "express";
import { validBody } from "../http/validate.ts";
import { SESSION_HOURS, type SessionService } from "./service.ts";

export const SESSION_COOKIE = "tenon_session";

export function sessionRoutes(sessions: SessionService, secureCookie: boolean): Router {
  const router = Router();
  const cookie: CookieOptions = { httpOnly: true, sameSite: "strict", secure: secureCookie };

  router.post("/", async (request, response) => {
    const { password } = validBody(signIn, request.body);
    const token = await sessions.signIn(password);
    response
      .cookie(SESSION_COOKIE, token, { ...cookie, maxAge: SESSION_HOURS * 60 * 60 * 1000 })
      .status(204)
      .end();
  });

  return router;
}
