import type { RequestHandler } from "express";

/** One line for each request. Never the body or the query, which can hold personal data. */
export function logRequests(write: (line: string) => void): RequestHandler {
  return (request, response, next) => {
    const start = performance.now();
    const { method, path } = request;
    response.once("close", () => {
      const duration = Math.round(performance.now() - start);
      const status = response.writableFinished ? response.statusCode : "aborted";
      write(`${method} ${path} ${status} ${duration}ms`);
    });
    next();
  };
}
