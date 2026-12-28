import type { Request } from "express";
import { HttpError } from "./errors.ts";

export type Limiter = ReturnType<typeof createLimiter>;

/**
 * Counts attempts for each address, in memory. This is correct for a single process: with
 * several, the counters would move to PostgreSQL.
 */
export function createLimiter(max: number, minutes: number, now: () => number = Date.now) {
  const period = minutes * 60_000;
  const attempts = new Map<string, number[]>();
  let nextCleanup = now() + period;

  function recent(address: string): number[] {
    return (attempts.get(address) ?? []).filter((time) => time > now() - period);
  }

  return {
    /** Counts this attempt, or answers 429 when the address has none left. */
    use({ ip = "" }: Pick<Request, "ip">): void {
      if (now() >= nextCleanup) {
        for (const address of attempts.keys()) {
          if (recent(address).length === 0) attempts.delete(address);
        }
        nextCleanup = now() + period;
      }

      const times = recent(ip);
      const oldest = times[0];
      if (oldest !== undefined && times.length >= max) {
        const seconds = Math.ceil((oldest + period - now()) / 1000);
        throw new HttpError(429, "Too many attempts. Please wait a few minutes", {
          headers: { "Retry-After": String(seconds) },
        });
      }
      attempts.set(ip, [...times, now()]);
    },

    forget({ ip = "" }: Pick<Request, "ip">): void {
      attempts.delete(ip);
    },
  };
}
