import { createHash, randomBytes } from "node:crypto";
import { HttpError } from "../http/errors.ts";
import { verifyPassword } from "./password.ts";
import type { SessionRepository } from "./repository.ts";

export type SessionService = ReturnType<typeof sessionService>;

export const SESSION_HOURS = 8;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function sessionService(sessions: SessionRepository, passwordHash: string) {
  return {
    /** Returns the token for the cookie. The database only receives its hash. */
    async signIn(password: string): Promise<string> {
      if (!(await verifyPassword(password, passwordHash))) {
        throw new HttpError(401, "The password is not correct");
      }
      const token = randomBytes(32).toString("base64url");
      await sessions.insert(hashToken(token), SESSION_HOURS);
      return token;
    },

    async isOpen(token: string): Promise<boolean> {
      return sessions.isOpen(hashToken(token));
    },

    async signOut(token: string): Promise<void> {
      await sessions.remove(hashToken(token));
    },
  };
}
