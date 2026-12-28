import type { Problem } from "@tenon/contracts";
import type { ErrorRequestHandler, RequestHandler } from "express";

type Details = { errors?: Record<string, string[]>; headers?: Record<string, string> };

/** An error whose title can be shown to whoever made the request. */
export class HttpError extends Error {
  readonly status: number;
  readonly details: Details;

  constructor(status: number, title: string, details: Details = {}) {
    super(title);
    this.status = status;
    this.details = details;
  }
}

export const notFound: RequestHandler = () => {
  throw new HttpError(404, "There is nothing at this address");
};

export const answerErrors: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const known = toHttpError(error);
  if (known.status === 500) {
    // The stack only. The other properties of a database error can contain the row.
    console.error(error instanceof Error ? error.stack : "Unknown error");
  }

  const { errors, headers } = known.details;
  const problem: Problem = {
    type: "about:blank",
    title: known.message,
    status: known.status,
    ...(errors && { errors }),
  };
  response
    .status(known.status)
    .set(headers ?? {})
    .type("application/problem+json")
    .send(JSON.stringify(problem));
};

function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;

  // Express marks the errors caused by the request, such as malformed JSON, with a status.
  const status = error instanceof Error && "status" in error ? error.status : undefined;
  if (status === 413) return new HttpError(413, "The request is too large");
  if (typeof status === "number" && status >= 400 && status < 500) {
    return new HttpError(400, "The request could not be read");
  }
  return new HttpError(500, "Something went wrong on our side");
}
