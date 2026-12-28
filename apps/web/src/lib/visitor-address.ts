import type { RequestListener } from "node:http";

/**
 * Tells the API who the visitor is, so that it can limit attempts for each address. Next.js
 * does not add this header when it forwards a request, and passes on one that was forged.
 */
export function withVisitorAddress(handle: RequestListener): RequestListener {
  return (request, response) => {
    request.headers["x-forwarded-for"] = request.socket.remoteAddress ?? "";
    handle(request, response);
  };
}
